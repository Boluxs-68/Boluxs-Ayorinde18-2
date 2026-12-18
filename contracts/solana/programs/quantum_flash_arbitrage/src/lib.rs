use anchor_lang::prelude::*;
use anchor_lang::solana_program::{
    instruction::{AccountMeta, Instruction},
    program::invoke,
};
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("QFLsh11111111111111111111111111111111111111");

/// Hard Invariants matching MultiProviderFlashLoanRouter.sol:
/// 1. Minimum Unit Trade Borrow: $30,000 USDC (6 decimals)
/// 2. Minimum Net Profit Target: 1.50% (150 bps)
/// 3. Max Simultaneous Trades per Atomic Transaction: 8 legs
pub const MIN_UNIT_TRADE_USDC: u64 = 30_000_000_000;
pub const MIN_PROFIT_BPS: u64 = 150;
pub const MAX_PROTOCOL_FEE_BPS: u16 = 100;
pub const BPS_DENOMINATOR: u128 = 10_000;
pub const MAX_BATCH_LEGS: u8 = 8;

#[program]
pub mod quantum_flash_arbitrage {
    use super::*;

    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        treasury: Pubkey,
        protocol_fee_bps: u16,
        approved_dex_programs: Vec<Pubkey>,
    ) -> Result<()> {
        require!(protocol_fee_bps <= MAX_PROTOCOL_FEE_BPS, FlashError::FeeExceedsCap);
        require!(approved_dex_programs.len() <= 16, FlashError::TooManyDexPrograms);

        let cfg = &mut ctx.accounts.config;
        cfg.authority = ctx.accounts.authority.key();
        cfg.pending_authority = None;
        cfg.treasury = treasury;
        cfg.paused = false;
        cfg.protocol_fee_bps = protocol_fee_bps;
        cfg.min_unit_trade_usdc = MIN_UNIT_TRADE_USDC;
        cfg.min_profit_bps = MIN_PROFIT_BPS;
        cfg.trade_counter = 0;
        cfg.batch_counter = 0;
        cfg.approved_dex_programs = approved_dex_programs;
        cfg.bump = ctx.bumps.config;

        let batch_state = &mut ctx.accounts.batch_state;
        batch_state.active = false;
        batch_state.authority = Pubkey::default();
        batch_state.pre_balance = 0;
        batch_state.borrowed_amount = 0;
        batch_state.fees_amount = 0;
        batch_state.legs_count = 0;
        batch_state.bump = ctx.bumps.batch_state;

        Ok(())
    }

    pub fn set_paused(ctx: Context<AdminOnly>, paused: bool) -> Result<()> {
        ctx.accounts.config.paused = paused;
        Ok(())
    }

    pub fn set_approved_dex_program(
        ctx: Context<AdminOnly>,
        dex_program: Pubkey,
        approved: bool,
    ) -> Result<()> {
        let list = &mut ctx.accounts.config.approved_dex_programs;
        if approved {
            if !list.contains(&dex_program) {
                require!(list.len() < 16, FlashError::TooManyDexPrograms);
                list.push(dex_program);
            }
        } else {
            list.retain(|p| p != &dex_program);
        }
        Ok(())
    }

    /// Step 1 of an atomic Solana VersionedTransaction batch:
    /// Begins flash-arbitrage tracking after Kamino/Solend flash-borrow has funded `vault_token_account`.
    pub fn begin_flash_batch(
        ctx: Context<BeginFlashBatch>,
        borrowed_amount: u64,
        fees_amount: u64,
        legs_count: u8,
    ) -> Result<()> {
        let cfg = &ctx.accounts.config;
        require!(!cfg.paused, FlashError::EmergencyPaused);
        require!(
            legs_count > 0 && legs_count <= MAX_BATCH_LEGS,
            FlashError::InvalidBatchLegs
        );
        let min_required_borrow = (MIN_UNIT_TRADE_USDC as u128)
            .checked_mul(legs_count as u128)
            .ok_or(FlashError::MathOverflow)?;
        require!(
            (borrowed_amount as u128) >= min_required_borrow,
            FlashError::BelowMinUnitTradeSize
        );

        let batch_state = &mut ctx.accounts.batch_state;
        require!(!batch_state.active, FlashError::BatchAlreadyActive);

        let current_balance = ctx.accounts.vault_token_account.amount;
        require!(current_balance >= borrowed_amount, FlashError::LoanFundsMissing);

        batch_state.active = true;
        batch_state.authority = ctx.accounts.initiator.key();
        batch_state.pre_balance = current_balance
            .checked_sub(borrowed_amount)
            .ok_or(FlashError::MathOverflow)?;
        batch_state.borrowed_amount = borrowed_amount;
        batch_state.fees_amount = fees_amount;
        batch_state.legs_count = legs_count;

        Ok(())
    }

    /// Step 2 (repeatable within the same atomic Solana VersionedTransaction):
    /// Dispatches a CPI swap to an allowlisted DEX program (Jupiter v6, Raydium, Orca, Meteora).
    pub fn execute_approved_swap_leg<'info>(
        ctx: Context<'_, '_, '_, 'info, ExecuteApprovedSwapLeg<'info>>,
        dex_data: Vec<u8>,
    ) -> Result<()> {
        let cfg = &ctx.accounts.config;
        require!(!cfg.paused, FlashError::EmergencyPaused);
        require!(ctx.accounts.batch_state.active, FlashError::BatchNotActive);
        require!(
            ctx.accounts.batch_state.authority == ctx.accounts.initiator.key(),
            FlashError::UnauthorizedInitiator
        );

        let dex_key = ctx.accounts.dex_program.key();
        require!(
            cfg.approved_dex_programs.contains(&dex_key),
            FlashError::UnapprovedDexProgram
        );
        require!(!dex_data.is_empty(), FlashError::EmptyDexPayload);

        let metas: Vec<AccountMeta> = ctx
            .remaining_accounts
            .iter()
            .map(|acc| {
                if acc.is_writable {
                    AccountMeta::new(*acc.key, acc.is_signer)
                } else {
                    AccountMeta::new_readonly(*acc.key, acc.is_signer)
                }
            })
            .collect();

        let ix = Instruction {
            program_id: dex_key,
            accounts: metas,
            data: dex_data,
        };
        invoke(&ix, ctx.remaining_accounts)?;
        Ok(())
    }

    /// Step 3 of the atomic Solana VersionedTransaction:
    /// Verifies post-swap balance >= borrowed + fees + 1.50% minimum net profit across all simultaneous legs,
    /// splits protocol fee to treasury, transfers net profit to initiator, and clears the batch lock.
    pub fn settle_flash_batch(ctx: Context<SettleFlashBatch>) -> Result<()> {
        let cfg = &mut ctx.accounts.config;
        let batch = &mut ctx.accounts.batch_state;

        require!(!cfg.paused, FlashError::EmergencyPaused);
        require!(batch.active, FlashError::BatchNotActive);
        require!(
            batch.authority == ctx.accounts.initiator.key(),
            FlashError::UnauthorizedInitiator
        );

        let post_balance = ctx.accounts.vault_token_account.amount;
        let borrowed = batch.borrowed_amount;
        let fees = batch.fees_amount;
        let legs_count = batch.legs_count;

        let min_profit_u128 = (borrowed as u128)
            .checked_mul(MIN_PROFIT_BPS as u128)
            .ok_or(FlashError::MathOverflow)?
            / BPS_DENOMINATOR;
        let required_total = (batch.pre_balance as u128)
            .checked_add(borrowed as u128)
            .and_then(|v| v.checked_add(fees as u128))
            .and_then(|v| v.checked_add(min_profit_u128))
            .ok_or(FlashError::MathOverflow)?;

        require!(
            (post_balance as u128) >= required_total,
            FlashError::BelowMinProfitTarget
        );

        let net_profit = post_balance
            .checked_sub(batch.pre_balance)
            .and_then(|v| v.checked_sub(borrowed))
            .and_then(|v| v.checked_sub(fees))
            .ok_or(FlashError::MathOverflow)?;

        let fee_bps = cfg.protocol_fee_bps;
        let protocol_fee = ((net_profit as u128)
            .checked_mul(fee_bps as u128)
            .ok_or(FlashError::MathOverflow)?
            / BPS_DENOMINATOR) as u64;
        let initiator_payout = net_profit
            .checked_sub(protocol_fee)
            .ok_or(FlashError::MathOverflow)?;

        if protocol_fee > 0 {
            let fee_cpi = Transfer {
                from: ctx.accounts.vault_token_account.to_account_info(),
                to: ctx.accounts.treasury_token_account.to_account_info(),
                authority: ctx.accounts.initiator.to_account_info(),
            };
            token::transfer(
                CpiContext::new(ctx.accounts.token_program.to_account_info(), fee_cpi),
                protocol_fee,
            )?;
        }

        if initiator_payout > 0 {
            let payout_cpi = Transfer {
                from: ctx.accounts.vault_token_account.to_account_info(),
                to: ctx.accounts.initiator_profit_account.to_account_info(),
                authority: ctx.accounts.initiator.to_account_info(),
            };
            token::transfer(
                CpiContext::new(ctx.accounts.token_program.to_account_info(), payout_cpi),
                initiator_payout,
            )?;
        }

        cfg.trade_counter = cfg.trade_counter.saturating_add(legs_count as u64);
        cfg.batch_counter = cfg.batch_counter.saturating_add(1);

        batch.active = false;
        batch.authority = Pubkey::default();
        batch.pre_balance = 0;
        batch.borrowed_amount = 0;
        batch.fees_amount = 0;
        batch.legs_count = 0;

        emit!(SimultaneousSolanaBatchExecuted {
            batch_id: cfg.batch_counter,
            initiator: ctx.accounts.initiator.key(),
            legs_count,
            borrowed_usdc: borrowed,
            net_profit_usdc: net_profit,
            protocol_fee_usdc: protocol_fee,
        });

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = 8 + ConfigAccount::LEN,
        seeds = [b"config"],
        bump
    )]
    pub config: Account<'info, ConfigAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + BatchArbitrageState::LEN,
        seeds = [b"batch_state"],
        bump
    )]
    pub batch_state: Account<'info, BatchArbitrageState>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AdminOnly<'info> {
    pub authority: Signer<'info>,
    #[account(
        mut,
        seeds = [b"config"],
        bump = config.bump,
        has_one = authority
    )]
    pub config: Account<'info, ConfigAccount>,
}

#[derive(Accounts)]
pub struct BeginFlashBatch<'info> {
    pub initiator: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, ConfigAccount>,
    #[account(mut, seeds = [b"batch_state"], bump = batch_state.bump)]
    pub batch_state: Account<'info, BatchArbitrageState>,
    pub vault_token_account: Account<'info, TokenAccount>,
}

#[derive(Accounts)]
pub struct ExecuteApprovedSwapLeg<'info> {
    pub initiator: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, ConfigAccount>,
    #[account(seeds = [b"batch_state"], bump = batch_state.bump)]
    pub batch_state: Account<'info, BatchArbitrageState>,
    /// CHECK: Verified against config.approved_dex_programs inside instruction handler
    pub dex_program: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct SettleFlashBatch<'info> {
    pub initiator: Signer<'info>,
    #[account(mut, seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, ConfigAccount>,
    #[account(mut, seeds = [b"batch_state"], bump = batch_state.bump)]
    pub batch_state: Account<'info, BatchArbitrageState>,
    #[account(mut)]
    pub vault_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub treasury_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub initiator_profit_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[account]
pub struct ConfigAccount {
    pub authority: Pubkey,
    pub pending_authority: Option<Pubkey>,
    pub treasury: Pubkey,
    pub paused: bool,
    pub protocol_fee_bps: u16,
    pub min_unit_trade_usdc: u64,
    pub min_profit_bps: u64,
    pub trade_counter: u64,
    pub batch_counter: u64,
    pub approved_dex_programs: Vec<Pubkey>,
    pub bump: u8,
}

impl ConfigAccount {
    pub const LEN: usize = 32 + 33 + 32 + 1 + 2 + 8 + 8 + 8 + 8 + (4 + 16 * 32) + 1;
}

#[account]
pub struct BatchArbitrageState {
    pub active: bool,
    pub authority: Pubkey,
    pub pre_balance: u64,
    pub borrowed_amount: u64,
    pub fees_amount: u64,
    pub legs_count: u8,
    pub bump: u8,
}

impl BatchArbitrageState {
    pub const LEN: usize = 1 + 32 + 8 + 8 + 8 + 1 + 1;
}

#[event]
pub struct SimultaneousSolanaBatchExecuted {
    pub batch_id: u64,
    pub initiator: Pubkey,
    pub legs_count: u8,
    pub borrowed_usdc: u64,
    pub net_profit_usdc: u64,
    pub protocol_fee_usdc: u64,
}

#[error_code]
pub enum FlashError {
    #[msg("Protocol fee exceeds 100 bps cap.")]
    FeeExceedsCap,
    #[msg("Too many DEX programs registered.")]
    TooManyDexPrograms,
    #[msg("Program is currently emergency paused.")]
    EmergencyPaused,
    #[msg("Batch legs count must be between 1 and 8.")]
    InvalidBatchLegs,
    #[msg("Flash borrow below $30,000/leg unit trade minimum.")]
    BelowMinUnitTradeSize,
    #[msg("An atomic batch is already active.")]
    BatchAlreadyActive,
    #[msg("No active flash arbitrage batch.")]
    BatchNotActive,
    #[msg("Loan funds missing from vault token account.")]
    LoanFundsMissing,
    #[msg("Unauthorized batch initiator.")]
    UnauthorizedInitiator,
    #[msg("Target DEX program is not in approved_dex_programs allowlist.")]
    UnapprovedDexProgram,
    #[msg("DEX swap instruction data cannot be empty.")]
    EmptyDexPayload,
    #[msg("Post-arbitrage balance fails >= 1.50% net profit invariant.")]
    BelowMinProfitTarget,
    #[msg("Arithmetic overflow detected.")]
    MathOverflow,
}

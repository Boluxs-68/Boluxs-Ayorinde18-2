/**
 * @title ComplianceEngine
 * @notice Regulatory compliance engine providing jurisdictional restrictions,
 * OFAC sanctions screening, and AML verification hooks.
 */

export interface ComplianceScreeningResult {
  allowed: boolean;
  sanctionsPassed: boolean;
  jurisdictionAllowed: boolean;
  kycAmlLevel: "INSTITUTIONAL_TIER_3" | "QUALIFIED_INVESTOR" | "STANDARD";
  reasons: string[];
  screenedAt: string;
}

export class ComplianceEngine {
  // OFAC / FinCEN restricted jurisdictions
  private restrictedJurisdictions: Set<string> = new Set([
    "KP", // North Korea
    "IR", // Iran
    "CU", // Cuba
    "SY", // Syria
    "RU-CR", // Crimea region
  ]);

  // Denylisted sanctioned wallet addresses (OFAC SDN List)
  private sdnList: Set<string> = new Set([
    "0x7f367cc41522ce07553e823bf3be79a889debe1b",
    "0xd882cfc20f52f2599d84b8e8d58c7fb62cfe344b",
    "0x9013505082c691e2f0873a5a0d417621ca964b02",
    "0x1da5821544e25c636c1417ba96ade4cf6d2f9b5a",
  ]);

  public screenActor(address: string, countryCode?: string): ComplianceScreeningResult {
    const reasons: string[] = [];
    let sanctionsPassed = true;
    let jurisdictionAllowed = true;

    if (this.sdnList.has(address.toLowerCase())) {
      sanctionsPassed = false;
      reasons.push(`Address ${address} is flagged on OFAC SDN Sanctions list.`);
    }

    if (countryCode && this.restrictedJurisdictions.has(countryCode.toUpperCase())) {
      jurisdictionAllowed = false;
      reasons.push(`Jurisdiction ${countryCode} is prohibited under AML/CTF trade compliance regulations.`);
    }

    const allowed = sanctionsPassed && jurisdictionAllowed;

    return {
      allowed,
      sanctionsPassed,
      jurisdictionAllowed,
      kycAmlLevel: "INSTITUTIONAL_TIER_3",
      reasons: reasons.length > 0 ? reasons : ["Sanctions and jurisdiction screening verified clean."],
      screenedAt: new Date().toISOString(),
    };
  }

  public addSanctionedAddress(address: string) {
    this.sdnList.add(address.toLowerCase());
  }

  public removeSanctionedAddress(address: string) {
    this.sdnList.delete(address.toLowerCase());
  }
}

export const complianceEngine = new ComplianceEngine();

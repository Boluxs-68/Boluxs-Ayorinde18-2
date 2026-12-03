import React from "react";

interface OpportunitySkeletonProps {
  count?: number;
  variant?: "trader" | "multichain";
}

export const OpportunitySkeleton: React.FC<OpportunitySkeletonProps> = ({
  count = 3,
  variant = "trader",
}) => {
  return (
    <div className="space-y-3 w-full">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={`skeleton-${idx}`}
          className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3.5 relative overflow-hidden backdrop-blur-sm shadow-sm animate-fade-in"
          style={{ animationDelay: `${idx * 100}ms` }}
        >
          {/* Subtle Shimmer Overlay */}
          <div className="absolute inset-0 animate-shimmer pointer-events-none" />

          {/* Top Row: Strategy, Pair, Chain, Spread, Est. Profit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-2.5">
              {/* Strategy badge */}
              <div className="h-5 w-16 rounded-md bg-white/10 animate-pulse" />
              {/* Pair Title */}
              <div className="h-5 w-28 rounded-md bg-white/15 animate-pulse" />
              {/* Chain */}
              <div className="h-4 w-20 rounded bg-white/5 animate-pulse hidden sm:block" />
            </div>

            <div className="flex items-center gap-2.5">
              {/* Spread Badge */}
              <div className="h-6 w-24 rounded-lg bg-emerald-500/10 border border-emerald-500/20 animate-pulse" />
              {/* Profit */}
              <div className="h-6 w-32 rounded-lg bg-emerald-400/20 animate-pulse" />
            </div>
          </div>

          {/* Routing Details Grid: 4 Columns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-black/40 border border-white/5 relative z-10">
            <div className="space-y-1.5">
              <div className="h-2.5 w-14 rounded bg-white/10 animate-pulse" />
              <div className="h-4 w-20 rounded bg-white/15 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <div className="h-2.5 w-14 rounded bg-white/10 animate-pulse" />
              <div className="h-4 w-20 rounded bg-white/15 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <div className="h-2.5 w-16 rounded bg-white/10 animate-pulse" />
              <div className="h-4 w-24 rounded bg-cyan-500/20 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <div className="h-2.5 w-14 rounded bg-white/10 animate-pulse" />
              <div className="h-4 w-16 rounded bg-emerald-500/20 animate-pulse" />
            </div>
          </div>

          {/* Bottom Actions Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1.5 border-t border-white/5 relative z-10">
            <div className="flex items-center gap-2">
              <div className="h-3 w-28 rounded bg-white/10 animate-pulse" />
              <div className="h-3 w-3 rounded-full bg-white/5" />
              <div className="h-3 w-36 rounded bg-amber-400/15 animate-pulse" />
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              {/* AI Scan button */}
              <div className="h-7 w-20 rounded-lg bg-purple-500/15 border border-purple-500/20 animate-pulse" />
              {/* Execute button */}
              <div className="h-7 w-36 rounded-lg bg-emerald-500/25 border border-emerald-500/30 animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

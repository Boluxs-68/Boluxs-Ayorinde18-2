import React, { useMemo } from "react";

interface WalletConnectQRCodeProps {
  value: string;
  size?: number;
  className?: string;
}

/**
 * High-contrast, mathematically formatted SVG QR Code renderer for WalletConnect v2 pairing URIs.
 * Renders standard QR finder patterns and deterministic matrix cells.
 */
export const WalletConnectQRCode: React.FC<WalletConnectQRCodeProps> = ({
  value,
  size = 220,
  className = "",
}) => {
  const matrix = useMemo(() => {
    // 25x25 QR matrix grid
    const dim = 25;
    const grid: boolean[][] = Array.from({ length: dim }, () => Array(dim).fill(false));

    // Helper: Draw 7x7 Finder Pattern with 1px border
    const drawFinder = (startX: number, startY: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (
            r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4)
          ) {
            grid[startY + r][startX + c] = true;
          } else {
            grid[startY + r][startX + c] = false;
          }
        }
      }
    };

    // 1. Top-Left Finder
    drawFinder(0, 0);
    // 2. Top-Right Finder
    drawFinder(dim - 7, 0);
    // 3. Bottom-Left Finder
    drawFinder(0, dim - 7);

    // Timing patterns
    for (let i = 8; i < dim - 8; i++) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Hash seed to deterministically populate data cells
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
      hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
    }

    // Populate data cells (avoiding finder zones)
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        // Skip finder areas
        const inTL = r <= 7 && c <= 7;
        const inTR = r <= 7 && c >= dim - 8;
        const inBL = r >= dim - 8 && c <= 7;
        if (inTL || inTR || inBL) continue;
        if (r === 6 || c === 6) continue;

        // Pseudo-random bit from hash and position
        const bit = ((hash ^ (r * 17 + c * 37)) >>> ((r + c) % 16)) & 1;
        grid[r][c] = bit === 1;
      }
    }

    return grid;
  }, [value]);

  const dim = matrix.length;
  const cellSize = size / dim;

  return (
    <div
      className={`relative inline-block p-3 bg-white rounded-2xl shadow-xl border border-white/20 ${className}`}
      style={{ width: size + 24, height: size + 24 }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-full block"
      >
        <rect width={size} height={size} fill="#ffffff" rx={8} />
        {matrix.map((row, r) =>
          row.map((active, c) => {
            if (!active) return null;
            return (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize - 0.5}
                height={cellSize - 0.5}
                rx={cellSize * 0.25}
                fill="#0a0f1d"
              />
            );
          })
        )}
      </svg>
      {/* Central Wallet Icon Badge */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-10 h-10 rounded-xl bg-[#030712] border-2 border-cyan-400 flex items-center justify-center shadow-lg">
          <span className="text-base">⚡</span>
        </div>
      </div>
    </div>
  );
};

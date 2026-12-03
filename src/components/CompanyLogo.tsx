import React, { useState } from "react";

export const COMPANY_NAME = "Boluxs Quantum AI Nig Ltd";
export const COMPANY_SHORT_NAME = "BOLUXS QUANTUM AI";
export const COMPANY_LOGO_SRC = "/assets/aistudio/2480_587113c1.jpg";
export const COMPANY_PHONES = [
  "+2347031252994",
  "+234802400195",
  "+2348088825334",
] as const;

export type CompanyLogoSize = "xs" | "sm" | "md" | "lg" | "xl";

interface CompanyLogoProps {
  size?: CompanyLogoSize;
  className?: string;
  showStatusDot?: boolean;
}

const SIZE_CLASSES: Record<CompanyLogoSize, string> = {
  xs: "w-6 h-6",
  sm: "w-8 h-8",
  md: "w-10 h-10",
  lg: "w-14 h-14",
  xl: "w-24 h-24 sm:w-28 sm:h-28",
};

const TEXT_FALLBACK_CLASSES: Record<CompanyLogoSize, string> = {
  xs: "text-[9px]",
  sm: "text-[11px]",
  md: "text-xs",
  lg: "text-base",
  xl: "text-2xl",
};

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  size = "md",
  className = "",
  showStatusDot = false,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 border border-cyan-400/50 bg-[#030914] shadow-[0_0_18px_rgba(34,211,238,0.3)] ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src={COMPANY_LOGO_SRC}
          alt={`${COMPANY_NAME} Logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        <span
          className={`font-black tracking-tight text-cyan-300 select-none ${TEXT_FALLBACK_CLASSES[size]}`}
        >
          BQ
        </span>
      )}
      {showStatusDot && (
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981] ring-2 ring-[#020408] animate-pulse" />
      )}
    </div>
  );
};

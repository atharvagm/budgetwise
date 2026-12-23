interface BrandLogoProps {
  size?: number;
  light?: boolean;
}

export function BrandLogo({ size = 36, light = false }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="BudgetWise logo"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={light ? 'bw_grad_light' : 'bw_grad'} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={light ? '#14b8a6' : '#0f766e'} />
          <stop offset="100%" stopColor={light ? '#0f766e' : '#0f2a2e'} />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill={`url(#${light ? 'bw_grad_light' : 'bw_grad'})`} />
      {/* Three ascending minimalist cash-flow bars */}
      <rect x="9.5" y="21" width="4.8" height="9.5" rx="2.4" fill="rgba(255,255,255,0.55)" />
      <rect x="17.6" y="15.5" width="4.8" height="15" rx="2.4" fill="rgba(255,255,255,0.8)" />
      <rect x="25.7" y="10" width="4.8" height="20.5" rx="2.4" fill="#ffffff" />
      {/* Subtle upward spark dot */}
      <circle cx="28.1" cy="7" r="1.8" fill="#5eead4" />
    </svg>
  );
}

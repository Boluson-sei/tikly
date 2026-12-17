export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="tk-g" x1="4" y1="3" x2="26" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8B5CF6" />
          <stop offset="0.6" stopColor="#D946EF" />
          <stop offset="1" stopColor="#FF4FD8" />
        </linearGradient>
      </defs>
      <path d="M6 5.2C6 3.55 7.82 2.55 9.21 3.43L23.56 12.23C24.88 13.04 24.88 14.96 23.56 15.77L9.21 24.57C7.82 25.45 6 24.45 6 22.8V5.2Z" fill="url(#tk-g)" />
      <path d="M10.5 14.3L12.8 16.6L17.6 11.4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-[22px] font-bold tracking-tight">tikly</span>
    </span>
  );
}

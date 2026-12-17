export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M6 5.2C6 3.55 7.82 2.55 9.21 3.43L23.56 12.23C24.88 13.04 24.88 14.96 23.56 15.77L9.21 24.57C7.82 25.45 6 24.45 6 22.8V5.2Z" fill="#C6FF3D" />
      <path d="M10.5 14.3L12.8 16.6L17.6 11.4" stroke="#0B0B10" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-xl font-bold tracking-tight">tikly</span>
    </span>
  );
}

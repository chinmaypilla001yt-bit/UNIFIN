export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 2.5 28 9.25v13.5L16 29.5 4 22.75V9.25L16 2.5Z" stroke="#D2A653" strokeWidth="1.4" />
      <path d="M16 9.5 22 13v6l-6 3.5L10 19v-6l6-3.5Z" stroke="#F0EFEA" strokeOpacity="0.7" strokeWidth="1" />
      <circle cx="16" cy="16" r="2" fill="#D2A653" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[1.05rem] font-semibold tracking-[0.28em] text-ink">UNIFIN</span>
    </span>
  );
}

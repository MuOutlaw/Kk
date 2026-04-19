export default function AlSafatLogo() {
  return (
    <div className="flex items-center gap-2 select-none">
      {/* Shield emblem */}
      <svg width="30" height="34" viewBox="0 0 30 34" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M15 1L2 6V17C2 23.627 7.373 30.373 15 33C22.627 30.373 28 23.627 28 17V6L15 1Z"
          fill="oklch(0.2 0.06 240)"
          stroke="oklch(0.72 0.18 152)"
          strokeWidth="1.5"
        />
        <path
          d="M15 6L7 9.5V17C7 21.418 10.582 25.686 15 27.5C19.418 25.686 23 21.418 23 17V9.5L15 6Z"
          fill="oklch(0.15 0.04 240)"
        />
        {/* Stylized camel silhouette inside shield */}
        <text x="8" y="21" fontSize="10" fill="oklch(0.72 0.18 152)" fontFamily="serif">🐪</text>
      </svg>
      <div className="flex flex-col leading-none">
        <span className="text-foreground font-bold text-base tracking-wide" style={{ fontFamily: "Rajdhani, sans-serif" }}>
          AlSafat
        </span>
        <span className="text-primary text-[9px] font-semibold tracking-widest uppercase">
          الصفات
        </span>
      </div>
    </div>
  );
}

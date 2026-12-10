export function TraceBackLogo({
  size = 36,
  showText = true,
}: {
  size?: number;
  showText?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tb-logo-grad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#0B1124" stroke="rgba(139,92,246,0.35)" strokeWidth="2" />
        <circle cx="28" cy="28" r="14.5" stroke="url(#tb-logo-grad)" strokeWidth="4" />
        <path d="M39 39L51 51" stroke="url(#tb-logo-grad)" strokeWidth="4.5" strokeLinecap="round" />
        <path
          d="M28 19.5C24.9 19.5 22.5 21.9 22.5 25C22.5 29.2 28 34.8 28 34.8C28 34.8 33.5 29.2 33.5 25C33.5 21.9 31.1 19.5 28 19.5Z"
          fill="url(#tb-logo-grad)"
          fillOpacity="0.22"
          stroke="#22D3EE"
          strokeWidth="2"
        />
        <circle cx="28" cy="25" r="2.2" fill="#22D3EE" />
        <path d="M47 12L48.4 15.6L52 17L48.4 18.4L47 22L45.6 18.4L42 17L45.6 15.6L47 12Z" fill="#A78BFA" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-bold tracking-tight text-white">
            TraceBack <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">AI</span>
          </span>
          <span className="text-[10px] font-medium tracking-widest uppercase text-slate-400">
            Lost Today. Found Tomorrow.
          </span>
        </div>
      )}
    </div>
  );
}

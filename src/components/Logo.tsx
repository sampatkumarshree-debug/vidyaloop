export default function Logo({ size = 34, onClick }: { size?: number; onClick?: () => void }) {
  const content = (
    <div className="flex items-center gap-2.5 text-left">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="vidyaloop-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="url(#vidyaloop-grad)" />
        <path
          d="M9 16c0-2.7 2-4.6 4.4-4.6 1.8 0 3.1 1.2 4.1 2.7L16 15.9c-.7-1-1.4-1.8-2.6-1.8-1.1 0-1.9.8-1.9 1.9s.8 1.9 1.9 1.9c1.5 0 2.5-1.3 3.4-2.8.9-1.5 2-3.7 4.6-3.7 2.4 0 4.4 1.9 4.4 4.6s-2 4.6-4.4 4.6c-1.8 0-3.1-1.2-4.1-2.7l1.5-1.8c.7 1 1.4 1.8 2.6 1.8 1.1 0 1.9-.8 1.9-1.9s-.8-1.9-1.9-1.9c-1.5 0-2.5 1.3-3.4 2.8-.9 1.5-2 3.7-4.6 3.7C11 20.6 9 18.7 9 16z"
          fill="white"
        />
      </svg>
      <div className="leading-none">
        <div className="text-[17px] font-extrabold tracking-tight text-slate-900">VidyaLoop</div>
        <div className="text-[11px] text-slate-400">Autonomous AI tutor</div>
      </div>
    </div>
  );

  if (!onClick) return content;
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg transition hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-brand-200"
      title="Back to home"
    >
      {content}
    </button>
  );
}

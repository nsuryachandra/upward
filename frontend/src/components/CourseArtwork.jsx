const THEMES = {
  teal: {
    grad: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #2563EB 100%)',
    primary: '#FFFFFF',
    secondary: '#93C5FD',
    accent: '#38BDF8',
    cardFill: 'rgba(255, 255, 255, 0.14)',
    cardStroke: 'rgba(255, 255, 255, 0.25)',
    chipBg: '#FFFFFF',
    chipText: '#1E3A8A',
  },
  emerald: {
    grad: 'linear-gradient(135deg, #064E3B 0%, #047857 55%, #10B981 100%)',
    primary: '#FFFFFF',
    secondary: '#A7F3D0',
    accent: '#34D399',
    cardFill: 'rgba(255, 255, 255, 0.14)',
    cardStroke: 'rgba(255, 255, 255, 0.24)',
    chipBg: '#FFFFFF',
    chipText: '#065F46',
  },
  cobalt: {
    grad: 'linear-gradient(135deg, #172554 0%, #1D4ED8 60%, #3B82F6 100%)',
    primary: '#FFFFFF',
    secondary: '#BFDBFE',
    accent: '#60A5FA',
    cardFill: 'rgba(255, 255, 255, 0.15)',
    cardStroke: 'rgba(255, 255, 255, 0.26)',
    chipBg: '#FFFFFF',
    chipText: '#1D4ED8',
  },
  amber: {
    grad: 'linear-gradient(135deg, #451A03 0%, #92400E 55%, #D97706 100%)',
    primary: '#FFFFFF',
    secondary: '#FDE68A',
    accent: '#FBBF24',
    cardFill: 'rgba(255, 255, 255, 0.14)',
    cardStroke: 'rgba(255, 255, 255, 0.24)',
    chipBg: '#FFFFFF',
    chipText: '#92400E',
  },
  terracotta: {
    grad: 'linear-gradient(135deg, #312E81 0%, #4338CA 58%, #6366F1 100%)',
    primary: '#FFFFFF',
    secondary: '#C7D2FE',
    accent: '#818CF8',
    cardFill: 'rgba(255, 255, 255, 0.14)',
    cardStroke: 'rgba(255, 255, 255, 0.25)',
    chipBg: '#FFFFFF',
    chipText: '#3730A3',
  },
  slate: {
    grad: 'linear-gradient(135deg, #0B0F19 0%, #1E293B 60%, #334155 100%)',
    primary: '#FFFFFF',
    secondary: '#CBD5E1',
    accent: '#60A5FA',
    cardFill: 'rgba(255, 255, 255, 0.12)',
    cardStroke: 'rgba(255, 255, 255, 0.22)',
    chipBg: '#FFFFFF',
    chipText: '#0F172A',
  },
};

export default function CourseArtwork({
  theme = 'teal',
  thumbnailUrl = '',
  title = '',
  category = '',
  className = 'h-40',
}) {
  if (thumbnailUrl) {
    return (
      <div className={`relative overflow-hidden bg-[var(--ui-bg-deep)] ${className}`}>
        <img
          src={thumbnailUrl}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />
        {category && (
          <div className="absolute top-3 left-3">
            <span className="inline-flex items-center px-2.5 py-1 rounded-[9px] text-[10.5px] font-bold tracking-wide bg-white/95 backdrop-blur-sm border border-black/5 text-[var(--ui-ink)] shadow-xs">
              {category}
            </span>
          </div>
        )}
      </div>
    );
  }

  const palette = THEMES[theme] || THEMES.teal;

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{ background: palette.grad }}
    >
      <svg
        viewBox="0 0 400 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        preserveAspectRatio="xMidYMid slice"
      >
        <pattern id={`grid-${theme}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M 24 0 L 0 0 0 24"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.075"
            strokeWidth="1"
          />
        </pattern>
        <rect width="400" height="200" fill={`url(#grid-${theme})`} />

        <circle
          cx="326"
          cy="48"
          r="68"
          fill={palette.accent}
          fillOpacity="0.24"
          className="transition-transform duration-700 ease-out group-hover:scale-110"
          style={{ transformOrigin: '326px 48px' }}
        />
        <circle
          cx="326"
          cy="48"
          r="42"
          stroke={palette.secondary}
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          className="transition-transform duration-700 ease-out group-hover:rotate-45"
          style={{ transformOrigin: '326px 48px' }}
        />

        <g className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5">
          <rect
            x="246"
            y="88"
            width="118"
            height="82"
            rx="14"
            fill={palette.cardFill}
            stroke={palette.cardStroke}
          />
          <rect x="264" y="108" width="54" height="8" rx="4" fill={palette.primary} fillOpacity="0.9" />
          <rect x="264" y="124" width="82" height="6" rx="3" fill={palette.secondary} fillOpacity="0.65" />
          <rect x="264" y="138" width="62" height="6" rx="3" fill={palette.secondary} fillOpacity="0.4" />
        </g>

        <rect
          x="34"
          y="128"
          width="20"
          height="44"
          rx="6"
          fill={palette.accent}
          fillOpacity="0.65"
          className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1"
        />
        <rect
          x="62"
          y="106"
          width="20"
          height="66"
          rx="6"
          fill={palette.secondary}
          fillOpacity="0.72"
          className="transition-transform duration-500 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5"
        />
        <rect
          x="90"
          y="82"
          width="20"
          height="90"
          rx="6"
          fill={palette.primary}
          fillOpacity="0.95"
          className="transition-transform duration-500 delay-100 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2"
        />
      </svg>

      {/* Crisp bottom sheen */}
      <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/15 to-transparent pointer-events-none" />

      {category && (
        <div className="absolute top-3 left-3">
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-[9px] text-[10.5px] font-bold tracking-wide backdrop-blur-sm border border-black/5 shadow-xs"
            style={{ backgroundColor: palette.chipBg, color: palette.chipText }}
          >
            {category}
          </span>
        </div>
      )}
    </div>
  );
}

const THEMES = {
  teal: {
    grad: 'linear-gradient(135deg, #FFF5F1 0%, #FCE7DF 100%)',
    primary: '#B5401C',
    secondary: '#DE6E48',
    accent: '#F5CDC0',
  },
  emerald: {
    grad: 'linear-gradient(135deg, #F1FBF5 0%, #DCF4E6 100%)',
    primary: '#15803D',
    secondary: '#22C55E',
    accent: '#BCE8CD',
  },
  cobalt: {
    grad: 'linear-gradient(135deg, #F2F6FF 0%, #E1EBFE 100%)',
    primary: '#1D4ED8',
    secondary: '#3B82F6',
    accent: '#C7DAFC',
  },
  amber: {
    grad: 'linear-gradient(135deg, #FFF9ED 0%, #FDECCB 100%)',
    primary: '#B45309',
    secondary: '#F59E0B',
    accent: '#FAD89D',
  },
  terracotta: {
    grad: 'linear-gradient(135deg, #FFF3EE 0%, #FBDED4 100%)',
    primary: '#9A3412',
    secondary: '#EA580C',
    accent: '#F5C4B3',
  },
  slate: {
    grad: 'linear-gradient(135deg, #F5F7FA 0%, #E8EDF4 100%)',
    primary: '#1E293B',
    secondary: '#475569',
    accent: '#CBD5E1',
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
            stroke={palette.primary}
            strokeOpacity="0.055"
            strokeWidth="1"
          />
        </pattern>
        <rect width="400" height="200" fill={`url(#grid-${theme})`} />

        <circle
          cx="326"
          cy="48"
          r="66"
          fill={palette.accent}
          fillOpacity="0.65"
          className="transition-transform duration-700 ease-out group-hover:scale-105"
          style={{ transformOrigin: '326px 48px' }}
        />
        <circle
          cx="326"
          cy="48"
          r="40"
          stroke={palette.primary}
          strokeOpacity="0.20"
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
            fill="#FFFFFF"
            fillOpacity="0.88"
            stroke={palette.primary}
            strokeOpacity="0.14"
          />
          <rect x="264" y="108" width="54" height="8" rx="4" fill={palette.primary} fillOpacity="0.82" />
          <rect x="264" y="124" width="82" height="6" rx="3" fill={palette.secondary} fillOpacity="0.35" />
          <rect x="264" y="138" width="62" height="6" rx="3" fill={palette.secondary} fillOpacity="0.25" />
        </g>

        <rect
          x="34"
          y="128"
          width="20"
          height="44"
          rx="6"
          fill={palette.accent}
          className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1"
        />
        <rect
          x="62"
          y="106"
          width="20"
          height="66"
          rx="6"
          fill={palette.secondary}
          fillOpacity="0.55"
          className="transition-transform duration-500 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5"
        />
        <rect
          x="90"
          y="82"
          width="20"
          height="90"
          rx="6"
          fill={palette.primary}
          className="transition-transform duration-500 delay-100 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2"
        />
      </svg>

      {/* Subtle bottom silky edge fade into card body */}
      <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-white/35 to-transparent pointer-events-none" />

      {category && (
        <div className="absolute top-3 left-3">
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-[9px] text-[10.5px] font-bold tracking-wide bg-white/95 backdrop-blur-sm border border-black/5 shadow-xs"
            style={{ color: palette.primary }}
          >
            {category}
          </span>
        </div>
      )}
    </div>
  );
}

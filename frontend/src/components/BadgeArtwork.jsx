// 16 individually crafted vector achievement badge artworks with enamel & metallic styling

const BADGE_VISUALS = {
  FIRST_STEP: {
    c1: '#0F766E',
    c2: '#14B8A6',
    rim: '#99F6E4',
    shape: 'shield',
    symbol: 'step',
  },
  QUICK_LEARNER: {
    c1: '#0369A1',
    c2: '#38BDF8',
    rim: '#BAE6FD',
    shape: 'hex',
    symbol: 'compass',
  },
  KNOWLEDGE_SEEKER: {
    c1: '#1D4ED8',
    c2: '#60A5FA',
    rim: '#BFDBFE',
    shape: 'octagon',
    symbol: 'folio',
  },
  DEDICATED_LEARNER: {
    c1: '#1E3A8A',
    c2: '#3B82F6',
    rim: '#DBEAFE',
    shape: 'crest',
    symbol: 'torch',
  },
  PERFECT_SCORE: {
    c1: '#B45309',
    c2: '#F59E0B',
    rim: '#FDE68A',
    shape: 'diamond',
    symbol: 'prism',
  },
  QUIZ_CHAMPION: {
    c1: '#9A3412',
    c2: '#F97316',
    rim: '#FED7AA',
    shape: 'crest',
    symbol: 'crown',
  },
  KNOWLEDGE_ELITE: {
    c1: '#7C2D12',
    c2: '#EA580C',
    rim: '#FFEDD5',
    shape: 'starburst',
    symbol: 'astrolabe',
  },
  GETTING_STARTED: {
    c1: '#15803D',
    c2: '#4ADE80',
    rim: '#BBF7D0',
    shape: 'circle',
    symbol: 'triad',
  },
  CONSISTENT_LEARNER: {
    c1: '#047857',
    c2: '#10B981',
    rim: '#A7F3D0',
    shape: 'octagon',
    symbol: 'ring',
  },
  UNSTOPPABLE: {
    c1: '#991B1B',
    c2: '#EF4444',
    rim: '#FECACA',
    shape: 'starburst',
    symbol: 'solar',
  },
  FIRST_MILESTONE: {
    c1: '#0F5C6E',
    c2: '#2DD4BF',
    rim: '#CCFBF1',
    shape: 'shield',
    symbol: 'keystone',
  },
  COURSE_MASTER: {
    c1: '#312E81',
    c2: '#6366F1',
    rim: '#E0E7FF',
    shape: 'hex',
    symbol: 'pentagon',
  },
  PRACTICE_PRO: {
    c1: '#334155',
    c2: '#64748B',
    rim: '#CBD5E1',
    shape: 'octagon',
    symbol: 'anvil',
  },
  HELPFUL_LEARNER: {
    c1: '#0E7490',
    c2: '#22D3EE',
    rim: '#CFFAFE',
    shape: 'circle',
    symbol: 'beacon',
  },
  CERTIFIED_LEARNER: {
    c1: '#854D0E',
    c2: '#EAB308',
    rim: '#FEF08A',
    shape: 'seal',
    symbol: 'ribbon',
  },
  LEARNING_LEGEND: {
    c1: '#14171C',
    c2: '#475569',
    rim: '#FDE68A',
    shape: 'starburst',
    symbol: 'monolith',
  },
};

function renderFramePath(shape) {
  switch (shape) {
    case 'shield':
      return 'M40 8 L66 16 V38 C66 54 54 66 40 72 C26 66 14 54 14 38 V16 Z';
    case 'hex':
      return 'M40 7 L68 23 V57 L40 73 L12 57 V23 Z';
    case 'octagon':
      return 'M27 9 H53 L71 27 V53 L53 71 H27 L9 53 V27 Z';
    case 'diamond':
      return 'M40 6 L72 40 L40 74 L8 40 Z';
    case 'crest':
      return 'M14 14 H66 V42 C66 58 54 68 40 73 C26 68 14 58 14 42 Z';
    case 'starburst':
      return 'M40 6 L49 16 L63 14 L64 28 L74 37 L66 48 L69 61 L55 64 L47 74 L35 69 L23 73 L19 60 L7 54 L13 42 L8 29 L20 22 L24 9 L35 14 Z';
    case 'seal':
      return 'M40 8 A32 32 0 1 1 39.9 8 Z';
    case 'circle':
    default:
      return 'M40 8 A32 32 0 1 1 39.9 8 Z';
  }
}

function renderSymbol(symbol, strokeColor) {
  switch (symbol) {
    case 'step':
      return (
        <g stroke={strokeColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 50 H35 V41 H45 V32 H54" />
          <circle cx="54" cy="27" r="2.2" fill={strokeColor} />
        </g>
      );
    case 'compass':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="40" cy="40" r="14" />
          <polygon points="40,29 45,40 40,51 35,40" fill={strokeColor} fillOpacity="0.85" />
        </g>
      );
    case 'folio':
      return (
        <g stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M25 30 C31 28 36 30 40 33 C44 30 49 28 55 30 V51 C49 49 44 51 40 53 C36 51 31 49 25 51 Z" />
          <line x1="40" y1="33" x2="40" y2="53" />
        </g>
      );
    case 'torch':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 24 C45 30 45 35 40 38 C35 35 35 30 40 24 Z" fill={strokeColor} />
          <path d="M33 41 H47 L43 56 H37 Z" />
        </g>
      );
    case 'prism':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="40,22 56,51 24,51" />
          <line x1="40" y1="22" x2="40" y2="51" />
          <line x1="32" y1="37" x2="48" y2="37" />
        </g>
      );
    case 'crown':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M25 49 L28 31 L36 39 L40 28 L44 39 L52 31 L55 49 Z" />
          <line x1="27" y1="53" x2="53" y2="53" />
        </g>
      );
    case 'astrolabe':
      return (
        <g stroke={strokeColor} strokeWidth="2.3" strokeLinecap="round">
          <circle cx="40" cy="40" r="13" />
          <ellipse cx="40" cy="40" rx="13" ry="5.5" transform="rotate(35 40 40)" />
          <circle cx="40" cy="40" r="3" fill={strokeColor} />
        </g>
      );
    case 'triad':
      return (
        <g fill={strokeColor}>
          <circle cx="30" cy="45" r="4" />
          <circle cx="40" cy="34" r="4.5" />
          <circle cx="50" cy="45" r="4" />
        </g>
      );
    case 'ring':
      return (
        <g stroke={strokeColor} strokeWidth="2.6" strokeLinecap="round">
          <circle cx="40" cy="40" r="12" strokeDasharray="58 14" />
          <polyline points="35,40 39,44 46,36" />
        </g>
      );
    case 'solar':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round">
          <circle cx="40" cy="40" r="7" fill={strokeColor} />
          <path d="M40 24 V28 M40 52 V56 M24 40 H28 M52 40 H56 M29 29 L32 32 M48 48 L51 51 M51 29 L48 32 M32 48 L29 51" />
        </g>
      );
    case 'keystone':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round">
          <polygon points="32,27 48,27 53,51 27,51" />
          <circle cx="40" cy="39" r="3.5" fill={strokeColor} />
        </g>
      );
    case 'pentagon':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round">
          <polygon points="40,24 54,34 49,51 31,51 26,34" />
          <circle cx="40" cy="40" r="3" fill={strokeColor} />
        </g>
      );
    case 'anvil':
      return (
        <g stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="32,33 25,40 32,47" />
          <polyline points="48,33 55,40 48,47" />
          <line x1="42" y1="30" x2="38" y2="50" />
        </g>
      );
    case 'beacon':
      return (
        <g stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round">
          <path d="M40 26 V32 M31 32 L34 35 M49 32 L46 35" />
          <circle cx="40" cy="41" r="5" fill={strokeColor} />
          <path d="M31 53 H49" />
        </g>
      );
    case 'ribbon':
      return (
        <g stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="40" cy="36" r="9" />
          <polyline points="35,44 33,56 40,52 47,56 45,44" />
        </g>
      );
    case 'monolith':
    default:
      return (
        <g stroke={strokeColor} strokeWidth="2.4" strokeLinejoin="round">
          <polygon points="40,21 51,32 47,55 33,55 29,32" />
          <line x1="40" y1="21" x2="40" y2="55" />
        </g>
      );
  }
}

export default function BadgeArtwork({ code, unlocked = false, size = 72 }) {
  const cfg = BADGE_VISUALS[code] || BADGE_VISUALS.FIRST_STEP;
  const framePath = renderFramePath(cfg.shape);
  const gradId = `badge-grad-${code}-${unlocked ? 'on' : 'off'}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={unlocked ? 'drop-shadow-sm' : 'opacity-65'}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="10" x2="68" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={unlocked ? cfg.c2 : '#D6D3CB'} />
          <stop offset="100%" stopColor={unlocked ? cfg.c1 : '#A8A59D'} />
        </linearGradient>
      </defs>

      <path
        d={framePath}
        fill={`url(#${gradId})`}
        stroke={unlocked ? cfg.rim : '#E5E3DC'}
        strokeWidth="2.2"
      />
      {/* Subtle top enamel sheen */}
      <path
        d={framePath}
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1"
        transform="translate(0, 1) scale(0.92)"
        style={{ transformOrigin: '40px 40px' }}
      />

      {renderSymbol(cfg.symbol, unlocked ? '#FFFFFF' : '#F4F3EF')}
    </svg>
  );
}

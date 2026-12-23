export default function BrandLogo({
  showTagline = true,
  collapsed = false,
  size = 'md',
  wordmarkClassName = 'font-display',
}) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 38 : 32;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1" y="1" width="30" height="30" rx="9" fill="#0B0F19" />
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="8.5"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
        />
        <path
          d="M8.5 22.5V16.5C8.5 15.3954 9.39543 14.5 10.5 14.5H13.5"
          stroke="#60A5FA"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M13.5 22.5V12.5C13.5 11.3954 14.3954 10.5 15.5 10.5H18.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M18.5 22.5V8.5C18.5 7.67157 19.1716 7 20 7H22C22.8284 7 23.5 7.67157 23.5 8.5V22.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>

      {!collapsed && (
        <div className="leading-none">
          <span
            className={`${wordmarkClassName} font-bold tracking-[-0.025em] text-[var(--ui-ink)] block ${
              size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-[15px]' : 'text-[17px]'
            }`}
          >
            Upward
          </span>
          {showTagline && (
            <span className="block text-[9.5px] font-semibold tracking-[0.06em] text-[var(--ui-muted)] mt-0.5">
              Learning Management System
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function GoldenFishIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 26" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gfish-body" x1="4" y1="3" x2="32" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <path
        d="M11 13L2 6.5C1.5 9.5 1.5 16.5 2 19.5L11 13Z"
        fill="#F59E0B"
        stroke="#78350F"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M34 13C30.5 6.2 22.8 3.2 15.2 5.4C11.4 6.5 8.8 9.4 8.2 13C8.8 16.6 11.4 19.5 15.2 20.6C22.8 22.8 30.5 19.8 34 13Z"
        fill="url(#gfish-body)"
        stroke="#78350F"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M18 5.2L22.5 1.5L23.5 6.2" fill="#FBBF24" stroke="#78350F" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="26.5" cy="11.2" r="2.1" fill="#1E293B" />
      <circle cx="27.2" cy="10.5" r="0.7" fill="#FFFFFF" />
      <path d="M16 10.5C17.8 12.2 17.8 14.3 16 16" stroke="#FEF9C3" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CatPawIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="7.5" cy="10" r="3.1" />
      <circle cx="14" cy="7.2" r="3.2" />
      <circle cx="20.5" cy="10" r="3.1" />
      <path d="M14 12.4C9.7 12.4 6.8 15.6 6.8 19.2C6.8 21.8 8.9 23.2 11.3 22.6C12.9 22.2 15.1 22.2 16.7 22.6C19.1 23.2 21.2 21.8 21.2 19.2C21.2 15.6 18.3 12.4 14 12.4Z" />
    </svg>
  );
}

export function TitleLogo() {
  return (
    <div className="flex flex-col items-center select-none pointer-events-none">
      <svg
        viewBox="0 0 560 148"
        className="w-[min(480px,88vw)] h-auto drop-shadow-[0_10px_22px_rgba(15,23,42,0.55)]"
        role="img"
        aria-label="Cat Dash: Crazy Paws"
      >
        <defs>
          <linearGradient id="catdash-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF7AE" />
            <stop offset="48%" stopColor="#FFB82E" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
          <linearGradient id="catdash-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>

        {/* Stylized Cat Ears Crest */}
        <path
          d="M174 34L192 6L216 28Z"
          fill="#FF8C2B"
          stroke="#1E1B4B"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path d="M185 27L193 15L206 26Z" fill="#FFADC6" />

        <path
          d="M386 34L368 6L344 28Z"
          fill="#FF8C2B"
          stroke="#1E1B4B"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path d="M375 27L367 15L354 26Z" fill="#FFADC6" />

        {/* Dynamic speed swoosh ribbon behind subtitle */}
        <path
          d="M112 96C195 86 365 86 448 96L434 134C358 125 202 125 126 134Z"
          fill="url(#catdash-sky)"
          stroke="#1E1B4B"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Primary Title: CAT DASH */}
        <text
          x="280"
          y="88"
          textAnchor="middle"
          fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
          fontWeight="700"
          fontSize="74"
          letterSpacing="2"
          fill="#1E1B4B"
          stroke="#1E1B4B"
          strokeWidth="16"
          strokeLinejoin="round"
        >
          CAT DASH
        </text>
        <text
          x="280"
          y="86"
          textAnchor="middle"
          fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
          fontWeight="700"
          fontSize="74"
          letterSpacing="2"
          fill="url(#catdash-gold)"
        >
          CAT DASH
        </text>

        {/* Secondary Lockup: CRAZY PAWS */}
        <text
          x="280"
          y="121"
          textAnchor="middle"
          fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
          fontWeight="700"
          fontSize="29"
          letterSpacing="4.5"
          fill="#FFFFFF"
        >
          CRAZY PAWS
        </text>

        {/* Paw accent on right side of ribbon */}
        <g transform="translate(405 100) scale(0.75)" fill="#FEF08A">
          <circle cx="7" cy="10" r="3" />
          <circle cx="14" cy="7" r="3.2" />
          <circle cx="21" cy="10" r="3" />
          <path d="M14 12.5C9.8 12.5 7 15.6 7 19C7 21.4 9 22.8 11.4 22.2C13 21.8 15 21.8 16.6 22.2C19 22.8 21 21.4 21 19C21 15.6 18.2 12.5 14 12.5Z" />
        </g>
      </svg>

      <p className="mt-1 text-sm sm:text-base font-bold tracking-wide text-white drop-shadow-[0_2px_6px_rgba(15,23,42,0.85)]">
        Run Fast. Jump Crazy. Collect Fish!
      </p>
    </div>
  );
}

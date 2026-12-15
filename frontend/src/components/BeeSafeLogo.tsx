/** The BeeSafe bee, as in the top bar of the old site's student pages. Decorative: the name is next to it */
export function BeeSafeLogo() {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <clipPath id="bslogo">
          <path d="M60 18C89 18 103 42 103 68C103 94 85 107 60 107C35 107 17 94 17 68C17 42 31 18 60 18Z" />
        </clipPath>
      </defs>
      <g fill="#FFF8DC" fillOpacity=".9" stroke="#9CC9E8" strokeWidth="1.6">
        <ellipse cx="24" cy="36" rx="19" ry="12" transform="rotate(-32 24 36)" />
        <ellipse cx="21" cy="54" rx="12" ry="7.5" transform="rotate(-12 21 54)" />
        <ellipse cx="96" cy="36" rx="19" ry="12" transform="rotate(32 96 36)" />
        <ellipse cx="99" cy="54" rx="12" ry="7.5" transform="rotate(12 99 54)" />
      </g>
      <path
        d="M50 23Q45 12 38 8M70 23Q75 12 82 8"
        stroke="#2D2545"
        className="logo-ink-stroke"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <g fill="#C98F00" stroke="#2D2545" strokeWidth="1.6">
        <circle cx="38" cy="8" r="5" />
        <circle cx="82" cy="8" r="5" />
      </g>
      <g fill="#FFD23F">
        <ellipse cx="20" cy="76" rx="7" ry="11" transform="rotate(20 20 76)" />
        <ellipse cx="100" cy="76" rx="7" ry="11" transform="rotate(-20 100 76)" />
      </g>
      <g className="logo-ink-fill" fill="#2D2545" opacity=".7">
        <ellipse cx="46" cy="106" rx="9" ry="5" />
        <ellipse cx="74" cy="106" rx="9" ry="5" />
      </g>
      <path
        d="M60 18C89 18 103 42 103 68C103 94 85 107 60 107C35 107 17 94 17 68C17 42 31 18 60 18Z"
        fill="#FFD23F"
      />
      <g clipPath="url(#bslogo)" fill="#2D2545" opacity=".88">
        <rect y="84" width="120" height="8" rx="2" />
        <rect y="98" width="120" height="8" rx="2" />
      </g>
      <path
        d="M60 18C89 18 103 42 103 68C103 94 85 107 60 107C35 107 17 94 17 68C17 42 31 18 60 18Z"
        fill="none"
        stroke="#C98F00"
        strokeWidth="1.5"
        opacity=".5"
      />
      <path
        d="M38 30C44 24 52 22 58 22"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".5"
        fill="none"
      />
      <g fill="#FF8FAB" opacity=".55">
        <ellipse cx="35" cy="67" rx="6" ry="3.6" />
        <ellipse cx="85" cy="67" rx="6" ry="3.6" />
      </g>
      <g fill="#2D2545">
        <ellipse cx="46" cy="55" rx="5.2" ry="6.5" />
        <ellipse cx="74" cy="55" rx="5.2" ry="6.5" />
      </g>
      <g fill="#fff">
        <circle cx="47.6" cy="52.8" r="1.8" />
        <circle cx="75.6" cy="52.8" r="1.8" />
      </g>
      <path d="M54 70Q60 75.5 66 70" stroke="#2D2545" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

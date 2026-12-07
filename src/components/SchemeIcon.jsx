/**
 * Custom animated SVGs for each of the 4 schemes.
 * Animations run only under @media (prefers-reduced-motion: no-preference) via CSS classes.
 */
export default function SchemeIcon({ schemeId, animate = false, size = 48 }) {
  const cls = `scheme-svg scheme-svg--${schemeId}${animate ? ' is-animated' : ''}`;

  if (schemeId === 'pmsgmb') {
    return (
      <svg
        className={cls}
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <g className="solar-rays">
          <line x1="24" y1="4" x2="24" y2="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <line x1="8" y1="20" x2="14" y2="20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <line x1="34" y1="20" x2="40" y2="20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <line x1="12.7" y1="8.7" x2="16.9" y2="12.9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <line x1="35.3" y1="8.7" x2="31.1" y2="12.9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle className="solar-disc" cx="24" cy="23" r="8" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2.8" />
        <path d="M10 38L16 30H32L38 38H10Z" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    );
  }

  if (schemeId === 'ab-pmjay') {
    return (
      <svg
        className={cls}
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <path
          className="heart-shape"
          d="M24 41C24 41 7 30.2 7 18.2C7 12.6 11.4 8.2 16.8 8.2C20.1 8.2 22.7 9.8 24 12.1C25.3 9.8 27.9 8.2 31.2 8.2C36.6 8.2 41 12.6 41 18.2C41 30.2 24 41 24 41Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          className="heart-pulse"
          d="M15 22H19.5L22 17L26 27L28.5 22H33"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (schemeId === 'pm-kisan') {
    return (
      <svg
        className={cls}
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <path d="M10 40H38" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <g className="crop-stalk">
          <path d="M24 40V14" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M24 28C17 28 13 23 13 17C19 17 24 21 24 28Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M24 22C31 22 35 17 35 11C29 11 24 15 24 22Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="11" r="2.8" fill="currentColor" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      className={cls}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        className="house-roof"
        d="M6 23L24 8L42 23"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className="house-body">
        <path
          d="M12 20V39H36V20"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <rect x="20" y="27" width="8" height="12" rx="1.5" stroke="currentColor" strokeWidth="2.4" />
      </g>
    </svg>
  );
}

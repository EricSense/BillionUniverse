export function Mark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      aria-hidden="true"
      className="mark"
    >
      <defs>
        <linearGradient id="bu-orbit" x1="20" y1="8" x2="60" y2="74">
          <stop offset="0%" stopColor="#49c0f5" />
          <stop offset="48%" stopColor="#1d74c9" />
          <stop offset="100%" stopColor="#163f86" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="7.2" fill="#1a56b0" />
      <circle
        cx="40"
        cy="40"
        r="13.5"
        fill="none"
        stroke="url(#bu-orbit)"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeDasharray="58 40"
        transform="rotate(210 40 40)"
      />
      <circle
        cx="40"
        cy="40"
        r="21.5"
        fill="none"
        stroke="url(#bu-orbit)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="92 52"
        transform="rotate(28 40 40)"
      />
      <circle
        cx="40"
        cy="40"
        r="30"
        fill="none"
        stroke="url(#bu-orbit)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="128 72"
        transform="rotate(196 40 40)"
      />
    </svg>
  );
}

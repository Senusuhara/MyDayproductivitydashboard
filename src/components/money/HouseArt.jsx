/** A line-drawn house that fills with green from the ground up as savings grow. */
export default function HouseArt({ percent }) {
  const top = 150 - (percent / 100) * 138; // the drawing runs from y=12 (chimney) to y=150 (ground)
  return (
    <svg viewBox="0 0 200 160" className="myday-house" role="img" aria-label={`House ${percent}% funded`}>
      <defs>
        <clipPath id="houseShape">
          <path d="M100 14 L184 78 H168 V150 H32 V78 H16 Z M140 22 H156 V56 L140 44 Z" />
        </clipPath>
        <linearGradient id="houseFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86efac" />
          <stop offset="1" stopColor="#22c55e" />
        </linearGradient>
      </defs>
      <g clipPath="url(#houseShape)">
        <rect width="200" height="160" className="myday-house-empty" />
        <rect className="myday-house-level" x="0" y={top} width="200" height="160" fill="url(#houseFill)" />
      </g>
      <g fill="none" stroke="#15803d" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M140 44 V22 H156 V56" />
        <path d="M16 78 L100 14 L184 78" />
        <path d="M32 68 V150 H168 V68" />
        <path d="M6 150 H194" />
      </g>
      <g fill="#fff" stroke="#15803d" strokeWidth="3" strokeLinejoin="round">
        <path d="M86 150 V108 H114 V150 Z" />
        <path d="M46 92 H70 V114 H46 Z M58 92 V114 M46 103 H70" />
        <path d="M130 92 H154 V114 H130 Z M142 92 V114 M130 103 H154" />
      </g>
      <circle cx="107" cy="130" r="2" fill="#15803d" />
    </svg>
  );
}

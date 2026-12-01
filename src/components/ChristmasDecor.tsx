import React from 'react';

// Purely decorative Christmas layer for the clock-in screen. Drawn with inline
// SVG + CSS (see app.css "Christmas" section), no image downloads.

// left %, size px, fall seconds, delay seconds
const FLAKES: [number, number, number, number][] = [
  [3, 6, 13, -2], [8, 4, 17, -9], [14, 8, 15, -5], [19, 5, 19, -14], [25, 3, 14, -11],
  [31, 7, 18, -3], [37, 4, 16, -7], [43, 6, 20, -16], [49, 3, 13, -10], [55, 8, 17, -1],
  [61, 5, 15, -12], [66, 4, 21, -19], [72, 7, 14, -6], [77, 3, 18, -15], [83, 6, 16, -4],
  [88, 4, 19, -13], [93, 8, 15, -8], [97, 5, 17, -17], [28, 9, 22, -20], [68, 9, 23, -2]
];

const BULB_COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f97316'];

// A sagging string of lights across the top of the screen
const Lights: React.FC = () => {
  const bulbs = Array.from({ length: 22 }, (_, i) => {
    const t = (i + 0.5) / 22;
    const swag = (t * 4) % 1; // four swags across the width
    return { x: t * 1200, y: 14 + Math.sin(swag * Math.PI) * 34, color: BULB_COLORS[i % BULB_COLORS.length], i };
  });
  const wire = [0, 1, 2, 3].map(k => `M${k * 300} 14 Q${k * 300 + 150} 82 ${(k + 1) * 300} 14`).join(' ');
  return (
    <svg className="cd-lights" viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden="true">
      <path d={wire} stroke="#1f2937" strokeWidth="2.5" fill="none" />
      {bulbs.map(b => (
        <g key={b.i} className="cd-bulb" style={{ animationDelay: `${(b.i % 5) * 0.4}s` }}>
          <rect x={b.x - 3} y={b.y - 2} width="6" height="6" rx="1" fill="#374151" />
          <ellipse cx={b.x} cy={b.y + 11} rx="6" ry="9" fill={b.color} />
        </g>
      ))}
    </svg>
  );
};

const Tree: React.FC<{ className?: string }> = ({ className }) => {
  const ornaments: [number, number, string][] = [
    [62, 70, '#ef4444'], [86, 92, '#facc15'], [50, 112, '#3b82f6'], [96, 130, '#ef4444'],
    [70, 140, '#e5e7eb'], [40, 160, '#facc15'], [106, 166, '#22d3ee'], [76, 176, '#ef4444'], [56, 190, '#e5e7eb']
  ];
  return (
    <svg className={className} viewBox="0 0 150 230" aria-hidden="true">
      <rect x="66" y="196" width="18" height="28" rx="2" fill="#78350f" />
      <polygon points="75,40 118,112 32,112" fill="#166534" />
      <polygon points="75,74 128,156 22,156" fill="#15803d" />
      <polygon points="75,112 140,204 10,204" fill="#166534" />
      <path d="M40 104 Q75 122 110 98 M30 150 Q80 170 122 142 M20 196 Q80 214 132 186" stroke="#fde68a" strokeWidth="2" fill="none" opacity="0.7" />
      {ornaments.map(([x, y, c], i) => (
        <circle key={i} className="cd-ornament" cx={x} cy={y} r="5.5" fill={c} style={{ animationDelay: `${(i % 4) * 0.5}s` }} />
      ))}
      <polygon className="cd-star" points="75,14 81,30 98,30 84,40 89,56 75,46 61,56 66,40 52,30 69,30" fill="#fde047" />
    </svg>
  );
};

const Gifts: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 170 110" aria-hidden="true">
    <rect x="8" y="40" width="70" height="66" rx="4" fill="#dc2626" />
    <rect x="38" y="40" width="10" height="66" fill="#fde68a" />
    <rect x="8" y="64" width="70" height="10" fill="#fde68a" />
    <path d="M43 40 C30 22 18 30 28 40 Z M43 40 C56 22 68 30 58 40 Z" fill="#facc15" />
    <rect x="84" y="56" width="52" height="50" rx="4" fill="#15803d" />
    <rect x="105" y="56" width="9" height="50" fill="#f8fafc" />
    <path d="M109 56 C99 42 90 48 97 56 Z M109 56 C119 42 128 48 121 56 Z" fill="#f8fafc" />
    <rect x="128" y="78" width="36" height="28" rx="3" fill="#2563eb" />
    <rect x="143" y="78" width="7" height="28" fill="#facc15" />
  </svg>
);

const ChristmasDecor: React.FC = () => (
  <div className="holiday-decor christmas-decor" aria-hidden="true">
    <div className="cd-stars" />
    <div className="cd-moon" />
    <Lights />
    {FLAKES.map(([left, size, dur, delay], i) => (
      <span
        key={i}
        className="cd-flake"
        style={{ left: `${left}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
      />
    ))}
    <svg className="cd-snowbank" viewBox="0 0 1200 140" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 70 C160 30 320 90 520 60 C720 30 900 96 1080 56 C1130 46 1170 50 1200 56 V140 H0 Z" fill="rgba(226, 232, 240, 0.35)" />
      <path d="M0 100 C200 76 400 120 620 96 C840 72 1000 118 1200 92 V140 H0 Z" fill="#e2e8f0" />
    </svg>
    <Tree className="cd-tree" />
    <Gifts className="cd-gifts" />
  </div>
);

export default ChristmasDecor;

import React from 'react';

// Purely decorative New Year layer for the clock-in screen: fireworks,
// confetti and a city skyline. Inline SVG + CSS (see app.css "New Year").

// left %, top %, size px, color, delay seconds
const BURSTS: [number, number, number, string, number][] = [
  [14, 16, 150, '#fbbf24', 0],
  [78, 12, 170, '#f472b6', 1.3],
  [55, 30, 110, '#60a5fa', 2.4],
  [30, 34, 120, '#a78bfa', 3.1],
  [90, 36, 100, '#34d399', 0.7]
];

// left %, size px, fall seconds, delay seconds, color
const CONFETTI: [number, number, number, number, string][] = [
  [4, 8, 12, -3, '#fbbf24'], [11, 6, 15, -9, '#f472b6'], [18, 7, 13, -5, '#60a5fa'], [26, 5, 17, -13, '#fde68a'],
  [33, 8, 14, -1, '#a78bfa'], [41, 6, 16, -11, '#fbbf24'], [48, 7, 12, -7, '#34d399'], [56, 5, 18, -15, '#f472b6'],
  [63, 8, 13, -4, '#fde68a'], [70, 6, 15, -10, '#60a5fa'], [77, 7, 17, -2, '#fbbf24'], [84, 5, 14, -12, '#a78bfa'],
  [91, 8, 16, -6, '#f472b6'], [96, 6, 13, -14, '#fde68a']
];

export const Burst: React.FC<{ left: number; top: number; size: number; color: string; delay: number }> = ({ left, top, size, color, delay }) => (
  <div className="ny-burst" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }}>
    {Array.from({ length: 14 }, (_, i) => (
      <span
        key={i}
        style={{ transform: `rotate(${(360 / 14) * i}deg)`, background: `linear-gradient(to top, transparent, ${color})`, animationDelay: `${delay}s` }}
      />
    ))}
  </div>
);

// Buildings with a scatter of lit windows, generated once
const Skyline: React.FC = () => {
  const buildings = [
    [0, 70, 80], [70, 110, 60], [130, 60, 95], [190, 140, 70], [260, 90, 85], [345, 170, 60],
    [405, 100, 75], [480, 130, 90], [570, 80, 70], [640, 160, 65], [705, 95, 80], [785, 120, 70],
    [855, 75, 90], [945, 150, 60], [1005, 100, 85], [1090, 130, 60], [1150, 85, 50]
  ];
  const windows: [number, number][] = [];
  buildings.forEach(([x, h, w], b) => {
    for (let wy = 200 - h + 12; wy < 192; wy += 16) {
      for (let wx = x + 10; wx < x + w - 10; wx += 14) {
        if ((wx * 7 + wy * 3 + b) % 5 < 2) windows.push([wx, wy]);
      }
    }
  });
  return (
    <svg className="ny-skyline" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
      {buildings.map(([x, h, w], i) => <rect key={i} x={x} y={200 - h} width={w} height={h} fill="#0b0d24" />)}
      {windows.map(([x, y], i) => <rect key={i} x={x} y={y} width="6" height="8" fill="#fde68a" opacity="0.7" />)}
    </svg>
  );
};

const NewYearDecor: React.FC = () => (
  <div className="holiday-decor newyear-decor" aria-hidden="true">
    <div className="ny-stars" />
    {BURSTS.map(([left, top, size, color, delay], i) => (
      <Burst key={i} left={left} top={top} size={size} color={color} delay={delay} />
    ))}
    {CONFETTI.map(([left, size, dur, delay, color], i) => (
      <span
        key={i}
        className="ny-confetti"
        style={{ left: `${left}%`, width: size, height: size * 1.6, background: color, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
      />
    ))}
    <Skyline />
  </div>
);

export default NewYearDecor;

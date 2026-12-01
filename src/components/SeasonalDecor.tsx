import React from 'react';
import { Burst } from './NewYearDecor';

// Decorative layers for the spring and summer holidays on the clock-in
// screen. Inline SVG + CSS (see app.css "Seasonal holidays"), no downloads.

// Evenly spread particles with stable pseudo-random size, speed and delay
const particles = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i) => {
    const rand = (k: number) => {
      const x = Math.sin((i + 1) * 12.9898 + (k + seed) * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return {
      left: ((i + 0.5) * 100) / count + (rand(1) - 0.5) * 5,
      size: rand(2),
      duration: 12 + rand(3) * 10,
      delay: -rand(4) * 20,
      pick: rand(5),
      i
    };
  });

const HEART = 'M50 88 C20 66 2 48 2 28 C2 12 14 2 28 2 C38 2 46 8 50 16 C54 8 62 2 72 2 C86 2 98 12 98 28 C98 48 80 66 50 88 Z';
const Heart: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 100 90" aria-hidden="true"><path d={HEART} fill={color} /></svg>
);

const LEAF = 'M50 50 C38 40 28 32 28 22 C28 14 34 9 40 9 C45 9 48 12 50 16 C52 12 55 9 60 9 C66 9 72 14 72 22 C72 32 62 40 50 50 Z';
const Shamrock: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 50 Q56 72 66 92" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
    {[0, 120, 240].map(a => <path key={a} d={LEAF} fill={color} transform={`rotate(${a} 50 50)`} />)}
  </svg>
);

const Falling: React.FC<{ count: number; seed: number; min: number; max: number; rise?: boolean; render: (pick: number, i: number) => React.ReactNode }> = ({ count, seed, min, max, rise, render }) => (
  <>
    {particles(count, seed).map(p => (
      <span
        key={p.i}
        className={rise ? 'sd-rise' : 'sd-fall'}
        style={{ left: `${p.left}%`, width: min + p.size * (max - min), animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s` }}
      >
        <span className="sd-sway" style={{ animationDuration: `${3 + (p.i % 3)}s` }}>{render(p.pick, p.i)}</span>
      </span>
    ))}
  </>
);

// ------------------------------------------------------------ Valentine's Day
const PINKS = ['#fb7185', '#f43f5e', '#f9a8d4', '#ec4899', '#fda4af', '#e11d48'];
export const ValentinesDecor: React.FC = () => (
  <div className="holiday-decor seasonal-decor" aria-hidden="true">
    <div className="sd-glow-heart"><Heart color="#fb7185" /></div>
    <Falling count={16} seed={1} min={16} max={42} rise render={(pick) => <Heart color={PINKS[Math.floor(pick * PINKS.length)]} />} />
    <svg className="sd-corner sd-corner-left vd-bouquet" viewBox="0 0 140 150" aria-hidden="true">
      {[[40, 60, '#f43f5e'], [70, 40, '#fb7185'], [100, 62, '#e11d48'], [55, 88, '#ec4899'], [88, 90, '#f43f5e']].map(([x, y, c], i) => (
        <g key={i}>
          <path d={`M${x} ${(y as number) + 14} L70 140`} stroke="#15803d" strokeWidth="3" />
          <circle cx={x} cy={y} r="17" fill={c as string} />
          <circle cx={x} cy={y} r="9" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
          <circle cx={x} cy={y} r="4" fill="rgba(0,0,0,0.2)" />
        </g>
      ))}
      <path d="M50 118 L90 118 L80 148 L60 148 Z" fill="#fda4af" />
    </svg>
    <svg className="sd-corner sd-corner-right" viewBox="0 0 140 150" aria-hidden="true">
      <rect x="20" y="70" width="100" height="72" rx="6" fill="#be123c" />
      <path d="M20 76 L70 112 L120 76" stroke="#fda4af" strokeWidth="4" fill="none" />
      <g transform="translate(52 22) scale(0.36)"><path d={HEART} fill="#fb7185" /></g>
    </svg>
  </div>
);

// ---------------------------------------------------------- St. Patrick's Day
const GREENS = ['#22c55e', '#16a34a', '#4ade80', '#15803d', '#86efac'];
export const StPatricksDecor: React.FC = () => (
  <div className="holiday-decor seasonal-decor" aria-hidden="true">
    <svg className="sp-rainbow" viewBox="0 0 300 160" aria-hidden="true">
      {['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map((c, i) => (
        <path key={c} d={`M${20 + i * 12} 160 A${130 - i * 12} ${130 - i * 12} 0 0 1 ${280 - i * 12} 160`} stroke={c} strokeWidth="12" fill="none" />
      ))}
    </svg>
    <Falling count={16} seed={2} min={18} max={40} render={(pick) => <Shamrock color={GREENS[Math.floor(pick * GREENS.length)]} />} />
    <svg className="sd-corner sd-corner-left" viewBox="0 0 160 130" aria-hidden="true">
      {[[52, 40], [70, 32], [88, 40], [62, 48], [80, 48], [100, 44], [44, 48], [72, 24]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="11" ry="6" fill={i % 2 ? '#fbbf24' : '#facc15'} stroke="#b45309" strokeWidth="1.5" />
      ))}
      <ellipse cx="72" cy="58" rx="56" ry="12" fill="#111827" />
      <path d="M18 60 C14 100 36 126 72 126 C108 126 130 100 126 60 Z" fill="#1f2937" />
      <path d="M26 70 C26 94 42 110 60 114" stroke="rgba(255,255,255,0.15)" strokeWidth="5" fill="none" />
    </svg>
    <div className="sd-corner sd-corner-right sp-clover"><Shamrock color="#16a34a" /></div>
  </div>
);

// ---------------------------------------------------------------------- Easter
const PASTELS = ['#f9a8d4', '#c4b5fd', '#93c5fd', '#fde68a', '#86efac', '#fdba74'];
const Egg: React.FC<{ x: number; y: number; color: string; stripe: string; tilt: number }> = ({ x, y, color, stripe, tilt }) => (
  <g transform={`rotate(${tilt} ${x} ${y})`}>
    <ellipse cx={x} cy={y} rx="16" ry="21" fill={color} />
    <path d={`M${x - 15} ${y - 4} q7.5 -6 15 0 t15 0`} stroke={stripe} strokeWidth="3" fill="none" />
    <path d={`M${x - 15} ${y + 6} q7.5 6 15 0 t15 0`} stroke={stripe} strokeWidth="3" fill="none" />
    <circle cx={x} cy={y - 13} r="2.5" fill={stripe} />
  </g>
);
export const EasterDecor: React.FC = () => (
  <div className="holiday-decor seasonal-decor" aria-hidden="true">
    <div className="ed-sun" />
    <Falling count={14} seed={3} min={10} max={20} render={(pick) => (
      <svg viewBox="0 0 40 60" aria-hidden="true"><ellipse cx="20" cy="30" rx="12" ry="26" fill={pick > 0.5 ? '#fbcfe8' : '#fff1f2'} /></svg>
    )} />
    <svg className="ed-grass" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 60 C200 30 400 80 600 50 C800 24 1000 76 1200 46 V120 H0 Z" fill="#4ade80" opacity="0.5" />
      <path d="M0 86 C220 64 420 104 640 80 C860 58 1020 100 1200 78 V120 H0 Z" fill="#22c55e" />
    </svg>
    <svg className="sd-corner sd-corner-left" viewBox="0 0 170 80" aria-hidden="true">
      <Egg x={30} y={50} color={PASTELS[0]} stripe="#be185d" tilt={-12} />
      <Egg x={68} y={46} color={PASTELS[1]} stripe="#6d28d9" tilt={6} />
      <Egg x={106} y={52} color={PASTELS[3]} stripe="#b45309" tilt={-4} />
      <Egg x={142} y={48} color={PASTELS[2]} stripe="#1d4ed8" tilt={14} />
    </svg>
    <svg className="sd-corner sd-corner-right ed-bunny" viewBox="0 0 120 140" aria-hidden="true">
      <ellipse cx="46" cy="30" rx="10" ry="30" fill="#f8fafc" /><ellipse cx="46" cy="32" rx="5" ry="22" fill="#fbcfe8" />
      <ellipse cx="74" cy="30" rx="10" ry="30" fill="#f8fafc" /><ellipse cx="74" cy="32" rx="5" ry="22" fill="#fbcfe8" />
      <ellipse cx="60" cy="108" rx="40" ry="32" fill="#f1f5f9" />
      <circle cx="60" cy="70" r="26" fill="#f8fafc" />
      <circle cx="51" cy="66" r="3.5" fill="#1f2937" /><circle cx="69" cy="66" r="3.5" fill="#1f2937" />
      <ellipse cx="60" cy="76" rx="4" ry="3" fill="#f472b6" />
      <circle cx="44" cy="80" r="5" fill="#fbcfe8" opacity="0.7" /><circle cx="76" cy="80" r="5" fill="#fbcfe8" opacity="0.7" />
    </svg>
  </div>
);

// ---------------------------------------------------------------- Cinco de Mayo
const FIESTA = ['#ec4899', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#8b5cf6'];
const PapelPicado: React.FC = () => {
  const flags = Array.from({ length: 12 }, (_, i) => i);
  return (
    <svg className="cm-picado" viewBox="0 0 1200 110" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 8 Q600 34 1200 8" stroke="#fef3c7" strokeWidth="2" fill="none" />
      {flags.map(i => {
        const x = 12 + i * 99;
        const t = (x + 38) / 1200;
        const y = 8 + 4 * t * (1 - t) * 26;
        const zig = Array.from({ length: 7 }, (_, k) => `L${x + 76 - k * 12.6} ${y + 78 + (k % 2 ? 0 : 8)}`).join(' ');
        return (
          <g key={i} className="cm-flag" style={{ animationDelay: `${(i % 4) * 0.5}s`, transformOrigin: `${x + 38}px ${y}px` }}>
            <path d={`M${x} ${y} L${x + 76} ${y} ${zig} L${x} ${y + 86} Z`} fill={FIESTA[i % FIESTA.length]} />
            <circle cx={x + 38} cy={y + 36} r="11" fill="rgba(20, 10, 30, 0.45)" />
            <path d={`M${x + 14} ${y + 20} l8 8 l-8 8 l-8 -8 Z M${x + 62} ${y + 20} l8 8 l-8 8 l-8 -8 Z`} fill="rgba(20, 10, 30, 0.45)" />
            <rect x={x + 18} y={y + 58} width="40" height="6" rx="3" fill="rgba(20, 10, 30, 0.45)" />
          </g>
        );
      })}
    </svg>
  );
};
const Cactus: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 120 170" aria-hidden="true">
    <path d="M48 160 V40 a12 12 0 0 1 24 0 V160 Z" fill="#16a34a" />
    <path d="M48 100 H34 a10 10 0 0 1 -10 -10 V66 a8 8 0 0 1 16 0 V86 H48 Z" fill="#15803d" />
    <path d="M72 84 H86 V58 a8 8 0 0 1 16 0 V84 a12 12 0 0 1 -12 12 H72 Z" fill="#15803d" />
    <path d="M60 36 V150" stroke="rgba(0,0,0,0.15)" strokeWidth="2" />
    <circle cx="60" cy="30" r="7" fill="#ec4899" />
    <path d="M30 160 H90 L84 170 H36 Z" fill="#c2410c" />
  </svg>
);
export const CincoDeMayoDecor: React.FC = () => (
  <div className="holiday-decor seasonal-decor" aria-hidden="true">
    <PapelPicado />
    <Falling count={16} seed={4} min={6} max={10} render={(pick) => (
      <svg viewBox="0 0 10 16" aria-hidden="true"><rect width="10" height="16" rx="2" fill={FIESTA[Math.floor(pick * FIESTA.length)]} /></svg>
    )} />
    <Cactus className="sd-corner sd-corner-left" />
    <Cactus className="sd-corner sd-corner-right cm-cactus-small" />
  </div>
);

// ---------------------------------------------------------------- Fourth of July
const Bunting: React.FC = () => (
  <svg className="jf-bunting" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
    {[0, 1, 2, 3].map(k => {
      const x = k * 300;
      return (
        <g key={k}>
          <path d={`M${x} 0 Q${x + 150} 0 ${x + 300} 0 L${x + 300} 6 Q${x + 150} 120 ${x} 6 Z`} fill="#b91c1c" />
          <path d={`M${x + 18} 8 Q${x + 150} 86 ${x + 282} 8 Q${x + 150} 64 ${x + 18} 8 Z`} fill="#f8fafc" />
          <path d={`M${x + 40} 6 Q${x + 150} 52 ${x + 260} 6 Z`} fill="#1d4ed8" />
          <polygon points={`${x + 150},12 ${x + 154},24 ${x + 166},24 ${x + 156},31 ${x + 160},43 ${x + 150},35 ${x + 140},43 ${x + 144},31 ${x + 134},24 ${x + 146},24`} fill="#f8fafc" />
        </g>
      );
    })}
  </svg>
);
export const FourthOfJulyDecor: React.FC = () => (
  <div className="holiday-decor seasonal-decor" aria-hidden="true">
    <div className="ny-stars" />
    <Bunting />
    {([[16, 24, 150, '#ef4444', 0], [80, 20, 170, '#f8fafc', 1.4], [52, 34, 120, '#3b82f6', 2.5], [32, 40, 110, '#f8fafc', 3.2], [90, 42, 100, '#ef4444', 0.8]] as [number, number, number, string, number][])
      .map(([left, top, size, color, delay], i) => <Burst key={i} left={left} top={top} size={size} color={color} delay={delay} />)}
    <Falling count={12} seed={5} min={10} max={18} render={(pick) => (
      <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,1 15,9 23,9 17,14 19,23 12,18 5,23 7,14 1,9 9,9" fill={pick > 0.66 ? '#ef4444' : pick > 0.33 ? '#f8fafc' : '#60a5fa'} /></svg>
    )} />
  </div>
);

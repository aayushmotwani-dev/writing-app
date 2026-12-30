import { memo } from "react";

// Patterns stamped into the cloth in foil. The picture is 200 wide and 200 high.
const round = (n: number) => Math.round(n * 10) / 10;
const polar = (cx: number, cy: number, r: number, degrees: number) => [round(cx + r * Math.cos((degrees * Math.PI) / 180)), round(cy + r * Math.sin((degrees * Math.PI) / 180))];
const times = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));

function Orbits() {
  return (
    <g strokeWidth="1">
      {[22, 42, 66, 94].map((r) => <ellipse key={r} cx="100" cy="106" rx={r} ry={r} />)}
      {times(60, (i) => { const [x1, y1] = polar(100, 106, i % 5 ? 90 : 86, i * 6), [x2, y2] = polar(100, 106, 94, i * 6); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} />; })}
      <circle cx="100" cy="106" r="7" fill="currentColor" />
      {[[42, 212, 4.5], [66, 318, 6.5], [22, 60, 2.6]].map(([r, a, size]) => { const [x, y] = polar(100, 106, r, a); return <circle key={r} cx={x} cy={y} r={size} fill="currentColor" />; })}
    </g>
  );
}

function Guilloche() {
  const wave = (offset: number) => times(181, (i) => polar(100, 106, 58 + 30 * Math.cos(((i * 2 * 9 + offset) * Math.PI) / 180), i * 2).join(" ")).join("L");
  return <g strokeWidth="0.7">{times(9, (i) => <path key={i} d={`M${wave(i * 40)}Z`} />)}<circle cx="100" cy="106" r="24" /><circle cx="100" cy="106" r="92" strokeWidth="1.4" /></g>;
}

function Jali() {
  const star = (cx: number, cy: number) => `M${times(16, (i) => polar(cx, cy, i % 2 ? 12.5 : 23.5, i * 22.5).join(" ")).join("L")}Z`;
  return (
    <g strokeWidth="1.1">
      <clipPath id="jali"><path d="M10 14h180v184H10z" /></clipPath>
      <g clipPath="url(#jali)">
        {times(5, (row) => times(5, (col) => <path key={`${row}-${col}`} d={star(8 + col * 46, 14 + row * 46)} />))}
        {times(4, (row) => times(4, (col) => <circle key={`${row}-${col}`} cx={31 + col * 46} cy={37 + row * 46} r="5.5" fill="currentColor" />))}
      </g>
      <path d="M10 14h180v184H10z" strokeWidth="1.6" />
    </g>
  );
}

function Sunrise() {
  return (
    <g strokeWidth="1.2">
      <path d="M58 150a42 42 0 0 1 84 0Z" fill="currentColor" />
      {times(25, (i) => { const a = 180 + i * 7.5, [x1, y1] = polar(100, 150, 50, a), [x2, y2] = polar(100, 150, i % 2 ? 74 : 98, a); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} />; })}
      {times(6, (i) => <path key={i} d={`M${4 + i * 9} ${156 + i * 8}h${192 - i * 18}`} />)}
    </g>
  );
}

function Tide() {
  const line = (row: number) => `M${times(41, (i) => `${i * 5} ${round(34 + row * 11 + Math.sin(i / 4.2 + row * 0.55) * (3 + row * 0.7))}`).join("L")}`;
  return <g strokeWidth="1.2">{times(15, (row) => <path key={row} d={line(row)} />)}<circle cx="146" cy="22" r="13" fill="currentColor" /></g>;
}

function Arches() {
  const arch = (k: number) => { const w = 84 - k * 15, top = 14 + k * 20, y = 104 + k * 6; return `M${100 - w} 200V${y}C${100 - w} ${y - 34} ${100 - w * 0.52} ${top + 34} 100 ${top}C${100 + w * 0.52} ${top + 34} ${100 + w} ${y - 34} ${100 + w} ${y}V200`; };
  return (
    <g strokeWidth="1.3">
      {times(5, (k) => <path key={k} d={arch(k)} fill={k === 4 ? "currentColor" : undefined} />)}
      {[24, 176].map((x) => times(7, (i) => <circle key={`${x}-${i}`} cx={x < 100 ? 7 : 193} cy={24 + i * 28} r="2" fill="currentColor" />))}
      <path d="M0 200h200" strokeWidth="2" />
    </g>
  );
}

function Halftone() {
  return <g stroke="none" fill="currentColor">{times(15, (row) => times(15, (col) => { const x = 9 + col * 13, y = 12 + row * 13, d = Math.hypot(x - 128, y - 82); const r = round(Math.max(0.5, 5.6 - d / 24)); return <circle key={`${row}-${col}`} cx={x} cy={y} r={r} />; }))}</g>;
}

function Signals() {
  return (
    <g stroke="none" fill="currentColor">
      {times(24, (i) => { const h = round(16 + Math.abs(Math.sin(i * 1.7) * 66 + Math.sin(i * 0.6) * 46)); return <rect key={i} x={8 + i * 7.8} y={round(106 - h / 2)} width="3.4" height={h} rx="1.7" />; })}
      <circle cx="16" cy="188" r="5" /><rect x="30" y="185" width="46" height="6" rx="3" />
    </g>
  );
}

const ART = [Orbits, Guilloche, Jali, Sunrise, Tide, Arches, Halftone, Signals];

export default memo(function CoverArt({ pattern, className }: { pattern: number; className?: string }) {
  const Art = ART[pattern];
  return <svg aria-hidden="true" viewBox="0 0 200 206" fill="none" stroke="currentColor" className={className}><Art /></svg>;
});

import { COLORS } from "@/lib/theme/tokens";

const PARTICLES = [
  { x: 120, y: 300, r: 16, delay: 0 },
  { x: 220, y: 285, r: 14, delay: 2 },
  { x: 320, y: 320, r: 15, delay: 1 },
  { x: 420, y: 260, r: 12, delay: 3 },
  { x: 520, y: 340, r: 17, delay: 0.5 },
  { x: 620, y: 285, r: 13, delay: 2.5 },
  { x: 720, y: 320, r: 16, delay: 1.5 },
  { x: 200, y: 230, r: 11, delay: 2.8 },
  { x: 400, y: 245, r: 18, delay: 0.2 },
  { x: 600, y: 220, r: 12, delay: 1.8 },
  { x: 320, y: 180, r: 20, delay: 0.8 },
  { x: 520, y: 175, r: 14, delay: 3.4 },
];

/** Animated smoke/volumes scene (motion rendering) for the hero. */
export function SmokeScene() {
  return (
    <svg className="hero-scene" viewBox="0 0 960 540" xmlns="http://www.w3.org/2000/svg">
      <g strokeLinecap="round">
        {PARTICLES.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={COLORS.navy} opacity={0.13} className="smoke-particle" style={{ animationDelay: `${p.delay}s` }} />
        ))}
        {PARTICLES.slice(0, 6).map((p, i) => (
          <circle key={`moon-${i}`} cx={p.x + p.r * 0.7} cy={p.y - p.r * 0.7} r={p.r * 0.35} fill={COLORS.sky} opacity={0.35} />
        ))}
      </g>
    </svg>
  );
}

const RINGS = 17;
const DAYS = 7;

/** Repeatable "random" value from 0 to 1, so server and browser draw the same picture. */
const noise = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** An illustration only: one ring per week, one arc per day, gaps where days were missed. */
export function GrowthRings({ className }: { className?: string }) {
  const arcs: { d: string; opacity: number }[] = [];
  for (let ring = 0; ring < RINGS; ring++) {
    const r = 22 + ring * 15.5;
    // Centres drift a little, as they do in a real trunk.
    const cx = 300 + Math.sin(ring / 4) * 5 - ring * 0.7;
    const cy = 300 + Math.cos(ring / 3) * 4 + ring * 0.5;
    const turn = ring * 0.21;
    for (let day = 0; day < DAYS; day++) {
      const missChance = 0.42 - ring * 0.021;
      if (noise(ring + 1, day + 1) < missChance) continue;
      const pad = 5 / r;
      const from = turn + (day / DAYS) * Math.PI * 2 + pad;
      const to = turn + ((day + 1) / DAYS) * Math.PI * 2 - pad;
      const at = (a: number) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
      arcs.push({
        d: `M${at(from)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${at(to)}`,
        opacity: Number((0.35 + 0.65 * noise(day + 3, ring + 7)).toFixed(2)),
      });
    }
  }
  return (
    <svg viewBox="0 0 600 600" fill="none" stroke="var(--primary)" strokeWidth="6.5" strokeLinecap="round" className={className} role="img" aria-label="Illustration of tree rings. Each ring is a week made of seven days, and some days are left open.">
      {arcs.map((a) => <path key={a.d} d={a.d} opacity={a.opacity} />)}
    </svg>
  );
}

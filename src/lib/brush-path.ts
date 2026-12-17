export type BrushOpts = {
  radius?: number;
  seed?: number;
  thin?: number;
  thick?: number;
  bow?: number;
};

export type BrushGeom = { outer: string; inner: string };

type Sample = { x: number; y: number; nx: number; ny: number; out: number; at: number };

const TAU = Math.PI * 2;
const PRESS_X = 0.5;
const PRESS_Y = 0.866;

function mulberry(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function closedPath(points: { x: number; y: number }[]) {
  const n = points.length;
  const f = (value: number) => value.toFixed(2);
  const last = points[n - 1];
  const first = points[0];
  let d = `M${f((last.x + first.x) / 2)} ${f((last.y + first.y) / 2)}`;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const q = points[(i + 1) % n];
    d += `Q${f(p.x)} ${f(p.y)} ${f((p.x + q.x) / 2)} ${f((p.y + q.y) / 2)}`;
  }
  return `${d}Z`;
}

export function brushRect(width: number, height: number, opts: BrushOpts = {}): BrushGeom {
  const { radius = 20, seed = 1, thin = 1.8, thick = 5.4, bow = 1.6 } = opts;
  const rnd = mulberry(seed);
  const margin = bow + 0.8;
  const x0 = margin;
  const y0 = margin;
  const x1 = Math.max(x0 + 8, width - margin);
  const y1 = Math.max(y0 + 8, height - margin);
  const half = Math.min(x1 - x0, y1 - y0) / 2;
  const round = radius >= half - 0.5;
  const radii = [0, 1, 2, 3].map(() => Math.min(half, radius * (round ? 1 : 0.84 + rnd() * 0.32)));
  const [tl, tr, br, bl] = radii;

  const samples: Sample[] = [];
  let travelled = 0;

  function edge(ax: number, ay: number, bx: number, by: number, nx: number, ny: number) {
    const length = Math.hypot(bx - ax, by - ay);
    const swell = bow * (0.4 + 0.6 * rnd()) * Math.min(1, length / 90);
    if (length < 1) return;
    const steps = Math.max(2, Math.ceil(length / 9));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      samples.push({
        x: ax + (bx - ax) * t,
        y: ay + (by - ay) * t,
        nx,
        ny,
        out: swell * Math.sin(Math.PI * t),
        at: travelled + length * t,
      });
    }
    travelled += length;
  }

  function corner(cx: number, cy: number, r: number, from: number) {
    const length = (Math.PI / 2) * r;
    const steps = Math.max(5, Math.ceil(length / 4));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const angle = from + (Math.PI / 2) * t;
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      samples.push({ x: cx + nx * r, y: cy + ny * r, nx, ny, out: 0, at: travelled + length * t });
    }
    travelled += length;
  }

  edge(x0 + tl, y0, x1 - tr, y0, 0, -1);
  corner(x1 - tr, y0 + tr, tr, -Math.PI / 2);
  edge(x1, y0 + tr, x1, y1 - br, 1, 0);
  corner(x1 - br, y1 - br, br, 0);
  edge(x1 - br, y1, x0 + bl, y1, 0, 1);
  corner(x0 + bl, y1 - bl, bl, Math.PI / 2);
  edge(x0, y1 - bl, x0, y0 + tl, -1, 0);
  corner(x0 + tl, y0 + tl, tl, Math.PI);

  const slow = Math.max(1, Math.round(travelled / 240));
  const quick = Math.max(2, Math.round(travelled / 95));
  const drift = Math.max(2, Math.round(travelled / 150));
  const phaseA = rnd() * TAU;
  const phaseB = rnd() * TAU;
  const phaseC = rnd() * TAU;
  const cap = Math.max(thin, half * 0.62);

  const outer: { x: number; y: number }[] = [];
  const inner: { x: number; y: number }[] = [];
  for (const s of samples) {
    const u = s.at / travelled;
    const push = s.out + 0.35 * Math.sin(TAU * drift * u + phaseC);
    const ox = s.x + s.nx * push;
    const oy = s.y + s.ny * push;
    const facing = 0.5 + 0.5 * (s.nx * PRESS_X + s.ny * PRESS_Y);
    const pressure = facing * facing * (3 - 2 * facing);
    const breathe = 1 + 0.26 * Math.sin(TAU * slow * u + phaseA) + 0.06 * Math.sin(TAU * quick * u + phaseB);
    const stroke = Math.min(cap, Math.max(thin * 0.75, (thin + (thick - thin) * pressure) * breathe));
    outer.push({ x: ox, y: oy });
    inner.push({ x: ox - s.nx * stroke, y: oy - s.ny * stroke });
  }

  return { outer: closedPath(outer), inner: closedPath(inner) };
}

export function mixHex(from: string, to: string, amount: number) {
  const parse = (hex: string) => {
    const raw = hex.replace('#', '');
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  };
  const a = parse(from);
  const b = parse(to);
  if ([...a, ...b].some((value) => Number.isNaN(value))) return from;
  return `#${a
    .map((value, i) => Math.round(value + (b[i] - value) * amount).toString(16).padStart(2, '0'))
    .join('')}`;
}

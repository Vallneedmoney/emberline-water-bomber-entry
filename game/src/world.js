// The valley: deterministic ridge terrain, flat lakes, towns, and the fire
// cells that spread while you fly. Pure functions of (x, y) so the sim, the
// renderer and the autopilot all agree on where the ground is.
import { LAKES, TOWNS, STRIP } from './data.js';

function hash(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return hash(xi, yi) * (1 - u) * (1 - v) + hash(xi + 1, yi) * u * (1 - v)
       + hash(xi, yi + 1) * (1 - u) * v + hash(xi + 1, yi + 1) * u * v;
}

export function lakeAt(x, y) {
  for (const l of LAKES) {
    const d = Math.hypot(x - l.x, y - l.y);
    if (d < l.r) return { lake: l, edge: d / l.r };
  }
  return null;
}

// Terrain height in feet. Ridges ring the valley; lakes and the strip are flat.
export function groundAt(x, y) {
  const lake = lakeAt(x, y);
  if (lake) return 0;
  // flatten near towns and the home strip; lake shores slope up gently
  // instead of cliffing from water level to ridge height at the shoreline
  let flat = 1;
  for (const l of LAKES) {
    const d = Math.hypot(x - l.x, y - l.y);
    if (d < l.r * 2.1) flat = Math.min(flat, Math.max(0.04, (d - l.r) / (l.r * 1.1)));
  }
  for (const t of TOWNS) {
    const d = Math.hypot(x - t.x, y - t.y);
    if (d < 900) flat = Math.min(flat, Math.max(0.06, (d - 350) / 550));
  }
  const sd = Math.hypot(x - STRIP.x, y - STRIP.y);
  if (sd < 1600) flat = Math.min(flat, Math.max(0.03, (sd - 700) / 900));
  const ring = Math.max(0, (Math.hypot(x, y - 1200) - 5200) / 3800);
  let h = noise(x / 2600, y / 2600) * 900
        + noise(x / 900 + 40, y / 900) * 420
        + Math.pow(ring, 1.6) * 2400;
  // a named ridge spine running north-east, the fire's favourite road
  const spine = Math.exp(-Math.pow((y - 0.55 * x - 900) / 1300, 2)) * 650;
  return (h + spine) * flat;
}

export function surfaceAt(x, y) {
  if (lakeAt(x, y)) return 'lake';
  const h = groundAt(x, y);
  if (h > 1500) return 'rock';
  if (h > 950) return 'scrub';
  return 'pine';
}

// Fire model: a ring of burning cells around the sortie's fire point. Cells
// have intensity 0..1; water knocks them down, time and wind grow them back.
// The sortie is won when total intensity falls under the knockdown line.
export function makeFire(cx, cy, seed, drops = 3) {
  const cells = [];
  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const count = 34 + drops * 7, spread = 680 + drops * 55;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.6) * spread;
    cells.push({
      x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.78,
      heat: 0.55 + rnd() * 0.45, phase: rnd() * 9,
    });
  }
  return { cx, cy, cells, total: cells.reduce((n, c) => n + c.heat, 0) };
}

export function fireStep(fire, dt, wind) {
  let total = 0;
  for (const c of fire.cells) {
    if (c.heat > 0.02) c.heat = Math.min(1, c.heat + dt * 0.0011 * (1 + wind / 30));
    total += c.heat;
  }
  fire.total = total;
  return total;
}

// A water drop: kills heat inside the footprint, best at the centre.
// Returns accuracy 0..100 (share of the load that landed on burning cells).
export function dropWater(fire, x, y, power) {
  let hit = 0, possible = 0;
  for (const c of fire.cells) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < 840) {
      const bite = (1 - d / 840) * power;
      const before = c.heat;
      c.heat = Math.max(0, c.heat - bite);
      hit += before - c.heat;
      possible += bite;
    }
  }
  fire.total = fire.cells.reduce((n, c) => n + c.heat, 0);
  return possible > 0 ? Math.round(100 * hit / possible) : 0;
}

export function nearestLake(x, y) {
  let best = LAKES[0], bd = 1e18;
  for (const l of LAKES) {
    const d = Math.hypot(x - l.x, y - l.y) - l.r;
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}

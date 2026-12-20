// Chase-view renderer: a projected terrain mesh (ridges, pine forest, lakes,
// towns, the home strip), fire cells with flame and smoke, the objective
// ring, and the water-bomber herself in frame with spray and drop curtains.
import { LAKES, TOWNS, STRIP } from './data.js';
import { groundAt, lakeAt } from './world.js';
import { objective, distTo } from './sim.js';

const D2R = Math.PI / 180;
let particles = [];

export function project(f, W, H, x, y, z) {
  const fh = f.heading * D2R;
  const fx = Math.sin(fh), fy = Math.cos(fh);      // forward
  const rx = Math.cos(fh), ry = -Math.sin(fh);     // right
  const camX = f.x - fx * 950, camY = f.y - fy * 950, camZ = f.alt + 300;
  const dx = x - camX, dy = y - camY;
  const fwd = dx * fx + dy * fy;
  if (fwd < 60) return null;
  const side = dx * rx + dy * ry;
  const focal = H * 0.92;
  let sx = W / 2 + (side / fwd) * focal;
  let sy = H * 0.46 - ((z - camZ) / fwd) * focal + f.pitch * H * 0.05;
  // roll the world against the bank, the way a chase camera lags
  const roll = -f.bank * 0.42 * D2R;
  const ox = sx - W / 2, oy = sy - H * 0.52;
  sx = W / 2 + ox * Math.cos(roll) - oy * Math.sin(roll);
  sy = H * 0.52 + ox * Math.sin(roll) + oy * Math.cos(roll);
  return { x: sx, y: sy, d: fwd, s: focal / fwd };
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * k), g = Math.min(255, ((n >> 8) & 255) * k), b = Math.min(255, (n & 255) * k);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function cellColor(f, x, y, h) {
  if (lakeAt(x, y)) return '#1d8296';
  const fd = Math.hypot(x - f.fire.cx, y - f.fire.cy);
  if (fd < 1150 && f.fire.total > 1) return fd < 700 ? '#33231d' : '#4a3a2a';
  if (h > 1950) return '#dde7ee';
  if (h > 1450) return '#707684';
  if (h > 900) return '#5d6b4a';
  const n = Math.sin(x * 0.011 + y * 0.017) * 0.5 + 0.5;
  return n > 0.62 ? '#35684a' : n > 0.3 ? '#2c5a40' : '#254f39';
}

export function drawWorld(ctx, W, H, f, t) {
  // smoke-hazed sky, amber near the horizon where the valley is burning
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#274b5e'); sky.addColorStop(0.55, '#7d8b8a');
  sky.addColorStop(0.85, '#d9a05f'); sky.addColorStop(1, '#e8b06a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // low sun disc + drifting smoke bands
  ctx.fillStyle = 'rgba(255,214,150,0.9)';
  ctx.beginPath(); ctx.arc(W * 0.78, H * 0.30, 34, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(90,80,80,0.20)';
  for (let i = 0; i < 5; i++) {
    const y = H * (0.16 + i * 0.075) + Math.sin(t * 0.07 + i * 2.1) * 6;
    ctx.beginPath(); ctx.ellipse(W * (0.3 + i * 0.14), y, W * 0.34, 15 + i * 4, 0, 0, 7); ctx.fill();
  }

  const fh = f.heading * D2R;
  const fx = Math.sin(fh), fy = Math.cos(fh), rx = Math.cos(fh), ry = -Math.sin(fh);
  const camX = f.x - fx * 950, camY = f.y - fy * 950;

  // terrain mesh in camera space, far rows first
  const rows = [];
  for (let i = 0; i <= 36; i++) rows.push(240 * Math.pow(1.112, i));
  const COLS = 34;
  const grid = rows.map(d => {
    const row = [];
    for (let j = 0; j <= COLS; j++) {
      const lat = (j / COLS - 0.5) * 2.9 * d;
      const wx = camX + fx * d + rx * lat, wy = camY + fy * d + ry * lat;
      row.push({ wx, wy, h: groundAt(wx, wy), p: project(f, W, H, wx, wy, groundAt(wx, wy)) });
    }
    return row;
  });
  for (let i = rows.length - 2; i >= 0; i--) {
    for (let j = 0; j < COLS; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j];
      if (!a.p || !b.p || !c.p || !d.p) continue;
      const haze = Math.min(0.72, rows[i] / 15000);
      ctx.fillStyle = shade(cellColor(f, a.wx, a.wy, a.h), 1 - haze * 0.45);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y); ctx.lineTo(d.p.x, d.p.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.4; ctx.stroke();
      if (haze > 0.25) { ctx.fillStyle = `rgba(216,170,110,${haze * 0.35})`; ctx.fill(); }
    }
  }

  drawStrip(ctx, W, H, f);
  drawTowns(ctx, W, H, f);
  drawTrees(ctx, W, H, f, rows);
  drawFire(ctx, W, H, f, t);
  drawRing(ctx, W, H, f, t);
  drawParticles(ctx, W, H, f);
  drawPlane(ctx, W, H, f, t);
}

function poly(ctx, pts, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  pts.forEach((p, i) => {
    const x = Array.isArray(p) ? p[0] : p.x, y = Array.isArray(p) ? p[1] : p.y;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.closePath(); ctx.fill();
}

function drawStrip(ctx, W, H, f) {
  // Pinefall strip 09/27: asphalt, threshold bars, edge lights
  const corners = [[-1300, -95], [1300, -95], [1300, 95], [-1300, 95]]
    .map(([dx, dy]) => project(f, W, H, STRIP.x + dx, STRIP.y + dy, 6));
  if (corners.some(p => !p)) return;
  poly(ctx, corners, '#3c4148');
  for (let i = -5; i <= 5; i++) {
    const a = project(f, W, H, STRIP.x + i * 220 - 60, STRIP.y, 8);
    const b = project(f, W, H, STRIP.x + i * 220 + 60, STRIP.y, 8);
    if (!a || !b) continue;
    ctx.strokeStyle = '#e8e3d5'; ctx.lineWidth = Math.max(1, a.s * 14);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let i = -6; i <= 6; i++) for (const side of [-120, 120]) {
    const p = project(f, W, H, STRIP.x + i * 200, STRIP.y + side, 14);
    if (!p) continue;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, p.s * 16), 0, 7); ctx.fill();
  }
  const label = project(f, W, H, STRIP.x, STRIP.y, 60);
  if (label && label.d < 9000) {
    ctx.font = '700 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,18,22,0.55)';
    const w = ctx.measureText('PINEFALL STRIP 09/27').width + 16;
    ctx.fillRect(label.x - w / 2, label.y - 20, w, 24);
    ctx.fillStyle = '#ffe9b0'; ctx.fillText('PINEFALL STRIP 09/27', label.x, label.y - 3);
  }
}

function drawTowns(ctx, W, H, f) {
  for (const town of TOWNS) {
    if (distTo(f, town.x, town.y) > 11000) continue;
    for (let i = 0; i < 26; i++) {
      const hx = town.x + Math.sin(i * 37.7) * 520, hy = town.y + Math.cos(i * 53.3) * 420;
      const base = project(f, W, H, hx, hy, groundAt(hx, hy));
      const top = project(f, W, H, hx, hy, groundAt(hx, hy) + 55 + (i % 4) * 22);
      if (!base || !top) continue;
      const w = Math.max(2, base.s * 62);
      ctx.fillStyle = i % 3 ? '#cfc4ae' : '#b8a88e';
      ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
      ctx.fillStyle = '#8a4a34';
      ctx.beginPath();
      ctx.moveTo(base.x - w / 2 - 2, top.y); ctx.lineTo(base.x, top.y - w * 0.42);
      ctx.lineTo(base.x + w / 2 + 2, top.y); ctx.closePath(); ctx.fill();
      if (base.d < 5200) { ctx.fillStyle = '#ffd76a'; ctx.fillRect(base.x - 2, top.y + 5, 4, 5); }
    }
    const p = project(f, W, H, town.x, town.y, groundAt(town.x, town.y) + 260);
    if (p && p.d < 9500) {
      ctx.font = '700 14px system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,18,22,0.5)';
      const w = ctx.measureText(town.name.toUpperCase()).width + 14;
      ctx.fillRect(p.x - w / 2, p.y - 18, w, 22);
      ctx.fillStyle = '#fff3d6'; ctx.fillText(town.name.toUpperCase(), p.x, p.y - 2);
    }
  }
}

function drawTrees(ctx, W, H, f, rows) {
  const fh = f.heading * D2R;
  const fx = Math.sin(fh), fy = Math.cos(fh), rx = Math.cos(fh), ry = -Math.sin(fh);
  const camX = f.x - fx * 950, camY = f.y - fy * 950;
  let drawn = 0;
  for (let i = 2; i < 22 && drawn < 420; i++) {
    const d = rows[i];
    for (let j = 0; j < 26; j++) {
      const lat = ((j + ((i * 7919) % 10) / 10) / 26 - 0.5) * 2.7 * d;
      const wx = camX + fx * d + rx * lat, wy = camY + fy * d + ry * lat;
      const h = groundAt(wx, wy);
      if (h > 1250 || lakeAt(wx, wy)) continue;
      if (Math.hypot(wx - f.fire.cx, wy - f.fire.cy) < 950) continue;
      const hash = Math.sin(wx * 12.9898 + wy * 78.233) * 43758.5453;
      if (hash - Math.floor(hash) > 0.55) continue;
      const base = project(f, W, H, wx, wy, h);
      const top = project(f, W, H, wx, wy, h + 95);
      if (!base || !top) continue;
      const w = Math.max(1.5, base.s * 44);
      ctx.fillStyle = '#1e4630';
      ctx.beginPath();
      ctx.moveTo(base.x - w / 2, base.y); ctx.lineTo(base.x, top.y); ctx.lineTo(base.x + w / 2, base.y);
      ctx.closePath(); ctx.fill();
      drawn++;
    }
  }
}

function drawFire(ctx, W, H, f, t) {
  // glow under the front, then flame tongues per burning cell
  const centre = project(f, W, H, f.fire.cx, f.fire.cy, groundAt(f.fire.cx, f.fire.cy) + 130);
  if (centre && f.fire.total > 1) {
    const r = Math.max(30, centre.s * 1050);
    const glow = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, r);
    glow.addColorStop(0, 'rgba(255,110,30,0.42)'); glow.addColorStop(1, 'rgba(255,110,30,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(centre.x, centre.y, r, 0, 7); ctx.fill();
  }
  const cells = [...f.fire.cells].sort((a, b) => distTo(f, b.x, b.y) - distTo(f, a.x, a.y));
  for (const c of cells) {
    if (c.heat < 0.04) continue;
    const g = groundAt(c.x, c.y);
    const base = project(f, W, H, c.x, c.y, g);
    if (!base || base.d > 13000) continue;
    const flick = 0.75 + 0.45 * Math.sin(t * 9 + c.phase * 7);
    const fhgt = base.s * 260 * c.heat * flick;
    const fw = Math.max(2, base.s * 120 * c.heat);
    for (const [k, col] of [[1, '#e64d16'], [0.66, '#ff8a24'], [0.38, '#ffd23e']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(base.x - fw * k / 2, base.y);
      ctx.quadraticCurveTo(base.x - fw * k * 0.2, base.y - fhgt * k * 0.6, base.x + Math.sin(t * 6 + c.phase) * fw * 0.24, base.y - fhgt * k);
      ctx.quadraticCurveTo(base.x + fw * k * 0.3, base.y - fhgt * k * 0.55, base.x + fw * k / 2, base.y);
      ctx.closePath(); ctx.fill();
    }
    // smoke column leaning with the wind
    if (base.d < 9000) {
      ctx.fillStyle = 'rgba(62,58,60,0.30)';
      for (let sIdx = 1; sIdx <= 3; sIdx++) {
        const p = project(f, W, H, c.x + sIdx * 150, c.y + sIdx * 40, g + 320 * sIdx * c.heat);
        if (!p) continue;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, Math.max(4, p.s * 200 * sIdx * 0.6), Math.max(3, p.s * 110 * sIdx * 0.6), 0, 0, 7);
        ctx.fill();
      }
    }
  }
}

function drawRing(ctx, W, H, f, t) {
  const obj = objective(f);
  const z = obj.kind === 'land' ? 150 : groundAt(obj.x, obj.y) + obj.alt;
  const p = project(f, W, H, obj.x, obj.y, z);
  if (!p) return;
  const r = Math.max(20, Math.min(120, p.s * 520)) * (1 + Math.sin(t * 3.2) * 0.05);
  const col = obj.kind === 'scoop' ? '#37d5e8' : obj.kind === 'drop' ? '#ffb02f' : '#7ee787';
  ctx.strokeStyle = col; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.72, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.86, r * 0.6, 0, 0, 7); ctx.stroke();
  // beacon pillar so the ring reads at distance
  ctx.fillStyle = col + '55';
  ctx.fillRect(p.x - 3, p.y - r * 2.6, 6, r * 2.6);
  const dist = (distTo(f, obj.x, obj.y) / 1000).toFixed(1);
  ctx.font = '800 16px system-ui'; ctx.textAlign = 'center';
  const label = `${obj.label} · ${dist} KM`;
  const w = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(8,16,20,0.72)';
  ctx.fillRect(p.x - w / 2, p.y - r - 44, w, 28);
  ctx.fillStyle = col; ctx.fillText(label, p.x, p.y - r - 25);
}

export function spawnParticles(kind, f) {
  for (let i = 0; i < (kind === 'drop' ? 90 : 11); i++) {
    particles.push({
      kind, x: f.x + (Math.random() - 0.5) * 130, y: f.y + (Math.random() - 0.5) * 130,
      z: f.alt - 20 - Math.random() * 60, vz: kind === 'drop' ? -260 : 130,
      life: 1.6, r: kind === 'drop' ? 26 + Math.random() * 60 : 12 + Math.random() * 26,
    });
  }
  if (particles.length > 500) particles = particles.slice(-500);
}

function drawParticles(ctx, W, H, f) {
  for (const p of particles) {
    const s = project(f, W, H, p.x, p.y, p.z);
    if (!s) continue;
    ctx.fillStyle = p.kind === 'drop' ? 'rgba(140,220,245,0.5)' : 'rgba(230,248,255,0.34)';
    ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(2, s.s * p.r), 0, 7); ctx.fill();
  }
}
export function stepParticles(dt) {
  for (const p of particles) { p.z += p.vz * dt; p.life -= dt; }
  particles = particles.filter(p => p.life > 0);
}

// The bomber, rear three-quarter: high wing, twin nacelles with blurred
// props, boat hull belly tank, tail feathers, floats. Paint from the hangar.
export function drawPlane(ctx, W, H, f, t) {
  const cx = W / 2, cy = H * 0.65 - f.pitch * 26;
  const S = Math.min(W, H) / 860;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.bank * 0.62 * D2R);
  ctx.scale(S, S);
  const paint = f.paint || '#f2b234', trim = f.trim || '#b7332c';
  // shadow of the wing on smoke below
  ctx.fillStyle = 'rgba(20,26,28,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 118, 300, 30, 0, 0, 7); ctx.fill();
  // main wing
  poly(ctx, [[-330, -28], [-96, -52], [96, -52], [330, -28], [318, 2], [90, -16], [-90, -16], [-318, 2]], paint);
  poly(ctx, [[-330, -28], [-250, -36], [-244, -8], [-318, 2]], trim);
  poly(ctx, [[330, -28], [250, -36], [244, -8], [318, 2]], trim);
  // engine nacelles + prop blur
  for (const side of [-1, 1]) {
    ctx.fillStyle = shade(paint, 0.82);
    ctx.beginPath(); ctx.ellipse(side * 168, -30, 34, 27, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(30,34,38,0.35)';
    ctx.beginPath(); ctx.ellipse(side * 168, -44, 13, 74, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(240,240,230,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(side * 168, -44, 13, 74, 0, t * 3 % 6.28, t * 3 % 6.28 + 4.2); ctx.stroke();
    ctx.fillStyle = '#22282c';
    ctx.beginPath(); ctx.arc(side * 168, -44, 9, 0, 7); ctx.fill();
  }
  // fuselage + boat hull
  const body = ctx.createLinearGradient(0, -95, 0, 95);
  body.addColorStop(0, shade(paint, 1.12)); body.addColorStop(0.6, paint); body.addColorStop(1, shade(paint, 0.66));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(52, -104, 64, -40, 58, 26);
  ctx.bezierCurveTo(52, 82, 26, 112, 0, 116);
  ctx.bezierCurveTo(-26, 112, -52, 82, -58, 26);
  ctx.bezierCurveTo(-64, -40, -52, -104, 0, -118);
  ctx.fill();
  // cockpit glass + cheatline
  ctx.fillStyle = '#17303e';
  ctx.beginPath(); ctx.ellipse(0, -82, 34, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(150,220,240,0.75)';
  ctx.beginPath(); ctx.ellipse(-11, -88, 13, 9, -0.5, 0, 7); ctx.fill();
  ctx.fillStyle = trim; ctx.fillRect(-57, -18, 114, 13);
  // belly tank doors (open while dropping)
  ctx.fillStyle = shade(trim, 0.8);
  const open = f.dropping > 0 ? 26 : 4;
  poly(ctx, [[-34, 62], [-4, 62], [-4 - open, 96], [-30 - open, 92]], shade(trim, 0.8));
  poly(ctx, [[34, 62], [4, 62], [4 + open, 96], [30 + open, 92]], shade(trim, 0.8));
  // tailplane + fin
  poly(ctx, [[-128, 84], [0, 66], [128, 84], [116, 104], [0, 92], [-116, 104]], paint);
  poly(ctx, [[-8, 92], [0, 6], [16, 92]], trim);
  // wing floats on struts
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#3a4046'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(side * 210, -6); ctx.lineTo(side * 226, 58); ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.ellipse(side * 228, 70, 17, 34, 0, 0, 7); ctx.fill();
  }
  // nav lights
  ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff4444' : '#771111';
  ctx.beginPath(); ctx.arc(-326, -14, 7, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(t * 6) > 0 ? '#33ff77' : '#116622';
  ctx.beginPath(); ctx.arc(326, -14, 7, 0, 7); ctx.fill();
  ctx.restore();
  if (f.spray) spawnParticles('spray', f);
  if (f.dropping > 0.9) spawnParticles('drop', f);
}

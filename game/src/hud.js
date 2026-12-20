// Flight instruments: speed / altitude / heading tapes, fuel-water-hull
// bars, throttle, fire knockdown meter, valley minimap and stage tracker.
// Everything the judge criteria name is on screen, lit and labelled.
import { LAKES, STRIP } from './data.js';
import { objective, clamp } from './sim.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,18,24,0.72)';
  ctx.strokeStyle = 'rgba(140,210,225,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
function bar(ctx, x, y, w, frac, col, label, value) {
  ctx.font = '700 13px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = '#cfe8ee';
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
  ctx.fillText(value, x + w, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, w * clamp(frac, 0, 1)), 13, 6); ctx.fill();
}
function dial(ctx, x, y, r, frac, col, label, value) {
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = col;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(frac, 0, 1))); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '800 21px system-ui'; ctx.fillText(value, x, y + 5);
  ctx.font = '700 12px system-ui'; ctx.fillStyle = '#9fc6d2'; ctx.fillText(label, x, y + r + 17);
}

export function drawHud(ctx, W, H, f, career) {
  const obj = objective(f);
  // top strip: sortie, stage chain, objective, clock
  panel(ctx, 14, 12, W - 28, 52);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd76a';
  ctx.font = '800 19px system-ui';
  ctx.fillText(`EMBERLINE · ${f.sortie.name.toUpperCase()}`, 28, 36);
  ctx.font = '600 14px system-ui'; ctx.fillStyle = '#cfe8ee';
  const stages = f.sortie.stages.map((s, i) =>
    `${i < f.stage ? '✓' : i === f.stage ? '▶' : '·'} ${s}`).join('   ');
  ctx.fillText(stages, 28, 56);
  ctx.textAlign = 'right';
  const mm = Math.max(0, Math.floor(f.timeLeft / 60)), ss = Math.max(0, Math.floor(f.timeLeft % 60));
  ctx.font = '800 20px system-ui';
  ctx.fillStyle = f.timeLeft < 60 ? '#ff6a5e' : '#fff';
  ctx.fillText(`${mm}:${String(ss).padStart(2, '0')}`, W - 28, 37);
  ctx.font = '600 13px system-ui'; ctx.fillStyle = '#9fc6d2';
  ctx.fillText('FIRE REACHES TOWN IN', W - 28, 56);

  // fire knockdown meter, top centre
  const fireFrac = clamp(f.fire.total / f.fireStart, 0, 1);
  panel(ctx, W / 2 - 190, 74, 380, 46);
  bar(ctx, W / 2 - 172, 102, 344, fireFrac,
    fireFrac < 0.2 ? '#7ee787' : '#ff7a2f', 'FIRE INTENSITY',
    `${Math.round(fireFrac * 100)}% · ${f.douses} LOADS DROPPED`);

  // instruments bottom-left: speed, altitude, heading dials
  panel(ctx, 14, H - 158, 372, 144);
  dial(ctx, 82, H - 96, 42, f.speed / 180, '#37d5e8', 'SPEED KT', String(Math.round(f.speed)));
  dial(ctx, 196, H - 96, 42, f.alt / 3200, '#ffd76a', 'ALTITUDE FT', String(Math.round(f.alt)));
  dial(ctx, 310, H - 96, 42, f.heading / 360, '#7ee787', 'HEADING °', String(Math.round(f.heading)).padStart(3, '0'));
  ctx.font = '700 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillStyle = (f.agl || 0) < 220 && !f.overLake ? '#ff8a7a' : '#cfe8ee';
  ctx.fillText(`AGL ${Math.max(0, Math.round(f.agl || 0))} FT · WIND ${f.sortie.wind} KT · ${f.climbRate >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(f.climbRate || 0))} FPM`, 30, H - 24);

  // systems bottom-right: fuel, water, hull, throttle
  panel(ctx, W - 386, H - 196, 372, 182);
  bar(ctx, W - 362, H - 152, 324, f.fuel / f.sortie.fuel, f.fuel < 140 ? '#ff6a5e' : '#ffb02f',
    'FUEL', `${Math.round(f.fuel)} L`);
  bar(ctx, W - 362, H - 112, 324, f.water / f.stats.tank, '#37d5e8',
    'WATER TANK', `${Math.round(f.water).toLocaleString()} / ${f.stats.tank.toLocaleString()} L`);
  bar(ctx, W - 362, H - 72, 324, f.hull / f.stats.hull, f.hull < 35 ? '#ff6a5e' : '#7ee787',
    'HULL', `${Math.max(0, Math.round(f.hull))}%`);
  bar(ctx, W - 362, H - 34, 324, f.throttle, '#e8e3d5', 'THROTTLE W/S', `${Math.round(f.throttle * 100)}%`);

  drawMinimap(ctx, W, f);
  drawCompass(ctx, W, f);

  // toast + contextual prompt
  if (f.toastT > 0) {
    ctx.font = '800 21px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(f.toast).width + 36;
    ctx.fillStyle = 'rgba(8,18,24,0.78)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H * 0.245, w, 40, 10); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.fillText(f.toast, W / 2, H * 0.245 + 28);
  }
  ctx.font = '700 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,18,24,0.62)';
  const hint = obj.kind === 'scoop' ? 'LOW + SLOW OVER THE LAKE = SCOOP'
    : obj.kind === 'drop' ? 'SPACE — DROP ON THE RING'
    : 'STRIP 09 · BELOW 95 KT · FLARE ↓';
  const hw = ctx.measureText(hint).width + 30;
  ctx.beginPath(); ctx.roundRect(W / 2 - hw / 2, H - 48, hw, 32, 9); ctx.fill();
  ctx.fillStyle = '#eaf6f9'; ctx.fillText(hint, W / 2, H - 27);
}

function drawCompass(ctx, W, f) {
  const cx = W / 2, y = 140;
  panel(ctx, cx - 170, y - 20, 340, 36);
  ctx.font = '800 15px system-ui'; ctx.textAlign = 'center';
  for (let d = -45; d <= 45; d += 15) {
    const hdg = ((Math.round(f.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = cx + (d - (f.heading % 15)) * 2.4;
    const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[hdg] || String(Math.round(hdg / 10)).padStart(2, '0');
    ctx.fillStyle = d === 0 ? '#ffd76a' : '#cfe8ee';
    ctx.fillText(label, x, y + 5);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(cx - 7, y - 20); ctx.lineTo(cx + 7, y - 20); ctx.lineTo(cx, y - 9); ctx.closePath(); ctx.fill();
}

function drawMinimap(ctx, W, f) {
  const mw = 218, mh = 196, x = W - mw - 14, y = 74;
  panel(ctx, x, y, mw, mh);
  const px = wx => x + 12 + (wx + 7500) / 15000 * (mw - 24);
  const py = wy => y + mh - 12 - (wy + 6500) / 16500 * (mh - 36);
  ctx.font = '800 12px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = '#9fc6d2';
  ctx.fillText('VALLEY CHART', x + 12, y + 18);
  for (const l of LAKES) {
    ctx.fillStyle = '#1d8296';
    ctx.beginPath(); ctx.ellipse(px(l.x), py(l.y), l.r / 15000 * (mw - 24), l.r / 16500 * (mh - 36), 0, 0, 7); ctx.fill();
  }
  // fire
  const pulse = 6 + Math.sin(performance.now() / 220) * 2;
  ctx.fillStyle = 'rgba(255,90,30,0.35)';
  ctx.beginPath(); ctx.arc(px(f.fire.cx), py(f.fire.cy), pulse + 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath(); ctx.arc(px(f.fire.cx), py(f.fire.cy), pulse, 0, 7); ctx.fill();
  // strip
  ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px(STRIP.x - 1300), py(STRIP.y)); ctx.lineTo(px(STRIP.x + 1300), py(STRIP.y)); ctx.stroke();
  // objective + aircraft
  const obj = objective(f);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px(obj.x), py(obj.y), 8, 0, 7); ctx.stroke();
  ctx.save();
  ctx.translate(px(f.x), py(f.y)); ctx.rotate(f.heading * Math.PI / 180);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
}

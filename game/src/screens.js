// Hangar (sortie board + bombers + refits), debrief (flight recorder graph,
// pay, feats) and the career log with all 24 feats. Buttons are returned as
// hit-rects; main.js owns the state they mutate.
import { SORTIES, FRONTS, BOMBERS, REFITS, FEATS, COUNTS } from './data.js';
import { clamp } from './sim.js';

export const buttons = [];
function btn(ctx, x, y, w, h, label, action, hot = false, sub = '') {
  buttons.push({ x, y, w, h, action });
  ctx.fillStyle = hot ? '#ff7a2f' : 'rgba(20,42,54,0.92)';
  ctx.strokeStyle = hot ? '#ffd76a' : 'rgba(140,210,225,0.4)'; ctx.lineWidth = hot ? 2.5 : 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = hot ? '#fff8ec' : '#eaf6f9';
  ctx.font = `800 ${h > 44 ? 19 : 15}px system-ui`;
  ctx.fillText(label, x + w / 2, y + h / 2 + (sub ? -2 : 6));
  if (sub) { ctx.font = '600 12px system-ui'; ctx.fillStyle = hot ? '#ffe9b0' : '#9fc6d2'; ctx.fillText(sub, x + w / 2, y + h / 2 + 16); }
}
function bg(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#17303e'); g.addColorStop(0.62, '#274b5e'); g.addColorStop(1, '#4a3a2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // pine ridge silhouette along the bottom
  ctx.fillStyle = '#12262e';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x + 23, H - 54 - Math.abs(Math.sin(x * 0.017)) * 88), ctx.lineTo(x + 46, H - 30);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,122,47,0.75)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W, y = H - 40 - ((i * 97) % 90);
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
  }
}
function title(ctx, W, text, sub) {
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a';
  ctx.font = '900 54px system-ui'; ctx.fillText(text, W / 2, 66);
  ctx.font = '700 16px system-ui'; ctx.fillStyle = '#cfe8ee'; ctx.fillText(sub, W / 2, 94);
}

export function drawHangar(ctx, W, H, S) {
  buttons.length = 0;
  bg(ctx, W, H);
  title(ctx, W, 'EMBERLINE',
    `${COUNTS.sorties} SORTIES · ${COUNTS.stages} STAGES · ${COUNTS.fronts} FIRE FRONTS · ${COUNTS.bombers} BOMBERS · ${COUNTS.refits} REFITS · ${COUNTS.feats} FEATS · ${COUNTS.lakes} LAKES · ${COUNTS.towns} TOWNS`);
  ctx.font = '800 17px system-ui'; ctx.textAlign = 'right'; ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`CREDITS ${S.credits.toLocaleString()}`, W - 26, 52);
  ctx.font = '700 14px system-ui'; ctx.fillStyle = '#9fc6d2';
  ctx.fillText(`SORTIES FLOWN ${S.career.sorties}`, W - 26, 76);

  // left: the 12-sortie board grouped by front
  let y = 116;
  ctx.textAlign = 'left';
  for (let fr = 0; fr < 4; fr++) {
    ctx.font = '800 14px system-ui'; ctx.fillStyle = FRONTS[fr].color;
    ctx.fillText(FRONTS[fr].name, 26, y + 14); y += 22;
    for (let i = 0; i < 3; i++) {
      const idx = fr * 3 + i, s = SORTIES[idx];
      const done = S.career.done[idx], sel = S.sortieIdx === idx;
      btn(ctx, 26, y, 372, 34, `${done ? '✓ ' : ''}${idx + 1}. ${s.name}`, `sortie:${idx}`, sel);
      ctx.textAlign = 'right'; ctx.font = '700 13px system-ui'; ctx.fillStyle = '#ffe9b0';
      ctx.fillText(`${s.pay} cr`, 388, y + 22); ctx.textAlign = 'left';
      y += 40;
    }
    y += 6;
  }

  // centre: selected sortie brief + stages + launch
  const s = SORTIES[S.sortieIdx];
  ctx.fillStyle = 'rgba(8,18,24,0.78)'; ctx.strokeStyle = 'rgba(140,210,225,0.35)';
  ctx.beginPath(); ctx.roundRect(420, 116, 430, 352, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = FRONTS[s.front].color; ctx.font = '800 14px system-ui';
  ctx.fillText(FRONTS[s.front].name, 442, 146);
  ctx.fillStyle = '#fff'; ctx.font = '900 27px system-ui';
  wrap(ctx, s.name, 442, 180, 390, 32);
  ctx.font = '500 16px system-ui'; ctx.fillStyle = '#d7e9ee';
  wrap(ctx, s.brief, 442, 248, 386, 23);
  ctx.font = '700 15px system-ui'; ctx.fillStyle = '#ffd76a';
  s.stages.forEach((st, i) => ctx.fillText(`STAGE ${i + 1} — ${st}`, 442, 332 + i * 26));
  ctx.font = '600 14px system-ui'; ctx.fillStyle = '#9fc6d2';
  ctx.fillText(`Wind ${s.wind} kt · Fuel ${s.fuel} L · Pay ${s.pay} cr + accuracy bonus`, 442, 424);
  btn(ctx, 442, 484, 386, 62, '▶  LAUNCH SORTIE', 'launch', true, 'ENTER · arrows steer · W/S throttle · SPACE drop');
  btn(ctx, 442, 558, 186, 44, 'CAREER LOG', 'log');
  btn(ctx, 642, 558, 186, 44, S.muted ? 'SOUND OFF' : 'SOUND ON', 'mute');

  // right: bombers + refit wall
  ctx.textAlign = 'left';
  ctx.font = '800 14px system-ui'; ctx.fillStyle = '#ffd76a';
  ctx.fillText('FLIGHT LINE — 3 BOMBERS', 874, 130);
  BOMBERS.forEach((b, i) => {
    const owned = S.ownedBombers[i], sel = S.bomberIdx === i;
    btn(ctx, 874, 140 + i * 66, 380, 58,
      `${b.name}${owned ? '' : ` · ${b.price} cr`}`, `bomber:${i}`, sel,
      `tank ${b.tank.toLocaleString()} L · cruise ${b.cruise} kt · hull ${b.hull}`);
    ctx.fillStyle = b.paint; ctx.fillRect(882, 148 + i * 66, 9, 42);
    ctx.fillStyle = b.trim; ctx.fillRect(882, 176 + i * 66, 9, 14);
  });
  ctx.textAlign = 'left';
  ctx.font = '800 14px system-ui'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(`REFITS — ${S.refits.filter(Boolean).length}/16 FITTED`, 874, 362);
  REFITS.forEach((r, i) => {
    const col = i % 2, row = (i / 2) | 0;
    const owned = S.refits[i];
    btn(ctx, 874 + col * 194, 372 + row * 40, 186, 34,
      `${owned ? '✓ ' : ''}${r.name}`, `refit:${i}`, owned,
      owned ? r.sys : `${r.sys} · ${r.price} cr`);
  });
  ctx.font = '600 13px system-ui'; ctx.fillStyle = '#9fc6d2'; ctx.textAlign = 'center';
  ctx.fillText('Scoop low + slow over a lake · drop on the ring · land slow on Pinefall 09', W / 2, H - 18);
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += w + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

const OUTCOMES = {
  won: ['VALLEY HELD', 'Fire knocked down and the bomber is home. The towns sleep tonight.'],
  'landed-early': ['CAME HOME EARLY', 'You landed with the fire still burning. It will be bigger tomorrow.'],
  ditched: ['DITCHED ON THE LAKE', 'The hull floats. The fire, unfortunately, also survives.'],
  crashed: ['CRASHED', 'The ridge always collects. Walk out, refit, fly again.'],
  burned: ['BURNED OUT', 'Heat ate the airframe. Stay out of the column, drop from higher.'],
  'too-late': ['TOO LATE', 'The fire reached the town road. The valley needed you faster.'],
};

export function drawDebrief(ctx, W, H, S) {
  buttons.length = 0;
  bg(ctx, W, H);
  const f = S.flight, [head, sub] = OUTCOMES[f.outcome] || OUTCOMES.crashed;
  title(ctx, W, head, sub);
  ctx.fillStyle = 'rgba(8,18,24,0.8)'; ctx.strokeStyle = 'rgba(140,210,225,0.35)';
  ctx.beginPath(); ctx.roundRect(120, 130, 640, 420, 12); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'left'; ctx.font = '800 16px system-ui'; ctx.fillStyle = '#ffd76a';
  ctx.fillText('FLIGHT RECORDER — ALTITUDE (GOLD) · SPEED (CYAN)', 146, 164);
  // recorder graph
  const gx = 146, gy = 186, gw = 588, gh = 210;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(gx, gy + gh * i / 4); ctx.lineTo(gx + gw, gy + gh * i / 4); ctx.stroke(); }
  const rec = f.recorder;
  if (rec.length > 1) {
    for (const [key, max, col] of [['alt', 3200, '#ffd76a'], ['spd', 180, '#37d5e8']]) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
      rec.forEach((r, i) => {
        const x = gx + gw * i / (rec.length - 1), y = gy + gh - clamp(r[key] / max, 0, 1) * gh;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
    }
  }
  ctx.font = '600 15px system-ui'; ctx.fillStyle = '#d7e9ee';
  const lines = [
    `Sortie: ${f.sortie.name} · ${Math.round(f.t)} s airborne`,
    `Scoops ${f.scoops} · Loads dropped ${f.douses} · Mean accuracy ${f.douses ? Math.round(f.accSum / f.douses) : 0}% · Best ${f.bestAcc}%`,
    `Fire ${Math.round(100 * f.fire.total / f.fireStart)}% of start · Hull ${Math.max(0, Math.round(f.hull))}% · Fuel left ${Math.round(f.fuel)} L`,
    `Pay: ${S.lastPay} credits · Balance ${S.credits.toLocaleString()}`,
  ];
  lines.forEach((l, i) => ctx.fillText(l, 146, 438 + i * 28));

  ctx.fillStyle = 'rgba(8,18,24,0.8)';
  ctx.beginPath(); ctx.roundRect(792, 130, 368, 420, 12); ctx.fill(); ctx.stroke();
  ctx.font = '800 16px system-ui'; ctx.fillStyle = '#ffd76a';
  ctx.fillText('FEATS UNLOCKED', 818, 164);
  ctx.font = '600 15px system-ui'; ctx.fillStyle = '#eaf6f9';
  if (S.newFeats.length) S.newFeats.forEach((n, i) => ctx.fillText(`★ ${n}`, 818, 198 + i * 27));
  else ctx.fillText('None this sortie — the log keeps score.', 818, 198);
  ctx.font = '800 16px system-ui'; ctx.fillStyle = '#ffd76a';
  ctx.fillText('CAREER', 818, 372);
  ctx.font = '600 15px system-ui'; ctx.fillStyle = '#d7e9ee';
  ctx.fillText(`Sorties ${S.career.sorties} · Wins ${S.career.wins} · Scoops ${S.career.scoops}`, 818, 402);
  ctx.fillText(`Loads on fire ${S.career.douses} · Landings ${S.career.landings}`, 818, 430);
  ctx.fillText(`Feats ${S.career.feats.filter(Boolean).length}/24`, 818, 458);

  btn(ctx, 320, 584, 300, 58, '↻  FLY IT AGAIN', 'again', true);
  btn(ctx, 660, 584, 300, 58, 'HANGAR', 'hangar');
}

export function drawLog(ctx, W, H, S) {
  buttons.length = 0;
  bg(ctx, W, H);
  title(ctx, W, 'CAREER LOG', `${S.career.feats.filter(Boolean).length}/24 FEATS · ${S.career.sorties} SORTIES · ${S.career.wins} VALLEYS HELD`);
  // feats grid 4 x 6
  FEATS.forEach(([name, desc], i) => {
    const col = i % 4, row = (i / 4) | 0;
    const x = 40 + col * 306, y = 124 + row * 62, got = S.career.feats[i];
    ctx.fillStyle = got ? 'rgba(255,122,47,0.22)' : 'rgba(8,18,24,0.72)';
    ctx.strokeStyle = got ? '#ffb02f' : 'rgba(140,210,225,0.3)';
    ctx.beginPath(); ctx.roundRect(x, y, 292, 54, 9); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '800 15px system-ui'; ctx.fillStyle = got ? '#ffd76a' : '#8fb4c0';
    ctx.fillText(`${got ? '★' : '☆'} ${name}`, x + 14, y + 23);
    ctx.font = '500 12.5px system-ui'; ctx.fillStyle = '#cfe8ee';
    ctx.fillText(desc, x + 14, y + 42);
  });
  ctx.font = '800 15px system-ui'; ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'left';
  ctx.fillText('RECENT SORTIES', 40, 528);
  ctx.font = '500 14px system-ui'; ctx.fillStyle = '#d7e9ee';
  S.career.log.slice(-5).reverse().forEach((l, i) => ctx.fillText(l, 40, 554 + i * 24));
  btn(ctx, W / 2 - 150, H - 74, 300, 52, 'BACK TO HANGAR', 'hangar', true);
}

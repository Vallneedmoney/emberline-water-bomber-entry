// EMBERLINE boot + state machine: hangar -> flight -> debrief -> log.
// Career, credits, bombers and refits persist in localStorage. Shot modes
// (?shot=cover|scoop|hangar|debrief) freeze real game states for the entry
// screenshots; ?auto=win|crash flies the autopilot through the real sim.
import { SORTIES, BOMBERS, REFITS, FEATS, LAKES } from './data.js';
import { makeFire, groundAt } from './world.js';
import { newFlight, step, autopilot, statsFor } from './sim.js';
import { drawWorld, stepParticles } from './render.js';
import { drawHud } from './hud.js';
import { drawHangar, drawDebrief, drawLog, buttons } from './screens.js';
import { initInput, readControls } from './input.js';
import { initAudio, engineSound, sfx, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
canvas.width = W; canvas.height = H;
const params = new URLSearchParams(location.search);
const shot = params.get('shot'), auto = params.get('auto');

const freshCareer = () => ({
  sorties: 0, wins: 0, scoops: 0, douses: 0, landings: 0, bestDouses: 0,
  bestHull: 0, bestAcc: 0, accSum: 0, fumes: 0, refits: 0, bombers: 1,
  fronts: [0, 0, 0, 0], done: Array(12).fill(false),
  feats: Array(24).fill(false), log: [],
});
const S = {
  screen: 'hangar', sortieIdx: 0, bomberIdx: 0, credits: 600,
  ownedBombers: [true, false, false], refits: Array(16).fill(false),
  career: freshCareer(), flight: null, lastPay: 0, newFeats: [],
  muted: false, paused: false, settled: false,
};
try {
  const save = JSON.parse(localStorage.getItem('emberline-save') || 'null');
  if (save && !shot && !auto) Object.assign(S, save, { screen: 'hangar', flight: null });
} catch { /* fresh career */ }
function save() {
  try {
    localStorage.setItem('emberline-save', JSON.stringify({
      sortieIdx: S.sortieIdx, bomberIdx: S.bomberIdx, credits: S.credits,
      ownedBombers: S.ownedBombers, refits: S.refits, career: S.career, muted: S.muted,
    }));
  } catch { /* private mode */ }
}

function launch(idx = S.sortieIdx) {
  const sortie = SORTIES[idx];
  const stats = statsFor(BOMBERS[S.bomberIdx], S.refits, REFITS);
  S.flight = newFlight(sortie, stats, makeFire(sortie.fire[0], sortie.fire[1], idx + 1, sortie.drops));
  S.flight.paint = BOMBERS[S.bomberIdx].paint;
  S.flight.trim = BOMBERS[S.bomberIdx].trim;
  S.screen = 'flight'; S.settled = false; S.paused = false;
  initAudio();
}

function settle() {
  const f = S.flight, c = S.career;
  S.settled = true;
  c.sorties++; c.scoops += f.scoops; c.douses += f.douses;
  c.accSum += f.accSum; c.bestAcc = Math.max(c.bestAcc, f.bestAcc);
  c.bestDouses = Math.max(c.bestDouses, f.douses);
  const won = f.outcome === 'won';
  if (won || f.outcome === 'landed-early') {
    c.landings++;
    c.bestHull = Math.max(c.bestHull, Math.round(f.hull));
    if (f.fuel < 60) c.fumes++;
  }
  let pay = 0;
  if (won) {
    c.wins++; c.done[S.sortieIdx] = true;
    pay = f.sortie.pay + Math.round((f.douses ? f.accSum / f.douses : 0) * 2.2)
      + Math.round(Math.max(0, f.hull) * 1.5);
  } else if (f.stage >= 2) pay = Math.round(f.sortie.pay * 0.35);
  S.lastPay = pay; S.credits += pay;
  c.fronts = [0, 1, 2, 3].map(fr => SORTIES.filter((s, i) => s.front === fr && c.done[i]).length);
  c.refits = S.refits.filter(Boolean).length;
  c.bombers = S.ownedBombers.filter(Boolean).length;
  S.newFeats = [];
  FEATS.forEach(([name, , test], i) => {
    if (!c.feats[i] && test(c)) { c.feats[i] = true; S.newFeats.push(name); }
  });
  c.log.push(`${f.sortie.name} — ${f.outcome} · ${f.douses} loads · hull ${Math.max(0, Math.round(f.hull))}% · +${pay} cr`);
  if (c.log.length > 40) c.log.shift();
  save();
}

function act(action) {
  initAudio();
  const [kind, arg] = action.split(':');
  if (kind === 'sortie') S.sortieIdx = +arg;
  else if (kind === 'bomber') {
    const i = +arg;
    if (S.ownedBombers[i]) S.bomberIdx = i;
    else if (S.credits >= BOMBERS[i].price) {
      S.credits -= BOMBERS[i].price; S.ownedBombers[i] = true; S.bomberIdx = i; sfx('buy');
    }
  } else if (kind === 'refit') {
    const i = +arg;
    if (!S.refits[i] && S.credits >= REFITS[i].price) {
      S.credits -= REFITS[i].price; S.refits[i] = true; sfx('buy');
    }
  } else if (action === 'launch' || action === 'again') { launch(); return; }
  else if (action === 'hangar') S.screen = 'hangar';
  else if (action === 'log') S.screen = 'log';
  else if (action === 'mute') { S.muted = !S.muted; setMuted(S.muted); }
  save();
}

canvas.addEventListener('pointerdown', e => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
  const hit = [...buttons].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit && S.screen !== 'flight') act(hit.action);
});
initInput(canvas, code => {
  if (code === 'Enter') {
    if (S.screen === 'hangar' || S.screen === 'debrief') launch();
  } else if (code === 'Escape' && S.screen !== 'flight') S.screen = 'hangar';
  else if (code === 'KeyL' && S.screen === 'hangar') S.screen = 'log';
  else if (code === 'KeyM') act('mute');
  else if (code === 'KeyP' && S.screen === 'flight') S.paused = !S.paused;
  else if (code === 'KeyR' && S.screen === 'flight') launch();
  else if (code === 'KeyH' && S.screen === 'debrief') S.screen = 'hangar';
});

// --- screenshot / autopilot presets (real states, frozen or fast-flown) ---
function presetFlight(idx, place) {
  S.sortieIdx = idx; launch(idx);
  Object.assign(S.flight, place);
  S.flight.agl = S.flight.alt - groundAt(S.flight.x, S.flight.y);
  return S.flight;
}
if (shot === 'cover') {
  // inbound on the North Fen front, full tank, ring over the hottest cells
  const f = presetFlight(7, { heading: 38, speed: 116, throttle: 0.78, bank: -9, pitch: 0.08, stage: 1, hull: 93 });
  const dir = { x: Math.sin(38 * Math.PI / 180), y: Math.cos(38 * Math.PI / 180) };
  f.x = f.fire.cx - dir.x * 2300 + dir.y * 520; f.y = f.fire.cy - dir.y * 2300 - dir.x * 520;
  f.alt = groundAt(f.x, f.y) + 640;
  f.agl = 640;
  for (const c of f.fire.cells) c.heat *= 0.58;
  f.fire.total = f.fire.cells.reduce((n, c) => n + c.heat, 0);
  f.water = f.stats.tank; f.fuel = 512; f.douses = 2; f.scoops = 2;
  f.toast = 'ON TARGET · 87% ON THE FIRE'; f.toastT = 99;
} else if (shot === 'scoop') {
  const lake = LAKES[0];
  const f = presetFlight(0, { heading: 96, speed: 97, throttle: 0.55, bank: 4, pitch: -0.04, stage: 0, hull: 100 });
  f.x = lake.x - 520; f.y = lake.y + 180; f.alt = 96; f.agl = 96;
  f.water = Math.round(f.stats.tank * 0.62); f.spray = 1; f.fuel = 838;
  f.toast = 'SCOOPING · TANK 62%'; f.toastT = 99;
} else if (shot === 'hangar') {
  S.credits = 2450; S.sortieIdx = 4;
  S.career.done = [true, true, true, true, false, false, false, false, false, false, false, false];
  S.career.sorties = 9; S.refits = S.refits.map((_, i) => [0, 4, 8, 12].includes(i));
  S.screen = 'hangar';
} else if (shot === 'debrief') {
  S.credits = 1180; launch(0);
  let guard = 0;
  while (!S.flight.outcome && guard++ < 60 * 700) step(S.flight, autopilot(S.flight, 'win'), 1 / 60);
  settle(); S.screen = 'debrief';
} else if (auto) {
  launch(0);
}

let last = performance.now(), simT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  simT += dt;
  const f = S.flight;
  if (shot) stepParticles(dt);
  if (S.screen === 'flight' && f && !shot) {
    if (!S.paused) {
      const steps = auto ? 30 : 1; // autopilot demo runs fast-forward
      for (let i = 0; i < steps; i++) {
        step(f, auto ? autopilot(f, auto) : readControls(), dt / steps * (auto ? 2 : 1));
        for (const ev of f.events.splice(0)) sfx(ev);
      }
      stepParticles(dt);
      if (f.outcome && !S.settled) {
        settle();
        setTimeout(() => { if (S.screen === 'flight') S.screen = 'debrief'; }, auto ? 400 : 2100);
      }
    }
    engineSound(f.throttle, !f.outcome);
  }
  // camera shake from heat / spray / hard flying
  ctx.save();
  if (f && S.screen === 'flight' && f.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 7 * f.shake, (Math.random() - 0.5) * 7 * f.shake);
  }
  if (S.screen === 'hangar') drawHangar(ctx, W, H, S);
  else if (S.screen === 'log') drawLog(ctx, W, H, S);
  else if (S.screen === 'debrief') drawDebrief(ctx, W, H, S);
  else if (f) {
    drawWorld(ctx, W, H, f, simT);
    drawHud(ctx, W, H, f, S.career);
    if (S.paused) {
      ctx.fillStyle = 'rgba(8,18,24,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff'; ctx.font = '900 44px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P TO RESUME', W / 2, H / 2);
    }
  }
  ctx.restore();
  // machine-readable state for autopilot verification
  const status = document.getElementById('status');
  if (status && f) {
    status.textContent = JSON.stringify({
      screen: S.screen, outcome: f.outcome, stage: f.stage,
      scoops: f.scoops, douses: f.douses, hull: Math.round(f.hull),
      fuel: Math.round(f.fuel), t: Math.round(f.t),
    });
  }
  window.__ember = S;
}
requestAnimationFrame(frame);

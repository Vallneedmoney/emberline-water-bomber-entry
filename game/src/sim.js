// Flight model + sortie rules. One step() advances the aircraft, the fire,
// the fuel and the objective chain. The autopilot flies the same controls a
// human does, so ?auto=win / ?auto=crash verify the real win and loss paths.
import { STRIP } from './data.js';
import { groundAt, lakeAt, fireStep, dropWater, nearestLake } from './world.js';

export function statsFor(bomber, refitsOwned, REFITS) {
  const s = { tank: bomber.tank, cruise: bomber.cruise, climb: bomber.climb,
    hull: bomber.hull, scoop: bomber.scoop, drop: 1, burn: 1, heat: 1, gust: 1 };
  REFITS.forEach((r, i) => {
    if (!refitsOwned[i]) return;
    for (const [k, v] of Object.entries(r.fx)) {
      if (k === 'tank' || k === 'cruise' || k === 'climb' || k === 'hull') s[k] += v;
      else s[k] *= (1 + v);
    }
  });
  return s;
}

export function newFlight(sortie, stats, fire) {
  return {
    x: STRIP.x - 2600, y: STRIP.y, alt: 950, heading: 90, speed: 105,
    throttle: 0.72, bank: 0, pitch: 0, fuel: sortie.fuel, water: 0,
    hull: stats.hull, stage: 0, t: 0, timeLeft: sortie.time,
    scoops: 0, douses: 0, accSum: 0, bestAcc: 0, outcome: null,
    recorder: [], recT: 0, toast: '', toastT: 0, spray: 0, dropping: 0,
    fireStart: fire.total, knockdown: fire.total * 0.13,
    events: [], stats, sortie, fire, shake: 0,
  };
}

const D2R = Math.PI / 180;
export function angDiff(a, b) { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }
export function bearingTo(f, x, y) { return (Math.atan2(x - f.x, y - f.y) / D2R + 360) % 360; }
export function distTo(f, x, y) { return Math.hypot(x - f.x, y - f.y); }

// Where the guidance ring points right now.
export function objective(f) {
  const s = f.sortie;
  if (f.stage === 0 || (f.stage === 1 && f.water < f.stats.tank * 0.85)) {
    const lake = nearestLake(f.x, f.y);
    return { kind: 'scoop', x: lake.x, y: lake.y, alt: 110, label: `SCOOP · ${lake.name}` };
  }
  if (f.stage === 1) {
    // ring sits over the hottest remaining cells, not the dead centre
    let hx = 0, hy = 0, hw = 0;
    for (const c of f.fire.cells) if (c.heat > 0.25) { hx += c.x * c.heat; hy += c.y * c.heat; hw += c.heat; }
    if (hw > 0) { hx /= hw; hy /= hw; } else { hx = f.fire.cx; hy = f.fire.cy; }
    return { kind: 'drop', x: hx, y: hy, alt: 880, label: 'DROP ON THE FIRE' };
  }
  return { kind: 'land', x: STRIP.x, y: STRIP.y, alt: 120, label: 'LAND · PINEFALL 09' };
}

export function step(f, ctl, dt) {
  if (f.outcome) return;
  const st = f.stats, s = f.sortie;
  f.t += dt; f.timeLeft -= dt;
  f.toastT = Math.max(0, f.toastT - dt);
  f.dropping = Math.max(0, f.dropping - dt);
  f.shake = Math.max(0, f.shake - dt * 2.2);

  // throttle / pitch / bank from controls (keyboard, mouse or autopilot)
  f.throttle = clamp(f.throttle + ctl.throttle * dt * 0.55, 0, 1);
  if (f.fuel <= 0) f.throttle = 0;
  const targetBank = ctl.roll * 46;
  f.bank += (targetBank - f.bank) * Math.min(1, dt * 3.2);
  f.pitch += (ctl.pitch - f.pitch) * Math.min(1, dt * 3.0);

  // wind + gusts shove the airframe; the gust damper refit calms it
  const gust = Math.sin(f.t * 1.7 + f.x * 0.001) * s.wind * 0.35 * st.gust;
  f.heading = (f.heading + (f.bank * 0.62 + gust * 0.12) * dt * (105 / Math.max(55, f.speed)) + 360) % 360;

  // speed: throttle sets it, climbing bleeds it, diving feeds it
  const want = 48 + f.throttle * (st.cruise * 1.28 - 48) - f.pitch * 13;
  f.speed += (want - f.speed) * Math.min(1, dt * 0.55);
  f.speed = clamp(f.speed, 38, 185);

  // vertical: pitch climbs if the wing has speed; stall mushes below 62 kt
  const lift = clamp((f.speed - 58) / 42, 0, 1);
  let climb = f.pitch * st.climb * 62 * lift - (1 - lift) * 260 - (f.water / st.tank) * 55;
  if (f.throttle < 0.12) climb -= 120;
  f.alt += climb * dt / 3.4; // feet, arcade-scaled
  f.climbRate = climb;

  const v = f.speed * 1.18; // world units per second
  f.x += Math.sin(f.heading * D2R) * v * dt + s.wind * 0.55 * dt;
  f.y += Math.cos(f.heading * D2R) * v * dt;
  f.x = clamp(f.x, -9500, 9500); f.y = clamp(f.y, -8500, 10500);

  f.fuel = Math.max(0, f.fuel - (0.35 + f.throttle * 2.1) * st.burn * dt);

  const ground = groundAt(f.x, f.y);
  const lake = lakeAt(f.x, f.y);
  const agl = f.alt - ground;
  f.agl = agl; f.ground = ground; f.overLake = !!lake;

  // scooping: low and slow over a lake fills the tank, fast tears the probes
  f.spray = 0;
  if (lake && agl < 150 && f.speed > 62) {
    if (f.speed > 138) {
      f.hull -= dt * 7; f.shake = 1;
      say(f, 'TOO FAST — SCOOP PROBES TEARING');
    } else if (f.water < st.tank) {
      f.water = Math.min(st.tank, f.water + st.tank * 0.16 * st.scoop * dt);
      f.spray = 1;
      if (f.water >= st.tank && !f._scoopCounted) {
        f._scoopCounted = true; f.scoops++;
        say(f, `TANK FULL · ${st.tank.toLocaleString()} L`);
        f.events.push('scoop');
        if (f.stage === 0) f.stage = 1;
      }
    }
  }
  if (f.water < st.tank * 0.5) f._scoopCounted = false;

  // heat + smoke over the fire
  const fd = distTo(f, f.fire.cx, f.fire.cy);
  if (fd < 920 && agl < 760) {
    const bite = s.heat * st.heat * (1 - fd / 920) * (1 - agl / 840) * 2.1;
    f.hull -= bite * dt;
    if (bite > 0.55) { f.shake = Math.max(f.shake, 0.55); say(f, 'HEAT — CLIMB OUT OF THE COLUMN'); }
  }

  fireStep(f.fire, dt, s.wind);

  // spot-fire outbreaks: embers jump downwind and ignite a fresh cell,
  // so a knocked-down front can flare again if you dawdle on the lake
  f.spotT = (f.spotT || 0) + dt;
  if (f.stage === 1 && f.spotT > 46 && f.fire.total > f.knockdown) {
    f.spotT = 0;
    const a = Math.random() * Math.PI * 2;
    f.fire.cells.push({
      x: f.fire.cx + Math.cos(a) * 900 + s.wind * 22,
      y: f.fire.cy + Math.sin(a) * 700,
      heat: 0.85, phase: Math.random() * 9,
    });
    say(f, 'SPOT FIRE — EMBERS JUMPED THE LINE');
    f.events.push('spot');
  }

  // thermal column over the fire: free lift, paid for in heat damage
  if (fd < 700 && agl < 900) f.alt += dt * 46 * (1 - fd / 700);

  // drop control
  if (ctl.drop && f.water > st.tank * 0.25 && f.dropping <= 0) {
    const lead = 0.55; // water carries forward of the release point
    const lx = f.x + Math.sin(f.heading * D2R) * f.speed * lead;
    const ly = f.y + Math.cos(f.heading * D2R) * f.speed * lead;
    const power = (1.5 + (f.water / st.tank) * 1.35) * st.drop;
    const acc = dropWater(f.fire, lx, ly, power);
    f.douses++; f.accSum += acc; f.bestAcc = Math.max(f.bestAcc, acc);
    f.water = 0; f.dropping = 1.4; f.events.push('drop');
    say(f, acc >= 55 ? `ON TARGET · ${acc}% ON THE FIRE` : acc > 0 ? `PARTIAL · ${acc}% ON THE FIRE` : 'MISSED THE FIRE');
    if (f.stage === 1 && f.fire.total <= f.knockdown) {
      f.stage = 2;
      say(f, 'FIRE KNOCKED DOWN — BRING HER HOME');
      f.events.push('knockdown');
    }
  }

  // ground contact: landing, ditching or crashing
  if (agl <= 14) {
    const onStrip = distTo(f, STRIP.x, STRIP.y) < 1500;
    const aligned = Math.abs(angDiff(f.heading, 90)) < 38 || Math.abs(angDiff(f.heading, 270)) < 38;
    if (onStrip && aligned && f.speed < 96 && climb > -420) {
      if (f.speed > 84 || climb < -260) { f.hull -= 16; say(f, 'HARD ARRIVAL — GEAR BENT'); }
      f.outcome = f.stage >= 2 ? 'won' : 'landed-early';
      f.events.push('land');
    } else if (lake && f.speed < 92 && climb > -320) {
      f.outcome = 'ditched'; f.events.push('land');
    } else {
      f.outcome = 'crashed'; f.hull = Math.min(f.hull, 12); f.events.push('crash');
    }
    f.alt = ground + 10;
  }
  if (f.hull <= 0 && !f.outcome) { f.outcome = 'burned'; f.events.push('crash'); }
  if (f.timeLeft <= 0 && !f.outcome) { f.outcome = 'too-late'; }

  f.recT += dt;
  if (f.recT > 0.5) {
    f.recT = 0;
    f.recorder.push({ t: Math.round(f.t), alt: Math.round(f.alt), spd: Math.round(f.speed), fuel: Math.round(f.fuel) });
    if (f.recorder.length > 240) f.recorder.shift();
  }
}

function say(f, msg) { f.toast = msg; f.toastT = 2.6; }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// --- Autopilot: flies the objective chain with the human control set. ---
export function autopilot(f, mode) {
  const ctl = { throttle: 0, pitch: 0, roll: 0, drop: false };
  if (mode === 'crash') {
    ctl.throttle = 1; ctl.pitch = -1; ctl.roll = 0.25;
    return ctl;
  }
  const obj = objective(f);
  let tx = obj.x, ty = obj.y, tAlt = obj.alt + groundAt(obj.x, obj.y), tSpd = 112;
  if (obj.kind === 'scoop') {
    // approach the lake centre low; climb away once full (stage flips)
    tSpd = 96; tAlt = 95;
    if (distTo(f, tx, ty) < 500) { tx = f.x + Math.sin(f.heading * D2R) * 2000; ty = f.y + Math.cos(f.heading * D2R) * 2000; }
  } else if (obj.kind === 'drop') {
    tSpd = 108; tAlt = groundAt(tx, ty) + 560;
    if (distTo(f, tx, ty) < 300 && f.water > f.stats.tank * 0.9) ctl.drop = true;
  } else {
    // land: fly a circuit to the west gate first, then run in eastbound,
    // slow and low; an overshoot east of the strip sends you round again
    const gate = { x: STRIP.x - 2600, y: STRIP.y };
    if (f.x > STRIP.x + 900) f._final = false;
    if (distTo(f, gate.x, gate.y) < 560) f._final = true;
    const aligned = f.x < STRIP.x - 700 && Math.abs(f.y - STRIP.y) < 700
      && Math.abs(angDiff(f.heading, 90)) < 60;
    if (!f._final && !aligned) { tx = gate.x; ty = gate.y; tAlt = 560; tSpd = 104; }
    else { f._final = true; tx = STRIP.x + 600; ty = STRIP.y; tAlt = clamp(distTo(f, STRIP.x, STRIP.y) * 0.17, 24, 560); tSpd = 74; }
  }
  const want = bearingTo(f, tx, ty);
  const err = angDiff(want, f.heading);
  ctl.roll = clamp(err / 42, -1, 1);
  // terrain clearance on the way
  let terrain = 0;
  for (const d of [500, 1000, 1600, 2300]) {
    terrain = Math.max(terrain, groundAt(f.x + Math.sin(f.heading * D2R) * d, f.y + Math.cos(f.heading * D2R) * d));
    terrain = Math.max(terrain, groundAt(f.x + (tx - f.x) * d / 3000, f.y + (ty - f.y) * d / 3000));
  }
  const cruiseFloor = distTo(f, tx, ty) < 2600 ? 0 : 1280;
  const safeAlt = Math.max(tAlt, cruiseFloor, terrain + 400);
  const finalRun = obj.kind === 'land' && f._final;
  const useAlt = (obj.kind === 'scoop' && f.overLake) || finalRun ? tAlt : safeAlt;
  ctl.pitch = clamp((useAlt - f.alt) / 260, -0.85, 0.9);
  const wantThr = clamp((tSpd - 48) / (f.stats.cruise * 1.28 - 48) + Math.max(0, ctl.pitch) * 0.35, 0.1, 1);
  ctl.throttle = clamp((wantThr - f.throttle) * 3, -1, 1);
  // terrain emergency: never trade altitude for the objective this low
  const lowOk = (obj.kind === 'scoop' && f.overLake) || (obj.kind === 'land' && f._final);
  if (!lowOk && f.agl !== undefined && f.agl < 340) { ctl.pitch = 0.92; ctl.throttle = 1; }
  return ctl;
}

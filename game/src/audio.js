// Procedural WebAudio: twin-prop drone tied to throttle, wind, scoop spray,
// the whoomph of a drop, and a soft chime when the fire knocks down.
let ctx = null, engine = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth';
    const sub = ctx.createOscillator(); sub.type = 'square';
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filt); sub.connect(filt); filt.connect(engineGain); engineGain.connect(ctx.destination);
    engine.frequency.value = 62; sub.frequency.value = 31;
    engine.start(); sub.start();
    engine._sub = sub;
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; }
export function engineSound(throttle, flying) {
  if (!ctx || muted || !engineGain) return;
  const t = ctx.currentTime;
  engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, t, 0.12);
  engine.frequency.setTargetAtTime(54 + throttle * 58, t, 0.12);
  engine._sub.frequency.setTargetAtTime(27 + throttle * 29, t, 0.12);
}
function blip(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(t + dur);
}
export function sfx(name) {
  if (name === 'drop') blip(320, 0.7, 'sine', 0.16, -240);
  else if (name === 'scoop') blip(520, 0.35, 'triangle', 0.1, 260);
  else if (name === 'knockdown') { blip(660, 0.25); setTimeout(() => blip(880, 0.4), 140); }
  else if (name === 'land') blip(220, 0.3, 'triangle', 0.12, -60);
  else if (name === 'crash') blip(90, 0.9, 'sawtooth', 0.2, -50);
  else if (name === 'buy') blip(980, 0.16, 'triangle', 0.09, 220);
  else if (name === 'spot') { blip(1180, 0.18, 'square', 0.06); setTimeout(() => blip(1180, 0.18, 'square', 0.06), 200); }
}

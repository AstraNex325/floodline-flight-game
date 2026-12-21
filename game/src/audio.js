// audio.js — synthesized WebAudio only: a radial-engine hum tied to throttle,
// radio squelch, the cargo-drop thump and the flood-decision alarm. No files,
// no network; the context starts on the first key press or click.

let ctx = null;
let engineOsc = null;
let engineGain = null;

export function initAudio() {
  if (ctx || typeof window === 'undefined' || !window.AudioContext) return;
  ctx = new window.AudioContext();
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 62;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
}

export function engineSound(throttle, flying) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(52 + throttle * 74, t, 0.08);
  engineGain.gain.setTargetAtTime(flying ? 0.018 + throttle * 0.05 : 0, t, 0.12);
}

function blip(freq, seconds, type = 'sine', gain = 0.08, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + seconds + 0.02);
}

export function radioSquelch() { blip(1240, 0.07, 'square', 0.03); blip(880, 0.09, 'square', 0.025, 0.08); }
export function dropThump() { blip(96, 0.32, 'sine', 0.16); blip(520, 0.12, 'triangle', 0.05, 0.05); }
export function decisionAlarm() { blip(740, 0.16, 'square', 0.05); blip(740, 0.16, 'square', 0.05, 0.22); }
export function touchdownSound(water) {
  blip(water ? 180 : 130, 0.4, 'sine', 0.14);
  if (water) blip(640, 0.25, 'triangle', 0.04, 0.06);
}
export function featChime() { blip(784, 0.14, 'triangle', 0.07); blip(1046, 0.2, 'triangle', 0.07, 0.12); }

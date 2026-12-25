// SHADOWLAND sound: soft wind, salt chimes and rescue bells, all synthesized.

let ctx = null;
let windGain = null;
let muted = false;

export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  // looping filtered noise = wind over the salt sea
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 480; filter.Q.value = 0.6;
  windGain = ctx.createGain(); windGain.gain.value = 0.05;
  src.connect(filter).connect(windGain).connect(ctx.destination);
  src.start();
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 190;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
}

export function setWind(level) {
  if (windGain && ctx) windGain.gain.setTargetAtTime(muted ? 0 : 0.03 + level * 0.09, ctx.currentTime, 0.4);
}

export function toggleMute() {
  muted = !muted;
  if (windGain && ctx) windGain.gain.value = muted ? 0 : 0.05;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, slide = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  board: () => { tone(196, 0.35, 'triangle', 0.14); tone(294, 0.4, 'triangle', 0.12, 0.09); },
  chart: () => { tone(880, 0.3, 'sine', 0.13); tone(1318, 0.45, 'sine', 0.11, 0.09); },
  rescue: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.15, i * 0.11)); },
  deliver: () => { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.7, 'triangle', 0.15, i * 0.1)); },
  hurt: () => tone(140, 0.28, 'sawtooth', 0.07, 0, -60),
  edge: () => tone(1174, 0.22, 'sine', 0.06),
  win: () => { [523, 659, 784, 1046, 784, 1046, 1568].forEach((f, i) => tone(f, 0.9, 'triangle', 0.16, i * 0.16)); },
  lose: () => { [330, 262, 196, 147].forEach((f, i) => tone(f, 0.8, 'triangle', 0.14, i * 0.22)); },
};

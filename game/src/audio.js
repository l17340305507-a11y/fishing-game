// All sound is synthesized with WebAudio — no audio files, no network.
// Gentle water lapping under everything, and a voice for each event:
// cast whoosh, splash, nibble tick, bite alarm, reel clicks, snap, chime.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export const isMuted = () => muted;

// Browsers require a gesture first; main.js calls this on first input.
export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startAmbience();
}

function tone(freq, dur, { type = 'sine', gain = 0.15, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.12, freq = 900, q = 0.8, delay = 0, sweepTo = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Looping filtered noise, slowly breathing — the mere lapping the dock.
function startAmbience() {
  if (!ctx || ambienceStarted) return;
  ambienceStarted = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 480;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

// One entry point: main.js forwards fishing event names here.
export function playEvent(name, rarity = 1) {
  if (!ctx || muted) return;
  switch (name) {
    case 'cast': noiseBurst(0.35, { gain: 0.1, freq: 500, sweepTo: 1800 }); break;
    case 'splash': noiseBurst(0.28, { gain: 0.16, freq: 1100, sweepTo: 400 }); tone(320, 0.18, { gain: 0.05, slideTo: 140 }); break;
    case 'nibble': tone(880, 0.07, { type: 'triangle', gain: 0.06 }); break;
    case 'bite':
      tone(1240, 0.12, { type: 'square', gain: 0.07 });
      tone(1560, 0.16, { type: 'square', gain: 0.07, delay: 0.1 });
      noiseBurst(0.3, { gain: 0.18, freq: 1400, sweepTo: 500 });
      break;
    case 'hooked': tone(520, 0.14, { type: 'triangle', gain: 0.14, slideTo: 880 }); break;
    case 'telegraph': tone(190, 0.3, { type: 'sawtooth', gain: 0.045, slideTo: 260 }); break;
    case 'leap': noiseBurst(0.4, { gain: 0.15, freq: 900, sweepTo: 300 }); break;
    case 'reel': tone(2100, 0.03, { type: 'square', gain: 0.025 }); break;
    case 'snapped':
      tone(1500, 0.2, { type: 'sawtooth', gain: 0.12, slideTo: 180 });
      noiseBurst(0.15, { gain: 0.12, freq: 2600 });
      break;
    case 'escaped': case 'missed': case 'scared':
      tone(420, 0.35, { type: 'triangle', gain: 0.09, slideTo: 210 }); break;
    case 'landed': {
      const base = 523 + (rarity - 1) * 60;
      [0, 4, 7, 12].forEach((semi, i) =>
        tone(base * Math.pow(2, semi / 12), 0.34, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
      noiseBurst(0.35, { gain: 0.12, freq: 1000, sweepTo: 350 });
      break;
    }
    case 'coin': tone(1568, 0.1, { type: 'square', gain: 0.05 }); tone(2093, 0.18, { type: 'square', gain: 0.05, delay: 0.07 }); break;
    case 'buy': tone(784, 0.12, { type: 'triangle', gain: 0.12 }); tone(1175, 0.22, { type: 'triangle', gain: 0.12, delay: 0.09 }); break;
    case 'denied': tone(220, 0.18, { type: 'square', gain: 0.06 }); break;
    case 'click': tone(700, 0.05, { type: 'triangle', gain: 0.06 }); break;
    default: break;
  }
}

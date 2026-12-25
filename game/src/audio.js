// Synthesized WebAudio: rain, scooter hum, camera shutter, coins, festival
// chimes and a slow neon-noir pad loop. No audio files, no network.
let ctx = null, master = null, padTimer = 0, rainGain = null, engine = null, engineGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // rain: filtered noise
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900;
    rainGain = ctx.createGain(); rainGain.gain.value = 0.035;
    src.connect(filt).connect(rainGain).connect(master); src.start();
    // scooter engine oscillator, gain follows riding
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 55;
    const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 320;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(ef).connect(engineGain).connect(master); engine.start();
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export function sfx(name) {
  if (!ctx) return;
  if (name === 'shutter') { tone(1800, 0.05, 'square', 0.08, -900); tone(900, 0.07, 'square', 0.06, -400, 0.06); }
  else if (name === 'coin') { tone(1180, 0.09, 'sine', 0.14); tone(1760, 0.16, 'sine', 0.12, 0, 0.07); }
  else if (name === 'pickup') { tone(660, 0.1, 'triangle', 0.16); tone(990, 0.14, 'triangle', 0.16, 0, 0.08); }
  else if (name === 'talk') tone(520, 0.08, 'triangle', 0.1, 140);
  else if (name === 'gate') { tone(784, 0.12, 'triangle', 0.18); tone(1175, 0.2, 'triangle', 0.16, 0, 0.09); }
  else if (name === 'quest') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.15, 0, i * 0.11));
  else if (name === 'horn') tone(392, 0.22, 'square', 0.07);
  else if (name === 'bump') tone(110, 0.16, 'sine', 0.22, -50);
  else if (name === 'festival') [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.7, 'triangle', 0.16, 0, i * 0.16));
}

const CHORDS = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 220, 329.6]];
let chordIdx = 0;
export function updateAudio(dt, riding, speed, raining) {
  if (!ctx) return;
  padTimer -= dt;
  if (padTimer <= 0) {
    padTimer = 4.2;
    for (const f of CHORDS[chordIdx % CHORDS.length]) tone(f, 4.4, 'sine', 0.028);
    tone(CHORDS[chordIdx % CHORDS.length][0] * 2, 2.2, 'triangle', 0.02, 0, 0.4);
    chordIdx++;
  }
  if (engineGain) {
    engineGain.gain.value += ((riding ? 0.035 + Math.min(0.05, speed / 9000) : 0) - engineGain.gain.value) * 0.08;
    engine.frequency.value = 52 + speed * 0.16;
  }
  if (rainGain) rainGain.gain.value += ((raining ? 0.04 : 0.008) - rainGain.gain.value) * 0.02;
}

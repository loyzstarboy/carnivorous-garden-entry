// audio.js — Suara WebAudio sederhana, tanpa file musik (DEPTH_DESIGN §11).
// Satu job: snap, siram, koin, jingle festival (+ klik UI) via oscillator.
// Lazy AudioContext (dibuat saat interaksi pertama — kebijakan autoplay
// browser); semua bunyi disintesis, tidak ada network / file audio.
// Volume per kategori (audio-design skill): master 0.5, sfx 0.9; mute di 0.

let ctx = null;
let muted = false;
let masterGain = null;

function ensureCtx() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  masterGain = ctx.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(ctx.destination);
  return ctx;
}

export function setMuted(m) {
  muted = !!m;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
}
export function isMuted() { return muted; }

// tone(freq, dur, type, vol, when=0, slideTo): satu nada oscillator + envelope.
function tone(freq, dur, type = 'sine', vol = 0.25, when = 0, slideTo = null) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// noiseBurst(dur, vol, filterFreq): desis (untuk snap / siram) via buffer noise.
function noiseBurst(dur, vol = 0.2, filterFreq = 1800) {
  const ac = ensureCtx();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();
}

// playSnap(): CHOMP — denting rahang (nada turun tajam + noise) + koin kecil.
export function playSnap() {
  tone(320, 0.12, 'square', 0.22, 0, 70);
  noiseBurst(0.09, 0.25, 2400);
  tone(880, 0.09, 'sine', 0.14, 0.08);
}

// playWater(): siram — noise air turun + tetes.
export function playWater() {
  noiseBurst(0.35, 0.16, 900);
  tone(520, 0.12, 'sine', 0.08, 0.05, 260);
  tone(420, 0.12, 'sine', 0.07, 0.18, 210);
}

// playCoin(): koin — dua nada naik (E6 -> B6), pitch acak kecil tiap main.
export function playCoin() {
  const detune = 1 + (Math.random() - 0.5) * 0.06;
  tone(1318 * detune, 0.09, 'sine', 0.2);
  tone(1976 * detune, 0.16, 'sine', 0.2, 0.08);
}

// playFestival(): jingle festival — arpeggio naik 5 nada (C E G C E).
export function playFestival() {
  const notes = [523, 659, 784, 1047, 1319];
  notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.11));
}

// playHarvest(): panen — petik ceria (nada naik cepat + koin kecil).
export function playHarvest() {
  tone(660, 0.08, 'triangle', 0.16, 0, 990);
  playCoin();
}

// playClick(): klik UI kecil.
export function playClick() { tone(700, 0.05, 'sine', 0.12); }

// playPlant(): tanam — thud lembut + tunas naik.
export function playPlant() {
  tone(180, 0.1, 'sine', 0.18, 0, 90);
  tone(440, 0.14, 'triangle', 0.1, 0.07, 660);
}

// playFeat(): toast feat baru — tiga nada ceria.
export function playFeat() {
  tone(784, 0.12, 'triangle', 0.18);
  tone(988, 0.12, 'triangle', 0.18, 0.1);
  tone(1175, 0.2, 'triangle', 0.18, 0.2);
}

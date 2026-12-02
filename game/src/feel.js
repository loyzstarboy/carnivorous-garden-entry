// feel.js — Juice yang TERLIHAT (game-feel skill: trauma shake, flash, floater).
// Satu job: respon visual seketika untuk snap / tanam / siram / panen.
// TIDAK mengubah simulasi: shake hanya menggeser kamera (offset visual),
// hit-stop hanya memperlambat dt visual sesaat, bukan logika game.
// Semua state di sini; render.js memanggil updateFeel(dt) tiap frame lalu
// applyShake(ctx) sebelum menggambar dunia, dan drawFloaters(ctx) sesudahnya.

import { PALETTE } from './palette.js';

// --- Screen shake: trauma 0..1, shake = trauma^2 (Eiserloh), decay real-time.
let trauma = 0;
let shakeTime = 0;
const DECAY = 1.4;        // trauma hilang per detik
const MAX_OFFSET_X = 12;  // px di capture 1280x800
const MAX_OFFSET_Y = 8;
let strength = 1;         // setting pemain 0..1 (0 = matikan shake)

export function setShakeStrength(v) { strength = Math.max(0, Math.min(1, v)); }
export function shakeScreen(amount) {
  trauma = Math.max(0, Math.min(1, trauma + amount));
}
export function shakeOffset() {
  const s = trauma * trauma * strength;
  return {
    x: MAX_OFFSET_X * s * Math.sin(shakeTime * 1.7),
    y: MAX_OFFSET_Y * s * Math.sin(shakeTime * 2.3),
  };
}

// applyShake(ctx): geser dunia sesuai trauma. Panggil sebelum render dunia;
// restoreShake(ctx) sesudahnya. HUD tidak ikut goyang.
export function applyShake(ctx) {
  const o = shakeOffset();
  ctx.save();
  ctx.translate(o.x, o.y);
}
export function restoreShake(ctx) { ctx.restore(); }

// --- Snap flash: kilat merah darah singkat di posisi rahang (<=3/detik, WCAG).
let flash = null; // { x, y, r, t, dur }
export function snapFlash(x, y, radius = 90) {
  flash = { x, y, r: radius, t: 0, dur: 0.22 };
}
export function drawFlash(ctx) {
  if (!flash) return;
  const p = 1 - flash.t / flash.dur; // 1 -> 0
  ctx.save();
  ctx.globalAlpha = 0.55 * p;
  const g = ctx.createRadialGradient(flash.x, flash.y, 4, flash.x, flash.y, flash.r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.35, PALETTE.bloodRed);
  g.addColorStop(1, 'rgba(192, 57, 43, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(flash.x, flash.y, flash.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- Floating text: "+12c" naik + bounce (overshoot back-ease), lalu hilang.
const floaters = [];
export function floatText(x, y, text, color = PALETTE.coinYellow, size = 28) {
  floaters.push({ x, y, text, color, size, t: 0, dur: 1.1 });
}
export function floatersActive() { return floaters.length; }

function backOut(p) {
  const c = 1.70158;
  const q = p - 1;
  return 1 + (c + 1) * q * q * q + c * q * q;
}

export function drawFloaters(ctx) {
  for (const f of floaters) {
    const p = f.t / f.dur;
    const rise = 46 * p;
    const scale = p < 0.25 ? backOut(p / 0.25) : 1;
    const alpha = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(f.x, f.y - rise);
    ctx.scale(scale, scale);
    ctx.font = `900 ${f.size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
}

// --- Hit-stop ringan: kembalikan timeScale 1.0 setelah durasi (real-time).
let hitStopId = 0;
let timeScale = 1;
export function hitStop(duration = 0.06) {
  const id = ++hitStopId;
  timeScale = 0.05;
  setTimeout(() => { if (id === hitStopId) timeScale = 1; }, duration * 1000);
}
export function getTimeScale() { return timeScale; }

// --- Satu bundle per event (game-feel: 2-3 channel per event, proporsional).
// tier: 'small' (tanam/siram), 'medium' (panen), 'large' (snap).
export function feedback(tier, x, y, text) {
  if (tier === 'large') {
    shakeScreen(0.55);
    snapFlash(x, y);
    hitStop(0.08);
    if (text) floatText(x, y - 30, text, PALETTE.coinYellow, 30);
  } else if (tier === 'medium') {
    shakeScreen(0.25);
    if (text) floatText(x, y - 20, text, PALETTE.coinYellow, 24);
  } else {
    shakeScreen(0.12);
    if (text) floatText(x, y - 16, text, PALETTE.acidGreen, 20);
  }
}

// resetFeel(): bersihkan semua juice (dipanggil restartSeason / tombol R).
export function resetFeel() {
  trauma = 0;
  flash = null;
  floaters.length = 0;
  timeScale = 1;
}

export function updateFeel(dt) {
  shakeTime += dt * 30;
  if (trauma > 0) trauma = Math.max(0, trauma - DECAY * dt);
  if (flash) {
    flash.t += dt;
    if (flash.t >= flash.dur) flash = null;
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].t += dt;
    if (floaters[i].t >= floaters[i].dur) floaters.splice(i, 1);
  }
}

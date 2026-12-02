// particles.js — Partikel code-drawn (ASSET_MANIFEST §3g: tidak ada file gambar).
// Satu job: spora, burst snap, tetes hujan, kilau embun.
// Semua partikel visual murni (tidak mengubah simulasi); update/draw dipanggil
// render.js tiap frame. Warna diambil dari palette.js, bukan hardcode hex.

import { PALETTE } from './palette.js';

const particles = [];
const MAX_PARTICLES = 400;

function add(p) {
  if (particles.length >= MAX_PARTICLES) particles.shift();
  particles.push(p);
}

function rand(min, max) { return min + Math.random() * (max - min); }

// spawnSpores(x, y, n=10): spora ungu melayang naik (idle tanaman / malam).
export function spawnSpores(x, y, n = 10) {
  for (let i = 0; i < n; i++) {
    add({
      kind: 'spore', x: x + rand(-24, 24), y: y + rand(-10, 10),
      vx: rand(-8, 8), vy: rand(-26, -10), life: 0, ttl: rand(1.2, 2.4),
      size: rand(2, 5), color: PALETTE.purpleBright,
    });
  }
}

// snapBurst(x, y): kelopak hijau + gigi putih berterbangan saat rahang menutup.
export function snapBurst(x, y) {
  for (let i = 0; i < 22; i++) {
    const a = rand(0, Math.PI * 2), sp = rand(60, 220);
    add({
      kind: 'petal', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0, ttl: rand(0.5, 0.9), size: rand(3, 7),
      color: i % 3 === 0 ? '#FFFFFF' : (i % 3 === 1 ? PALETTE.acidGreen : PALETTE.bloodRed),
      rot: rand(0, Math.PI * 2), vr: rand(-9, 9),
    });
  }
  spawnSpores(x, y - 20, 8);
}

// rainDrops(n=60): tetes hujan jatuh di seluruh frame (cuaca Rain/Storm).
export function rainDrops(n = 60, W = 1280, H = 800) {
  for (let i = 0; i < n; i++) {
    add({
      kind: 'rain', x: rand(0, W), y: rand(-H, 0),
      vx: -40, vy: rand(420, 560), life: 0, ttl: rand(1.5, 3),
      size: rand(10, 18), color: PALETTE.waterBlue,
    });
  }
}

// dewSparkle(x, y, n=6): kilau embun berkedip di daun (pagi / setelah hujan).
export function dewSparkle(x, y, n = 6) {
  for (let i = 0; i < n; i++) {
    add({
      kind: 'dew', x: x + rand(-30, 30), y: y + rand(-40, 0),
      vx: 0, vy: 0, life: 0, ttl: rand(0.8, 1.6),
      size: rand(2, 4), color: '#FFFFFF',
    });
  }
}

// waterSplash(x, y): cipratan biru saat menyiram bedeng.
export function waterSplash(x, y) {
  for (let i = 0; i < 12; i++) {
    add({
      kind: 'drop', x: x + rand(-16, 16), y,
      vx: rand(-50, 50), vy: rand(-140, -40), life: 0, ttl: rand(0.4, 0.7),
      size: rand(2, 4), color: PALETTE.waterBlue,
    });
  }
}

export function particleCount() { return particles.length; }

// clearParticles(): kosongkan semua partikel (ganti shot / restart).
export function clearParticles() { particles.length = 0; }

export function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.ttl) { particles.splice(i, 1); continue; }
    if (p.kind === 'rain') {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > 800) { p.y = rand(-40, 0); p.x = rand(0, 1280); p.life = 0; }
    } else if (p.kind === 'petal') {
      p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    } else if (p.kind === 'drop') {
      p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    } else if (p.kind === 'spore') {
      p.x += p.vx * dt + Math.sin(p.life * 4) * 12 * dt;
      p.y += p.vy * dt;
    }
    // dew: diam, hanya berkedip (alpha di draw).
  }
}

export function drawParticles(ctx) {
  for (const p of particles) {
    const k = 1 - p.life / p.ttl;
    ctx.save();
    if (p.kind === 'rain') {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 3, p.y + p.size);
      ctx.stroke();
    } else if (p.kind === 'petal') {
      ctx.globalAlpha = k;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.kind === 'dew') {
      ctx.globalAlpha = Math.sin((p.life / p.ttl) * Math.PI);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = k * 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

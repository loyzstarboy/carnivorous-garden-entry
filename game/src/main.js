// main.js — CARNIVOROUS GARDEN: boot + game loop + ?shot=N routing.
// Satu job: rakit semua modul, jalanin loop, set window.__probe TIAP FRAME
// (aturan 2 — probe hook sejak baris pertama loop, bukan setelah loading).
// Game jalan offline: semua asset di bawah game/ atau data: URI.

import { createGameState, ledgerOk, LEDGER_FINAL } from './state.js';
import { loadSprites } from './sprites.js';
import { renderGarden, updateRender } from './render.js';
import { attachInput } from './input.js';
import { buildProbe } from './probe.js';
import { stageShot } from './shots.js';
import { rainDrops } from './particles.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// routeShot(): baca ?shot=N dari URL (0 = live game tanpa staging).
export function routeShot() {
  const params = new URLSearchParams(window.location.search);
  const n = parseInt(params.get('shot') ?? '0', 10);
  return n >= 1 && n <= 4 ? n : 0;
}

export async function startGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const game = {
    state: createGameState(),
    camera: { x: 0, y: 0 },
    layout: {},
    shot: 0,
    time: 0,
  };
  // Assert ledger saat boot (dev): kalau gagal, angka HUD pasti salah.
  if (!ledgerOk()) {
    console.error('[garden] LEDGER TIDAK MENUTUP — cek state.js (sum != LEDGER_FINAL)');
  } else {
    console.log(`[garden] ledger OK: sum = LEDGER_FINAL = ${LEDGER_FINAL}c`);
  }
  // Sprite PNG (tim aset masih generate — yang hilang diganti fallback
  // code-drawn di render.js, game tetap jalan).
  const sprites = await loadSprites('assets/');
  console.log(`[garden] sprites: ${sprites.loaded}/${sprites.total} loaded, missing: ${sprites.missing.length}`);
  // Routing shot SEBELUM frame pertama (staging dari kode live yang sama).
  const shot = routeShot();
  if (shot > 0) stageShot(game, shot);
  if (game.state.weather === 'Rain' || game.state.weather === 'Storm') rainDrops(60);
  attachInput(canvas, game);
  window.__game = game;
  window.__gameState = game.state;
  let last = performance.now();
  // gameLoop(t): loop utama — update visual, render, set probe tiap frame.
  function gameLoop(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    game.time += dt;
    updateRender(dt);
    renderGarden(ctx, game);
    // Probe hook (aturan 2): window.__probe di-set SETIAP FRAME.
    // Snap rate TIDAK dihitung di sini — probe.js menurunkannya dari
    // eaten/missed via computeSnapRate() (satu rumus, satu tempat).
    window.__probe = buildProbe(game, { shot: game.shot });
    window.__gameState = game.state;
    requestAnimationFrame(gameLoop);
  }
  requestAnimationFrame(gameLoop);
  return game;
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    startGame().catch((err) => console.error('[garden] boot gagal:', err));
  });
}

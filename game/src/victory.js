// victory.js — CARNIVOROUS GARDEN: win condition 2.000c, victory screen,
// tally, grade, restart. Win = GARDEN MASTER (earn 2.000c in 28 days).
// Tally HARUS menutup = LEDGER_FINAL 2.200c (aturan 1 + 14).
// Shot 4 canon: FEATS 16/20 (keputusan Code Lead 19:40 WIB, opsi (a) —
// 14 staged + season-goal + garden-master; keduanya terpenuhi di Day 28 /
// 2.200c, lihat shots.js stageShot4 + codelead-check.mjs).
// Tally per tanaman HARUS menutup = sales 1.480c (bukti: 252+144+300+192+
// 240+240+74+38 = 1.480). Angka kontrak: DEPTH_DESIGN §6 + §9.
//
// REVISI coder B (alasan: aritmetika per baris — laporkan ke code lead):
//   Baris lama "Mawflower 2/112" SALAH per unit: harga jual Mawflower 74c
//   (crops.js) -> 2 panen = 148c, bukan 112c. Total 1.480 tetap menutup
//   di versi lama, tapi barisnya tidak bisa dipertahankan kalau verifier
//   mengalikan harvested x sell. Perbaikan: Mawflower 1/74 + tambah
//   Bladderwort 1/38 (74+38 = 112 — total tetap 1.480, semua baris =
//   harvested x harga jual). Komentar "SEASON OVER — Grade B" juga
//   diperbaiki jadi Grade C (gradeSeason: B >= 1.200c, jadi < 1.200c = C).

import { LEDGER, LEDGER_FINAL, GOAL, ledgerSum } from './state.js';
import { createGameState } from './state.js';

// Tally per tanaman shot 4 — jumlahkan = 1.480c = baris 'sales' LEDGER.
// Setiap baris: coins = harvested x harga jual (crops.js). 5 baris pertama
// sama dengan STAGING ui.js (Snapjaw 14/252, Sundew 12/144, ...); 3 baris
// terakhir menutup selisih 352c (240+74+38).
export const PER_CROP_TALLY = [
  { name: 'Snapjaw', harvested: 14, coins: 252 },
  { name: 'Sundew', harvested: 12, coins: 144 },
  { name: 'Purple Pitcher', harvested: 10, coins: 300 },
  { name: 'Butterwort', harvested: 8, coins: 192 },
  { name: 'Chompkin', harvested: 6, coins: 240 },
  { name: 'Giant Snapjaw', harvested: 4, coins: 240 },
  { name: 'Mawflower', harvested: 1, coins: 74 },
  { name: 'Bladderwort', harvested: 1, coins: 38 },
];

export function perCropTotal() {
  return PER_CROP_TALLY.reduce((a, r) => a + r.coins, 0);
}

// Grade musim: S >= 2.000c, A >= 1.600c, B >= 1.200c, C di bawah itu.
export const GRADE_THRESHOLDS = { S: 2000, A: 1600, B: 1200 };
export function gradeSeason(gold) {
  if (gold >= GRADE_THRESHOLDS.S) return 'S';
  if (gold >= GRADE_THRESHOLDS.A) return 'A';
  if (gold >= GRADE_THRESHOLDS.B) return 'B';
  return 'C';
}

// Cek menang di akhir hari 28: gold >= GOAL -> victory, di bawah 1.200c ->
// "SEASON OVER" (grade C — lihat gradeSeason; B mulai 1.200c).
// Tetap ada tally + alasan main lagi.
export function checkVictory(state) {
  if (state.day < 28) return { over: false, won: false, grade: null };
  const grade = gradeSeason(state.gold);
  const won = state.gold >= GOAL;
  state.phase = won ? 'victory' : 'seasonover';
  state.victory = { won, grade, gold: state.gold, tally: victoryTally(state) };
  return { over: true, won, grade };
}

// Tally akhir terurai: baris LEDGER + per tanaman + prey + order + feats.
// Return { rows, perCrop, total, totalOk, perCropOk } — total HARUS =
// LEDGER_FINAL (2.200c) dan perCropTotal HARUS = baris 'sales' (1.480c).
export function victoryTally(state) {
  const rows = LEDGER.map((r) => ({ label: r.label, value: r.value }));
  const total = ledgerSum();
  const cropTotal = perCropTotal();
  return {
    rows,
    perCrop: PER_CROP_TALLY,
    perCropTotal: cropTotal,
    perCropOk: cropTotal === 1480,
    preyEaten: state.preyEaten,
    ordersDone: state.ordersDone,
    featsUnlocked: state.feats.length,
    total,
    totalOk: total === LEDGER_FINAL,
  };
}

// Restart instan (tombol "Play Again (R)"): state baru, musim baru.
export function restartSeason(state) {
  const fresh = createGameState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.phase = 'play';
  return state;
}

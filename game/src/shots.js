// shots.js — CARNIVOROUS GARDEN: shot driver ?shot=1..4 (aturan 4).
// Satu job: staging 4 screenshot dari KODE LIVE yang sama (bukan scene
// terpisah). Tiap shot = satu musim/cuaca/mode berbeda (aturan 15).
// ANGKA KANON (SHOT_PLAN): koin 1240 -> 1560 -> 1860 -> 2200; prey eaten
// 7 -> 12 -> 16 -> 20; snap rate DITURUNKAN dari eaten/missed (12/3,
// 16/4, 20/5 = 80% — JANGAN hardcode 80%); seeds x12 / basket x5 di
// SEMUA shot (resolveGame di ui.js membacanya dari state).

import { createGameState, SHOT_GOLD, SHOT_PREY, PREY_COIN_AVG } from './state.js';
import { cropById } from './crops.js';
import { spawnPrey, preyById } from './prey.js';
import { dayToSeason } from './seasons.js';
import { applyUpgradeEffect } from './upgrades.js';
import { checkVictory } from './victory.js';

// Tanam 1 bedeng staging: crop + tahap + kelembapan + kesuburan.
// daysGrown diturunkan dari tahap supaya growthStage() konsisten.
function plantBed(state, index, cropId, stage, moisture, fertility, midSnap = null) {
  const bed = state.beds[index];
  const crop = cropById(cropId);
  bed.cropId = crop.id; bed.crop = crop;
  bed.stage = stage;
  bed.daysGrown = crop.harvestDays * [0, 0.3, 0.55, 0.8, 1][stage];
  bed.dayPlanted = state.day - Math.round(bed.daysGrown);
  bed.moisture = moisture; bed.fertility = fertility;
  bed.regrowsLeft = crop.regrow ? 4 : 0;
  // Koin mid-snap = hadiah AKTUAL mangsanya (prey.js rewardCoins), bukan
  // 12c rata-rata: Fly +6c, Beetle +16c, Moth +20c (SHOT_PLAN shot 2).
  if (midSnap) { bed.midSnap = midSnap; bed.midSnapCoins = preyById(midSnap)?.rewardCoins ?? 12; }
  return bed;
}

// Stage dasar yang sama di semua shot (hari/musim/cuaca/koin/prey).
function baseStage(game, day, seasonName, weather, isNight) {
  game.state = createGameState();
  const s = game.state;
  s.day = day;
  s.season = seasonName;
  s.weather = weather;
  s.isNight = isNight;
  s.gold = SHOT_GOLD[day];
  s.preyEaten = SHOT_PREY[day];
  // preyMissed diturunkan dari eaten: rate = eaten/(eaten+missed).
  // Shot 2/3/4: 12/3, 16/4, 20/5 = 80%. Shot 1: 7/2 = 78% (7 eaten tidak
  // bisa jadi 80% dengan bilangan bulat — 78% yang jujur, bukan hardcode).
  s.preyMissed = Math.round(s.preyEaten / 4); // rate 80% (dihitung, bukan hardcode)
  s.preyCoins = s.preyEaten * PREY_COIN_AVG;
  s.seeds = 12; // seed pouch x12 — WAJIB (resolveGame membacanya)
  s.basket = 5; // harvest basket x5 — WAJIB
  return s;
}

function stageShot1(game) {
  const s = baseStage(game, 8, 'Summer', 'Sunny', false);
  s.water = 18; s.waterCap = 24;
  s.ownedUpgrades = ['beehive', 'scarecrow'];
  // Mid-snap shot 1 di bed 11 (Snapjaw, baris depan) — rahang bed 11
  // (pusat solver (355,679.5)) di bawah headline, mid-snap TERLIHAT utuh
  // (fix pass C3, 2 Des 20:0x WIB; dipertahankan di solver v3 top[3]).
  // Fix #3 Fase 2 (solver v3 top[3]): perm bed 0-10 diganti —
  // giant3, mawflower2, thornvine1, nightshade2, pitcher3, chompkin3,
  // butterwort1, emperor4, dewdrop0, sundew4, cobra2 (+ snapjaw4 mid-snap
  // bed 11). Kelembapan per indeks bed TETAP (MOIST komposit v2 =
  // [62,45,80,18,70,55,90,40,65,75,30,58]); yang pindah hanya crop/stage.
  const beds = [
    ['giant', 3, 62, 80, null], ['mawflower', 2, 45, 71, null],
    ['thornvine', 1, 80, 85, null], ['nightshade', 2, 18, 60, null],
    ['pitcher', 3, 70, 75, null], ['chompkin', 3, 55, 80, null],
    ['butterwort', 1, 90, 95, null], ['emperor', 4, 40, 70, null],
    ['dewdrop', 0, 65, 72, null], ['sundew', 4, 75, 78, null],
    ['cobra', 2, 30, 65, null], ['snapjaw', 4, 58, 70, 'fly'],
  ];
  beds.forEach(([id, st, m, f, snap], i) => plantBed(s, i, id, st, m, f, snap));
  s.prey = [Object.assign(spawnPrey('fly', 11), { distance: 0, state: 'biting', timer: 4 })];
  s.feats = ['first-snap'];
  s.watering = true;
}

function stageShot2(game) {
  const s = baseStage(game, 14, 'Summer', 'Storm', true);
  s.water = 12; s.waterCap = 24;
  s.lureActive = true;
  s.ownedUpgrades = ['nectar-lure', 'bigger-jaws', 'beehive'];
  s.ownedUpgrades.forEach((id) => applyUpgradeEffect(s, id));
  const beds = [
    ['snapjaw', 4, 55, 78, 'fly'], ['pitcher', 3, 60, 74, null],
    ['sundew', 4, 70, 82, null], ['cobra', 2, 40, 66, null],
    ['butterwort', 3, 65, 70, null], ['giant', 4, 58, 80, 'beetle'],
    ['emperor', 3, 72, 88, null], ['mawflower', 4, 50, 76, null],
    ['dewdrop', 2, 68, 74, null], ['chompkin', 3, 62, 72, null],
    ['thornvine', 2, 45, 68, null], ['nightshade', 4, 60, 84, 'moth'],
  ];
  beds.forEach(([id, st, m, f, snap], i) => plantBed(s, i, id, st, m, f, snap));
  // PREY RUSH — 6 mangsa sekaligus (Fly x2, Aphid gerombol, Snail, Beetle, Moth).
  s.prey = [
    Object.assign(spawnPrey('fly', 0), { distance: 0, state: 'biting', timer: 4 }),
    Object.assign(spawnPrey('fly', 2), { distance: 40, state: 'approaching' }),
    Object.assign(spawnPrey('aphid', 4), { distance: 0, state: 'biting', timer: 6 }),
    Object.assign(spawnPrey('snail', 7), { distance: 60, state: 'approaching' }),
    Object.assign(spawnPrey('beetle', 5), { distance: 0, state: 'biting', timer: 8 }),
    Object.assign(spawnPrey('moth', 11), { distance: 0, state: 'biting', timer: 5 }),
  ];
  s.feats = ['first-snap', 'hungry-ten'];
  s.toast = 'New Feat: Hungry Ten!';
}

function stageShot3(game) {
  const s = baseStage(game, 18, 'Autumn', 'Rain', false);
  s.water = 24; s.waterCap = 24;
  s.ownedUpgrades = ['sprinkler', 'nectar-lure']; // -190c = LEDGER upgrades
  s.lureActive = true;
  const beds = [
    ['snapjaw', 4, 100, 82, null], ['pitcher', 3, 100, 74, null],
    ['sundew', 4, 100, 86, null], ['cobra', 3, 100, 68, null],
    ['butterwort', 2, 100, 72, null], ['giant', 4, 100, 84, null],
    ['emperor', 3, 100, 90, null], ['mawflower', 4, 100, 80, null],
    ['dewdrop', 3, 100, 76, null], ['chompkin', 4, 100, 78, null],
    ['thornvine', 2, 100, 70, null], ['nightshade', 3, 100, 82, null],
  ];
  beds.forEach(([id, st, m, f, snap], i) => plantBed(s, i, id, st, m, f, snap));
  s.prey = [Object.assign(spawnPrey('snail', 3), { distance: 50, state: 'approaching' })];
  s.feats = ['first-snap', 'hungry-ten', 'market-regular', 'mixed-beds'];
}

function stageShot4(game) {
  const s = baseStage(game, 28, 'Winter', 'Frost', false);
  // C6 (fix pass, 2 Des 20:0x WIB): waterCap 24 (BUKAN 36 — Copper Can
  // TIDAK dibeli di run canon) dan ownedUpgrades HANYA sprinkler +
  // nectar-lure, sesuai ledger upgrades -190c = 120+70. Nilai lama
  // (36 + 4 upgrade = 450c) kontradiksi dengan tally "Upgrades -190c".
  s.water = 24; s.waterCap = 24;
  s.ownedUpgrades = ['sprinkler', 'nectar-lure'];
  s.ordersDone = 6;
  // Canon 16/20 — KEPUTUSAN Code Lead 2 Des 19:40 WIB, opsi (a): 14 staged +
  // season-goal + garden-master. Keduanya BENAR-BENAR terpenuhi di Day 28 /
  // 2.200c (checkFeats membukanya), jadi menampilkan 14/20 = staging state
  // yang tidak mungkin ada di live game = kontradiksi. Counter di bawah
  // diisi supaya checkFeats pada state ini menghasilkan PERSIS 16 feat ini
  // (tidak lebih, tidak kurang — dibuktikan codelead-check.mjs).
  // Urutan: 3 terakhir HARUS "Hungry Ten, Festival Star, Order Complete"
  // (SHOT_PLAN) — season-goal/garden-master diletakkan di tengah array.
  s.biggestHarvest = 12;
  s.distinctCropsToday = 6;
  s.regrowCount = 4;
  s.stats = { salesCount: 10, festivalSales: 540 };
  s.mothsEaten = 6; s.beetlesEaten = 3; s.snailsEaten = 0;
  s.winterHarvest = true; s.wilted = 0;
  s.feats = ['first-snap', 'full-basket', 'market-regular', 'mixed-beds',
    'again-again', 'no-waste', 'night-hunter', 'beetle-buster', 'green-thumb',
    'winter-survivor', 'prey-master', 'season-goal', 'garden-master',
    'hungry-ten', 'festival-star', 'order-complete'];
  // C10 (fix pass, 2 Des 20:0x WIB): Emperor Maw pindah bed 6 -> bed 9
  // (pusat (225,317.5), utuh di kiri victory panel x300); Chompkin
  // bed 9 -> bed 6 (di balik panel, tidak masalah). Sebelumnya Emperor
  // di bed 6 (pusat (300,280)) tertutup tepi kiri panel.
  const beds = [
    ['snapjaw', 4, 70, 84, null], ['pitcher', 4, 68, 76, null],
    ['sundew', 4, 72, 88, null], ['cobra', 4, 60, 70, null],
    ['butterwort', 4, 66, 74, null], ['giant', 4, 64, 82, null],
    ['chompkin', 4, 75, 92, null], ['mawflower', 4, 62, 78, null],
    ['dewdrop', 4, 70, 76, null], ['emperor', 4, 68, 80, null],
    ['thornvine', 4, 58, 70, null], ['nightshade', 4, 66, 86, null],
  ];
  beds.forEach(([id, st, m, f, snap], i) => plantBed(s, i, id, st, m, f, snap));
  s.prey = [];
  checkVictory(s); // phase = 'victory', grade S, tally menutup 2.200c
}

// stageShot(game, n): n 1..4. Return n (0 = live game, tanpa staging).
export function stageShot(game, n) {
  game.shot = n;
  if (n === 1) stageShot1(game);
  else if (n === 2) stageShot2(game);
  else if (n === 3) stageShot3(game);
  else if (n === 4) stageShot4(game);
  else game.shot = 0;
  // Musim dari hari (konsistensi seasons.js — bukan karangan shots.js).
  game.state.season = dayToSeason(game.state.day).name;
  return game.shot;
}

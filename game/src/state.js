// game/src/state.js — CARNIVOROUS GARDEN: SATU source of truth semua angka.
// Aturan 1 standar verifikasi: semua angka ekonomi/HUD diturunkan dari LEDGER
// di file ini. HUD/render/ui/probe TIDAK BOLEH hardcode angka ekonomi.
// Aritmetika canon (DEPTH_DESIGN §9):
//   200 - 120 + 1480 + 240 + 360 + 270 - 190 - 40 = 2200  (target 2000 -> VICTORY)

// Canon ledger — run 28 hari yang ditunjukkan di 4 shot.
export const LEDGER = [
  { key: 'start', label: 'Start', value: 200 }, // koin awal
  { key: 'seeds', label: 'Seeds bought', value: -120 }, // 12 pack x 10c rata-rata
  { key: 'sales', label: 'Harvest sold', value: 1480 }, // tally per tanaman, shot 4
  { key: 'prey', label: 'Prey eaten', value: 240 }, // 20 prey x 12c rata-rata
  { key: 'orders', label: 'Orders done', value: 360 }, // 6 order
  { key: 'festival', label: 'Festival bonus', value: 270 }, // x1.5 Autumn Harvest
  { key: 'upgrades', label: 'Upgrades', value: -190 }, // Sprinkler 120 + Nectar Lure 70
  { key: 'compost', label: 'Compost', value: -40 }, // 4 x 10c
];

// 200 - 120 = 80; +1480 = 1560; +240 = 1800; +360 = 2160; +270 = 2430; -190 = 2240; -40 = 2200
export const LEDGER_FINAL = 2200;

export function ledgerSum() {
  return LEDGER.reduce((a, r) => a + r.value, 0);
}

export function ledgerOk() {
  return ledgerSum() === LEDGER_FINAL;
}

// Gold kumulatif ledger sampai baris `key` (dipakai HUD tally, bukan shot gold).
export function goldAfter(key) {
  let total = 0;
  for (const r of LEDGER) {
    total += r.value;
    if (r.key === key) return total;
  }
  return total;
}

// Target menang: GARDEN MASTER — earn 2000c in 28 days.
export const GOAL = 2000;
export const TOTAL_DAYS = 28;
export const SEASON_DAYS = 7;

// Gold canon per shot (SHOT_PLAN): koin NAIK dan konsisten antar shot.
// Ini milestone staging per hari, BUKAN kumulatif baris ledger.
export const SHOT_GOLD = { 8: 1240, 14: 1560, 18: 1860, 28: 2200 };
export const GOLD_AT_DAY = SHOT_GOLD;
export function goldAtDay(day) {
  return SHOT_GOLD[day] ?? LEDGER_FINAL;
}

// Prey canon per shot: dimakan NAIK 7 -> 12 -> 16 -> 20 (12c rata-rata/prey).
export const SHOT_PREY = { 8: 7, 14: 12, 18: 16, 28: 20 };
export const PREY_COIN_AVG = 12;

// 5 tahap tumbuh — tanaman dikenali di tiap tahap (kriteria 4).
export const STAGES = ['Seed', 'Sprout', 'Young', 'Budding', 'SNAPPING'];

// State awal live game (Day 1, Spring, Sunny, 200c).
export function createGameState() {
  const beds = [];
  for (let i = 0; i < 12; i++) {
    beds.push({
      col: i % 3, row: Math.floor(i / 3),
      cropId: null, crop: null, // crop = objek CROPS saat terisi (dipakai snap.js)
      stage: 0, dayPlanted: 0, daysGrown: 0, // daysGrown dipakai snap.js
      moisture: 60, fertility: 80,
      regrowsLeft: 0,
      lastFamily: null, sameFamilySeasons: 0, lastSeason: null, // rotasi (soil.js)
      slimed: false, stalled: false,
    });
  }
  return {
    day: 1, season: 'Spring', weather: 'Sunny',
    gold: 200, water: 24, waterCap: 24,
    seeds: 12, basket: 5, // seed pouch x12 / harvest basket x5 (kriteria 1;
    // shots.js HARUS mengisi ini — resolveGame() di ui.js membacanya)
    preyEaten: 0, preyMissed: 0, preyCoins: 0,
    snapRate: 0, // SELALU diturunkan via computeSnapRate(eaten, missed) —
    // JANGAN hardcode 80%; shots.js hanya mengisi preyEaten/preyMissed
    beds, prey: [], // prey aktif di layar
    feats: [], // id feat yang sudah unlock
    ordersDone: 0, ordersExpired: 0,
    festivalBonus: 0, compostBought: 0,
    seedsBought: 0, harvestSold: 0,
    phase: 'play', // play | night | victory | seasonover
    toast: '', toastUntil: 0,
    lureActive: false,
    ownedUpgrades: [],
    selectedTool: 'plant', // plant | water | harvest | snap | shovel | lure
    selectedCrop: 'snapjaw',
    nightLog: [],
    victory: null,
  };
}

// Snap rate dihitung ulang dari hitungannya, bukan disimpan mentah.
export function computeSnapRate(state) {
  const total = state.preyEaten + state.preyMissed;
  return total === 0 ? 0 : Math.round((state.preyEaten / total) * 100);
}

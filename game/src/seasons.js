// seasons.js — kalender 4 musim × 7 hari = 28 hari (CARNIVOROUS GARDEN).
// Kalender SELALU di layar (elemen wajib kriteria juri 1). Musim favorit
// tumbuh +50%; di luar musim tumbuh -25% tapi harga jual +50%.
// Angka kontrak: DEPTH_DESIGN.md §3.

export const SEASON_LENGTH_DAYS = 7;
export const TOTAL_DAYS = 28;

// Musim favorit tanaman ditulis di CROPS (crop.season) dengan nama yang
// sama seperti id di sini.
export const SEASONS = [
  { id: 'spring', name: 'Spring', startDay: 1, endDay: 7, festival: 'Spring Bloom' },
  { id: 'summer', name: 'Summer', startDay: 8, endDay: 14, festival: 'Summer Feast' },
  { id: 'autumn', name: 'Autumn', startDay: 15, endDay: 21, festival: 'Autumn Harvest' },
  { id: 'winter', name: 'Winter', startDay: 22, endDay: 28, festival: 'Winter Frost Fair' },
];

// Bonus musim favorit: tumbuh +50% (tulis "+50% SEASON" di bedeng).
export const FAVORITE_GROWTH_BONUS = 0.5;
// Di luar musim: tumbuh -25% dan harga jual +50% (pola Saffron Steps).
export const OFF_SEASON_GROWTH_PENALTY = -0.25;
export const OFF_SEASON_SELL_BONUS = 0.5;

// Hari 1-28 -> objek musim. Hari di luar 1-28 dijepit ke ujung kalender.
export function dayToSeason(day) {
  const d = Math.max(1, Math.min(TOTAL_DAYS, day));
  return SEASONS.find((s) => d >= s.startDay && d <= s.endDay);
}

// Minggu ke-1..4 (pasar mingguan + permintaan mingguan pakai ini).
export function weekOfDay(day) {
  return Math.ceil(Math.max(1, Math.min(TOTAL_DAYS, day)) / SEASON_LENGTH_DAYS);
}

// Bonus musim untuk satu tanaman pada satu musim.
// Return: { isFavorite, growthMult, sellMult }.
//   favorit: growthMult 1.5, sellMult 1.0.
//   luar musim: growthMult 0.75, sellMult 1.5.
export function seasonBonus(crop, seasonId) {
  const seasonName = seasonId.charAt(0).toUpperCase() + seasonId.slice(1);
  const isFavorite = crop.season === seasonName;
  if (isFavorite) {
    return { isFavorite: true, growthMult: 1 + FAVORITE_GROWTH_BONUS, sellMult: 1 };
  }
  return {
    isFavorite: false,
    growthMult: 1 + OFF_SEASON_GROWTH_PENALTY,
    sellMult: 1 + OFF_SEASON_SELL_BONUS,
  };
}

// Harga jual efektif satu tanaman pada satu musim (dipakai market.js).
// Field harga di CROPS bernama `sell` (crops.js, ditulis code lead).
export function seasonSellPrice(crop, seasonId) {
  return Math.round(crop.sell * seasonBonus(crop, seasonId).sellMult);
}

// weather.js — 6 cuaca + ramalan 3 hari (CARNIVOROUS GARDEN).
// Rain = siram gratis +30% kelembapan; Heatwave = -30%/hari; Frost =
// -20% hasil tanpa penutup; Storm = lebih banyak mangsa datang.
// Ramalan deterministik (seeded dari nomor hari) supaya shot driver dan
// probe selalu melihat cuaca yang sama untuk hari yang sama.
// Angka kontrak: DEPTH_DESIGN.md §3.

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', moistureDelta: -15, growthMult: 1, yieldMult: 1, preyMult: 1, note: 'Normal' },
  { id: 'rain', name: 'Rain', moistureDelta: 30, growthMult: 1, yieldMult: 1, preyMult: 1, note: 'Free watering +30% moisture' },
  { id: 'cloudy', name: 'Cloudy', moistureDelta: -5, growthMult: 1, yieldMult: 1, preyMult: 1, note: 'Normal growth, -5% moisture' },
  { id: 'heatwave', name: 'Heatwave', moistureDelta: -30, growthMult: 1, yieldMult: 1, preyMult: 1, note: 'Moisture -30%/day — water twice or plants wilt' },
  { id: 'frost', name: 'Frost', moistureDelta: -15, growthMult: 1, yieldMult: 0.8, preyMult: 1, note: 'Uncovered crops lose 20% yield' },
  { id: 'storm', name: 'Storm', moistureDelta: -15, growthMult: 1, yieldMult: 1, preyMult: 2, note: 'Wind blows in more prey' },
];

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}

// RNG seeded deterministik (mulberry32) — TIDAK Math.random di sim,
// supaya forecast + cuaca hari yang sama selalu sama di tiap run/shot.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Cuaca hari ini, deterministik dari nomor hari (dipakai shot driver +
// sim-check; live game boleh menimpa dengan cuaca yang sudah di-roll).
// KUNCI MUSIM (fix pass C8, 2 Des 20:0x WIB): Frost HANYA Winter
// (hari 22-28) dan Heatwave HANYA Summer (hari 8-14) — DEPTH_DESIGN §3.
// Di luar musimnya, roll yang jatuh ke cuaca itu diganti Cloudy (tetap
// deterministik: hari yang sama selalu memberi cuaca yang sama).
export function weatherForDay(day) {
  const rng = mulberry32(day * 7919 + 13);
  const roll = rng();
  let w;
  if (roll < 0.45) w = 'sunny';
  else if (roll < 0.65) w = 'cloudy';
  else if (roll < 0.8) w = 'rain';
  else if (roll < 0.88) w = 'heatwave';
  else if (roll < 0.95) w = 'storm';
  else w = 'frost';
  if (w === 'frost' && (day < 22 || day > 28)) w = 'cloudy';
  if (w === 'heatwave' && (day < 8 || day > 14)) w = 'cloudy';
  return w;
}

// Ramalan 3 hari ke depan: array 3 id cuaca untuk day+1, day+2, day+3.
// Dipakai HUD ("Tomorrow: RAIN — skip watering, +30% moisture").
export function forecast3Days(day) {
  return [day + 1, day + 2, day + 3].map((d) => weatherForDay(d));
}

// Ramalan yang sama, tapi berpasangan dengan nomor harinya — dipakai
// ui.js untuk merender label "Tomorrow / +2d / +3d" di panel ramalan.
export function forecastLabels(day) {
  return forecast3Days(day).map((weatherId, i) => ({ day: day + 1 + i, weatherId }));
}

// Efek cuaca satu hari terhadap satu bedeng / panen.
// opts: { covered: boolean } — covered = tanaman tertutup (Glasshouse /
// penutup) sehingga Frost tidak memotong hasil.
// Return: { moistureDelta, growthMult, yieldMult, preyMult, note }.
export function weatherEffect(weatherId, opts = {}) {
  const w = weatherById(weatherId);
  const covered = !!opts.covered;
  return {
    moistureDelta: w.moistureDelta,
    growthMult: w.growthMult,
    yieldMult: weatherId === 'frost' && covered ? 1 : w.yieldMult,
    preyMult: w.preyMult,
    note: w.note,
  };
}

// festivals.js — 4 festival musiman, harga jual x1,5 saat festival, spanduk festival.
// Job (FILE_STRUCTURE §2): festivals.js = festival x1,5 + spanduk.
// Kontrak: DEPTH_DESIGN §5–§6 (satu festival per musim) + SHOT_PLAN Shot 2–3.
// Satu festival per musim, masing-masing 1 hari penuh:
//   Spring Bloom Day 6 · Summer Feast Day 12 · Autumn Harvest Day 18 · Winter Frost Fair Day 25.
// PENYELESAIAN KONFLIK DOK (untuk code lead — minta konfirmasi):
//   SHOT_PLAN Shot 3 menulis spanduk "AUTUMN HARVEST TOMORROW" di Day 18,
//   sementara DEPTH_DESIGN §5 menulis "Shot 3 = hari festival Autumn".
//   Diputuskan: festival Autumn = Day 18 (konsisten JUGA dengan Shot 2
//   "Festival in 4 days" di Day 14 -> 18). festivalBanner(18) mengembalikan
//   varian TODAY; varian TOMORROW dipakai H-1 (Day 17). shots.js / ui.js
//   HARUS memanggil festivalBanner(day), jangan hardcode teks spanduk.
// Bonus festival di ledger: extra 50% dari penjualan saat festival dicatat
// market.js ke state.festivalBonus (bukan ke harvestSold). Canon run:
//   festival +270 = 50% dari 540c penjualan dasar saat Autumn Harvest Day 18.
// File ini TIDAK menyimpan koin — hanya tanggal + pengali + teks.
// Interface (CODE_CONTRACT.md): FESTIVALS[4], festivalMultiplier(day),
// festivalBanner(day). Tanggal festival selaras dengan nama festival di
// seasons.js (SEASONS[].festival).

// Pengali harga jual saat festival (sama untuk keempat festival).
export const FESTIVAL_MULT = 1.5;

// Satu festival per musim. `day` = hari kalender 1..28 (seasons.js: 1-7 Spring,
// 8-14 Summer, 15-21 Autumn, 22-28 Winter).
export const FESTIVALS = [
  {
    id: 'spring-bloom',
    name: 'Spring Bloom',
    season: 'Spring',
    day: 6,
    mult: FESTIVAL_MULT,
    blurb: 'Flowers open their jaws — prices x1.5 today!',
  },
  {
    id: 'summer-feast',
    name: 'Summer Feast',
    season: 'Summer',
    day: 12,
    mult: FESTIVAL_MULT,
    blurb: 'A feast for hungry plants — prices x1.5 today!',
  },
  {
    id: 'autumn-harvest',
    name: 'Autumn Harvest',
    season: 'Autumn',
    day: 18,
    mult: FESTIVAL_MULT,
    blurb: 'Lantern harvest — prices x1.5 today!',
  },
  {
    id: 'winter-frost-fair',
    name: 'Winter Frost Fair',
    season: 'Winter',
    day: 25,
    mult: FESTIVAL_MULT,
    blurb: 'Frost fair — prices x1.5 today!',
  },
];

// Festival yang jatuh tepat di `day` (1..28), atau null kalau hari biasa.
export function festivalOnDay(day) {
  return FESTIVALS.find((f) => f.day === day) || null;
}

// True kalau `day` adalah hari festival.
export function isFestivalDay(day) {
  return festivalOnDay(day) !== null;
}

// Pengali harga jual di `day`: 1.5 saat festival, 1 di hari biasa.
// Dipakai market.js saat menjual panen (sellHarvest).
export function festivalMultiplier(day) {
  const fest = festivalOnDay(day);
  return fest ? fest.mult : 1;
}

// Festival berikutnya dari `day` (termasuk hari ini).
// Kembali { festival, daysAway } — daysAway 0 = hari ini festival.
// Dipakai HUD ("Festival in 4 days" di Shot 2, Day 14 -> Autumn Harvest Day 18).
export function nextFestival(day) {
  for (const fest of FESTIVALS) {
    if (fest.day >= day) return { festival: fest, daysAway: fest.day - day };
  }
  return { festival: null, daysAway: -1 };
}

// Berapa hari lagi sampai festival berikutnya (-1 kalau musim sudah lewat Day 25).
export function daysUntilFestival(day) {
  return nextFestival(day).daysAway;
}

// Teks spanduk festival untuk `day`:
//   - hari festival   -> "AUTUMN HARVEST TODAY — prices x1.5"
//   - H-1 festival    -> "AUTUMN HARVEST TOMORROW — prices x1.5"
//   - selain itu      -> null (HUD memakai nextFestival() sebagai gantinya).
export function festivalBanner(day) {
  const today = festivalOnDay(day);
  if (today) return `${today.name.toUpperCase()} TODAY — prices x1.5`;
  const next = nextFestival(day);
  if (next.festival && next.daysAway === 1) {
    return `${next.festival.name.toUpperCase()} TOMORROW — prices x1.5`;
  }
  return null;
}

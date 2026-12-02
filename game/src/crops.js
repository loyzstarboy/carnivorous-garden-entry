// game/src/crops.js — CARNIVOROUS GARDEN: 16 tanaman karnivora x 5 tahap.
// Jadwal panen beda (kriteria 2): 2,3,3,4,4,5,5,6,6,7,8,8,9,10,11,11 hari.
// Harga benih/jual di sini (sumber data) — state.js LEDGER hanya merangkum.
// Famili dipakai rotasi tanah (soil.js): ganti famili = +1.5x hasil.

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Budding', 'SNAPPING'];
export const STAGE_COUNT = 5; // dipakai snap.js (growthStage / STAGE_COUNT)

export const CROPS = [
  { id: 'snapjaw', name: 'Snapjaw', base: 'Venus flytrap', family: 'jaw', harvestDays: 3, water: 'Med', season: 'Spring', seed: 6, sell: 18, preyFav: ['fly'], regrow: false },
  { id: 'pitcher', name: 'Purple Pitcher', base: 'Pitcher plant', family: 'pitcher', harvestDays: 5, water: 'High', season: 'Summer', seed: 10, sell: 30, preyFav: ['fly', 'moth'], regrow: true },
  { id: 'sundew', name: 'Sundew', base: 'Sundew', family: 'dew', harvestDays: 2, water: 'High', season: 'Spring', seed: 4, sell: 12, preyFav: ['aphid'], regrow: false },
  { id: 'cobra', name: 'Cobra Lily', base: 'Cobra lily', family: 'pitcher', harvestDays: 7, water: 'Med', season: 'Summer', seed: 14, sell: 44, preyFav: ['beetle'], regrow: true },
  { id: 'butterwort', name: 'Butterwort', base: 'Butterwort', family: 'dew', harvestDays: 4, water: 'Low', season: 'Spring', seed: 8, sell: 24, preyFav: ['aphid', 'fly'], regrow: false },
  { id: 'bladderwort', name: 'Bladderwort', base: 'Bladderwort', family: 'dew', harvestDays: 6, water: 'High', season: 'Summer', seed: 12, sell: 38, preyFav: ['aphid'], regrow: false },
  { id: 'giant', name: 'Giant Snapjaw', base: 'Flytrap raksasa', family: 'jaw', harvestDays: 8, water: 'Med', season: 'Autumn', seed: 18, sell: 60, preyFav: ['beetle', 'snail'], regrow: false },
  { id: 'blood', name: 'Blood Pitcher', base: 'Pitcher merah', family: 'pitcher', harvestDays: 9, water: 'High', season: 'Autumn', seed: 20, sell: 66, preyFav: ['moth'], regrow: false },
  { id: 'dewdrop', name: 'Dewdrop Trap', base: 'Sundew besar', family: 'dew', harvestDays: 3, water: 'High', season: 'Spring', seed: 6, sell: 20, preyFav: ['fly'], regrow: false },
  { id: 'mawflower', name: 'Mawflower', base: 'Bunga rahang', family: 'jaw', harvestDays: 10, water: 'Med', season: 'Autumn', seed: 22, sell: 74, preyFav: ['snail', 'beetle'], regrow: false },
  { id: 'thornvine', name: 'Thornvine', base: 'Tanaman berduri', family: 'vine', harvestDays: 5, water: 'Low', season: 'Summer', seed: 10, sell: 32, preyFav: ['snail'], regrow: false },
  { id: 'gloom', name: 'Gloom Orchid', base: 'Anggrek gelap', family: 'orchid', harvestDays: 11, water: 'Low', season: 'Winter', seed: 26, sell: 88, preyFav: ['moth'], regrow: false },
  { id: 'flypaper', name: 'Flypaper Fern', base: 'Pakis lengket', family: 'dew', harvestDays: 4, water: 'Med', season: 'Spring', seed: 8, sell: 26, preyFav: ['fly', 'aphid'], regrow: false },
  { id: 'chompkin', name: 'Chompkin', base: 'Labu penggigit', family: 'jaw', harvestDays: 6, water: 'Med', season: 'Autumn', seed: 12, sell: 40, preyFav: ['slug'], regrow: false },
  { id: 'nightshade', name: 'Nightshade Maw', base: 'Maw malam', family: 'jaw', harvestDays: 8, water: 'Low', season: 'Winter', seed: 18, sell: 62, preyFav: ['moth', 'beetle'], regrow: false },
  { id: 'emperor', name: 'Emperor Maw', base: 'Maw raksasa (langka)', family: 'jaw', harvestDays: 11, water: 'Med', season: 'Winter', seed: 30, sell: 100, preyFav: ['fly', 'aphid', 'snail', 'slug', 'beetle', 'moth'], regrow: false },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

// Alias nama yang dipakai seasons.js / market.js: sellPrice + seedPrice.
// (Entri CROPS memakai `seed`/`sell` singkat; alias ini yang dibaca modul lain.)
for (const c of CROPS) { c.seedPrice = c.seed; c.sellPrice = c.sell; }

// Slug file sprite (sprites.js CROP_SLUGS) per crop id — render.js memakai ini.
export const CROP_SLUGS = {
  snapjaw: 'snapjaw', pitcher: 'purple-pitcher', sundew: 'sundew',
  cobra: 'cobra-lily', butterwort: 'butterwort', bladderwort: 'bladderwort',
  giant: 'giant-snapjaw', blood: 'blood-pitcher', dewdrop: 'dewdrop-trap',
  mawflower: 'mawflower', thornvine: 'thornvine', gloom: 'gloom-orchid',
  flypaper: 'flypaper-fern', chompkin: 'chompkin', nightshade: 'nightshade-maw',
  emperor: 'emperor-maw',
};
export function plantSpriteKey(cropId, stage) {
  const slug = CROP_SLUGS[cropId] ?? 'snapjaw';
  const stageName = ['seed', 'sprout', 'young', 'budding', 'snapping'][stage] ?? 'seed';
  return `plants/${slug}-${stageName}`;
}

// Tahap tumbuh 0-4 dari umur hari (matang di harvestDays).
export function growthStage(crop, ageDays) {
  if (ageDays <= 0) return 0;
  const frac = Math.min(ageDays / crop.harvestDays, 1);
  if (frac < 0.2) return 0;
  if (frac < 0.45) return 1;
  if (frac < 0.7) return 2;
  if (frac < 1) return 3;
  return 4; // SNAPPING = matang
}

export function harvestDays(crop) {
  return crop.harvestDays;
}

// Tanaman regrow (Purple Pitcher, Cobra Lily): berbuah lagi tiap 2 hari
// setelah matang, max 4 kali. Mengembalikan true kalau masih bisa regrow.
export function regrowCrop(bed) {
  if (bed.regrowsLeft <= 0) return false;
  bed.regrowsLeft -= 1;
  bed.stage = 3; // kembali ke Budding, matang lagi 2 hari
  bed.dayPlanted = bed.dayPlanted; // umur dihitung ulang oleh night.js
  return true;
}

// Label "Eats: ..." untuk panel tanaman (aturan snap: rahang besar saja
// yang bisa makan Beetle).
export function eatsLabel(crop) {
  return `Eats: ${crop.preyFav.map((p) => p[0].toUpperCase() + p.slice(1)).join(', ')}`;
}

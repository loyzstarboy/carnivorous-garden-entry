// soil.js — air + tanah per bedeng, terbawa antar hari (CARNIVOROUS GARDEN).
// Siram +45% kelembapan per tuang (kapasitas can 24 tuang). Kelembapan
// -15%/hari (Heatwave -30%, Rain +30%). Di bawah 30% tanaman berhenti
// tumbuh 1 hari. Kesuburan -8% per panen; pupuk mangsa +25%, kompos +20%.
// Rotasi: tanaman sama 2 musim = -10% hasil; ganti famili = +1.5x.
// Angka kontrak: DEPTH_DESIGN.md §2.

// Siram: +45% kelembapan per siram (angka SEASONLEDGER).
export const WATER_PER_POUR = 45;
// Kapasitas watering can: 24 tuang, isi ulang gratis di sumur.
export const CAN_CAPACITY = 24;
// Kelembapan turun 15%/hari (cuaca menimpa angka ini — lihat weather.js).
export const MOISTURE_LOSS_PER_DAY = 15;
// Di bawah 30% kelembapan tanaman berhenti tumbuh 1 hari.
export const LOW_MOISTURE_THRESHOLD = 30;
// Kesuburan turun 8% tiap panen.
export const FERTILITY_LOSS_PER_HARVEST = 8;
// Pupuk dari mangsa yang dimakan: +25% kesuburan.
export const PREY_FERTILIZER = 25;
// Kompos (beli 10c): +20% kesuburan.
export const COMPOST_FERTILIZER = 20;
// Rotasi: tanaman sama 2 musim berturut-turut = -10% hasil.
export const SAME_CROP_YIELD_PENALTY = 0.1;
// Ganti famili = hasil ×1.5 (pola ROOTMEMORY).
export const ROTATION_YIELD_BONUS = 1.5;

function clampPct(v) {
  return Math.max(0, Math.min(100, v));
}

// Siram satu bedeng: +45% kelembapan, 1 tuang dari can.
// can: { pours, capacity }. Return { watered, moisture, poursLeft }.
export function waterBed(bed, can) {
  if (can.pours <= 0) {
    return { watered: false, moisture: bed.moisture, poursLeft: 0 };
  }
  can.pours -= 1;
  bed.moisture = clampPct(bed.moisture + WATER_PER_POUR);
  return { watered: true, moisture: bed.moisture, poursLeft: can.pours };
}

// Isi ulang watering can di sumur (gratis, 1 aksi).
export function refillCan(can) {
  can.pours = can.capacity;
  return { pours: can.pours };
}

// Carry antar hari: terapkan efek cuaca ke kelembapan bedeng.
// weather: hasil weatherEffect() — { moistureDelta, ... }.
// Return { moisture, stalled } — stalled = tanaman berhenti tumbuh 1 hari
// karena kelembapan di bawah 30% (ditulis di laporan malam).
export function soilCarryOvernight(bed, weather) {
  bed.moisture = clampPct(bed.moisture + weather.moistureDelta);
  const stalled = bed.moisture < LOW_MOISTURE_THRESHOLD;
  bed.stalled = stalled;
  return { moisture: bed.moisture, stalled };
}

// Kesuburan turun 8% tiap panen (dipanggil night.js / market.js saat panen).
export function harvestFertilityLoss(bed) {
  bed.fertility = clampPct(bed.fertility - FERTILITY_LOSS_PER_HARVEST);
  return { fertility: bed.fertility };
}

// Pupuk dari mangsa yang dimakan: +25% kesuburan (snap.js memanggil ini
// lewat resolveSnap; fungsi ini versi standalone untuk night.js / probe).
export function applyPreyFertilizer(bed) {
  bed.fertility = clampPct(bed.fertility + PREY_FERTILIZER);
  return { fertility: bed.fertility };
}

// Kompos (beli 10c): +20% kesuburan.
export function applyCompost(bed) {
  bed.fertility = clampPct(bed.fertility + COMPOST_FERTILIZER);
  return { fertility: bed.fertility };
}

// Bonus rotasi saat menanam tanaman baru di bedeng ini.
// bed mencatat: lastFamily (famili tanaman musim lalu) dan
// sameFamilySeasons (berapa musim berturut-turut famili yang sama).
//   famili sama 2 musim berturut-turut -> hasil ×0.9 (-10%).
//   ganti famili (bedeng pernah ditanami famili lain) -> hasil ×1.5.
//   bedeng baru / famili sama musim pertama -> ×1.0.
// Return { yieldMult, reason }. TIDAK mengubah bed; pemanggil mencatat
// penanaman lewat recordPlanting() setelah menanam.
export function rotationBonus(bed, newCrop) {
  if (!bed.lastFamily) {
    return { yieldMult: 1, reason: 'first planting' };
  }
  if (newCrop.family === bed.lastFamily && bed.sameFamilySeasons >= 2) {
    return { yieldMult: 1 - SAME_CROP_YIELD_PENALTY, reason: 'same family 2 seasons — -10% yield' };
  }
  if (newCrop.family !== bed.lastFamily) {
    return { yieldMult: ROTATION_YIELD_BONUS, reason: 'rotated family — +1.5x yield' };
  }
  return { yieldMult: 1, reason: 'same family, first repeat' };
}

// Catat penanaman ke jejak rotasi bedeng (dipanggil saat menanam).
// seasonId: 'spring' | 'summer' | 'autumn' | 'winter' (dari dayToSeason).
// sameFamilySeasons menghitung musim berturut-turut dengan famili yang
// sama — penalti -10% (rotationBonus) aktif saat nilainya >= 2.
export function recordPlanting(bed, crop, seasonId) {
  if (bed.lastFamily === crop.family) {
    bed.sameFamilySeasons += 1;
  } else {
    bed.lastFamily = crop.family;
    bed.sameFamilySeasons = 1;
  }
  bed.lastSeason = seasonId;
  return { lastFamily: bed.lastFamily, sameFamilySeasons: bed.sameFamilySeasons };
}

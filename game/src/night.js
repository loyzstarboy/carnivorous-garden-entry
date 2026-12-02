// night.js — CARNIVOROUS GARDEN: laporan malam + End Day.
// Tiap End Day: tanaman tumbuh (musim + cuaca), kelembapan terbawa antar
// hari (soil.js), mangsa menggigit kalau timer habis (snap.js), order
// kedaluwarsa (orders.js), lalu laporan malam yang angkanya menutup dengan
// ledger ("Night falls on Summer Day 8/28").
// Angka kontrak: DEPTH_DESIGN §6.

import { growthStage } from './crops.js';
import { dayToSeason, seasonBonus } from './seasons.js';
import { weatherEffect, weatherForDay } from './weather.js';
import { soilCarryOvernight } from './soil.js';
import { preyBiteTimer, preyById } from './prey.js';
import { snapMiss } from './snap.js';
import { expireOrders } from './orders.js';

// Majukan satu hari: tumbuh + kelembapan + gigitan mangsa + order expired.
// Return ringkasan { grew, matured, bitten, expired, coinsToday,
// preyCoinsToday, preyToday, problems } untuk nightReport.
// REVISI coder B (alasan: header file ini mengklaim 3 hal yang kodenya
// belum lakukan — laporkan ke code lead):
//   1. Judul laporan off-by-one: endDay menaikkan hari DULU lalu
//      nightReport memakai hari BARU ("Day 9" untuk malam Day 8).
//      Sekarang judul memakai hari yang baru berakhir (endedDay).
//   2. expireOrders tidak pernah dipanggil di mana pun (grep) — order
//      telat tidak pernah EXPIRED. Sekarang dipanggil di sini, setelah
//      hari maju (deadlineDay = hari terakhir menyelesaikan).
//   3. Laporan tidak punya angka harian (W koin, Z dimakan hari ini) —
//      hanya kumulatif. Sekarang ada delta harian yang menutup dengan
//      ledger (coinsToday = selisih gold sejak awal hari).
//   4. snapMiss dipanggil dengan damage hardcode 1 — sekarang memakai
//      tipe mangsa asli (Snail/Slug -2 tahap, DEPTH_DESIGN §4).
export function endDay(state) {
  const season = dayToSeason(state.day);
  const weather = weatherEffect(state.weather.toLowerCase(), {
    covered: state.ownedUpgrades.includes('glasshouse'),
  });
  let grew = 0, matured = 0;
  const problems = [];
  for (const bed of state.beds) {
    const carry = soilCarryOvernight(bed, weather);
    if (carry.stalled) {
      problems.push(`Bed ${bed.col + 1}x${bed.row + 1} stopped — low moisture`);
      continue; // di bawah 30% kelembapan = berhenti tumbuh 1 hari
    }
    if (!bed.crop) continue;
    const bonus = seasonBonus(bed.crop, season.id);
    const before = growthStage(bed.crop, bed.daysGrown);
    bed.daysGrown += 1 * bonus.growthMult * weather.growthMult;
    const after = growthStage(bed.crop, bed.daysGrown);
    if (after > before) grew += 1;
    if (after === 4 && before < 4) matured += 1;
    bed.stage = after;
  }
  // Mangsa yang sedang menggigit: timer habis -> gigitan mendarat.
  // Kerusakan memakai tipe mangsa ASLI (Snail/Slug -2 tahap, §4) — bukan
  // hardcode -1.
  let bitten = 0;
  for (const prey of state.prey) {
    if (preyBiteTimer(prey, 86400)) { // End Day = lompat ke gigitan
      const bed = state.beds[prey.targetBed];
      const preyType = preyById(prey.typeId);
      if (bed?.crop && preyType) {
        const miss = snapMiss(bed, preyType);
        bitten += 1;
        problems.push(`${bed.crop.name} bitten — lost ${miss.stagesLost} stage${miss.stagesLost > 1 ? 's' : ''}`);
      }
    }
  }
  state.prey = state.prey.filter((p) => p.state === 'approaching' || p.state === 'biting');
  // Hari yang BARU BERAKHIR (judul laporan memakai hari ini, bukan hari baru).
  const endedDay = state.day;
  const endedSeason = state.season;
  const coinsToday = state.gold - (state.goldAtDayStart ?? 200);
  const preyCoinsToday = state.preyCoins - (state.preyCoinsAtDayStart ?? 0);
  const preyToday = state.preyEaten - (state.preyAtDayStart ?? 0);
  state.day = Math.min(28, state.day + 1);
  const next = dayToSeason(state.day);
  state.season = next.name;
  // Cuaca hari baru (deterministik dari nomor hari — weather.js).
  const nextWeatherId = weatherForDay(state.day);
  state.weather = nextWeatherId.charAt(0).toUpperCase() + nextWeatherId.slice(1);
  // Order lewat deadline -> EXPIRED (deadlineDay < hari baru). Dipanggil
  // SETELAH hari maju supaya deadlineDay = hari terakhir menyelesaikan.
  const expired = expireOrders(state);
  for (const e of expired) problems.push(`Order ${e.orderId} EXPIRED`);
  // Penanda awal hari baru (untuk delta koin/mangsa laporan besok malam).
  state.goldAtDayStart = state.gold;
  state.preyCoinsAtDayStart = state.preyCoins;
  state.preyAtDayStart = state.preyEaten;
  state.nightLog.push({ day: endedDay, season: endedSeason, grew, matured, bitten, expired: expired.map((e) => e.orderId), coinsToday, preyCoinsToday, preyToday, problems });
  return { grew, matured, bitten, expired, coinsToday, preyCoinsToday, preyToday, problems };
}

// Laporan malam: teks rapi untuk layar / HUD ("Night falls on ...").
// Judul memakai hari yang BARU BERAKHIR (last.day/last.season) — bukan hari
// baru, supaya "Night falls on Summer Day 8/28" benar saat End Day ditekan
// di Day 8. Angka harian menutup dengan ledger: coinsToday = selisih
// state.gold sejak awal hari; preyToday = mangsa dimakan hari ini.
export function nightReport(state) {
  const last = state.nightLog[state.nightLog.length - 1];
  const titleDay = last?.day ?? state.day;
  const titleSeason = last?.season ?? state.season;
  const lines = [`Night falls on ${titleSeason} Day ${titleDay}/28`];
  if (last) {
    lines.push(`${last.grew} crops grew 1 stage, ${last.matured} ripened by dawn`);
    lines.push(`${last.preyToday ?? state.preyEaten} prey eaten today (+${last.preyCoinsToday ?? state.preyCoins}c)`);
    const coinsToday = last.coinsToday ?? 0;
    lines.push(`Coins today: ${coinsToday >= 0 ? '+' : ''}${coinsToday}c (total ${state.gold}c)`);
    if (last.expired && last.expired.length > 0) lines.push(`${last.expired.length} order(s) EXPIRED: ${last.expired.join(', ')}`);
    for (const p of last.problems.slice(0, 3)) lines.push(`! ${p}`);
  }
  if (last && last.problems.length === 0) lines.push('No problems — a quiet night.');
  return lines;
}

// market.js — harga mingguan HOT/LOW, permintaan mingguan x1,5, beli/jual.
// Job (FILE_STRUCTURE §2 + CODE_CONTRACT.md): market.js = harga + permintaan
// mingguan, beli benih / jual panen / kompos.
// Kontrak angka: DEPTH_DESIGN §5 (pasar + permintaan) + §9 (ledger).
// Harga dasar benih/jual MILIK crops.js (CROPS) — file ini hanya memberi
// label minggu + pengali. Angka ekonomi lain HANYA dari state.js.
//
// REVISI vs skeleton code lead (alasan: kontrak + konsistensi shot):
//   1. sellHarvest(state, cropId, n) — sesuai CODE_CONTRACT (3 argumen).
//      Skeleton lama butuh (state, cropId, n, seasonId, festivalMult);
//      musim + festival sekarang dibaca dari state (state.season,
//      state.day) supaya main.js tidak bisa salah memanggilnya.
//   2. Label HOT/LOW minggu 3 DIPERBAIKI: tabel eksplisit, bukan hash.
//      Hash lama memberi Snapjaw LOW + Purple Pitcher Steady di minggu 3,
//      padahal SHOT_PLAN Shot 3 + STAGING ui.js menulis Snapjaw Steady,
//      Purple Pitcher HOT, Emperor Maw LOW. Tabel di bawah cocok dengan
//      keduanya (cek: coder-b-check.mjs).
//   3. Bonus festival dipisah ke state.festivalBonus (bukan menempel di
//      harvestSold) supaya tally Shot 4 menutup: festival +270 = 50% dari
//      540c penjualan dasar saat Autumn Harvest Day 18.
//   4. Ditambah buySeeds + buyCompost (tidak ada di tabel kontrak, tapi
//      tidak ada file lain yang memilikinya; ledger.seeds -120 dan
//      ledger.compost -40 butuh jalurnya).
//
// Panel pasar menampilkan harga DASAR benih/jual + label HOT/LOW (contoh
// SHOT_PLAN Shot 3: "Snapjaw 6c/18c Steady, Purple Pitcher 10c/30c HOT,
// Emperor Maw 30c/100c LOW"). Harga jual AKTUAL = dasar x pengali
// (season x demand x festival) — field `sellNow` di priceFor().

import { CROPS, cropById } from './crops.js';
import { weekOfDay, seasonBonus } from './seasons.js';
import { festivalMultiplier } from './festivals.js';

// Harga kompos: 10c per kantong (DEPTH_DESIGN §9: compost -40 = 4 x 10c).
export const COMPOST_PRICE = 10;

// Tanaman yang diburu tiap minggu (x1,5): W1 Sundew, W2 Snapjaw,
// W3 Mawflower, W4 Emperor Maw (pola SEASONLEDGER).
export const WEEKLY_DEMAND_CROP = { 1: 'sundew', 2: 'snapjaw', 3: 'mawflower', 4: 'emperor' };

// Label HOT/LOW per minggu — TABEL EKSPLISIT (bukan hash) supaya Shot 3
// + STAGING ui.js selalu cocok: minggu 3 = Snapjaw Steady, Purple Pitcher
// HOT, Emperor Maw LOW. ID tanaman = id CROPS (crops.js): 'pitcher' =
// Purple Pitcher, 'emperor' = Emperor Maw, 'dewdrop' = Dewdrop Trap.
export const WEEKLY_MARKET = {
  1: { hot: ['sundew', 'cobra'], low: ['snapjaw', 'thornvine'] },
  2: { hot: ['snapjaw', 'bladderwort'], low: ['butterwort', 'gloom'] },
  3: { hot: ['pitcher', 'mawflower'], low: ['emperor', 'dewdrop'] },
  4: { hot: ['emperor', 'nightshade'], low: ['snapjaw', 'sundew'] },
};

// Harga mingguan minggu `week`: [{ id, name, seed, sell, tag }] —
// seed/sell = harga DASAR (yang tampil di panel pasar), tag = HOT/LOW/Steady.
export function weeklyPrices(week) {
  const w = Math.max(1, Math.min(4, week));
  const market = WEEKLY_MARKET[w];
  return CROPS.map((c) => {
    const tag = market.hot.includes(c.id) ? 'HOT' : (market.low.includes(c.id) ? 'LOW' : 'Steady');
    return { id: c.id, name: c.name, seed: c.seedPrice, sell: c.sellPrice, tag };
  });
}

// Permintaan minggu ini: { cropId, name, mult, week, label }.
// Label dipakai HUD/panel: "Week 3: Mawflower x1.5".
export function weeklyDemand(week) {
  const w = Math.max(1, Math.min(4, week));
  const crop = cropById(WEEKLY_DEMAND_CROP[w]);
  return { cropId: crop.id, name: crop.name, mult: 1.5, week: w, label: `Week ${w}: ${crop.name} x1.5` };
}

// Harga jual satu unit tanaman `cropId` pada state sekarang:
//   sellPrice x seasonMult (luar musim +50%) x demandMult (x1,5) x festivalMult (x1,5).
// Return { priceEach, baseEach, seasonMult, demandMult, festivalMult } —
// baseEach = harga TANPA festival (dipakai memisah bonus festival).
export function sellPriceFor(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { priceEach: 0, baseEach: 0, seasonMult: 1, demandMult: 1, festivalMult: 1 };
  const week = weekOfDay(state.day);
  const demand = weeklyDemand(week);
  const demandMult = demand.cropId === cropId ? demand.mult : 1;
  const seasonMult = seasonBonus(crop, String(state.season || 'Spring').toLowerCase()).sellMult;
  const festivalMult = festivalMultiplier(state.day);
  const baseEach = Math.round(crop.sellPrice * seasonMult * demandMult);
  return {
    priceEach: Math.round(baseEach * festivalMult),
    baseEach,
    seasonMult,
    demandMult,
    festivalMult,
  };
}

// Jual panen: n unit tanaman cropId. Koin masuk state.gold + state.harvestSold.
// Bonus festival (extra 50% saat festival) dicatat TERPISAH ke
// state.festivalBonus supaya tally Shot 4 menutup (festival +270).
// state.salesByCrop[cropId] dicatat untuk tally per tanaman (victory.js).
// Return { coins, priceEach, base, festivalBonus }.
export function sellHarvest(state, cropId, n) {
  const crop = cropById(cropId);
  if (!crop) return { coins: 0, priceEach: 0, base: 0, festivalBonus: 0, ok: false, reason: `unknown crop: ${cropId}` };
  if (!(n > 0)) return { coins: 0, priceEach: 0, base: 0, festivalBonus: 0, ok: false, reason: 'n must be > 0' };
  const price = sellPriceFor(state, cropId);
  const base = price.baseEach * n;
  const coins = price.priceEach * n;
  const festivalBonus = coins - base;
  state.gold += coins;
  state.harvestSold += coins;
  state.festivalBonus += festivalBonus;
  state.salesByCrop = state.salesByCrop || {};
  state.salesByCrop[cropId] = (state.salesByCrop[cropId] || 0) + n;
  // Penghitung top-level (gaya state.js: harvestSold, festivalBonus, ...).
  // feats.js membaca state.salesCount / state.festivalSales langsung.
  state.salesCount = (state.salesCount || 0) + 1;
  if (festivalBonus > 0) {
    state.festivalSales = (state.festivalSales || 0) + coins;
  }
  return { coins, priceEach: price.priceEach, base, festivalBonus, ok: true };
}

// Beli benih: n pack tanaman cropId seharga seed x n.
// Koin keluar dari state.gold; state.seedsBought += n (tally: seeds -120).
export function buySeeds(state, cropId, n) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, reason: `unknown crop: ${cropId}` };
  if (!(n > 0)) return { ok: false, reason: 'n must be > 0' };
  const cost = crop.seedPrice * n;
  if ((state.gold || 0) < cost) {
    return { ok: false, reason: `need ${cost}c, have ${state.gold || 0}c` };
  }
  state.gold -= cost;
  state.seedsBought += n;
  return { ok: true, cropId, cropName: crop.name, qty: n, cost, gold: state.gold };
}

// Beli kompos: 10c per kantong (COMPOST_PRICE). Koin keluar dari state.gold;
// state.compostBought += n (tally: compost -40 = 4 x 10c). Efek +20%
// kesuburan saat dipakai ada di soil.js (applyCompost).
export function buyCompost(state, n = 1) {
  if (!(n > 0)) return { ok: false, reason: 'n must be > 0' };
  const cost = COMPOST_PRICE * n;
  if ((state.gold || 0) < cost) {
    return { ok: false, reason: `need ${cost}c, have ${state.gold || 0}c` };
  }
  state.gold -= cost;
  state.compostBought += n;
  return { ok: true, qty: n, cost, gold: state.gold };
}

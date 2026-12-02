// ui.js — HUD, kalender, panel (game-ui-ux skill: anchor, skala, kontras).
// SEMUA teks/angka dirender KODE (canvas text), bukan gambar. Angka ekonomi
// dibaca dari state.js (LEDGER, GOAL, goldAtDay, SHOT_PREY), perilaku mangsa
// dari prey.js (PREY_TYPES), ramalan dari weather.js (forecast3Days). File ini
// TIDAK punya angka ekonomi sendiri. Data pasar/order/upgrade/tally = LIVE
// dari market.js / orders.js / upgrades.js / victory.js (STAGING dihapus
// Code Lead 2 Des 19:35 WIB — jangan kembalikan salinan DEPTH_DESIGN).
// Canvas 1280x800. Cover max 8 blok angka (DEPTH_DESIGN §10): HUD 5 blok
// (koin, hari, goal, air, prey) + panel kanan 3 blok (kalender, seed, basket).
import { PALETTE, themeForWeather } from './palette.js';
import { drawSprite } from './sprites.js';
import { LEDGER, LEDGER_FINAL, GOAL, goldAtDay, SHOT_PREY, PREY_COIN_AVG, computeSnapRate } from './state.js';
import { PREY_TYPES } from './prey.js';
import { forecast3Days, weatherById } from './weather.js';
import { weeklyPrices, weeklyDemand } from './market.js';
import { ORDERS } from './orders.js';
import { nextFestival } from './festivals.js';
import { upgradePanelRows } from './upgrades.js';
import { PER_CROP_TALLY } from './victory.js';
import { featById } from './feats.js';
import { weekOfDay } from './seasons.js';
import { cropById } from './crops.js';

export const UI_W = 1280, UI_H = 800;
export const PANEL_X = 832;            // panel kanan = 35% lebar (448px, ref V4)
export const PANEL_W = 1280 - PANEL_X - 8;
export const FEAT_TOTAL = 20;          // DEPTH_DESIGN §8: 20 feats

// --- Data live pasar/order/upgrade/tally (pengganti STAGING, 19:35 WIB). ---
// Harga + demand dari market.js, order dari orders.js, upgrade (+OWNED) dari
// upgrades.js, tally per tanaman dari victory.js (jumlah = 1.480c = sales).
// Panel pasar HANYA muat 6 baris (h=300): 6 tanaman kurasi yang sama dengan
// contoh SHOT_PLAN Shot 3 (Snapjaw Steady, Pitcher HOT, Emperor LOW, ...).
// Panel order menampilkan 3 order FEATURED (Madame Bramble, Chef Nettle,
// Paman Kumbang — SHOT_PLAN Shot 3), bukan order minggu berjalan.
// Panel upgrade HANYA muat 6 baris (h=330): 6 pertama (Sprinkler +
// Nectar Lure OWNED di shot 3 ada di 6 pertama).
const MARKET_SIX = ['snapjaw', 'pitcher', 'sundew', 'cobra', 'emperor', 'mawflower'];
function liveMarket(day) {
  const all = weeklyPrices(weekOfDay(day));
  return MARKET_SIX.map((id) => all.find((m) => m.id === id)).filter(Boolean);
}
function liveDemand(day) { return weeklyDemand(weekOfDay(day)).label; }
function liveOrders(day) {
  // 4 order FEATURED (Madame Bramble, Chef Nettle, Paman Kumbang,
  // Dr. Venus) — panel strip shot 3 memuat 4; panel lama memuat 3 pertama.
  return ORDERS.slice(0, 4).map((o) => ({
    name: o.name, qty: o.qty, crop: cropById(o.cropId)?.name ?? o.cropId,
    reward: o.reward, daysLeft: o.deadlineDays,
  }));
}
function liveUpgrades(state) { return upgradePanelRows(state).slice(0, 6); }

// resolveGame(state): state dari state.js (createGameState / shots.js staging)
// -> view untuk semua render. Field yang belum diisi state fallback ke angka
// kanon state.js (goldAtDay / SHOT_PREY), BUKAN karangan ui.js.
export function resolveGame(s) {
  const src = s || (typeof window !== 'undefined' ? window.__gameState : null) || {};
  const day = src.day ?? 8;
  const preyEaten = src.preyEaten ?? SHOT_PREY[day] ?? 0;
  const preyMissed = src.preyMissed ?? 0;
  const ledger = {};
  for (const r of LEDGER) ledger[r.key] = r.value;
  ledger.final = LEDGER_FINAL;
  const feats = Array.isArray(src.feats)
    ? { unlocked: src.feats.length, total: FEAT_TOTAL, recent: src.feats.slice(-3).map((id) => featById(id)?.name ?? id) }
    : { unlocked: 16, total: FEAT_TOTAL, recent: ['Hungry Ten', 'Festival Star', 'Order Complete'] };
  const fc = forecast3Days(day).map((id) => weatherById(id));
  return {
    day, season: src.season ?? 'Summer', weather: src.weather ?? 'Sunny', isNight: !!src.isNight,
    coins: src.gold ?? src.coins ?? goldAtDay(day), goal: GOAL,
    water: { current: typeof src.water === 'number' ? src.water : (src.water?.current ?? 18), max: src.waterCap ?? src.water?.max ?? 24 },
    preyEaten, preyMissed, preyCoins: src.preyCoins ?? preyEaten * PREY_COIN_AVG,
    snapRate: src.snapRate || computeSnapRate({ preyEaten, preyMissed }),
    seeds: src.seeds ?? src.seedPouch ?? 12, basket: src.basket ?? src.harvestBasket ?? 5,
    // Forecast dipotong di ' — ' pertama (G-1 19:40 WIB): note heatwave
    // "Moisture -30%/day — water twice or plants wilt" sepanjang ~70 char
    // meluber keluar panel kalender 440px dan terpotong di tepi kanvas.
    forecast: src.forecast ?? `Tomorrow: ${fc[0].name.toUpperCase()} — ${fc[0].note.split(' — ')[0]}`,
    ledger, feats, market: src.market ?? liveMarket(day), demand: src.demand ?? liveDemand(day),
    orders: src.orders ?? liveOrders(day), upgrades: src.upgrades ?? liveUpgrades(src), perCrop: src.perCrop ?? PER_CROP_TALLY,
  };
}
export function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
export const signed = (n) => (n >= 0 ? '+' : '-') + fmt(Math.abs(n));

// --- Primitif panel ---
export function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.fillStyle = PALETTE.parchment; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  if (title) { ctx.fillStyle = PALETTE.ink; ctx.font = '900 20px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(title, x + 14, y + 28); }
  ctx.restore();
}
export function chip(ctx, x, y, text, bg, fg = PALETTE.white) {
  ctx.save(); ctx.font = '900 15px sans-serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y, w, 24, 12); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.fillText(text, x + w / 2, y + 17);
  ctx.restore(); return w;
}

// --- Headline twist: huruf TERBESAR di cover — DUA BARIS 100px di capture
// (fix C7: 80px -> 90px -> 100px; glif ~85px capture = ~51px skala juri,
// syarat SHOT_PLAN >=48px; sebelumnya 73px capture = 43,8px skala juri).
// Satu baris 100px ("YOUR PLANTS BITE BACK" ~1180px) TIDAK muat di lebar
// kebun 800px; dua baris ("YOUR PLANTS" / "BITE BACK", ~645px) muat.
// Box y=70..260: di bawah HUD (8..64) dan tidak menyentuh kalender (x<832).
export function renderHeadline(ctx, text = 'YOUR PLANTS BITE BACK', y = 150) {
  ctx.save();
  ctx.font = '900 100px sans-serif';
  ctx.textAlign = 'center';
  const parts = text.split(' ');
  const mid = Math.ceil(parts.length / 2);
  const line1 = parts.slice(0, mid).join(' ');
  const line2 = parts.slice(mid).join(' ');
  const w = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width);
  const x = (PANEL_X + 8) / 2;
  ctx.lineWidth = 10; ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(line1, x, y); ctx.fillStyle = PALETTE.bloodRed; ctx.fillText(line1, x, y);
  ctx.strokeText(line2, x, y + 92); ctx.fillText(line2, x, y + 92);
  ctx.restore();
  return { x: x - w / 2, y: y - 80, w, h: 190 };
}

// --- Headline Opsi B (Fase 2b, 3 Des ~02:55 WIB): EMPAT BARIS 100px di
// kolom kanan (x~877..1227), di bawah basket (y464) — DIPINDAH, bukan
// dikecilkan: font TETAP 100px (C7 tidak berubah), box ~350x320.
// Kenapa 4 baris, bukan 3: "BITE BACK" 100px ~522px TIDAK muat di kolom
// kanan (448px); pecahan terlebar yang muat adalah "PLANTS" ~350px.
// Leading 80px (bukan 92): semua baris huruf kapital tanpa descender,
// jadi tidak ada tabrakan antar-baris. Kenapa pindah: kebun shot 1 naik
// (OY 417->240, greenTop 292->~99) supaya langit <=15% — headline 2-baris
// di atas (box y70..260) akan menutupi tanaman (greenTop 99 < 260).
// Kolom kanan adalah satu-satunya zona kosong: kalender/seed/basket
// berakhir y464, headline 4-baris y475..795 tidak menutupi tanaman,
// label, gardener, atau panel. Dipakai HANYA shot 1; live (shot 0)
// tetap renderHeadline 2-baris.
export function renderHeadline3(ctx, text = 'YOUR PLANTS BITE BACK', y = 545) {
  ctx.save();
  ctx.font = '900 100px sans-serif';
  ctx.textAlign = 'center';
  const lines = ['YOUR', 'PLANTS', 'BITE', 'BACK'];
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const x = (PANEL_X + 1280) / 2;
  ctx.lineWidth = 10; ctx.strokeStyle = PALETTE.ink;
  lines.forEach((line, i) => {
    ctx.strokeText(line, x, y + i * 80);
    ctx.fillStyle = PALETTE.bloodRed; ctx.fillText(line, x, y + i * 80);
  });
  ctx.restore();
  return { x: x - w / 2, y: y - 70, w, h: 320 };
}

// --- HUD atas: 5 blok angka, semua dari state.js via resolveGame(). ---
export function renderHUD(ctx, game, opts = {}) {
  const g = resolveGame(game), theme = themeForWeather(g.weather, g.isNight);
  ctx.save();
  ctx.fillStyle = theme.hudBg; ctx.beginPath(); ctx.roundRect(8, 8, UI_W - 16, 56, 12); ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  drawSprite(ctx, 'ui/icon-coin', 40, 44, 28, 28);
  ctx.font = '900 28px sans-serif'; ctx.fillStyle = PALETTE.coinYellow; ctx.fillText(`${fmt(g.coins)}c`, 62, 38);
  ctx.fillStyle = PALETTE.white; ctx.font = '900 24px sans-serif'; ctx.fillText(`${g.season} Day ${g.day} of 28`, 230, 38);
  ctx.font = '700 20px sans-serif'; ctx.fillText(`Goal ${fmt(g.goal)}c  ${fmt(g.coins)}/${fmt(g.goal)}`, 480, 38);
  drawSprite(ctx, 'ui/icon-can', 770, 44, 26, 26);
  ctx.font = '900 22px sans-serif'; ctx.fillStyle = PALETTE.waterBlue; ctx.fillText(`${g.water.current}/${g.water.max}`, 790, 38);
  drawSprite(ctx, 'ui/icon-prey', 910, 44, 26, 26);
  ctx.fillStyle = PALETTE.white; ctx.font = '900 20px sans-serif'; ctx.fillText(`PREY EATEN ${g.preyEaten} · ${signed(g.preyCoins)}c`, 930, 38);
  if (opts.snapRate !== false && g.snapRate > 0) { ctx.fillStyle = PALETTE.acidGreen; ctx.font = '700 18px sans-serif'; ctx.fillText(`SNAP ${g.snapRate}%`, 930, 56); }
  ctx.restore();
  return { x: 8, y: 8, w: UI_W - 16, h: 56 };
}

// --- Kalender 28 hari: Spring 1-7, Summer 8-14, Autumn 15-21, Winter 22-28. ---
const SEASON_ROWS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const SEASON_COLORS = { Spring: '#7ED957', Summer: '#FFD93D', Autumn: '#FF9F43', Winter: '#4FC3F7' };
export function renderCalendar(ctx, game, x = PANEL_X, y = 72, w = PANEL_W) {
  const g = resolveGame(game), h = 240;
  panel(ctx, x, y, w, h, 'SEASON CALENDAR');
  const cell = (w - 28) / 7, top = y + 44;
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = SEASON_COLORS[SEASON_ROWS[row]]; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(SEASON_ROWS[row].toUpperCase(), x + 14, top + row * 40 + 14);
    for (let col = 0; col < 7; col++) {
      const day = row * 7 + col + 1, cx = x + 14 + col * cell, cy = top + row * 40, isToday = day === g.day;
      ctx.save();
      // Kotak pop-up 3D seperti referensi V4: bayangan bawah + isi terang.
      ctx.fillStyle = 'rgba(36,22,51,0.25)'; ctx.beginPath(); ctx.roundRect(cx + 2, cy + 3, cell - 6, 32, 6); ctx.fill();
      ctx.fillStyle = isToday ? PALETTE.coinYellow : '#FFFFFF'; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = isToday ? 3 : 1.5;
      ctx.beginPath(); ctx.roundRect(cx, cy, cell - 6, 32, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.ink; ctx.font = isToday ? '900 16px sans-serif' : '700 14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(day), cx + (cell - 6) / 2, cy + 21); ctx.restore();
    }
  }
  // Ramalan + hitung mundur festival (C9a, fix pass 2 Des 20:0x WIB):
  // "Festival in 4 days" (Day 14 -> Autumn Harvest Day 18) sebelumnya
  // tidak ada di HUD mana pun. festivals.js nextFestival() yang menghitung.
  ctx.fillStyle = PALETTE.ink; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(g.forecast, x + 14, y + h - 30);
  const nf = nextFestival(g.day);
  if (nf.festival) {
    const festText = nf.daysAway === 0
      ? `Festival TODAY — ${nf.festival.name}`
      : `Festival in ${nf.daysAway} days — ${nf.festival.name}`;
    ctx.fillStyle = PALETTE.purple; ctx.font = '900 14px sans-serif';
    ctx.fillText(festText, x + 14, y + h - 12);
  }
  return { x, y, w, h };
}

// --- Seed pouch (x12) + harvest basket (x5): inventory kriteria 1. ---
function inventoryRow(ctx, icon, label, count, y) {
  panel(ctx, PANEL_X, y, PANEL_W, 64, '');
  drawSprite(ctx, icon, PANEL_X + 26, y + 44, 36, 36);
  ctx.fillStyle = PALETTE.ink; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(label, PANEL_X + 52, y + 34);
  ctx.font = '900 26px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`x${count}`, PANEL_X + PANEL_W - 16, y + 40);
  return { x: PANEL_X, y, w: PANEL_W, h: 64 };
}
export function renderSeedPouch(ctx, game, y = 324) { return inventoryRow(ctx, 'ui/icon-seed', 'SEED POUCH', resolveGame(game).seeds, y); }
export function renderHarvestBasket(ctx, game, y = 400) { return inventoryRow(ctx, 'ui/icon-basket', 'HARVEST BASKET', resolveGame(game).basket, y); }

// --- Panel pasar (shot 3): harga mingguan HOT/LOW + demand + order. ---
// h = tinggi panel: 300 = panel lama (tengah), 310 = strip bawah (fix C2).
// Saat hujan (shot 3, Rain), footer menampilkan kelembapan + efek hujan
// sebagai TEKS (C9b): "SOAKED 100% · Rain — free watering +30%" —
// sebelumnya hanya bar kelembapan tipis + hujan visual, tanpa teks.
export function renderMarketPanel(ctx, game, x = 24, y = 170, w = 560, h = 300) {
  const g = resolveGame(game);
  panel(ctx, x, y, w, h, 'WEEKLY MARKET');
  ctx.fillStyle = PALETTE.purple; ctx.font = '900 18px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(g.demand, x + 14, y + 56);
  let cy = y + 84;
  for (const m of g.market) {
    ctx.fillStyle = PALETTE.ink; ctx.font = '700 18px sans-serif'; ctx.fillText(m.name, x + 14, cy);
    ctx.textAlign = 'right'; ctx.fillText(`${m.seed}c / ${m.sell}c`, x + w - 90, cy); ctx.textAlign = 'left';
    const tagBg = m.tag === 'HOT' ? PALETTE.bloodRed : (m.tag === 'LOW' ? PALETTE.waterBlue : PALETTE.acidGreen);
    chip(ctx, x + w - 76, cy - 18, m.tag, tagBg); cy += 32;
  }
  if (g.weather === 'Rain') {
    const beds = game.beds ?? [];
    const soaked = beds.length ? Math.round(beds.reduce((a, b) => a + b.moisture, 0) / beds.length) : 100;
    const rain = weatherById('rain');
    const rainNote = rain.note.replace(' moisture', '');
    const footer = `SOAKED ${soaked}% · ${rain.name} — ${rainNote.charAt(0).toLowerCase() + rainNote.slice(1)}`;
    ctx.fillStyle = PALETTE.waterBlue; ctx.font = '900 16px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(footer, x + 14, y + h - 22);
  }
  return { x, y, w, h };
}
export function renderOrdersPanel(ctx, game, x = 24, y = 486, w = 560, h = 150) {
  const g = resolveGame(game);
  panel(ctx, x, y, w, h, 'ORDERS');
  if (h >= 240) {
    // Strip bawah (fix C2, shot 3): 4 order, dua baris tiap order
    // (nama+jumlah / hadiah+deadline) + footer — satu baris tidak muat
    // di lebar strip 424px tanpa tumpang tindih.
    let cy = y + 58;
    for (const o of g.orders.slice(0, 4)) {
      ctx.fillStyle = PALETTE.ink; ctx.font = '700 17px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`${o.name} — ${o.qty} ${o.crop}`, x + 14, cy);
      ctx.fillStyle = PALETTE.ink; ctx.font = '700 15px sans-serif';
      ctx.fillText(`+${o.reward}c · ${o.daysLeft} days left`, x + 14, cy + 20);
      cy += 58;
    }
    ctx.fillStyle = PALETTE.purple; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${ORDERS.length} orders this season — refresh weekly`, x + 14, y + h - 14);
  } else {
    let cy = y + 56;
    for (const o of g.orders.slice(0, 3)) {
      ctx.fillStyle = PALETTE.ink; ctx.font = '700 17px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`${o.name} — ${o.qty} ${o.crop}`, x + 14, cy);
      ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.ink; ctx.font = '900 17px sans-serif';
      // Kuning terang -> ink (N3 fix #3 Fase 2, aturan 19b): "+48c · 3 days left"
      // kuning di atas krem hampir tidak terbaca.
      ctx.fillText(`+${o.reward}c · ${o.daysLeft} days left`, x + w - 14, cy); ctx.textAlign = 'left'; cy += 30;
    }
  }
  return { x, y, w, h };
}

// --- Panel upgrade (shot 3): min. 6 terlihat, OWNED ditandai. ---
// h = tinggi panel: 330 = panel lama (kanan), 310 = strip bawah (fix C2,
// baris dipadatkan 48 -> 42px supaya 6 baris muat).
export function renderUpgradePanel(ctx, game, x = PANEL_X, y = 454, w = PANEL_W, h = 330) {
  const g = resolveGame(game);
  panel(ctx, x, y, w, h, 'UPGRADES');
  const step = h < 320 ? 42 : 48;
  let cy = y + 56;
  for (const u of g.upgrades) {
    ctx.fillStyle = PALETTE.ink; ctx.font = '900 17px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(u.name, x + 14, cy);
    ctx.font = '700 14px sans-serif'; ctx.fillStyle = PALETTE.purple; ctx.fillText(u.effect, x + 14, cy + 18);
    ctx.textAlign = 'right';
    if (u.owned) chip(ctx, x + w - 84, cy - 14, 'OWNED', PALETTE.acidGreen, PALETTE.ink);
    else { ctx.fillStyle = PALETTE.ink; ctx.font = '900 16px sans-serif'; ctx.fillText(`${u.cost}c`, x + w - 14, cy); }
    ctx.textAlign = 'left'; cy += step;
  }
  return { x, y, w, h };
}

// --- Panel perilaku mangsa (shot 2): data dari prey.js PREY_TYPES. ---
export function renderPreyPanel(ctx, game, x = 24, y = 560, w = 560) {
  const h = 220;
  panel(ctx, x, y, w, h, 'PREY BEHAVIOUR — YOUR PLANTS BITE BACK');
  let cy = y + 56;
  for (const p of PREY_TYPES) {
    // SATU baris per mangsa (G-1 19:40 WIB): dua baris dengan spasi 28px
    // bikin baris "Eaten:" menumpuk baris nama berikutnya — panel tidak
    // terbaca. Satu baris 15px: 6 x 26 = 56 + 5*26 + 15 = 201 < 220.
    ctx.fillStyle = PALETTE.ink; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'left';
    const swarm = p.swarm > 1 ? ` x${p.swarm}` : '', armor = p.armored ? ' · armored!' : '';
    ctx.fillText(`${p.name}${swarm} — ${p.speed}, ${p.biteSeconds}s to bite · +${p.rewardCoins}c · -${p.damageStages} stage${armor} · ${p.active}`, x + 14, cy);
    cy += 26;
  }
  return { x, y, w, h };
}

// --- Spanduk festival + toast feat (shot 2/3). ---
// banner() pakai cx (tengah spanduk) — G-1 19:40 WIB: spanduk di tengah
// (cx 640) ekornya ketutup panel kalender (x 832..) di shot 2 ("6 INCOMIN…")
// dan shot 3 ("— pric…"). Festival/rush pindah ke cx 380 (zona kiri,
// x ~83..677), toast tetap tengah 640 (pil ~340px, berakhir ~810).
function banner(ctx, text, y, bg, fg, size, cx = 640) {
  ctx.save(); ctx.font = `900 ${size}px sans-serif`;
  const w = ctx.measureText(text).width + 48, x = cx - w / 2;
  ctx.fillStyle = bg; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, size + 18, 20); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.fillText(text, cx, y + size + 3); ctx.restore();
  return { x, y, w, h: size + 18 };
}
export function renderFestivalBanner(ctx, text, y = 72) { return banner(ctx, text, y, PALETTE.purple, PALETTE.coinYellow, 26, 380); }
export function renderFeatToast(ctx, text, y = 128) { return banner(ctx, text, y, PALETTE.acidGreen, PALETTE.ink, 22); }

// --- Panel victory (shot 4): tally ledger MENUTUP = LEDGER_FINAL. ---
// Layout DIPADATKAN Code Lead 19:40 WIB: 8 baris ledger + 8 baris perCrop
// tidak muat di 800px dengan spasi lama (teks NEW BEST jatuh di luar panel
// + luar kanvas). Spasi baru: judul 56px, baris ledger 26px, perCrop 22px.
export function renderVictoryPanel(ctx, game, x = 300, y = 150, w = 680) {
  const g = resolveGame(game), L = g.ledger;
  const rows = [['Start', L.start], ['Seeds', L.seeds], ['Harvest sold', L.sales], ['Prey eaten', L.prey],
    ['Orders', L.orders], ['Festival', L.festival], ['Upgrades', L.upgrades], ['Compost', L.compost]];
  const h = rows.length * 26 + g.perCrop.length * 22 + 258;
  panel(ctx, x, y, w, h, '');
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.bloodRed; ctx.font = '900 56px sans-serif'; ctx.fillText('GARDEN MASTER!', x + w / 2, y + 56);
  ctx.fillStyle = PALETTE.coinYellow; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 4; ctx.font = '900 48px sans-serif';
  ctx.strokeText('GRADE S', x + w / 2, y + 104); ctx.fillText('GRADE S', x + w / 2, y + 104);
  let cy = y + 136; ctx.font = '700 19px sans-serif';
  for (const [label, val] of rows) {
    ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'left'; ctx.fillText(label, x + 40, cy);
    ctx.textAlign = 'right'; ctx.fillText(signed(val) + 'c', x + w - 40, cy); cy += 26;
  }
  ctx.fillStyle = PALETTE.ink; ctx.font = '900 17px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('HARVEST PER CROP', x + 40, cy + 6);
  cy += 28; ctx.font = '700 16px sans-serif';
  for (const c of g.perCrop) {
    ctx.fillText(`${c.name} ${c.harvested} harvested`, x + 40, cy);
    ctx.textAlign = 'right'; ctx.fillText(`${c.coins}c`, x + w - 40, cy); ctx.textAlign = 'left'; cy += 22;
  }
  ctx.fillRect(x + 40, cy - 4, w - 80, 2);
  ctx.font = '900 24px sans-serif'; ctx.fillText('TOTAL', x + 40, cy + 24);
  ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.bloodRed; ctx.fillText(fmt(L.final) + 'c', x + w - 40, cy + 24);
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.ink; ctx.font = '700 17px sans-serif';
  ctx.fillText(`FEATS ${g.feats.unlocked}/${g.feats.total} — ${g.feats.recent.join(', ')}`, x + 40, cy + 54);
  ctx.fillText('NEW BEST  ·  Play Again (R)', x + 40, cy + 78);
  return { x, y, w, h };
}

// Layout boxes untuk probe.js (window.__probe.layout).
export function hudLayout(game) {
  const g = resolveGame(game);
  return {
    headline: { x: 145, y: 70, w: 550, h: 190 }, hud: { x: 8, y: 8, w: UI_W - 16, h: 56 },
    calendar: { x: PANEL_X, y: 72, w: PANEL_W, h: 240 },
    seedPouch: { x: PANEL_X, y: 324, w: PANEL_W, h: 64 }, harvestBasket: { x: PANEL_X, y: 400, w: PANEL_W, h: 64 },
    coins: g.coins, day: g.day, season: g.season, goal: g.goal,
    water: g.water, preyEaten: g.preyEaten, ledgerFinal: g.ledger.final,
  };
}

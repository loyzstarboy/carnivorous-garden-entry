// orders.js — CARNIVOROUS GARDEN: 24 order, pelanggan bernama original.
// Tiap order: nama + jumlah + tanaman + hadiah + deadline (hari). Order
// telat = EXPIRED (hilang, ada konsekuensi). Angka kontrak: DEPTH_DESIGN §5.
// Hadiah order masuk state.gold + state.ordersDone (tally shot 4: 6 order
// = +360c di LEDGER).
//
// REVISI vs skeleton code lead (alasan: CODE_CONTRACT.md adalah satu-satunya
// kontrak interface — tabelnya yang dipakai main.js):
//   - orderDeadline(order, day) — 2 argumen: deadline ABSOLUT = hari terima
//     + deadlineDays. Skeleton lama memakai (order, dayReceived, today)
//     dan mengembalikan sisa hari; sisa hari sekarang di daysLeft().
//   - completeOrder(state, id) — 2 argumen, bukan (state, order,
//     harvestedCount). Pemenuhan dihitung dari bedeng MATANG (stage 4)
//     di state — state.js TIDAK punya inventory per tanaman (basket hanya
//     hitungan di ui.js), jadi satu-satunya sumber panen di state adalah
//     bedeng. Bedeng yang dipakai order dikosongkan (dipanen untuk order).
//   - expireOrders(state) — 1 argumen, bekerja pada state.activeOrders
//     (entri runtime { orderId, dayReceived, deadlineDay, status },
//     dibuat lazy oleh startWeekOrders / completeOrder).
//
// CANON RUN (DEPTH_DESIGN §9: Orders +360 dari 6 order):
//   Keenam order BERNAMA totalnya 48+90+150+60+120+90 = 558, jadi canon run
//   menyelesaikan 6 order LAIN yang totalnya 360:
//   o01 Madame Bramble 48 + o02 Chef Nettle 90 + o04 Dr. Venus 60 +
//   o08 Bang Snap 54 + o18 Chef Bramble 48 + o20 Paman Sundew 60 = 360.
//   Daftar itu di CANON_ORDERS_DONE (dipakai shots.js staging Shot 4
//   "Orders 6/6 done" + coder-b-check.mjs).

import { cropById } from './crops.js';

// 24 order = 6 per minggu x 4 minggu (DEPTH_DESIGN §5).
export const ORDERS_PER_WEEK = 6;
import { harvestFertilityLoss } from './soil.js';

// 6 order bernama (DEPTH_DESIGN §5) + 18 lagi pola sama (nama + qty +
// tanaman + hadiah + deadline). Semua nama original, bukan copy game lain.
// Data ini dipertahankan dari skeleton code lead (6 order per minggu).
export const ORDERS = [
  { id: 'o01', name: 'Madame Bramble', qty: 4, cropId: 'butterwort', reward: 48, deadlineDays: 3, week: 1 },
  { id: 'o02', name: 'Chef Nettle', qty: 3, cropId: 'chompkin', reward: 90, deadlineDays: 4, week: 1 },
  { id: 'o03', name: 'Paman Kumbang', qty: 2, cropId: 'emperor', reward: 150, deadlineDays: 5, week: 2 },
  { id: 'o04', name: 'Dr. Venus', qty: 5, cropId: 'sundew', reward: 60, deadlineDays: 2, week: 1 },
  { id: 'o05', name: 'Tante Pitcher', qty: 3, cropId: 'blood', reward: 120, deadlineDays: 4, week: 3 },
  { id: 'o06', name: 'Kak Thorn', qty: 6, cropId: 'flypaper', reward: 90, deadlineDays: 3, week: 2 },
  { id: 'o07', name: 'Nenek Dew', qty: 4, cropId: 'dewdrop', reward: 72, deadlineDays: 3, week: 1 },
  { id: 'o08', name: 'Bang Snap', qty: 3, cropId: 'snapjaw', reward: 54, deadlineDays: 2, week: 2 },
  { id: 'o09', name: 'Mbak Pitcher', qty: 2, cropId: 'pitcher', reward: 60, deadlineDays: 4, week: 2 },
  { id: 'o10', name: 'Pak Cobra', qty: 3, cropId: 'cobra', reward: 120, deadlineDays: 5, week: 3 },
  { id: 'o11', name: 'Tante Maw', qty: 2, cropId: 'mawflower', reward: 148, deadlineDays: 4, week: 3 },
  { id: 'o12', name: 'Om Thornvine', qty: 4, cropId: 'thornvine', reward: 96, deadlineDays: 3, week: 2 },
  { id: 'o13', name: 'Nona Gloom', qty: 2, cropId: 'gloom', reward: 176, deadlineDays: 5, week: 4 },
  { id: 'o14', name: 'Kak Bladder', qty: 5, cropId: 'bladderwort', reward: 110, deadlineDays: 3, week: 3 },
  { id: 'o15', name: 'Ibu Nightshade', qty: 3, cropId: 'nightshade', reward: 150, deadlineDays: 4, week: 4 },
  { id: 'o16', name: 'Tuan Giant', qty: 2, cropId: 'giant', reward: 120, deadlineDays: 5, week: 3 },
  { id: 'o17', name: 'Nenek Flypaper', qty: 6, cropId: 'flypaper', reward: 90, deadlineDays: 3, week: 1 },
  { id: 'o18', name: 'Chef Bramble', qty: 4, cropId: 'butterwort', reward: 48, deadlineDays: 2, week: 4 },
  { id: 'o19', name: 'Dr. Maw', qty: 3, cropId: 'mawflower', reward: 150, deadlineDays: 4, week: 4 },
  { id: 'o20', name: 'Paman Sundew', qty: 5, cropId: 'sundew', reward: 60, deadlineDays: 2, week: 2 },
  { id: 'o21', name: 'Kak Emperor', qty: 1, cropId: 'emperor', reward: 100, deadlineDays: 5, week: 4 },
  { id: 'o22', name: 'Tante Cobra', qty: 2, cropId: 'cobra', reward: 88, deadlineDays: 3, week: 3 },
  { id: 'o23', name: 'Bang Blood', qty: 3, cropId: 'blood', reward: 120, deadlineDays: 4, week: 4 },
  { id: 'o24', name: 'Nona Dewdrop', qty: 4, cropId: 'dewdrop', reward: 80, deadlineDays: 3, week: 1 },
];

// 6 order yang diselesaikan canon run (total +360c) — lihat header.
export const CANON_ORDERS_DONE = ['o01', 'o02', 'o04', 'o08', 'o18', 'o20'];

export function orderById(id) {
  return ORDERS.find((o) => o.id === id) ?? null;
}

// Deadline ABSOLUT order yang diterima di hari `dayReceived`:
// hari terakhir order masih bisa diselesaikan.
export function orderDeadline(order, dayReceived) {
  return dayReceived + order.deadlineDays;
}

// Sisa hari order dari `today` (negatif = sudah lewat deadline).
export function daysLeft(order, dayReceived, today) {
  return orderDeadline(order, dayReceived) - today;
}

// Order minggu ini (max 6 per minggu, sesuai DEPTH_DESIGN §5).
export function ordersForWeek(week) {
  return ORDERS.filter((o) => o.week === week);
}

// Entri runtime order di state (dibuat lazy — state.js tidak menyediakannya).
// Bentuk: { orderId, dayReceived, deadlineDay, status: 'active'|'done'|'expired' }.
export function activeOrders(state) {
  if (!state.activeOrders) state.activeOrders = [];
  return state.activeOrders;
}

// Aktifkan 6 order minggu `week` mulai hari ini (dipanggil main.js /
// shots.js saat minggu berganti; idempotent — order yang sudah ada tidak
// diduplikasi).
export function startWeekOrders(state, week) {
  const list = activeOrders(state);
  const added = [];
  for (const order of ordersForWeek(week)) {
    if (list.some((a) => a.orderId === order.id)) continue;
    const entry = {
      orderId: order.id,
      dayReceived: state.day,
      deadlineDay: orderDeadline(order, state.day),
      status: 'active',
    };
    list.push(entry);
    added.push(entry);
  }
  return added;
}

// Cari entri runtime order; kalau belum ada, buat dengan dayReceived =
// hari pertama minggu order itu (supaya completeOrder/expireOrders bisa
// dipanggil standalone tanpa startWeekOrders dulu).
function findOrCreateEntry(state, order) {
  const list = activeOrders(state);
  let entry = list.find((a) => a.orderId === order.id);
  if (!entry) {
    const weekStart = (order.week - 1) * 7 + 1;
    entry = {
      orderId: order.id,
      dayReceived: weekStart,
      deadlineDay: orderDeadline(order, weekStart),
      status: 'active',
    };
    list.push(entry);
  }
  return entry;
}

// Selesaikan order: panen dari bedeng MATANG (stage 4) tanaman yang diminta.
// Bedeng yang dipakai dikosongkan (kesuburan -8% per panen, soil.js).
// Return { done, reward, need, crop } — reward masuk state.gold +
// state.ordersDone. Gagal kalau bedeng matang kurang atau order sudah
// lewat deadline / sudah selesai.
export function completeOrder(state, id) {
  const order = orderById(id);
  if (!order) return { done: false, reward: 0, need: 0, crop: '', reason: `unknown order: ${id}` };
  const crop = cropById(order.cropId);
  const entry = findOrCreateEntry(state, order);
  if (entry.status === 'done') {
    return { done: false, reward: 0, need: 0, crop: crop.name, reason: 'already done' };
  }
  if (entry.status === 'expired' || state.day > entry.deadlineDay) {
    entry.status = 'expired';
    return { done: false, reward: 0, need: 0, crop: crop.name, reason: 'EXPIRED' };
  }
  const ripe = state.beds.filter((b) => b.cropId === order.cropId && b.stage >= 4);
  if (ripe.length < order.qty) {
    return { done: false, reward: 0, need: order.qty - ripe.length, crop: crop.name, reason: `need ${order.qty}x ripe ${crop.name}, have ${ripe.length}` };
  }
  for (let i = 0; i < order.qty; i++) {
    const bed = ripe[i];
    harvestFertilityLoss(bed);
    bed.cropId = null;
    bed.crop = null;
    bed.stage = 0;
    bed.dayPlanted = 0;
    bed.daysGrown = 0;
    bed.regrowsLeft = 0;
  }
  entry.status = 'done';
  state.gold += order.reward;
  state.ordersDone += 1;
  return { done: true, reward: order.reward, need: 0, crop: crop.name };
}

// Order yang lewat deadline -> EXPIRED (status diubah, state.ordersExpired
// bertambah). Syarat: deadlineDay < state.day — jadi night.js memanggil ini
// SETELAH memajukan hari (deadlineDay = hari terakhir menyelesaikan).
// Return daftar entri yang baru saja expired.
export function expireOrders(state) {
  const expired = [];
  for (const entry of activeOrders(state)) {
    if (entry.status === 'active' && entry.deadlineDay < state.day) {
      entry.status = 'expired';
      state.ordersExpired += 1;
      expired.push(entry);
    }
  }
  return expired;
}

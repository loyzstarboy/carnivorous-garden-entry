// feats.js — CARNIVOROUS GARDEN: 20 feats, kondisi unlock, toast feat baru.
// Feat = bukti depth yang terlihat (shot 4: "FEATS 16/20" + 3 terbaru;
// shot 2: toast "New Feat: Hungry Ten!"). Kondisi dibaca dari state
// (preyEaten, harvest, ordersDone, ...) — TIDAK ada angka bebas.
// Angka kontrak: DEPTH_DESIGN §8.

export const FEATS = [
  { id: 'first-snap', name: 'First Snap', desc: 'Eat 1 prey', check: (s) => s.preyEaten >= 1 },
  { id: 'hungry-ten', name: 'Hungry Ten', desc: 'Eat 10 prey', check: (s) => s.preyEaten >= 10 },
  { id: 'prey-master', name: 'Prey Master', desc: 'Eat 20 prey', check: (s) => s.preyEaten >= 20 },
  { id: 'full-basket', name: 'Full Basket', desc: 'Harvest 12 at once', check: (s) => (s.biggestHarvest ?? 0) >= 12 },
  { id: 'market-regular', name: 'Market Regular', desc: 'Sell 10 times', check: (s) => ((s.salesCount ?? s.stats?.salesCount) ?? 0) >= 10 },
  { id: 'mixed-beds', name: 'Mixed Beds', desc: '6 different crops in 1 day', check: (s) => (s.distinctCropsToday ?? 0) >= 6 },
  { id: 'just-in-time', name: 'Just in Time', desc: 'Harvest on the last day before wilting', check: (s) => !!s.justInTime },
  { id: 'again-again', name: 'Again and Again', desc: 'Regrow a crop 4 times', check: (s) => (s.regrowCount ?? 0) >= 4 },
  { id: 'festival-star', name: 'Festival Star', desc: 'Sell 500c during a festival', check: (s) => ((s.festivalSales ?? s.stats?.festivalSales) ?? 0) >= 500 },
  { id: 'order-complete', name: 'Order Complete', desc: 'Finish 6 orders', check: (s) => s.ordersDone >= 6 },
  { id: 'season-goal', name: 'Season Goal', desc: 'Reach 2.000c', check: (s) => s.gold >= 2000 },
  { id: 'no-waste', name: 'No Waste', desc: '0 crops wilted in 1 season', check: (s) => s.day >= 7 && (s.wilted ?? 0) === 0 },
  { id: 'rain-saver', name: 'Rain Saver', desc: 'No watering for 3 rainy days', check: (s) => (s.rainDaysNoWater ?? 0) >= 3 },
  { id: 'night-hunter', name: 'Night Hunter', desc: 'Eat 5 Moths', check: (s) => (s.mothsEaten ?? 0) >= 5 },
  { id: 'beetle-buster', name: 'Beetle Buster', desc: 'Eat 3 Beetles', check: (s) => (s.beetlesEaten ?? 0) >= 3 },
  { id: 'snail-slayer', name: 'Snail Slayer', desc: 'Eat 5 Snails', check: (s) => (s.snailsEaten ?? 0) >= 5 },
  { id: 'green-thumb', name: 'Green Thumb', desc: 'Fill all 12 beds', check: (s) => s.beds.filter((b) => b.cropId).length >= 12 },
  { id: 'rich-soil', name: 'Rich Soil', desc: '100% fertility in 6 beds', check: (s) => s.beds.filter((b) => b.fertility >= 100).length >= 6 },
  { id: 'winter-survivor', name: 'Winter Survivor', desc: 'Harvest in Winter', check: (s) => !!s.winterHarvest },
  { id: 'garden-master', name: 'Garden Master', desc: 'Grade S', check: (s) => s.gold >= 2000 && s.day >= 28 },
];

export function featById(id) {
  return FEATS.find((f) => f.id === id) ?? null;
}

// Unlock satu feat (dipanggil saat kondisinya terpenuhi). Return feat atau null.
export function unlockFeat(state, id) {
  if (state.feats.includes(id)) return null;
  const feat = featById(id);
  if (!feat) return null;
  state.feats.push(id);
  state.toast = `New Feat: ${feat.name}!`;
  return feat;
}

// Cek semua feat terhadap state; unlock yang kondisinya terpenuhi.
// Return daftar feat yang BARU unlock di panggilan ini.
export function checkFeats(state) {
  const fresh = [];
  for (const f of FEATS) {
    if (!state.feats.includes(f.id) && f.check(state)) {
      state.feats.push(f.id);
      fresh.push(f);
    }
  }
  if (fresh.length > 0) state.toast = `New Feat: ${fresh[fresh.length - 1].name}!`;
  return fresh;
}

// Teks toast feat terbaru (untuk HUD shot 2).
export function featToast(state) {
  return state.toast || '';
}

// Nama 3 feat terbaru (untuk panel victory shot 4).
export function recentFeatNames(state) {
  return state.feats.slice(-3).map((id) => featById(id)?.name ?? id);
}

// upgrades.js — CARNIVOROUS GARDEN: 12 upgrade, biaya, efek, OWNED.
// Upgrade dibeli di panel Market/Upgrades; biaya masuk LEDGER (total
// upgrades -190c: Sprinkler 120 + Nectar Lure 70 di run canon).
// Angka kontrak: DEPTH_DESIGN §7. Efek dibaca render/input (bukan angka
// bebas): waterCap, sprinkler, lure, bigger-jaws, double-snap, dll.

export const UPGRADES = [
  { id: 'copper-can', name: 'Copper Can', cost: 60, effect: 'Water 24 -> 36', extra: null },
  { id: 'brass-can', name: 'Brass Can', cost: 150, effect: 'Water 36 -> 48', extra: '4 Snapjaw' },
  { id: 'sprinkler', name: 'Sprinkler', cost: 120, effect: 'Water 3 beds at once', extra: null },
  { id: 'nectar-lure', name: 'Nectar Lure', cost: 70, effect: '+50% prey come', extra: null },
  { id: 'bigger-jaws', name: 'Bigger Jaws', cost: 100, effect: 'Snapjaw eats Beetle', extra: null },
  { id: 'double-snap', name: 'Double Snap', cost: 140, effect: '1 plant eats 2 prey', extra: null },
  { id: 'compost-maw', name: 'Compost Maw', cost: 80, effect: 'Prey fertilizer +50%', extra: null },
  { id: 'glasshouse', name: 'Glasshouse', cost: 200, effect: 'Crops immune to Frost', extra: null },
  { id: 'beehive', name: 'Beehive', cost: 90, effect: 'Pollination +25% growth', extra: null },
  { id: 'scarecrow', name: 'Scarecrow', cost: 60, effect: 'Birds never steal seeds', extra: null },
  { id: 'rain-barrel', name: 'Rain Barrel', cost: 50, effect: 'Store rain +12 pours', extra: null },
  { id: 'golden-trowel', name: 'Golden Trowel', cost: 180, effect: 'Plant instantly', extra: null },
];

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) ?? null;
}

// Beli upgrade: koin cukup + belum dimiliki. Return { bought, cost }.
// Efek diterapkan ke state (waterCap / lure / flags) oleh pemanggil via
// applyUpgradeEffect(); fungsi ini hanya mencatat pembelian + koin.
export function buyUpgrade(state, id) {
  const u = upgradeById(id);
  if (!u) return { bought: false, cost: 0, reason: 'unknown upgrade' };
  if (state.ownedUpgrades.includes(id)) return { bought: false, cost: 0, reason: 'already owned' };
  if (state.gold < u.cost) return { bought: false, cost: 0, reason: 'not enough coins' };
  state.gold -= u.cost;
  state.ownedUpgrades.push(id);
  applyUpgradeEffect(state, id);
  return { bought: true, cost: u.cost, reason: '' };
}

// Terapkan efek upgrade ke state (dipanggil buyUpgrade + shots.js staging).
export function applyUpgradeEffect(state, id) {
  switch (id) {
    case 'copper-can': state.waterCap = 36; break;
    case 'brass-can': state.waterCap = 48; break;
    case 'nectar-lure': state.lureActive = true; break;
    case 'rain-barrel': state.waterCap += 12; break;
    default: break; // sprinkler / bigger-jaws / dll dibaca sebagai flag owned
  }
  return state;
}

export function ownedUpgrades(state) {
  return UPGRADES.filter((u) => state.ownedUpgrades.includes(u.id));
}

// Baris panel upgrade: { name, cost, effect, owned } — dipakai ui.js.
// Toleran: state tanpa ownedUpgrades (mis. resolveGame({}) di check-ui)
// dianggap belum punya upgrade apa pun, bukan crash.
export function upgradePanelRows(state) {
  const owned = state.ownedUpgrades ?? [];
  return UPGRADES.map((u) => ({
    name: u.name,
    cost: u.cost,
    effect: u.extra ? `${u.effect} · ${u.extra}` : u.effect,
    owned: owned.includes(u.id),
  }));
}

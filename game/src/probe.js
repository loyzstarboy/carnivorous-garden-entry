// probe.js — CARNIVOROUS GARDEN: probe hook (aturan 2 standar verifikasi).
// window.__probe = buildProbe(game, {...}) di-set TIAP FRAME oleh main.js.
// Layout HARUS pakai nama panel verifier PERSIS (CODE_CONTRACT.md):
// headline, gardener, hud, calendar, seedPouch, harvestBasket, preyPanel,
// marketPanel, ordersPanel, victoryPanel, tallyPanel.
// Angka kanon dihitung ulang dari LEDGER + eaten/missed aktual — snap rate
// SELALU computeSnapRate(), JANGAN hardcode.

import { LEDGER, LEDGER_FINAL, ledgerSum, computeSnapRate } from './state.js';

export function buildProbe(game, extraCanon = {}) {
  const s = game.state;
  const sum = ledgerSum();
  return {
    camera: game.camera,
    // layout: box tiap panel/HUD (diisi render.js tiap frame dari nilai
    // return render sebenarnya — bukan tebakan).
    layout: game.layout,
    canon: {
      ledger: {
        rows: Object.fromEntries(LEDGER.map((r) => [r.key, r.value])),
        sum,
        finalOk: sum === LEDGER_FINAL,
        netOk: s.phase !== 'victory' || sum === s.gold,
      },
      finalGold: LEDGER_FINAL,
      gold: s.gold,
      day: s.day,
      season: s.season,
      weather: s.weather,
      phase: s.phase,
      // Twist (dihitung dari hitungan aktual — verifier cek konsistensi):
      preyEaten: s.preyEaten,
      preyMissed: s.preyMissed,
      preyCoins: s.preyCoins,
      snapRate: computeSnapRate(s),
      seeds: s.seeds,
      basket: s.basket,
      water: s.water,
      waterCap: s.waterCap,
      ordersDone: s.ordersDone,
      featsUnlocked: s.feats.length,
      ...extraCanon,
    },
  };
}

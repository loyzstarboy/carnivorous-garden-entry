// snap.js — resolusi twist "YOUR PLANTS BITE BACK" (CARNIVOROUS GARDEN).
// Tanaman makan mangsa sesuai ukuran; dimakan -> +koin + pupuk (+25%
// kesuburan) + tumbuh 1 tahap lebih cepat. Salah ukuran / telat -> mangsa
// lolos + tanaman kehilangan tahap (Snail/Slug -2).
// Angka kontrak: DEPTH_DESIGN.md §0 + §4. Angka koin/pupuk di sini
// DIBACA dari prey.js / konstanta di bawah — state.js (LEDGER) yang
// mencatat totalnya, file ini tidak menyimpan koin sendiri.

// Rahang besar yang bisa memakan Beetle berarmor (tanpa upgrade).
// ID sesuai CROPS di crops.js (ditulis code lead).
export const BIG_JAW_CROPS = ['giant', 'mawflower', 'emperor'];
// Upgrade yang membuat Snapjaw biasa bisa makan Beetle (upgrades.js).
export const BIGGER_JAWS_UPGRADE = 'bigger-jaws';
// Pupuk dari mangsa yang dimakan: +25% kesuburan (§2).
export const PREY_FERTILIZER_BONUS = 25;
// Dimakan -> tanaman tumbuh 1 tahap lebih cepat (1/5 jadwal panen).
export const SNAP_GROWTH_BOOST_STAGES = 1;

import { growthStage, STAGE_NAMES } from './crops.js';
import { preyById } from './prey.js';

// Jumlah tahap dari crops.js (STAGE_NAMES) — satu sumber, jangan hardcode.
const STAGE_COUNT = STAGE_NAMES.length;

// Apakah tanaman ini (yang sudah matang) bisa memakan mangsa ini?
// Beetle berarmor butuh rahang besar atau upgrade Bigger Jaws.
export function canEat(crop, preyType, upgradesOwned = []) {
  if (!preyType.armored) return true;
  if (BIG_JAW_CROPS.includes(crop.id)) return true;
  if (upgradesOwned.includes(BIGGER_JAWS_UPGRADE)) return true;
  return false;
}

// Hadiah kalau mangsa dimakan: koin = hadiah × jumlah gerombol
// (Aphid ×3 -> 3 × 4c = 12c), pupuk +25%, tumbuh 1 tahap lebih cepat.
export function snapReward(preyType) {
  return {
    coins: preyType.rewardCoins * preyType.swarm,
    fertilizer: PREY_FERTILIZER_BONUS,
    growthBoostStages: SNAP_GROWTH_BOOST_STAGES,
  };
}

// Kerusakan kalau telat / salah ukuran: tanaman kehilangan tahap.
// Snail/Slug -2 tahap, sisanya -1. Slug juga menyebar lendir (bed.slimed).
// bed.daysGrown dikurangi setara tahap yang hilang; tidak bisa di bawah 0.
export function snapMiss(bed, preyType) {
  const crop = bed.crop;
  const stagesLost = preyType.damageStages;
  const daysPerStage = crop.harvestDays / STAGE_COUNT;
  const before = growthStage(crop, bed.daysGrown);
  bed.daysGrown = Math.max(0, bed.daysGrown - stagesLost * daysPerStage);
  const after = growthStage(crop, bed.daysGrown);
  if (preyType.slime) bed.slimed = true;
  return { stagesLost, stageBefore: before, stageAfter: after, slime: !!preyType.slime };
}

// Resolusi satu snap: dipanggil saat pemain mengklik tanaman yang sedang
// diserang mangsa (atau saat autopilot/probe mensimulasikannya).
// bed: { crop, daysGrown, moisture, fertility, ... } — crop = objek CROPS.
// prey: entitas dari spawnPrey() (state 'approaching' atau 'biting').
// upgradesOwned: array id upgrade yang dimiliki (mis. ['bigger-jaws']).
// Return: { result, coins, fertilizer, growthBoostStages, stagesLost, message }
//   result: 'eaten' | 'too-small' | 'not-ready' | 'no-crop'
export function resolveSnap(bed, prey, upgradesOwned = []) {
  if (!bed.crop) {
    prey.state = 'escaped';
    return { result: 'no-crop', coins: 0, fertilizer: 0, growthBoostStages: 0, stagesLost: 0, message: 'No plant in this bed' };
  }
  const crop = bed.crop;
  const preyType = preyById(prey.typeId);
  const stage = growthStage(crop, bed.daysGrown);
  if (stage < STAGE_COUNT - 1) {
    // Tanaman belum SNAPPING -> tidak bisa menangkap; mangsa menggigit.
    const miss = snapMiss(bed, preyType);
    prey.state = 'escaped';
    return { result: 'not-ready', coins: 0, fertilizer: 0, growthBoostStages: 0, stagesLost: miss.stagesLost, message: `${crop.name} is not SNAPPING yet` };
  }
  if (!canEat(crop, preyType, upgradesOwned)) {
    // Rahang terlalu kecil untuk Beetle -> mangsa lolos + tanaman digigit.
    const miss = snapMiss(bed, preyType);
    prey.state = 'escaped';
    return { result: 'too-small', coins: 0, fertilizer: 0, growthBoostStages: 0, stagesLost: miss.stagesLost, message: `${crop.name} jaws too small for Beetle` };
  }
  // SNAP BERHASIL: +koin + pupuk + tumbuh 1 tahap lebih cepat.
  const reward = snapReward(preyType);
  bed.fertility = Math.min(100, bed.fertility + reward.fertilizer);
  bed.daysGrown += (crop.harvestDays / STAGE_COUNT) * reward.growthBoostStages;
  prey.state = 'eaten';
  return {
    result: 'eaten',
    coins: reward.coins,
    fertilizer: reward.fertilizer,
    growthBoostStages: reward.growthBoostStages,
    stagesLost: 0,
    message: `SNAPPED! ${preyType.name} +${reward.coins}c`,
  };
}

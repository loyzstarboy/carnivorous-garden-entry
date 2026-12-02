// prey.js — data + perilaku 6 mangsa (CARNIVOROUS GARDEN).
// Mangsa = ancaman DAN makanan (twist): mereka mendekati bedeng dengan
// timer gigit; kalau tanaman menangkap tepat waktu -> dimakan (+koin +
// pupuk), kalau telat -> menggigit daun (-tahap). Resolusi snap ada di
// snap.js; file ini hanya data + pendekatan + timer.
// Angka kontrak: DEPTH_DESIGN.md §4.

export const PREY_TYPES = [
  { id: 'fly', name: 'Fly', speed: 'fast', biteSeconds: 4, rewardCoins: 6, damageStages: 1, active: 'day', swarm: 1, armored: false, note: 'Cepat, aktif siang' },
  { id: 'aphid', name: 'Aphid', speed: 'slow', biteSeconds: 6, rewardCoins: 4, damageStages: 1, active: 'day', swarm: 3, armored: false, note: 'Gerombol ×3' },
  { id: 'snail', name: 'Snail', speed: 'slow', biteSeconds: 12, rewardCoins: 10, damageStages: 2, active: 'rain', swarm: 1, armored: false, note: 'Lambat, aktif saat hujan' },
  { id: 'slug', name: 'Slug', speed: 'slow', biteSeconds: 10, rewardCoins: 12, damageStages: 2, active: 'night', swarm: 1, armored: false, slime: true, note: 'Malam, sebar lendir' },
  { id: 'beetle', name: 'Beetle', speed: 'medium', biteSeconds: 8, rewardCoins: 16, damageStages: 1, active: 'day', swarm: 1, armored: true, note: 'Berarmor — hanya rahang besar yang bisa memakannya' },
  { id: 'moth', name: 'Moth', speed: 'fast', biteSeconds: 5, rewardCoins: 20, damageStages: 1, active: 'night', swarm: 1, armored: false, note: 'Terbang, aktif malam' },
];

// Prey Rush: tiap 3 hari gelombang 6 mangsa datang sekaligus (§4).
export const PREY_RUSH_INTERVAL_DAYS = 3;
export const PREY_RUSH_SIZE = 6;

// Kecepatan pendekatan dalam px/detik (jarak spawn 100 px dari bedeng).
const SPEED_PX_PER_SEC = { fast: 30, medium: 20, slow: 10 };
const APPROACH_DISTANCE_PX = 100;

export function preyById(id) {
  return PREY_TYPES.find((p) => p.id === id) || null;
}

// Buat satu mangsa yang sedang mendekati bedeng target.
// state: 'approaching' -> 'biting' -> 'bitten' | 'eaten' | 'escaped'.
// typeId yang tidak dikenal langsung throw — lebih baik gagal keras di
// sim-check daripada mangsa hantu tanpa data di live game.
export function spawnPrey(typeId, targetBed) {
  const type = preyById(typeId);
  if (!type) throw new Error(`spawnPrey: unknown prey type "${typeId}"`);
  return {
    typeId: type.id,
    targetBed,
    distance: APPROACH_DISTANCE_PX,
    state: 'approaching',
    timer: type.biteSeconds,
    swarmLeft: type.swarm,
  };
}

// Majukan pendekatan mangsa sebesar dt detik. Sampai di bedeng -> mulai
// menggigit (state 'biting', timer = biteSeconds). Return mangsa yang sama.
export function preyApproach(prey, dtSeconds) {
  if (prey.state !== 'approaching') return prey;
  const type = preyById(prey.typeId);
  prey.distance -= SPEED_PX_PER_SEC[type.speed] * dtSeconds;
  if (prey.distance <= 0) {
    prey.distance = 0;
    prey.state = 'biting';
    prey.timer = type.biteSeconds;
  }
  return prey;
}

// Hitung mundur timer gigit selagi mangsa menggigit. Return true TEPAT
// saat timer habis (= gigitan mendarat, snap.js harus memanggil snapMiss).
// Return false kalau masih menggigit atau belum sampai di bedeng.
export function preyBiteTimer(prey, dtSeconds) {
  if (prey.state !== 'biting') return false;
  prey.timer -= dtSeconds;
  if (prey.timer <= 0) {
    prey.timer = 0;
    prey.state = 'bitten';
    return true;
  }
  return false;
}

// Mangsa yang aktif pada kondisi ini (untuk spawn malam/hujan/storm).
export function preyActiveNow(preyType, isNight, weatherId) {
  if (preyType.active === 'night') return isNight;
  if (preyType.active === 'rain') return weatherId === 'rain' || weatherId === 'storm';
  return true; // 'day': siang maupun malam tetap bisa muncul
}

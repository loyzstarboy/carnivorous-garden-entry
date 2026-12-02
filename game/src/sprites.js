// sprites.js — Load + gambar sprite Carnivorous Garden (ASSET_MANIFEST §3).
// Satu job: load semua PNG dari game/assets/ dan gambar dengan anchor
// bottom-centre (kaki sprite = titik (x, y) yang diberikan).
// TOLERAN: tim aset masih generate saat file ini ditulis — sprite yang belum
// ada TIDAK membuat game crash: diganti placeholder kotak warna + console.warn
// sekali per key, dan dicoba ulang di loadSprites() berikutnya.

import { PALETTE } from './palette.js';

// Nama tanaman (DEPTH_DESIGN §1) -> slug file. 16 tanaman x 5 tahap.
export const CROP_SLUGS = [
  'snapjaw', 'purple-pitcher', 'sundew', 'cobra-lily', 'butterwort',
  'bladderwort', 'giant-snapjaw', 'blood-pitcher', 'dewdrop-trap',
  'mawflower', 'thornvine', 'gloom-orchid', 'flypaper-fern', 'chompkin',
  'nightshade-maw', 'emperor-maw',
];
export const STAGES = ['seed', 'sprout', 'young', 'budding', 'snapping'];

// Warna placeholder per kelompok, supaya kotak pengganti tetap terbaca
// sebagai tanaman / mangsa / bedeng di shot staging.
const PLACEHOLDER_COLORS = {
  plants: PALETTE.acidGreen, snap: PALETTE.bloodRed, prey: PALETTE.sunsetOrange,
  gardener: PALETTE.waterBlue, beds: PALETTE.soilBrown, bg: PALETTE.plum,
  ui: PALETTE.coinYellow,
};

function buildPaths() {
  const paths = {};
  for (const slug of CROP_SLUGS) {
    for (const stage of STAGES) paths[`plants/${slug}-${stage}`] = `plants/${slug}-${stage}.png`;
  }
  const snapJaws = ['snapjaw', 'giant-snapjaw', 'mawflower', 'chompkin', 'nightshade-maw', 'emperor-maw'];
  snapJaws.forEach((slug, i) => { paths[`snap/snap-mid-bite-${i + 1}`] = `snap/snap-mid-bite-${i + 1}.png`; });
  const prey = ['fly', 'aphid', 'snail', 'slug', 'beetle', 'moth'];
  for (const p of prey) {
    paths[`prey/${p}`] = `prey/${p}.png`;
    paths[`prey/${p}-caught`] = `prey/${p}-caught.png`;
  }
  for (const pose of ['idle', 'water', 'harvest', 'cheer']) {
    paths[`gardener/gardener-${pose}`] = `gardener/gardener-${pose}.png`;
  }
  paths['gardener/can'] = 'gardener/can.png';
  for (const b of ['bed-empty', 'bed-dry', 'bed-wet', 'bed-fence', 'well']) {
    paths[`beds/${b}`] = `beds/${b}.png`;
  }
  for (const b of ['background-day', 'background-night', 'background-rain']) {
    paths[`bg/${b}`] = `bg/${b}.png`;
  }
  const uiIcons = ['icon-seed', 'icon-basket', 'icon-coin', 'icon-calendar',
    'icon-can', 'icon-sun', 'icon-rain', 'icon-frost', 'icon-prey', 'panel-parchment'];
  for (const u of uiIcons) paths[`ui/${u}`] = `ui/${u}.png`;
  return paths;
}

export const SPRITE_PATHS = buildPaths();

const warned = new Set();
const cache = new Map(); // key -> HTMLImageElement | null (null = missing)

function loadOne(key, url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { cache.set(key, img); resolve(img); };
    img.onerror = () => {
      cache.set(key, null);
      if (!warned.has(key)) {
        warned.add(key);
        console.warn(`[sprites] missing sprite (placeholder used): ${url}`);
      }
      resolve(null);
    };
    img.src = url;
  });
}

// loadSprites(base='../assets/') -> { loaded, missing, total }.
// base relatif terhadap game/index.html (game/assets/...). Dipanggil sekali
// saat boot; aman dipanggil ulang untuk mencoba lagi sprite yang hilang.
export async function loadSprites(base = '../assets/') {
  const jobs = Object.entries(SPRITE_PATHS)
    .filter(([key]) => !cache.has(key) || cache.get(key) === null)
    .map(([key, rel]) => loadOne(key, base + rel));
  await Promise.all(jobs);
  let loaded = 0, missing = [];
  for (const key of Object.keys(SPRITE_PATHS)) {
    if (cache.get(key)) loaded++;
    else missing.push(key);
  }
  return { loaded, missing, total: Object.keys(SPRITE_PATHS).length };
}

export function spriteReady(key) {
  return !!cache.get(key);
}

// spriteSize(key) -> { w, h } ukuran asli sprite, atau fallback 80x80
// kalau sprite belum ada (staging). Dipakai render.js untuk skala hero.
export function spriteSize(key) {
  const img = cache.get(key);
  if (img) return { w: img.naturalWidth, h: img.naturalHeight };
  return { w: 80, h: 80 };
}

export function missingSprites() {
  return Object.keys(SPRITE_PATHS).filter((k) => !cache.get(k));
}

// drawSprite(ctx, key, x, y, w, h, opts) — anchor BOTTOM-CENTRE:
// (x, y) = tengah bawah sprite; w/h = ukuran gambar (default ukuran asli).
// opts: { flip, alpha, tint } — tint hanya untuk placeholder.
// Kalau sprite belum ada: kotak warna + garis silang + label key (staging aman).
export function drawSprite(ctx, key, x, y, w, h, opts = {}) {
  const img = cache.get(key);
  const group = key.split('/')[0];
  const color = opts.tint || PLACEHOLDER_COLORS[group] || PALETTE.purple;
  if (!img) {
    const pw = w || 80, ph = h || 80;
    ctx.save();
    ctx.globalAlpha = opts.alpha ?? 1;
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(x - pw / 2, y - ph, pw, ph);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - pw / 2, y - ph); ctx.lineTo(x + pw / 2, y);
    ctx.moveTo(x + pw / 2, y - ph); ctx.lineTo(x - pw / 2, y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(key.split('/').pop(), x, y - ph / 2);
    ctx.restore();
    return false;
  }
  const dw = w || img.naturalWidth, dh = h || img.naturalHeight;
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.flip) {
    ctx.translate(x, y);
    ctx.scale(-1, 1);
    ctx.drawImage(img, -dw / 2, -dh, dw, dh);
  } else {
    ctx.drawImage(img, x - dw / 2, y - dh, dw, dh);
  }
  ctx.restore();
  return true;
}

// drawBackground(ctx, key, W, H) — latar memenuhi canvas (anchor kiri-atas).
export function drawBackground(ctx, key, W, H) {
  const img = cache.get(key);
  if (!img) {
    ctx.fillStyle = PLACEHOLDER_COLORS.bg;
    ctx.fillRect(0, 0, W, H);
    return false;
  }
  ctx.drawImage(img, 0, 0, W, H);
  return true;
}

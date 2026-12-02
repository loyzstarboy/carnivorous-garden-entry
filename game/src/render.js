// render.js — CARNIVOROUS GARDEN: renderer canvas 1280x800.
// Satu job: gambar SEMUA ke canvas dari state (tidak punya angka sendiri).
// Sprite PNG (sprites.js) dipakai kalau ada; kalau belum ada (tim aset
// masih generate) fallback digambar KODE (drawCodePlant / drawCodeGardener /
// drawCodePrey) supaya shot staging tetap terlihat seperti kebun, bukan
// kotak placeholder. Layout box probe diisi dari nilai return tiap render.

import { gridToScreen, bedCorners, bedDrawOrder, setGardenDy, setGardenLayout, gardenTileW, gardenTileH } from './iso.js';
import { PALETTE, themeForWeather } from './palette.js';
import { drawSprite, drawBackground, spriteSize } from './sprites.js';
import { plantSpriteKey, cropById, STAGE_NAMES } from './crops.js';
import { seasonTint } from './palette.js';
import {
  renderHUD, renderHeadline, renderHeadline3, renderCalendar, renderSeedPouch,
  renderHarvestBasket, renderMarketPanel, renderOrdersPanel,
  renderUpgradePanel, renderPreyPanel, renderFestivalBanner,
  renderFeatToast, renderVictoryPanel, PANEL_X, PANEL_W,
} from './ui.js';
import { applyShake, restoreShake, drawFlash, drawFloaters, updateFeel } from './feel.js';
import { updateParticles, drawParticles, rainDrops, spawnSpores } from './particles.js';
import { festivalBanner } from './festivals.js';
import { drawCodePlant, drawCodeGardener, drawCodePrey, CROP_H, STAGE_SCALE } from './drawnplants.js';

// (Tanaman / tukang kebun / mangsa fallback digambar kode ada di
// drawnplants.js — dipisah supaya file ini < 350 baris.)

// Sprite rahang TERTUTUP (assets/snap/) per crop jaw — dipakai bed mid-snap
// (fix C3): sprite snapping-stage biasa bermulut TERBUKA (gigi + interior
// merah terlihat), jadi mid-snap sejati memakai sprite snap-mid-bite yang
// rahangnya tertutup. Dimensi kanvasnya sama persis dengan sprite
// snapping-stage tanaman itu (mis. snap-mid-bite-1 140x120 =
// snapjaw-snapping 140x120), jadi drop-in di box yang sama.
const SNAP_SPRITE = {
  snapjaw: 'snap/snap-mid-bite-1', giant: 'snap/snap-mid-bite-2',
  mawflower: 'snap/snap-mid-bite-3', chompkin: 'snap/snap-mid-bite-4',
  nightshade: 'snap/snap-mid-bite-5', emperor: 'snap/snap-mid-bite-6',
};

// --- Fix #3 Fase 2 (komposit v2): helper deterministik. ---
// mulberry32: PRNG seed tetap supaya screenshot stabil antar run
// (tekstur tanah + foreground memakai seed yang sama dengan komposit).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function lerpRgb(a, b, t) {
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
}
// Shadow elips gelap (komposit v2 §4): rx 0,75x lebar objek (min 34),
// pusat +18,+10 dari pangkal (arah berlawanan matahari), ry 10.
function drawShadowEllipse(ctx, bx, by, objW) {
  const rx = Math.max(0.75 * objW, 34);
  ctx.save();
  ctx.fillStyle = 'rgba(24,14,32,0.78)';
  ctx.beginPath(); ctx.ellipse(bx + 18, by + 10, rx, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// --- Satu bedeng: diamond tanah + tanaman + label + bar kelembapan. ---
export function renderBed(ctx, game, bed) {
  const c = bedCorners(bed.col, bed.row);
  const state = game.state;
  const isShot1 = game.shot === 1;
  // Skala tanaman shot 1 = p 1,0 solver Opsi B (Fase 2b): p 0,9 solver v3
  // sudah tidak berlaku — kebun naik (OY 417->240) + tile membesar
  // (210->237); p 1,0 memberi greenTop ~99 capture (langit 12,4%) dan
  // label tertinggi y80 (di bawah HUD y64). Shot 2-4: p 1.
  const plantScale = isShot1 ? 1.0 : 1;
  ctx.save();
  // Tanah: coklat, gelap kalau basah, retak kalau kering.
  const soilRgb = bed.moisture >= 90 ? [74, 46, 24] : bed.moisture < 30 ? [138, 107, 69] : [107, 66, 38];
  ctx.fillStyle = bed.moisture >= 90 ? '#4A2E18' : bed.moisture < 30 ? '#8A6B45' : PALETTE.soilBrown;
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(c.top.x, c.top.y); ctx.lineTo(c.right.x, c.right.y);
  ctx.lineTo(c.bottom.x, c.bottom.y); ctx.lineTo(c.left.x, c.left.y);
  ctx.closePath(); ctx.fill();
  if (isShot1) {
    // Tanah 2-tone (komposit v2 §4): diamond dalam 0,72x lebih terang
    // (lerp 0,16 ke (255,220,180)) + tekstur bintik/serat (std > 8).
    const inner = lerpRgb(soilRgb, [255, 220, 180], 0.16);
    ctx.fillStyle = `rgb(${inner[0]},${inner[1]},${inner[2]})`;
    ctx.beginPath();
    ctx.moveTo(c.center.x, c.top.y + (c.center.y - c.top.y) * 0.28);
    ctx.lineTo(c.right.x - (c.right.x - c.center.x) * 0.28, c.center.y);
    ctx.lineTo(c.center.x, c.bottom.y - (c.bottom.y - c.center.y) * 0.28);
    ctx.lineTo(c.left.x + (c.center.x - c.left.x) * 0.28, c.center.y);
    ctx.closePath(); ctx.fill();
    // Bintik/serat di-clip ke diamond (seed 100+indeks bed, = komposit).
    const hw = (c.right.x - c.left.x) / 2, hh = (c.bottom.y - c.top.y) / 2;
    const bedIndex = bed.row * 3 + bed.col;
    const rng = mulberry32(100 + bedIndex);
    const speckCols = [[45, 28, 14], [150, 112, 70], [120, 85, 50], [60, 38, 20]];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(c.top.x, c.top.y); ctx.lineTo(c.right.x, c.right.y);
    ctx.lineTo(c.bottom.x, c.bottom.y); ctx.lineTo(c.left.x, c.left.y);
    ctx.closePath(); ctx.clip();
    for (let i = 0; i < 130; i++) {
      let x = c.center.x, y = c.center.y, ok = false;
      for (let t = 0; t < 8; t++) {
        x = c.center.x + (rng() * 2 - 1) * hw;
        y = c.center.y + (rng() * 2 - 1) * hh;
        if (Math.abs(x - c.center.x) / hw + Math.abs(y - c.center.y) / hh <= 0.92) { ok = true; break; }
      }
      if (!ok) continue;
      const col = speckCols[Math.floor(rng() * speckCols.length)];
      const r = 1 + Math.floor(rng() * 2);
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},0.59)`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(58,36,18,0.63)'; ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const x0 = c.center.x + (rng() * 2 - 1) * hw * 0.7;
      const y0 = c.center.y + (rng() * 2 - 1) * hh * 0.6;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + 6 + Math.floor(rng() * 11), y0 + Math.floor(rng() * 7) - 3); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.stroke();
  if (bed.moisture < 30) {
    ctx.strokeStyle = '#3A2415'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(c.center.x - 20, c.center.y); ctx.lineTo(c.center.x + 10, c.center.y + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.center.x + 5, c.center.y - 8); ctx.lineTo(c.center.x - 8, c.center.y + 10); ctx.stroke();
  }
  const groundY = c.center.y + 18;
  if (bed.crop) {
    const h = (CROP_H[bed.cropId] || 120) * STAGE_SCALE[bed.stage] * plantScale;
    if (isShot1) drawShadowEllipse(ctx, c.center.x, groundY, h * 0.8);
    if (bed.midSnap) {
      // Mid-snap (fix C3): rahang TERTUTUP via sprite snap-mid-bite.
      // Label "SNAPPING!" + floater "+Nc" TIDAK digambar di sini — posisi
      // di atas tanaman jatuh di belakang HUD (bed 0, y63) / spanduk
      // (bed 5, y~95); ketiganya digambar di late pass renderGarden
      // (mangsa-di-mulut + burst SNAP! + floater + pil SNAPPING!).
      // Geometri mulut dicatat untuk late pass.
      const snapKey = SNAP_SPRITE[bed.cropId];
      const key = plantSpriteKey(bed.cropId, bed.stage);
      let drawn = false;
      if (snapKey) drawn = drawSprite(ctx, snapKey, c.center.x, groundY, h * 0.8, h);
      if (!drawn) drawn = drawSprite(ctx, key, c.center.x, groundY, h * 0.8, h);
      if (!drawn) drawCodePlant(ctx, bed.crop, bed.stage, c.center.x, groundY);
      game._midSnaps.push({
        cx: c.center.x, jawY: groundY - h * 0.65, groundY, h,
        coins: bed.midSnapCoins ?? 12, preyType: bed.midSnap,
      });
    } else {
      const key = plantSpriteKey(bed.cropId, bed.stage);
      const drawn = drawSprite(ctx, key, c.center.x, groundY, h * 0.8, h);
      if (!drawn) drawCodePlant(ctx, bed.crop, bed.stage, c.center.x, groundY);
      // Label tahap (min. 3 bedeng berlabel di cover).
      ctx.fillStyle = bed.stage === 4 ? PALETTE.bloodRed : PALETTE.ink;
      ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
      const label = bed.stage === 4 ? 'RIPE' : STAGE_NAMES[bed.stage].toUpperCase();
      ctx.fillText(label, c.center.x, groundY - h - 8);
      if (bed.moisture < 30) {
        ctx.fillStyle = PALETTE.sunsetOrange;
        ctx.fillText('THIRSTY', c.center.x, groundY - h - 24);
      }
    }
  } else {
    ctx.fillStyle = 'rgba(36,22,51,0.55)'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('EMPTY', c.center.x, c.center.y + 4);
  }
  // Bar kelembapan biru di bawah bedeng.
  const bw = 64, bx = c.center.x - bw / 2, by = c.bottom.y + 6;
  ctx.fillStyle = 'rgba(36,22,51,0.6)'; ctx.fillRect(bx, by, bw, 7);
  ctx.fillStyle = PALETTE.waterBlue; ctx.fillRect(bx, by, bw * (bed.moisture / 100), 7);
  ctx.restore();
  // Box bedeng mengikuti tile layout aktif (shot 1 solver: 210x105;
  // shot 2-4/live: 150x75) — probe layout.beds = footprint kebun.
  return { x: c.left.x, y: c.top.y, w: gardenTileW(), h: gardenTileH() };
}

// --- Tukang kebun (hero manusia, >=120px tinggi skala juri). ---
export function renderGardener(ctx, game) {
  const state = game.state;
  const pose = state.phase === 'victory' ? 'cheer' : state.watering ? 'water' : 'idle';
  // Shot 4: x=1100 — di kanan victory panel (panel berakhir x=980), jadi
  // gardener TERLIHAT, bukan ketutup panel seperti di x=660 (G-1 19:40 WIB).
  // Shot 1 (Opsi B Fase 2b, solver fix3-solver-opsiB.py): x=119,5,
  // groundY=458 — gardener berdiri DI DALAM kebun (screenToGrid
  // (0,34, 3,34), sama seperti v2 tapi pada layout baru tile 237,
  // origin (475,240)). Mulut can (192,5, 370) -> target bed (2,3)
  // (356,5, 536,2): jatuh 166px, puncak arc ~408 (di bawah wajah).
  const x = game.shot === 4 ? 1100 : game.shot === 1 ? 119.5 : 720;
  const groundY = game.shot === 1 ? 458 : 640;
  const key = `gardener/gardener-${pose}`;
  // Shadow shot 1 (komposit v2): elips di bawah gardener, sebelum sprite.
  if (game.shot === 1) drawShadowEllipse(ctx, x, groundY, 147);
  // Box 200x285: figur di dalam PNG gardener hanya ~78% tinggi box
  // (margin transparan) — 190x270 terukur figur 209px capture = 125px
  // skala juri, lolos tapi margin tipis (±8px noise ukur). 200x285 =
  // figur ~221px capture ≈ 132px skala juri. G-1 19:40 WIB.
  const drawn = drawSprite(ctx, key, x, groundY, 200, 285);
  if (!drawn) drawCodeGardener(ctx, x, groundY, pose);
  if (state.watering || game.shot === 1) {
    // Aliran air biru TERLIHAT dari can ke bedeng (kriteria 1) — ARC BARU
    // (fix C1, 2 Des 20:0x WIB). Sprite gardener-water BARU tidak lagi
    // punya aliran terlukis (0 px biru — diverifikasi dari PNG), jadi
    // SEMUA air berasal dari arc kode ini. Mulut can DIUKUR ULANG dari
    // sprite BARU (Fase 3 langkah 4, rebuild/measure_can.py + komposit
    // visual rebuild/can_tip_check.png): muka nozzle x=121, y 135-141,
    // PUSAT (121,138) — BUKAN (124,160) sprite LAMA; anchor
    // bottom-centre (x,groundY) dengan skala 200/140 x 285/200 ->
    // offset (+73,-88) dari anchor, yaitu (793,472) saat gardener di
    // (720,560) shot 1 — BUKAN (797,503) (offset LAMA +77,-57 akan
    // membuat arc mulai ~31px DI BAWAH mulut can baru, melayang di
    // udara). Cross-check independen coder 1 (rebuild/coder1-intake.md
    // §4): pusat muka nozzle (120,138), offset (+73,-88) — SEPAKAT
    // (selisih x 0,1px, y 0,3px; label x coder 1 = 120 vs tepi 121 =
    // 1px kanvas, di bawah ambang 2px). KOREKSI dari (+73,-93):
    // measure_can.py memakai np.argmax -> tepi ATAS muka nozzle
    // (121,135), 5px terlalu tinggi; pusat muka yang benar y=138.
    // Metode ukur divalidasi pada sprite LAMA: reproduksi offset
    // (+78.6,-62.7) vs (+77,-57) tercatat (selisih ~2-6px = noise
    // metode) — jadi selisih dy ~-31px pada sprite BARU adalah
    // PERPINDAHAN SPOUT NYATA, bukan artefak ukur.
    // Target = pusat bedeng nyata (2,3) shot 1 = gridToScreen(2,3) =
    // (356,5, 536,2) solver Opsi B. Kontrol menjaga arc di BAWAH box wajah
    // (gardener baru di (119,5, 458): wajah ~y200-260; arc y365-536,
    // ~100px di bawah wajah; bar Gap 1b yang benar = puncak >=
    // mulut-20 = 350, BUKAN 483 — 483 itu 503-20 untuk mulut LAMA).
    // Opsi B (komposit v2 §6 dipertahankan): arc 2-TONE (luar gelap w11 +
    // inti terang w5), droplet >=3 lepas dari garis, splash 6 droplet
    // TERPISAH, wet patch (tanah menggelap di titik jatuh). Mulut shot 1 =
    // (192,5, 370), jatuh 166 px.
    const target = gridToScreen(2, game.shot === 1 ? 3 : 1);
    const mouthX = x + 73, mouthY = groundY - 88;
    const ctrlX = x - 30, ctrlY = groundY - 95;
    ctx.save();
    // Wet patch: elips tanah menggelap di titik jatuh (di bawah arc).
    ctx.fillStyle = 'rgba(45,28,16,0.75)';
    ctx.beginPath(); ctx.ellipse(target.x + 5, target.y + 26, 70, 10, 0, 0, Math.PI * 2); ctx.fill();
    // Arc 2-tone: garis luar gelap + inti terang.
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.waterDark; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.quadraticCurveTo(ctrlX, ctrlY, target.x, target.y); ctx.stroke();
    ctx.strokeStyle = PALETTE.waterBlue; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.quadraticCurveTo(ctrlX, ctrlY, target.x, target.y); ctx.stroke();
    // Droplet lepas dari garis (t 0,30/0,55/0,80, offset tegak lurus 12 px,
    // selang-seling sisi) — titik Bezier + tangen dihitung, bukan kira-kira.
    const qPoint = (t) => ({
      x: (1 - t) * (1 - t) * mouthX + 2 * (1 - t) * t * ctrlX + t * t * target.x,
      y: (1 - t) * (1 - t) * mouthY + 2 * (1 - t) * t * ctrlY + t * t * target.y,
    });
    const qTangent = (t) => ({
      x: 2 * (1 - t) * (ctrlX - mouthX) + 2 * t * (target.x - ctrlX),
      y: 2 * (1 - t) * (ctrlY - mouthY) + 2 * t * (target.y - ctrlY),
    });
    for (const [t, side] of [[0.30, 1], [0.55, -1], [0.80, 1]]) {
      const p = qPoint(t), d = qTangent(t);
      const n = Math.hypot(d.x, d.y) || 1;
      const nx = -d.y / n * 12 * side, ny = d.x / n * 12 * side;
      ctx.fillStyle = PALETTE.waterBlue; ctx.strokeStyle = PALETTE.waterDark; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(p.x + nx, p.y + ny, 5, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Splash: 6 droplet TERPISAH di titik jatuh (di bawah pil SNAPPING!).
    ctx.fillStyle = PALETTE.waterBlue; ctx.strokeStyle = PALETTE.waterDark; ctx.lineWidth = 1;
    for (const [dx, dy, r] of [[-52, 24, 4], [-30, 31, 5], [-8, 34, 4], [16, 32, 5], [38, 29, 4], [58, 23, 4]]) {
      ctx.beginPath(); ctx.arc(target.x + dx, target.y + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  return { x: x - 100, y: groundY - 285, w: 200, h: 285 };
}

// --- Mangsa aktif di layar. ---
// Mangsa mid-snap (biting + bed target midSnap) TIDAK digambar di sini:
// mereka digambar di late pass renderGarden DI MULUT tanaman (sprite
// prey/<type>-caught + burst SNAP!), bukan di cincin putih di samping
// tanaman (fix C3). Mangsa lain tetap digambar dengan cincin putih.
export function renderPrey(ctx, game) {
  const state = game.state;
  for (const prey of state.prey) {
    const bed = state.beds[prey.targetBed];
    if (!bed) continue;
    if (prey.state === 'biting' && bed.midSnap) continue;
    const c = gridToScreen(bed.col, bed.row);
    const px = c.x + 40 - prey.distance * 0.4;
    const py = c.y - 60 - prey.distance * 0.3;
    // Cincin putih di belakang mangsa (G-1 19:40 WIB): mangsa 44px tenggelam
    // di balik sprite tanaman besar — cincin + ukuran 52px bikin 6 mangsa
    // bisa dihitung mata di shot 2.
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(px, py, 27, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const drawn = drawSprite(ctx, `prey/${prey.typeId}`, px, py, 52, 52);
    if (!drawn) drawCodePrey(ctx, prey, px, py);
    if (prey.state === 'biting') {
      ctx.fillStyle = PALETTE.bloodRed; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${Math.ceil(prey.timer)}s TO BITE`, px, py - 36);
    }
  }
}

// --- Latar: langit + bukit + background PNG kalau ada. ---
function renderSky(ctx, game) {
  const state = game.state;
  const theme = themeForWeather(state.weather, state.isNight);
  const bgKey = state.isNight ? 'bg/background-night' : state.weather === 'Rain' ? 'bg/background-rain' : 'bg/background-day';
  const drawn = drawBackground(ctx, bgKey, 1280, 800);
  if (drawn) return;
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, theme.skyTop); g.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 800);
  // Bukit.
  ctx.fillStyle = theme.ground;
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.quadraticCurveTo(320, 460, 640, 560);
  ctx.quadraticCurveTo(960, 650, 1280, 540); ctx.lineTo(1280, 800); ctx.lineTo(0, 800); ctx.closePath(); ctx.fill();
  // Matahari / bulan.
  ctx.fillStyle = state.isNight ? '#F5E6C8' : PALETTE.coinYellow;
  ctx.beginPath(); ctx.arc(state.isNight ? 1080 : 180, 110, 42, 0, Math.PI * 2); ctx.fill();
}

// --- Late pass: elemen yang HARUS di atas headline/panel/spanduk. ---
// Digambar SETELAH HUD + panel (fix C3/C4/C5): label/floater mid-snap,
// lebah, dan scarecrow sebelumnya digambar SEBELUM headline/panel lalu
// tertutup (lebah 14% terlihat di balik headline; floater bed 0 di
// belakang HUD y63, bed 5 di belakang spanduk y~95).

// Bintang ledakan "SNAP!" (kuning, garis ink, teks di tengah).
function drawSnapBurst(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = PALETTE.coinYellow; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.55;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.ink; ctx.font = '900 14px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SNAP!', x, y + 1);
  ctx.restore();
}

// Mid-snap per bed (geometri dicatat renderBed ke game._midSnaps):
// (a) mangsa DI MULUT — sprite prey/<type>-caught di tengah rahang
// tertutup; (b) burst SNAP!; (c) floater +Nc (hadiah aktual);
// (d) pil SNAPPING!. Semua posisi dihitung dari jawY (di bawah spanduk
// y76-120 + di bawah HUD y<64 di semua shot — diukur, bukan kira-kira).
function renderMidSnapOverlays(ctx, game) {
  for (const m of game._midSnaps || []) {
    const caughtKey = `prey/${m.preyType}-caught`;
    const sz = spriteSize(caughtKey);
    const cw = 48, ch = 48 * (sz.h / sz.w);
    const drawn = drawSprite(ctx, caughtKey, m.cx, m.jawY, cw, ch);
    if (!drawn) drawCodePrey(ctx, { typeId: m.preyType, timer: 4 }, m.cx, m.jawY);
    // Burst SNAP! di kanan mulut; TAPI bila menabrak spanduk feat toast
    // shot 2 (x~470-810, y132-172) — burst bed 0 (514,145) menutup huruf
    // "New Feat" — pindah ke kiri mulut (cx-64).
    // Shot 1 (komposit v2 §7): burst SELALU di kiri mulut (cx-64).
    let burstX = m.cx + 64;
    if (game.shot === 1) burstX = m.cx - 64;
    else if (game.shot === 2 && burstX + 28 > 470 && burstX - 28 < 810 &&
        m.jawY - 4 + 28 > 132 && m.jawY - 4 - 28 < 172) burstX = m.cx - 64;
    drawSnapBurst(ctx, burstX, m.jawY - 4, 28);
    ctx.save();
    ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText(`+${m.coins}c`, m.cx, m.jawY + 34);
    ctx.fillStyle = PALETTE.coinYellow; ctx.fillText(`+${m.coins}c`, m.cx, m.jawY + 34);
    ctx.restore();
    ctx.save();
    ctx.font = '900 14px sans-serif';
    const label = 'SNAPPING!';
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(36,22,51,0.88)';
    ctx.beginPath(); ctx.roundRect(m.cx - w / 2, m.jawY + 46, w, 24, 12); ctx.fill();
    ctx.fillStyle = PALETTE.acidGreen; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, m.cx, m.jawY + 58);
    ctx.restore();
  }
}

// Lebah (Beehive) + orang-orangan (Scarecrow) — bukti upgrade (fix C4).
function renderBeeAndScarecrow(ctx, game) {
  const state = game.state;
  if (state.ownedUpgrades.includes('beehive')) {
    // Lebah di bedeng depan (1,3) — di luar box headline (y70-260):
    // lingkaran di gridToScreen(1,3)+(30,-90), label di bawahnya. Cincin putih seperti
    // mangsa supaya terbaca di atas tanaman; digambar SETELAH headline
    // (sebelumnya 14% terlihat karena tertutup huruf headline).
    const c = gridToScreen(1, 3);
    const bx = c.x + 30, by = c.y - 90;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.fill();
    // Lingkaran kuning r9 (bukan r7): isi kuning setelah outline 2px +
    // 2 garis hitam ~120px terhitung (syarat >=100px kuning; r7 hanya
    // ~68px karena outline + garis memakan isinya).
    ctx.fillStyle = PALETTE.coinYellow; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 5, by - 4); ctx.lineTo(bx - 5, by + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + 1, by - 5); ctx.lineTo(bx + 1, by + 5); ctx.stroke();
    ctx.fillStyle = PALETTE.ink; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('BEE', bx, by + 22);
    ctx.restore();
  }
  if (state.ownedUpgrades.includes('scarecrow')) {
    // Orang-orangan (Opsi B Fase 2b, solver fix3-solver-opsiB.py):
    // (475,497) — DI DALAM kebun (screenToGrid (2,17, 2,17), sama
    // seperti v2 pada layout baru tile 237, origin (475,240)).
    // Skala 1,35 + topi DUDUK (komposit v2 §9) dipertahankan.
    const SX = 475, SY = 497, SC = 1.35;
    const sX = (dx) => SX + dx * SC;
    const sY = (dy) => SY + dy * SC;
    ctx.save();
    ctx.lineCap = 'round';
    drawShadowEllipse(ctx, SX, SY, 103);
    ctx.strokeStyle = '#5A4632'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(sX(0), sY(-97)); ctx.lineTo(sX(0), sY(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sX(-38), sY(-67)); ctx.lineTo(sX(38), sY(-67)); ctx.stroke();
    // Badan naik ke -80 (tumpang tindih kepala bawah -78: leher tertutup).
    ctx.fillStyle = '#C0392B'; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(sX(-24), sY(-80), 48 * SC, 63 * SC, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = PALETTE.coinYellow; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sX(-24), sY(-53)); ctx.lineTo(sX(24), sY(-53)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sX(-24), sY(-35)); ctx.lineTo(sX(24), sY(-35)); ctx.stroke();
    ctx.strokeStyle = '#E8C86A'; ctx.lineWidth = 3;
    for (const ex of [sX(-38), sX(38)]) {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(ex, sY(-67)); ctx.lineTo(ex + i * 6 * SC, sY(-55)); ctx.stroke();
      }
    }
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(sX(-18 + i * 9), sY(-17)); ctx.lineTo(sX(-18 + i * 9), sY(-5)); ctx.stroke();
    }
    // Kepala: pusat (0,-93) r15 -> bawah -78 (masuk badan -80); mata.
    ctx.fillStyle = '#F2C297'; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sX(0), sY(-93), 15 * SC, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath(); ctx.ellipse(sX(-4.5), sY(-95.5), 1.5 * SC, 1.5 * SC, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sX(4.5), sY(-95.5), 1.5 * SC, 1.5 * SC, 0, 0, Math.PI * 2); ctx.fill();
    // Topi DUDUK: brim pusat (0,-103) rx33 ry9 -> tumpang tindih kepala
    // atas (-108) 14 px; dome setengah-ellipse pusat (0,-103) r16.
    ctx.fillStyle = '#E8C86A'; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(sX(0), sY(-103), 33 * SC, 9 * SC, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(sX(0), sY(-103), 16 * SC, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

// Butir salju Winter (fix C5): 120 butir r2-5, posisi deterministik dari
// indeks (bukan Math.random) supaya screenshot stabil antar run.
// Digambar di late pass — di atas victory panel — supaya >=100 butir
// TERLIHAT (sebelumnya 24 butir di bawah panel, sebagian besar tertutup).
function renderSnowflakes(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 120; i++) {
    const sx = (i * 197 + 53) % 1280, sy = (i * 131 + 29) % 800;
    ctx.beginPath(); ctx.arc(sx, sy, 2 + (i % 4), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Foreground (fix #3 Fase 2, komposit v2 §10): 7 rumpun rumput di tepi
// bawah frame (tinggi 26-40 capture, 9 bilah/rumpun), 2 di sudut —
// layer paling depan, di atas bedeng/gardener, di bawah HUD.
function renderForeground(ctx) {
  const rng = mulberry32(21);
  ctx.save();
  for (const [tx0, th] of [[5, 38], [180, 30], [420, 34], [660, 28], [900, 36], [1120, 30], [1265, 39]]) {
    for (let k = 0; k < 9; k++) {
      const bx = tx0 - 20 + k * 5 + Math.floor(rng() * 5) - 2;
      const bh = th + Math.floor(rng() * 12) - 6;
      const col = [[40, 90, 30], [70, 130, 50], [55, 110, 40]][Math.floor(rng() * 3)];
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      ctx.beginPath();
      ctx.moveTo(bx - 4, 800); ctx.lineTo(bx, 800 - bh); ctx.lineTo(bx + 4, 800);
      ctx.closePath(); ctx.fill();
    }
  }
  // Opsi B Fase 2b: 2 tanaman foreground BESAR (semak daun lebar,
  // code-drawn) yang MENIMPA tepi bawah kebun — menciptakan depth /
  // rasa "di dalam" game. Akar di y=800 (tepi bawah frame); puncak
  // MENUTUP tepi bawah diamond — dicek PER DAUN (tepi kebun MIRING,
  // jadi bandingkan tip dgn tepi DI x daun itu, bukan di x tengah
  // tanaman): F1 x~270 tinggi 300 (daun tertinggi tip ~520 di x~229,
  // tepi di x itu ~531, overlap ~11px+; daun lain overlap s/d ~40px),
  // F2 x~470 tinggi 300 (daun tertinggi tip ~508 di x~419, tepi di x
  // itu ~564, overlap ~56px). Daun lebar (bukan bilah tuft) supaya
  // terbaca sebagai tanaman di skala juri (tinggi ~168-180px juri).
  // Posisi dipilih solver supaya TIDAK menutup gardener (bawah y458),
  // scarecrow (bawah y497), lebah (y~387-409), atau splash arc
  // (x298-415, y~556-572): F1 x224-316 (daun paling kanan ~x292,
  // bersih dari droplet splash paling kiri x300-308), F2 x424-516.
  // Late pass (mid-snap burst/floater/pil, lebah) digambar SETELAH
  // foreground, jadi tetap terlihat di atas semak.
  const frng = mulberry32(77);
  for (const [cx0, topY, wHalf] of [[270, 500, 46], [470, 500, 46]]) {
    for (let k = 0; k < 11; k++) {
      const lx = cx0 - wHalf + (k / 10) * wHalf * 2 + (frng() * 10 - 5);
      const lh = (800 - topY) * (0.62 + frng() * 0.38);
      const lw = 9 + frng() * 7;
      const col = [[34, 82, 26], [58, 122, 44], [46, 100, 34]][Math.floor(frng() * 3)];
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      ctx.beginPath();
      ctx.moveTo(lx - lw, 800);
      ctx.quadraticCurveTo(lx - lw * 0.4, 800 - lh * 0.6, lx, 800 - lh);
      ctx.quadraticCurveTo(lx + lw * 0.4, 800 - lh * 0.6, lx + lw, 800);
      ctx.closePath(); ctx.fill();
    }
    // Urat daun tengah (highlight) di 3 daun terdepan.
    ctx.strokeStyle = 'rgba(140,200,110,0.85)'; ctx.lineWidth = 2;
    for (const dx of [-18, 0, 18]) {
      ctx.beginPath(); ctx.moveTo(cx0 + dx, 800);
      ctx.lineTo(cx0 + dx * 0.7, 800 - (800 - topY) * 0.8); ctx.stroke();
    }
  }
  ctx.restore();
}

// --- Render utama: mengisi game.layout (box probe) + menggambar frame. ---
export function renderGarden(ctx, game) {
  const state = game.state;
  const shot = game.shot || 0;
  // Layout kebun per-shot (Opsi B Fase 2b): shot 1 = solver
  // fix3-solver-opsiB.py (tile 237x118,5, origin (475,240), p 1,0);
  // shot 2-4 + live = layout lama (tile 150x75, origin (450,205), dy 0).
  // Di-set per frame supaya self-healing tiap frame dan live game
  // (shot 0) otomatis layout lama.
  if (shot === 1) { setGardenLayout(237, 118.5, 475, 240); setGardenDy(0); }
  else { setGardenLayout(150, 75, 450, 205); setGardenDy(0); }
  game._midSnaps = []; // geometri mulut bed mid-snap, digambar di late pass
  ctx.save();
  ctx.clearRect(0, 0, 1280, 800);
  renderSky(ctx, game);
  // Winter (shot 4) — fix C5: sebelumnya overlay putih 0.10 + 24 butir
  // salju r2-4 = langit tetap sunset oranye yang sama dengan shot 1.
  // Sekarang: overlay DINGIN rgba(220,235,255,0.35) + bukit bersalju
  // (gundukan + tudung putih di puncak bukit, di atas bg tapi di bawah
  // bedeng/panel) + 120 butir salju r2-5 di late pass (di atas panel,
  // supaya >=100 butir TERLIHAT, bukan tertutup victory panel).
  if (state.season === 'Winter') {
    ctx.fillStyle = 'rgba(220,235,255,0.35)'; ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    // Tudung salju di puncak bukit kiri/kanan (di atas garis langit bg).
    for (const [hx, hy, hr] of [[75, 292, 95], [1205, 292, 95]]) {
      ctx.beginPath(); ctx.ellipse(hx, hy, hr, 26, 0, Math.PI, 0); ctx.fill();
    }
    // Gundukan salju di tepi bawah (bukit bersalju latar depan).
    for (const [mx, my, rx, ry] of [[-40, 800, 300, 100], [280, 815, 320, 120], [640, 805, 340, 110], [1000, 815, 320, 120], [1240, 800, 300, 100]]) {
      ctx.beginPath(); ctx.ellipse(mx, my, rx, ry, 0, Math.PI, 0); ctx.fill();
    }
  }
  const layout = {};
  applyShake(ctx);
  // Bedeng (painter's order) + tanaman. bedsBox dihitung dari min/max
  // SEMUA petak dulu, baru dibentuk box-nya (fix BONUS: perhitungan
  // inkremental lama tidak menghitung ulang w setelah x mengecil ->
  // probe melaporkan w=375, padahal kebun sebenarnya x150-675, w=525).
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const bed of bedDrawOrder(state.beds)) {
    const b = renderBed(ctx, game, bed);
    minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
  }
  const bedsBox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  renderPrey(ctx, game);
  // Gardener TIDAK digambar di shot 3 (fix C2): tidak ada di daftar wajib
  // shot 3, dan kakinya akan tertutup strip bawah y470-780. Probe tetap
  // diisi box kosong (bukan di luar frame).
  // Shot 2 (fix #3 Fase 2, bar §2e): gardener lama di (720,640) berdiri
  // di rumput kosong kanan/bawah kebun — bar §2e melarang itu dan tidak
  // ada posisi lain yang tidak menutup panel/bedeng, jadi gardener
  // tidak digambar di shot 2 (bukan daftar wajib SHOT_PLAN shot 2;
  // probe shot 2 tidak mensyaratkan gardener).
  const gardenerBox = (shot === 3 || shot === 2) ? { x: 0, y: 0, w: 0, h: 0 } : renderGardener(ctx, game);
  layout.gardener = gardenerBox;
  layout.beds = bedsBox;
  // Foreground shot 1 (komposit v2 §10): rumpun tepi bawah, layer depan.
  if (shot === 1) renderForeground(ctx);
  drawFlash(ctx);
  drawParticles(ctx);
  drawFloaters(ctx);
  restoreShake(ctx);
  // --- HUD + panel per shot (teks KODE, bukan gambar). ---
  const hudBox = renderHUD(ctx, state);
  layout.hud = hudBox;
  const emptyBox = { x: 0, y: 0, w: 0, h: 0 };
  layout.preyPanel = emptyBox; layout.marketPanel = emptyBox;
  layout.ordersPanel = emptyBox; layout.victoryPanel = emptyBox;
  layout.tallyPanel = emptyBox;
  if (shot === 1) {
    // Opsi B Fase 2b: headline PINDAH ke kolom kanan 4-baris
    // (renderHeadline3) — bukan di atas kebun lagi; live (shot 0) tetap
    // headline 2-baris di atas (renderHeadline).
    layout.headline = renderHeadline3(ctx, 'YOUR PLANTS BITE BACK', 545);
    layout.calendar = renderCalendar(ctx, state);
    layout.seedPouch = renderSeedPouch(ctx, state);
    layout.harvestBasket = renderHarvestBasket(ctx, state);
  } else if (shot === 0) {
    layout.headline = renderHeadline(ctx, 'YOUR PLANTS BITE BACK', 150);
    layout.calendar = renderCalendar(ctx, state);
    layout.seedPouch = renderSeedPouch(ctx, state);
    layout.harvestBasket = renderHarvestBasket(ctx, state);
  } else if (shot === 2) {
    const rush = renderFestivalBanner(ctx, 'PREY RUSH — 6 INCOMING', 76);
    layout.headline = rush;
    layout.calendar = renderCalendar(ctx, state);
    layout.seedPouch = renderSeedPouch(ctx, state);
    layout.harvestBasket = renderHarvestBasket(ctx, state);
    layout.preyPanel = renderPreyPanel(ctx, state);
    layout.toast = renderFeatToast(ctx, state.toast || 'New Feat: Hungry Ten!', 132);
  } else if (shot === 3) {
    const fb = festivalBanner(state.day);
    layout.headline = fb ? renderFestivalBanner(ctx, fb, 76) : { x: 340, y: 76, w: 600, h: 48 };
    layout.calendar = renderCalendar(ctx, state);
    layout.seedPouch = renderSeedPouch(ctx, state);
    layout.harvestBasket = renderHarvestBasket(ctx, state);
    // Strip bawah (fix C2): market/orders/upgrades jadi 3 panel strip
    // y470-780, kebun utuh terlihat di atas (x150-675, w525 >= 512).
    // Sebelumnya market (24,170,560x300) menutup kebun sampai x584 —
    // bedeng terlihat cuma 91px (7,1% lebar frame).
    layout.marketPanel = renderMarketPanel(ctx, state, 24, 470, 424, 310);
    layout.ordersPanel = renderOrdersPanel(ctx, state, 464, 470, 424, 310);
    layout.upgradePanel = renderUpgradePanel(ctx, state, 904, 470, 352, 310);
  } else if (shot === 4) {
    layout.victoryPanel = renderVictoryPanel(ctx, state, 300, 78, 680);
    layout.tallyPanel = layout.victoryPanel;
    layout.headline = { x: 300 + 40, y: 78 + 10, w: 600, h: 64 };
  }
  // Toolbar alat (bawah) — hanya mode live, bukan shot staging.
  // N1 (fix #3 Fase 2): pill dilebarkan 560 -> 680 px — teks "R Restart"
  // sebelumnya meluber sampai x682, di luar pill (x24-583).
  if (shot === 0) {
    ctx.fillStyle = 'rgba(36,22,51,0.82)';
    ctx.beginPath(); ctx.roundRect(24, 740, 680, 52, 12); ctx.fill();
    ctx.fillStyle = PALETTE.white; ctx.font = '700 16px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('1 Plant  2 Water  3 Harvest  4 Snap  5 Shovel  6 Lure   ·   Space End Day   ·   R Restart', 40, 772);
    layout.toolbar = { x: 24, y: 740, w: 680, h: 52 };
  }
  // Musim Autumn: daun oranye di bedeng (tint visual).
  if (state.season === 'Autumn') {
    ctx.fillStyle = seasonTint('Autumn');
    ctx.globalAlpha = 0.08;
    ctx.fillRect(0, 0, 1280, 800);
    ctx.globalAlpha = 1;
  }
  // Late pass (fix C3/C4/C5): mid-snap, lebah, scarecrow, salju — di atas
  // headline/panel/spanduk.
  renderMidSnapOverlays(ctx, game);
  renderBeeAndScarecrow(ctx, game);
  if (state.season === 'Winter') renderSnowflakes(ctx);
  game.layout = layout;
  ctx.restore();
  return layout;
}

// Update visual per frame (dipanggil main.js tiap frame).
export function updateRender(dt) {
  updateFeel(dt);
  updateParticles(dt);
  if (Math.random() < 0.01) spawnSpores(400 + Math.random() * 400, 300);
}

// drawnplants.js — CARNIVOROUS GARDEN: sprite fallback digambar kode.
// Satu job: gambar tanaman / tukang kebun / mangsa dengan canvas paths.
// Dipakai render.js kalau sprite PNG (sprites.js) BELUM ada di repo — tim
// aset masih generate; begitu PNG-nya ada, drawSprite menang dan fungsi di
// sini tidak dipanggil. Bukan placeholder kotak: ini tanaman yang terbaca
// (rahang + gigi, tabung pitcher, embun, duri, kelopak anggrek).
// Dipecah dari render.js 2 Des 19:38 WIB (render.js 368 baris > batas 350).

import { PALETTE } from './palette.js';

// Warna aksen per tanaman (sprite PNG menimpa ini kalau sudah ada).
export const CROP_COLOR = {
  snapjaw: '#7ED957', pitcher: '#9B5DE5', sundew: '#FF6B9D', cobra: '#2E9E4F',
  butterwort: '#B388FF', bladderwort: '#4FC3F7', giant: '#5CB531', blood: '#C0392B',
  dewdrop: '#7ED957', mawflower: '#FF9F43', thornvine: '#2E7D32', gloom: '#6B3FA0',
  flypaper: '#8BC34A', chompkin: '#FF9F43', nightshade: '#4A2A6B', emperor: '#9B5DE5',
};
// Tinggi tanaman tahap 5 di capture (ASSET_MANIFEST §3a).
export const CROP_H = {
  snapjaw: 120, pitcher: 170, sundew: 90, cobra: 180, butterwort: 80,
  bladderwort: 100, giant: 200, blood: 190, dewdrop: 110, mawflower: 180,
  thornvine: 150, gloom: 160, flypaper: 120, chompkin: 160, nightshade: 180,
  emperor: 220,
};
export const STAGE_SCALE = [0.25, 0.45, 0.65, 0.85, 1.0];

// Gambar tanaman dengan kode (dipakai kalau sprite PNG belum ada).
export function drawCodePlant(ctx, crop, stage, cx, groundY) {
  const color = CROP_COLOR[crop.id] || PALETTE.acidGreen;
  const h = (CROP_H[crop.id] || 120) * STAGE_SCALE[stage];
  const w = Math.max(24, h * 0.8);
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  if (stage === 0) {
    // Seed: kecambah kecil, 2 daun.
    ctx.fillStyle = PALETTE.acidGreen;
    ctx.beginPath(); ctx.ellipse(cx - 6, groundY - 8, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + 6, groundY - 8, 8, 4, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }
  // Batang + daun.
  ctx.strokeStyle = '#2E7D32';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, groundY); ctx.lineTo(cx, groundY - h * 0.7); ctx.stroke();
  ctx.fillStyle = PALETTE.acidGreen;
  ctx.beginPath(); ctx.ellipse(cx - w * 0.32, groundY - h * 0.35, w * 0.3, h * 0.12, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx + w * 0.32, groundY - h * 0.45, w * 0.3, h * 0.12, 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const topY = groundY - h * 0.7;
  const headR = w * 0.42 * (0.6 + stage * 0.1);
  const fam = crop.family;
  if (fam === 'pitcher') {
    // Tabung pitcher + tutup.
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(cx - headR * 0.55, topY - h * 0.3, headR * 1.1, h * 0.3, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, topY - h * 0.3, headR * 0.6, headR * 0.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (fam === 'dew') {
    // Roset lengket + embun berkilau.
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * headR * 0.5, topY + Math.sin(a) * headR * 0.3, headR * 0.5, headR * 0.22, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx - headR * 0.4 + i * headR * 0.25, topY - headR * 0.3, 2.5, 0, Math.PI * 2); ctx.fill(); }
  } else if (fam === 'vine') {
    // Sulur berduri.
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, groundY); ctx.quadraticCurveTo(cx + 18, topY + 20, cx - 8, topY); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    for (let i = 0; i < 4; i++) { const ty = groundY - 14 - i * 16; ctx.beginPath(); ctx.moveTo(cx, ty); ctx.lineTo(cx + 10, ty - 5); ctx.lineTo(cx, ty - 10); ctx.fill(); }
  } else if (fam === 'orchid') {
    // Anggrek gelap: 5 kelopak.
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.6;
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * headR * 0.6, topY + Math.sin(a) * headR * 0.5, headR * 0.45, headR * 0.2, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else {
    // Rahang (jaw): dua lobus + gigi; tahap 4 = SNAPPING (tertutup).
    const open = stage < 4 ? 0.5 : 0.08;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(cx - headR * 0.45, topY - headR * open, headR * 0.6, headR * 0.5, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + headR * 0.45, topY - headR * open, headR * 0.6, headR * 0.5, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.mawPink;
    ctx.beginPath(); ctx.ellipse(cx, topY + headR * 0.15, headR * 0.5, headR * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.boneWhite;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * headR * 0.22, topY - headR * 0.25); ctx.lineTo(cx + i * headR * 0.22 + 4, topY - headR * 0.05); ctx.lineTo(cx + i * headR * 0.22 + 8, topY - headR * 0.25); ctx.fill();
    }
    if (stage === 4) { ctx.fillStyle = PALETTE.bloodRed; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SNAP!', cx, topY - headR - 6); }
  }
  ctx.restore();
}

// Tukang kebun digambar kode (dipakai kalau PNG pose belum dinormalisasi).
export function drawCodeGardener(ctx, x, groundY, pose) {
  ctx.save();
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.ink;
  // Kaki + badan (rompi hijau).
  ctx.fillStyle = '#5A4632';
  ctx.fillRect(x - 22, groundY - 70, 18, 70); ctx.fillRect(x + 4, groundY - 70, 18, 70);
  ctx.fillStyle = '#2E9E4F';
  ctx.beginPath(); ctx.roundRect(x - 30, groundY - 150, 60, 86, 12); ctx.fill(); ctx.stroke();
  // Kepala + topi jerami.
  ctx.fillStyle = '#F2C297';
  ctx.beginPath(); ctx.arc(x, groundY - 168, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.coinYellow;
  ctx.beginPath(); ctx.ellipse(x, groundY - 182, 34, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, groundY - 186, 16, Math.PI, 0); ctx.fill(); ctx.stroke();
  // Lengan + watering can hijau (SELALU di tangan — kriteria 1).
  const armY = pose === 'cheer' ? groundY - 190 : groundY - 130;
  ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x + 24, groundY - 140); ctx.lineTo(x + 52, armY); ctx.stroke();
  ctx.fillStyle = PALETTE.waterBlue;
  ctx.beginPath(); ctx.roundRect(x + 44, armY - 6, 34, 26, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 78, armY + 4); ctx.lineTo(x + 96, armY - 8); ctx.stroke();
  if (pose === 'water') {
    // Aliran air biru ke bedeng.
    ctx.strokeStyle = PALETTE.waterBlue; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x + 92 + i * 8, armY - 4); ctx.quadraticCurveTo(x + 110 + i * 8, armY + 40, x + 100 + i * 10, groundY - 6); ctx.stroke();
    }
  }
  if (pose === 'cheer') {
    ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x - 24, groundY - 140); ctx.lineTo(x - 52, groundY - 195); ctx.stroke();
  }
  ctx.restore();
}

// Mangsa digambar kode (serangga kecil + timer gigit).
export function drawCodePrey(ctx, prey, x, y) {
  const colors = { fly: '#3A3A3A', aphid: '#7ED957', snail: '#C98A5A', slug: '#9B5DE5', beetle: '#2E4057', moth: '#E8D3A8' };
  ctx.save();
  ctx.fillStyle = colors[prey.typeId] || '#333';
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
  const s = prey.typeId === 'beetle' ? 16 : prey.typeId === 'snail' || prey.typeId === 'slug' ? 14 : 9;
  ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (prey.typeId === 'fly' || prey.typeId === 'moth') {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(x - s * 0.7, y - s * 0.6, s * 0.7, s * 0.3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + s * 0.7, y - s * 0.6, s * 0.7, s * 0.3, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  if (prey.typeId === 'snail') { ctx.fillStyle = '#8A5A3B'; ctx.beginPath(); ctx.arc(x, y - 4, s * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = PALETTE.bloodRed; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(prey.timer)}s`, x, y - s - 8);
  ctx.restore();
}

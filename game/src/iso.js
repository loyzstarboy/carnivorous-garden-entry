// game/src/iso.js — CARNIVOROUS GARDEN: matematika proyeksi isometrik 2:1.
// Kamera TETAP, sudut pandang barat-daya, cahaya barat-laut (bayangan tenggara).
// Grid 3 kolom x 4 baris = 12 bedeng. Tile di capture 1280x800: 150x75 px.

// Fix pass #3 lanjutan, Fase 2 (3 Des ~02:30 WIB): layout kebun shot 1
// mengikuti solver v3 top[3] (fix3-solver3-shot1.json) — tile 210x105,
// origin (460,417), footprint 735x367,5 — supaya game = komposit v2.
// Shot 2-4 + live (shot 0) tetap layout lama (150x75, origin (450,205),
// dy shot 1 lama +170 TIDAK dipakai lagi). Layout di-set per frame di
// renderGarden; gridToScreen DAN screenToGrid memakai nilai yang sama,
// jadi screenToGrid(target) tetap mengembalikan col/row grid yang benar
// (round-trip teruji: 12 bedeng x dy 0/170 dulu, layout baru diuji ulang
// di Fase 2: 12 bedeng x shot 1/shot 2).

export const TILE_W = 150;
export const TILE_H = 75;
export const GRID_COLS = 3;
export const GRID_ROWS = 4;
export const ORIGIN = { x: 450, y: 205 }; // titik grid (0,0) di layar

// Fix pass #2 (Gap 1+2, shot 1 SAJA): seluruh kebun (bedeng/tanaman/mangsa/
// lebah/arc-target) digeser +170px ke bawah supaya (a) air dari mulut can
// JATUH ke bedeng, bukan naik; (b) tanaman tertinggi keluar dari zona
// headline. Shot 2-4: dy = 0 (piksel-identik). Di-set per frame di
// renderGarden (dari game.shot); gridToScreen DAN screenToGrid sama-sama
// memakai _gardenDy, jadi screenToGrid(target) tetap mengembalikan
// col/row grid yang benar (round-trip teruji: 12 bedeng x dy 0/170).
// Fix #3 Fase 2: dy shot 1 diganti layout solver (tile 210x105,
// origin (460,417), dy 0) — _gardenDy dipertahankan untuk kompatibilitas
// (selalu 0 sekarang) supaya screenToGrid lama tetap benar.
let _gardenDy = 0;
export function setGardenDy(v) { _gardenDy = v; }
export function gardenDy() { return _gardenDy; }

// Layout kebun per-shot (fix #3 Fase 2): tile + origin yang dipakai
// gridToScreen / screenToGrid / bedCorners. Default = layout lama.
let _tileW = TILE_W, _tileH = TILE_H, _ox = ORIGIN.x, _oy = ORIGIN.y;
export function setGardenLayout(tileW, tileH, ox, oy) {
  _tileW = tileW; _tileH = tileH; _ox = ox; _oy = oy;
}
export function gardenTileW() { return _tileW; }
export function gardenTileH() { return _tileH; }
export function gardenOrigin() { return { x: _ox, y: _oy }; }

// grid (col,row) -> layar (pusat petak, titik tanah).
export function gridToScreen(col, row) {
  return {
    x: _ox + (col - row) * (_tileW / 2),
    y: _oy + (col + row) * (_tileH / 2) + _gardenDy,
  };
}

// layar -> grid (untuk klik bedeng). Mengembalikan {col,row} float; panggil
// Math.round lalu cek 0<=col<3, 0<=row<4.
export function screenToGrid(x, y) {
  const dx = x - _ox;
  const dy = y - _oy - _gardenDy;
  const col = (dx / (_tileW / 2) + dy / (_tileH / 2)) / 2;
  const row = (dy / (_tileH / 2) - dx / (_tileW / 2)) / 2;
  return { col, row };
}

// Sudut atas petak (untuk menggambar diamond bedeng).
export function bedCorners(col, row) {
  const c = gridToScreen(col, row);
  const hw = _tileW / 2;
  const hh = _tileH / 2;
  return {
    top: { x: c.x, y: c.y - hh },
    right: { x: c.x + hw, y: c.y },
    bottom: { x: c.x, y: c.y + hh },
    left: { x: c.x - hw, y: c.y },
    center: c,
  };
}

// Urutan gambar painter's algorithm: baris+kolom kecil dulu (belakang).
export function bedDrawOrder(beds) {
  return [...beds].sort((a, b) => (a.row + a.col) - (b.row + b.col));
}

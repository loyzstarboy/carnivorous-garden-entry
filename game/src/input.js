// input.js — CARNIVOROUS GARDEN: mouse + keyboard.
// Klik bedeng (tanam/siram/panen/snap/cangkul), keyboard: Space = End Day,
// R = restart, 1-6 = alat, M = mute. Satu job: input saja — logika tanam/
// siram/panen/snap ada di crops.js / soil.js / market.js / snap.js.

import { screenToGrid, gridToScreen } from './iso.js';
import { cropById } from './crops.js';
import { waterBed, recordPlanting } from './soil.js';
import { resolveSnap } from './snap.js';
import { sellHarvest } from './market.js';
import { endDay } from './night.js';
import { checkVictory, restartSeason } from './victory.js';
import { checkFeats } from './feats.js';
import { playSnap, playWater, playCoin, playClick, playPlant, setMuted, isMuted } from './audio.js';
import { feedback, floatText } from './feel.js';
import { snapBurst, waterSplash } from './particles.js';
import { dayToSeason } from './seasons.js';

export const TOOLS = ['plant', 'water', 'harvest', 'snap', 'shovel', 'lure'];

// Klik di kanvas (koordinat 1280x800) -> bedeng atau bukan.
export function onBedClick(game, x, y) {
  const state = game.state;
  if (state.phase === 'victory' || state.phase === 'seasonover') return;
  const g = screenToGrid(x, y);
  const col = Math.round(g.col), row = Math.round(g.row);
  if (col < 0 || col > 2 || row < 0 || row > 3) return;
  const bed = state.beds.find((b) => b.col === col && b.row === row);
  if (!bed) return;
  const pos = gridToScreen(col, row);
  const tool = state.selectedTool;
  if (tool === 'plant') {
    if (bed.crop) return;
    const crop = cropById(state.selectedCrop);
    if (!crop || state.gold < crop.seedPrice) return;
    state.gold -= crop.seedPrice;
    state.seedsBought += 1;
    bed.cropId = crop.id; bed.crop = crop;
    bed.dayPlanted = state.day; bed.daysGrown = 0; bed.stage = 0;
    bed.regrowsLeft = crop.regrow ? 4 : 0;
    recordPlanting(bed, crop, dayToSeason(state.day).id);
    playPlant();
    feedback('small', pos.x, pos.y, `Planted ${crop.name}`);
  } else if (tool === 'water') {
    const can = { pours: state.water, capacity: state.waterCap };
    const r = waterBed(bed, can);
    state.water = can.pours;
    if (r.watered) {
      state.watering = true;
      setTimeout(() => { state.watering = false; }, 600);
      playWater();
      waterSplash(pos.x, pos.y);
      feedback('small', pos.x, pos.y, `+45% moisture`);
    }
  } else if (tool === 'harvest') {
    if (!bed.crop || bed.stage < 4) return;
    // Harga jual aktual dibaca market.js dari state (musim + festival) —
    // pemanggil TIDAK boleh mengoper season/festival sendiri (revisi coder B).
    const r = sellHarvest(state, bed.cropId, 1);
    if (state.season === 'Winter') state.winterHarvest = true;
    playCoin();
    feedback('medium', pos.x, pos.y, `+${r.coins}c`);
    if (bed.regrowsLeft > 0) {
      bed.regrowsLeft -= 1;
      bed.stage = 3; bed.daysGrown = bed.crop.harvestDays * 0.7;
      state.regrowCount = (state.regrowCount ?? 0) + 1;
    } else {
      bed.cropId = null; bed.crop = null; bed.stage = 0; bed.daysGrown = 0;
    }
    checkFeats(state);
  } else if (tool === 'snap') {
    const prey = state.prey.find((p) => p.targetBed === state.beds.indexOf(bed));
    if (!prey || !bed.crop) return;
    const r = resolveSnap(bed, prey, state.ownedUpgrades);
    if (r.result === 'eaten') {
      state.preyEaten += 1;
      state.preyCoins += r.coins;
      state.gold += r.coins;
      // Counter per tipe mangsa (feats.js: Night Hunter / Beetle Buster / Snail Slayer).
      if (prey.typeId === 'moth') state.mothsEaten = (state.mothsEaten ?? 0) + 1;
      if (prey.typeId === 'beetle') state.beetlesEaten = (state.beetlesEaten ?? 0) + 1;
      if (prey.typeId === 'snail') state.snailsEaten = (state.snailsEaten ?? 0) + 1;
      playSnap(); playCoin();
      snapBurst(pos.x, pos.y - 60);
      feedback('large', pos.x, pos.y - 60, `SNAPPED! +${r.coins}c`);
      floatText(pos.x, pos.y - 90, `+${r.coins}c`);
      checkFeats(state);
    } else {
      state.preyMissed += 1;
      feedback('small', pos.x, pos.y, r.message);
    }
  } else if (tool === 'shovel') {
    if (!bed.crop) return;
    bed.cropId = null; bed.crop = null; bed.stage = 0; bed.daysGrown = 0;
    playClick();
  } else if (tool === 'lure') {
    state.lureActive = !state.lureActive;
    playClick();
  }
}

// Keyboard: Space End Day, R restart, 1-6 alat, M mute, W isi ulang can.
export function onKey(game, key) {
  const state = game.state;
  if (key === ' ') {
    endDay(state);
    checkVictory(state);
    checkFeats(state);
    return;
  }
  if (key === 'r' || key === 'R') {
    restartSeason(state);
    return;
  }
  if (key === 'm' || key === 'M') { setMuted(!isMuted()); return; }
  if (key === 'w' || key === 'W') {
    // Isi ulang can di sumur (gratis): pours kembali ke waterCap.
    state.water = state.waterCap;
    playClick();
    return;
  }
  const n = parseInt(key, 10);
  if (n >= 1 && n <= 6) {
    state.selectedTool = TOOLS[n - 1];
    playClick();
  }
}

// Pasang listener ke canvas (koordinat di-scale ke 1280x800).
export function attachInput(canvas, game) {
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * 1280;
    const y = ((ev.clientY - rect.top) / rect.height) * 800;
    onBedClick(game, x, y);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === ' ') ev.preventDefault();
    onKey(game, ev.key);
  });
}

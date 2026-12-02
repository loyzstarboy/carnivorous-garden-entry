// main.ts — CARNIVOROUS GARDEN entrypoint (Node 22, stdlib only).
// Menyalin game/ + screenshots/ dari repo ini ke /output (atau
// MAKEFUN_OUTPUT_DIR di luar container grader) lalu menulis
// /output/dossier.json via buildDossier dari vendor/makefun-game.ts.
// Dua run menulis byte yang sama (dossier deterministik).
// Jalankan:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps gate make.fun (RULES.txt): teks source max 160 KiB, max 4 screenshot
// @ 256 KiB, game max 993 file / 48 MiB, path max 1000 byte.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (!existsSync(join(out, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html missing after copy — nothing to hand in');
  process.exitCode = 1;
}
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

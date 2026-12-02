# CARNIVOROUS GARDEN — Your Plants Bite Back: 16 flesh-eating crops, 12 beds, 4 seasons, 6 prey pests, 24 orders, 12 upgrades, 20 feats

[![Bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/loyzstarboy/carnivorous-garden-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/loyzstarboy/carnivorous-garden-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete isometric gardening game for the make.fun gardening bounty
(`best-gardening-game-20261201-2200`). Vanilla JavaScript + Canvas 2D, no
engine, no network — runs offline from static files.

## The twist (one sentence)

**YOUR PLANTS BITE BACK** — your carnivorous plants eat the pests: every
prey a plant snaps is food (+coins, +fertilizer, +1 growth stage), every
prey that bites first costs the plant a growth stage.

## How to play

- **Click a bed** with the selected tool: `1` Plant, `2` Water, `3` Harvest,
  `4` Snap (click a plant while prey is biting it), `5` Shovel, `6` Lure.
- **Space** — End Day (night report: grew / ripened / eaten / problems).
- **R** — Play Again (instant restart). **W** — refill the watering can at
  the well (free). **M** — mute.
- **Goal: GARDEN MASTER — earn 2.000c in 28 days** (4 seasons x 7 days).
  Grade S ≥ 2.000c, A ≥ 1.600c, B ≥ 1.200c.

## Systems (one file per job — see `game/src/`)

| System | File | Numbers |
|---|---|---|
| 16 carnivorous crops x 5 stages | `crops.js` | harvest in 2–11 days, regrow x4 |
| 12 beds, water + soil carried over days | `soil.js` | water +45%, moisture -15%/day, fertility -8%/harvest, rotation +1.5x |
| 4 seasons x 7 days = 28 days | `seasons.js` | favourite season +50% growth, off-season -25% growth / +50% sell |
| 6 weathers + 3-day forecast | `weather.js` | Rain +30% free watering, Heatwave -30%, Frost -20% yield, Storm 2x prey |
| 6 prey pests with behaviour | `prey.js` + `snap.js` | bite timers 4–12s, snap rewards +4–20c, Beetle needs big jaws |
| Weekly market + weekly demand x1.5 | `market.js` | HOT/LOW prices, compost 10c |
| 24 orders with deadlines | `orders.js` | named customers, late = EXPIRED |
| 4 seasonal festivals x1.5 | `festivals.js` | Spring Bloom D6, Summer Feast D12, Autumn Harvest D18, Winter Frost Fair D25 |
| 12 upgrades | `upgrades.js` | can 24→36→48, Sprinkler, Nectar Lure, Bigger Jaws, Glasshouse… |
| 20 feats | `feats.js` | First Snap … Garden Master |
| Night report + victory screen | `night.js` + `victory.js` | tally, grade S, NEW BEST, Play Again (R) |
| Isometric 2:1 projection | `iso.js` | 150x75 tiles, 3x4 beds |
| Probe hook + shot driver | `probe.js` + `shots.js` | `window.__probe` every frame, `?shot=1..4` |

## The season (canon numbers, one source of truth in `game/src/state.js`)

| Row | Gold |
|---|---|
| Start | +200 |
| Seeds bought | −120 |
| Harvest sold | +1.480 |
| Prey eaten | +240 |
| Orders done | +360 |
| Festival bonus | +270 |
| Upgrades | −190 |
| Compost | −40 |
| **FINAL** | **2.200** |

200 − 120 + 1.480 + 240 + 360 + 270 − 190 − 40 = **2.200** (target 2.000 → VICTORY, grade S).
Harvest per crop (sums to 1.480): Snapjaw 14/252c, Sundew 12/144c, Purple
Pitcher 10/300c, Butterwort 8/192c, Chompkin 6/240c, Giant Snapjaw 4/240c,
Mawflower 1/74c, Bladderwort 1/38c. Prey eaten: 20 prey x 12c average = 240c.
Upgrades: Sprinkler 120c + Nectar Lure 70c = 190c. Compost: 4 x 10c = 40c.
Gold per shot: Day 8 = 1.240c, Day 14 = 1.560c, Day 18 = 1.860c,
Day 28 = 2.200c. Prey eaten per shot: 7 → 12 → 16 → 20. Snap rate is
always computed from eaten/missed (7/2 = 78% shot 1; 12/3, 16/4, 20/5 = 80%)
— never hardcoded. Feats: shot 4 shows **16/20** — 14 staged +
`season-goal` + `garden-master`, both genuinely earned at Day 28 / 2.200c
(`checkFeats` on the staged state returns exactly those 16; see
`CODE_CONTRACT.md`, decision Code Lead 2 Des 19:40 WIB).

## Screenshots (rendered from the live game, not edited)

| File | Shot | Mode |
|---|---|---|
| `screenshots/1-cover.jpg` | `?shot=1` | Cover — Summer Day 8, Sunny, "YOUR PLANTS BITE BACK" |
| `screenshots/2-prey-rush.jpg` | `?shot=2` | Prey Rush — Summer Day 14, Storm night, 6 prey, 3 mid-snaps |
| `screenshots/3-market.jpg` | `?shot=3` | Market — Autumn Day 18, Rain, Autumn Harvest festival |
| `screenshots/4-victory.jpg` | `?shot=4` | Victory — Winter Day 28, Frost, GARDEN MASTER grade S |

Render a shot (Playwright Chromium 159, CDP responds; `/opt/meta-chromium`
refuses standalone start on this VM) — the repo's own harness:

```bash
python3 -m http.server 8000 -d game &
./shot-test.sh 1   # screenshot shots-test/shot1.png + probe-check vs expect
./shot-test.sh 2 3 4
```

`shot-test.sh` uses `~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`
and `~/workspace/makefun/game-verification-kit/probe-check.mjs` with
`probe-expect-shotN.json`.

## Verification (2 Des 2026, code lead)

- Node checks (no browser): `codelead-check.mjs` **105 PASS, 0 FAIL**
  (ledger, 8-row tally, grades, snap rules, seasons/weather, festivals,
  market week 3, shot staging 1–4, `checkFeats` = staged 16 feats,
  probe, iso round-trip, night report); `coder-b-check.mjs` **100 PASS,
  0 FAIL** (tally 2.200 closes); coder A sim-check **65 PASS, 0 FAIL**;
  `check-ui.mjs` **44 PASS, 0 FAIL**.
- Browser probe (Playwright Chromium 159, `?shot=N`, `window.__probe`
  every frame): **ALL PASS on all 4 shots** — ledger, gold/prey/snap
  numbers per shot, every required panel in-frame ≥40×20, no forbidden
  overlaps.
- Visual G-1 (code lead, 4 shots at judge scale, 2 Des ~19:40 WIB):
  7 defects fixed and re-verified — gardener figure 157px → 223px
  capture (≈134px at judge scale, target ≥120px), gardener shot 4 moved
  out from behind the victory panel, prey panel two-line overlap →
  single-line rows, festival/rush banners no longer cut by the calendar,
  forecast text truncated to fit the calendar panel, orders reward
  yellow → dark amber, water stream lands on bed (3,2) not grass,
  winter overlay + snow for "Winter Day 28". Known minor residuals:
  headline overlaps 1–2 plant stage labels in shot 1 (≥3 labels still
  readable); garden is a sliver behind the panels in shot 3 (panels are
  the story; ≥2 adult plants + labels visible); headline pixels are
  occluded by the victory panel in shot 4 (panel is the hero).

## Art provenance

- The garden background + bed tiles (`game/assets/bg/`, `game/assets/beds/`)
  and the gardener poses (`game/assets/gardener/`) were generated in this
  build session with Muse's image tool from the shared isometric reference
  (`REFERENCE_COVER_V4.png`, garden-carnivorous folder), one sprite per
  file, flat-shaded with a clean outline, no text in the image.
- All 121 image assets are in the repo (2 Des 2026): plants 80/80
  (16 crops x 5 stages), prey 12/12, snap 6/6, gardener 5/5, beds 5/5,
  bg 3/3 (day/night/rain), ui 10/10. The game renders with real PNG
  sprites in all 4 shots; the code-drawn plants/gardener/prey in
  `render.js` (`drawCodePlant` / `drawCodeGardener` / `drawCodePrey`)
  remain only as a fallback if a PNG fails to load.
- All labels, numbers and HUD text are rendered in code (canvas text), never
  baked into images — so ledger numbers are always correct.
- Palette (own): plum `#241633`, poison purple `#6B3FA0` / `#9B5DE5`, acid
  green `#7ED957`, dusk orange `#FF9F43`, blood red `#C0392B`, soil brown
  `#6B4226`, parchment `#F5E6C8`, water blue `#4FC3F7`, coin gold `#FFD93D`.
- Nothing is copied from another game or entry. `vendor/makefun-game.ts` is
  the unmodified kit library.

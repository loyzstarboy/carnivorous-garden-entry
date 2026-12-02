// palette.js — Palet sendiri Carnivorous Garden (ASSET_MANIFEST §2).
// Satu-satunya tempat warna didefinisikan; render.js / ui.js / particles.js
// membaca dari sini, bukan hardcode warna sendiri.
// Weather names follow DEPTH_DESIGN §3: Sunny, Rain, Cloudy, Heatwave, Frost, Storm.

export const PALETTE = {
  plum: '#241633',        // background malam / bayangan bedeng
  purple: '#6B3FA0',      // ungu racun
  purpleBright: '#9B5DE5',// ungu terang (Pitcher, aksen UI, festival)
  acidGreen: '#7ED957',   // daun Snapjaw, tanaman muda, bar kelembapan
  sunsetOrange: '#FF9F43',// matahari senja, label THIRSTY, aksen hangat
  bloodRed: '#C0392B',    // label SNAP / SNAPPING!, indikator bahaya
  soilBrown: '#6B4226',   // tanah bedeng
  parchment: '#F5E6C8',   // panel UI krem (kalender, pouch, basket, market)
  waterBlue: '#4FC3F7',   // air siram, bar kelembapan, watering can
  waterDark: '#1565A0',   // outline arc air 2-tone (fix #3 Fase 2, komposit v2)
  coinYellow: '#FFD93D',  // koin, harga, label HOT
  ink: '#241633',         // teks gelap di atas panel krem
  leafDark: '#2E7D32',    // daun tua / bayangan hijau
  white: '#FFFFFF',
};

// Theme per weather/time: background sky, ground tint, ambient light, fog.
// themeForWeather() is the only weather->colour mapping in the game.
export const THEMES = {
  day: {
    skyTop: '#FF9F43', skyBottom: '#FFE3B3', ground: '#7ED957',
    ambient: 'rgba(255, 227, 179, 0.25)', fog: 'rgba(255, 227, 179, 0.12)',
    text: '#241633', hudBg: 'rgba(36, 22, 51, 0.82)', panelBg: '#F5E6C8',
    isNight: false, label: 'Day',
  },
  night: {
    skyTop: '#241633', skyBottom: '#6B3FA0', ground: '#3A2A52',
    ambient: 'rgba(155, 93, 229, 0.30)', fog: 'rgba(36, 22, 51, 0.35)',
    text: '#F5E6C8', hudBg: 'rgba(20, 10, 32, 0.88)', panelBg: '#F5E6C8',
    isNight: true, label: 'Night',
  },
  rain: {
    skyTop: '#5B6B7A', skyBottom: '#A8B8C4', ground: '#5E8F5A',
    ambient: 'rgba(79, 195, 247, 0.22)', fog: 'rgba(120, 140, 155, 0.30)',
    text: '#241633', hudBg: 'rgba(36, 22, 51, 0.82)', panelBg: '#F5E6C8',
    isNight: false, label: 'Rain',
  },
  frost: {
    skyTop: '#BFE3F0', skyBottom: '#FFFFFF', ground: '#DCEEF5',
    ambient: 'rgba(255, 255, 255, 0.35)', fog: 'rgba(255, 255, 255, 0.25)',
    text: '#241633', hudBg: 'rgba(36, 22, 51, 0.82)', panelBg: '#F5E6C8',
    isNight: false, label: 'Frost',
  },
  storm: {
    skyTop: '#1A1030', skyBottom: '#4A2A6B', ground: '#33244A',
    ambient: 'rgba(155, 93, 229, 0.35)', fog: 'rgba(26, 16, 48, 0.40)',
    text: '#F5E6C8', hudBg: 'rgba(20, 10, 32, 0.88)', panelBg: '#F5E6C8',
    isNight: true, label: 'Storm',
  },
  heatwave: {
    skyTop: '#FF7B2F', skyBottom: '#FFD93D', ground: '#A8B45A',
    ambient: 'rgba(255, 159, 67, 0.30)', fog: 'rgba(255, 217, 61, 0.15)',
    text: '#241633', hudBg: 'rgba(36, 22, 51, 0.82)', panelBg: '#F5E6C8',
    isNight: false, label: 'Heatwave',
  },
};

const WEATHER_THEME = {
  Sunny: 'day', Cloudy: 'day', Rain: 'rain',
  Heatwave: 'heatwave', Frost: 'frost', Storm: 'storm',
};

// themeForWeather(weather, isNight) -> theme object from THEMES.
// weather: one of the 6 weather names in DEPTH_DESIGN §3.
// isNight: true forces the night theme (shot 2 is Night/Storm).
export function themeForWeather(weather, isNight = false) {
  if (isNight && weather !== 'Frost') return THEMES.night;
  const key = WEATHER_THEME[weather] || 'day';
  return THEMES[key];
}

// Season tint applied on top of the weather theme (leaf colour shift).
export const SEASON_TINT = {
  Spring: '#7ED957',
  Summer: '#4CAF50',
  Autumn: '#FF9F43',
  Winter: '#BFE3F0',
};

// Warna label tahap tumbuh (DEPTH_DESIGN §1: 5 tahap, dikenali per tahap).
// Dipakai render.js untuk label Seed/Sprout/Young/Budding/SNAPPING di bedeng.
export const STAGE_COLORS = {
  Seed: '#F5E6C8',
  Sprout: '#7ED957',
  Young: '#4CAF50',
  Budding: '#9B5DE5',
  SNAPPING: '#C0392B',
};

export function seasonTint(season) {
  return SEASON_TINT[season] || SEASON_TINT.Summer;
}

// Small helpers so canvas code never spells a hex literal.
export function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v + amount));
  const r = clamp((n >> 16) & 255), g = clamp((n >> 8) & 255), b = clamp(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

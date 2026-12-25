// Neon Harbor world data: one rain-slick port city, six districts, named
// landmarks, locals, traffic lanes and every quest anchor. All original.
export const WORLD = { w: 3800, h: 2800 };
export const ROADS_X = [480, 1080, 1680, 2280, 2880, 3420];
export const ROADS_Y = [430, 1030, 1630, 2230];
export const ROAD_W = 118;

export const LANDMARKS = [
  { id: 'station', name: 'Grand Station', x: 480, y: 700, icon: '🚉', color: '#ffd166', district: 'Station Quarter' },
  { id: 'market', name: 'Old Market', x: 1380, y: 1330, icon: '🏮', color: '#ff5d8f', district: 'Lantern Market' },
  { id: 'dome', name: 'Botanical Dome', x: 2580, y: 700, icon: '🌿', color: '#52e6a8', district: 'Glass Gardens' },
  { id: 'tower', name: 'Aurora Tower', x: 3180, y: 1330, icon: '🗼', color: '#6ee7ff', district: 'Skyline Heights' },
  { id: 'ferris', name: 'Harbor Wheel', x: 980, y: 2230, icon: '🎡', color: '#c792ff', district: 'Neon Harbor' },
  { id: 'lighthouse', name: 'Lighthouse Pier', x: 3420, y: 2230, icon: '🔦', color: '#ffe9a3', district: 'Lighthouse Pier' },
];

export const NPCS = [
  { id: 'mina', name: 'Mina the Stationmaster', x: 560, y: 780, color: '#ffd166', hat: '#b83a5e',
    lines: ['You made it, courier of light! Tonight the whole harbor should glow — but the festival circuit is dark.',
            'First, prove the city still shines: photograph the Old Market, the Botanical Dome and the Harbor Wheel. Press C near each one.',
            'Your scooter is parked beside you. Press F to ride. Follow the gold route — and mind the traffic!'] },
  { id: 'juno', name: 'Juno of the Lantern Stalls', x: 1245, y: 1445, color: '#ff8fab', hat: '#5e2b97',
    lines: ['Those photos! The market looks alive again. But our lantern batteries scattered in the storm.',
            'Five glowing batteries, spread across the districts. Ride the gold route, grab them all, then come back to me.'] },
  { id: 'pax', name: 'Pax the Tram Driver', x: 2280, y: 1120, color: '#7bdff2', hat: '#173f5f',
    lines: ['Trams sleep, scooters sing. If you are racing the checkpoint ring, brake before the corners — trust me.'] },
  { id: 'sable', name: 'Sable the Gardener', x: 2500, y: 800, color: '#95d5b2', hat: '#1b4332',
    lines: ['The dome ferns lean toward neon the way sunflowers lean to dawn. Strange city. Beautiful, though.'] },
  { id: 'orin', name: 'Orin the Lighthouse Keeper', x: 3340, y: 2140, color: '#f4f1de', hat: '#e07a5f',
    lines: ['Every light in this harbor answers another. Light the Tower, and mine will answer back.'] },
  { id: 'vex', name: 'Vex the Street Racer', x: 2960, y: 1030, color: '#f15bb5', hat: '#22223b',
    lines: ['Six checkpoints, one ring road, no shortcuts through the canal. Beat the clock and the city is yours.'] },
  { id: 'tova', name: 'Tova the Noodle Chef', x: 1150, y: 1450, color: '#ffb703', hat: '#9d0208',
    lines: ['Festival night means noodle night. Light that tower and your first bowl is on the house.'] },
  { id: 'ilo', name: 'Ilo the Busker', x: 1800, y: 1630, color: '#b8f2e6', hat: '#5f0f40',
    lines: ['I wrote a song for every district. The harbor one only works when it is raining.'] },
];

export const BATTERIES = [
  { x: 1680, y: 430 }, { x: 2880, y: 730 }, { x: 1080, y: 1930 },
  { x: 2280, y: 2230 }, { x: 3420, y: 1630 },
];
export const CHECKPOINTS = [
  { x: 1680, y: 1030 }, { x: 2280, y: 1030 }, { x: 2880, y: 1630 },
  { x: 2280, y: 2230 }, { x: 1080, y: 2230 }, { x: 1080, y: 1630 },
];
export const PHOTO_SPOTS = ['market', 'dome', 'ferris'];

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = ['#2b2d5c', '#3a2e5f', '#24365e', '#40284f', '#1f3a4d', '#33255a', '#2e4057', '#4a2c50'];
const NEON = ['#ff5d8f', '#6ee7ff', '#ffd166', '#52e6a8', '#c792ff', '#ff9f5a'];
const SIGNS = ['RAMEN', 'HOTEL', 'BAR', '24H', 'NOODLE', 'KTV', 'CAFE', 'MART', 'CLUB', 'INN', 'TEA', 'PIER'];

export function buildCity() {
  const rnd = mulberry(20261225);
  const buildings = [];
  for (let bx = 90; bx < WORLD.w - 140; bx += 150) {
    for (let by = 80; by < 2420; by += 150) {
      const cx = bx + 65, cy = by + 65;
      if (ROADS_X.some((x) => Math.abs(cx - x) < ROAD_W / 2 + 62)) continue;
      if (ROADS_Y.some((y) => Math.abs(cy - y) < ROAD_W / 2 + 62)) continue;
      if (LANDMARKS.some((l) => Math.hypot(cx - l.x, cy - l.y) < 250)) continue;
      if (Math.hypot(cx - 680, cy - 900) < 230) continue; // spawn plaza + scooter
      if (NPCS.some((n) => Math.hypot(cx - n.x, cy - n.y) < 110)) continue;
      if (rnd() < 0.12) continue; // pocket parks / plazas
      const w = 92 + rnd() * 42, h = 92 + rnd() * 42;
      const windows = [];
      const cols = 3 + Math.floor(rnd() * 3), rows = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < cols * rows; i++) windows.push(rnd());
      buildings.push({
        x: cx - w / 2, y: cy - h / 2, w, h,
        color: PALETTE[Math.floor(rnd() * PALETTE.length)],
        neon: NEON[Math.floor(rnd() * NEON.length)],
        sign: rnd() < 0.42 ? SIGNS[Math.floor(rnd() * SIGNS.length)] : null,
        tall: 14 + rnd() * 34, windows, cols, rows,
        roof: rnd(),
      });
    }
  }
  const trees = [];
  for (let i = 0; i < 260; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * 2380;
    if (ROADS_X.some((rx) => Math.abs(x - rx) < 78)) continue;
    if (ROADS_Y.some((ry) => Math.abs(y - ry) < 78)) continue;
    trees.push({ x, y, r: 13 + rnd() * 14, hue: rnd() });
  }
  const stars = [];
  for (let i = 0; i < 24; i++) {
    const onX = rnd() < 0.5;
    stars.push(onX
      ? { x: ROADS_X[Math.floor(rnd() * ROADS_X.length)], y: 200 + rnd() * 2200, got: false }
      : { x: 200 + rnd() * 3400, y: ROADS_Y[Math.floor(rnd() * ROADS_Y.length)], got: false });
  }
  const lamps = [];
  for (const x of ROADS_X) for (let y = 180; y < 2450; y += 260) lamps.push({ x: x - 72, y });
  for (const y of ROADS_Y) for (let x = 180; x < WORLD.w; x += 300) lamps.push({ x, y: y - 72 });
  return { buildings, trees, stars, lamps };
}

export const QUESTS = [
  { title: 'Meet Mina at Grand Station', hint: 'Walk to the gold star and press E' },
  { title: 'Photograph 3 landmarks', hint: 'Old Market · Botanical Dome · Harbor Wheel — press C nearby' },
  { title: 'Recover 5 lantern batteries', hint: 'Follow the gold route across the districts' },
  { title: 'Return to Juno at the Old Market', hint: 'She holds the festival key' },
  { title: 'Race the checkpoint ring', hint: '6 gates on your scooter — beat the clock!' },
  { title: 'Light the Aurora Tower', hint: 'Stand at the tower base and hold E' },
  { title: 'Festival of Lights!', hint: 'The harbor glows. Free-roam, hunt neon stars, enjoy the rain.' },
];

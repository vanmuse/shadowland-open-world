// SHADOWLAND world data: colossal statues, the cliff town, stranded walkers,
// eclipse charts, and the moving shadow-continents that are the only safe land.

export const WORLD = { w: 5400, h: 3600 };

// kind drives the statue silhouette in art.js. len/wid shape its shadow continent.
export const STATUES = [
  { id: 'titan',    name: 'Kneeling Titan',  kind: 'titan',    x: 1520, y: 930,  h: 400, len: 1650, wid: 470 },
  { id: 'head',     name: 'The Sunken Head', kind: 'head',     x: 2920, y: 620,  h: 330, len: 1400, wid: 420 },
  { id: 'hand',     name: 'The Open Hand',   kind: 'hand',     x: 2620, y: 2080, h: 370, len: 1550, wid: 450 },
  { id: 'ribs',     name: 'Ribcage of Ost',  kind: 'ribs',     x: 4120, y: 1180, h: 350, len: 1350, wid: 430 },
  { id: 'sentinel', name: 'Last Sentinel',   kind: 'sentinel', x: 4280, y: 2720, h: 420, len: 1500, wid: 460 },
  { id: 'crown',    name: 'Fallen Crown',    kind: 'crown',    x: 1720, y: 2980, h: 300, len: 1250, wid: 410 },
];

export const CLIFF = { x: 120, y: 1180, w: 560, h: 1240 };
export const TOWN = { name: 'Cliffshadow Town', x: 1010, y: 1810, r: 300 };

export const HOUSES = [
  { x: 880, y: 1600, s: 1.05, roof: '#b84a32' }, { x: 1010, y: 1545, s: 0.9, roof: '#8a5aa0' },
  { x: 1130, y: 1620, s: 1.15, roof: '#c96a2e' }, { x: 900, y: 1780, s: 0.95, roof: '#3e7d8c' },
  { x: 1160, y: 1800, s: 1.0, roof: '#b84a32' }, { x: 960, y: 1960, s: 1.1, roof: '#a03d5c' },
  { x: 1100, y: 1985, s: 0.85, roof: '#c96a2e' }, { x: 820, y: 1930, s: 0.8, roof: '#8a5aa0' },
];

export const TOWNFOLK = [
  { x: 1005, y: 1715, cloak: '#e0a83c', name: 'Mayor Umbra' },
  { x: 930, y: 1865, cloak: '#4fae9b', name: 'Pell the mender' },
  { x: 1085, y: 1895, cloak: '#c65b7c', name: 'Sister Vey' },
  { x: 1015, y: 2050, cloak: '#7d9bdc', name: 'Old Corin' },
];

// Stranded salt-walkers wait inside a statue shadow; carry each home to town.
export const WALKERS = [
  { id: 'ilo', name: 'Ilo',  statue: 'titan',    along: 760, side: -90,  cloak: '#e8c84a', line: 'My shadow shrank out from under me. Take me home?' },
  { id: 'sef', name: 'Sef',  statue: 'hand',     along: 820, side: 110,  cloak: '#5fc4b5', line: 'The Hand held me safe. Now the salt is hungry.' },
  { id: 'tam', name: 'Tam',  statue: 'sentinel', along: 700, side: -120, cloak: '#e07a9b', line: 'I charted the eclipse from here. It is turning.' },
];

export const CHARTS = [
  { x: 2260, y: 1420 }, { x: 3480, y: 980 }, { x: 3320, y: 2380 },
  { x: 1980, y: 2560 }, { x: 4680, y: 1820 },
];

// The eclipse route: a surveyed chain of shadow crossings across the salt sea.
export const ROUTE = [
  [1010, 1810], [1700, 1420], [2280, 1180], [2920, 900], [3560, 1120],
  [4200, 1450], [4680, 2050], [4480, 2680], [3820, 2620], [3220, 2280],
  [2620, 2080], [1980, 2320], [1400, 2050], [1010, 1810],
];

export function hash2(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
export function lerp(a, b, t) { return a + (b - a) * t; }

// Sun cycle: shadows sweep east-southeast and breathe in length over ~4 minutes.
export function sunAt(t) {
  const cycle = (t % 240) / 240;
  const swing = Math.sin(cycle * Math.PI * 2);
  return {
    angle: 0.34 + swing * 0.40,          // shadow direction, radians
    length: 1 + Math.cos(cycle * Math.PI * 2) * 0.16,
    cycle,
  };
}

// One statue's shadow continent: a tapered, wobbling capsule polygon.
// This polygon IS the terrain: inside is land, outside is killing salt.
export function shadowPolygon(statue, sun) {
  const d = { x: Math.cos(sun.angle), y: Math.sin(sun.angle) };
  const p = { x: -d.y, y: d.x };
  const len = statue.len * sun.length;
  const pts = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;                       // 0 at statue, 1 at tip
    const along = -statue.wid * 0.42 + u * (len + statue.wid * 0.42);
    const taper = Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.5);
    const half = statue.wid * 0.5 * (0.34 + 0.66 * taper) * (1 - Math.pow(u, 3) * 0.82);
    const wob = Math.sin(u * 17 + statue.x * 0.01) * 26 + Math.sin(u * 41 + statue.y) * 12;
    pts.push({
      x: statue.x + d.x * along + p.x * (half + wob),
      y: statue.y + d.y * along + p.y * (half + wob),
    });
  }
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const along = -statue.wid * 0.42 + u * (len + statue.wid * 0.42);
    const taper = Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.5);
    const half = statue.wid * 0.5 * (0.34 + 0.66 * taper) * (1 - Math.pow(u, 3) * 0.82);
    const wob = Math.cos(u * 15 + statue.y * 0.01) * 26 + Math.sin(u * 37 + statue.x) * 12;
    pts.push({
      x: statue.x + d.x * along - p.x * (half + wob),
      y: statue.y + d.y * along - p.y * (half + wob),
    });
  }
  return pts;
}

// The cliff's shadow never moves: that is why the town can exist.
export function cliffShadowPolygon() {
  const pts = [];
  const cx = 880, cy = 1810, rx = 640, ry = 760;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const wob = 1 + Math.sin(a * 5 + 1.7) * 0.07 + Math.sin(a * 9) * 0.04;
    pts.push({ x: cx + Math.cos(a) * rx * wob, y: cy + Math.sin(a) * ry * wob });
  }
  return pts;
}

export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function walkerPos(walker, sun) {
  const s = STATUES.find((st) => st.id === walker.statue);
  const d = { x: Math.cos(sun.angle), y: Math.sin(sun.angle) };
  const p = { x: -d.y, y: d.x };
  return {
    x: s.x + d.x * walker.along + p.x * walker.side,
    y: s.y + d.y * walker.along + p.y * walker.side,
  };
}

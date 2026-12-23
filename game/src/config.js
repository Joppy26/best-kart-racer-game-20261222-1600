// config.js - every tuning number for Aurora Drift GP in one place.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per rumble-strip colour swap
export const ROAD_W = 2300;          // half-width of the road in world units
export const CAM_H = 1150;           // camera height above the road
export const CAM_DEPTH = 0.84;       // projection depth (field of view)
export const DRAW_DIST = 170;        // segments drawn ahead
export const FOG_DENSITY = 4.2;
export const TOTAL_LAPS = 3;
export const RACER_COUNT = 8;

export const PLAYER_MAX_SPEED = 11800;
export const BOOST_SPEED = 15800;
export const OFFROAD_MAX_SPEED = 4600;
export const ACCEL = 7200;
export const BRAKE = 13500;
export const REVERSE_MAX = -3200;
export const CENTRIFUGAL = 0.31;     // how hard curves push a kart outward

export const ITEMS = ['turbo', 'shield', 'banana', 'spark'];
export const ITEM_LABEL = { turbo: 'TURBO', shield: 'SHIELD', banana: 'BANANA', spark: 'SPARK ORB' };
export const ITEM_COLOR = { turbo: '#ff9f1c', shield: '#39c2ff', banana: '#ffe135', spark: '#c77dff' };

export const DIFFICULTIES = [
  { name: 'CRUISE CUP', aiSpeed: 0.90, blurb: 'Friendly rivals, learn the fjord' },
  { name: 'GRAND PRIX', aiSpeed: 1.0, blurb: 'Full-speed rivals, real fight for 1st' },
];

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function overlap(x1, w1, x2, w2, pct = 1) {
  const half = pct / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
}
export function formatRaceTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(2).padStart(5, '0');
}
export function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th'); }

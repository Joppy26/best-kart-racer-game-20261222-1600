// track.js - builds the Aurora Fjord circuit: segment road, scenery, item rows, minimap outline.
import { SEG_LEN, RUMBLE } from './config.js';
import { makeSeededRandom } from './random.js';

const EASE = {
  in: (a, b, t) => a + (b - a) * t * t,
  out: (a, b, t) => a + (b - a) * (1 - (1 - t) * (1 - t)),
  inout: (a, b, t) => a + (b - a) * ((-Math.cos(t * Math.PI) / 2) + 0.5),
};

function lastY(segments) { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { x: 0, y: lastY(segments), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    itemRow: false,
    boostPad: 0, // -1 left, 0 none, 1 right, 2 centre
    fog: 0,
    clip: 0,
    looped: false,
    colorBand: Math.floor(n / RUMBLE) % 2,
  });
}

function addRoad(segments, enter, hold, leave, curve, hillY) {
  const startY = lastY(segments);
  const endY = startY + hillY * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, EASE.in(0, curve, n / enter), EASE.inout(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, EASE.inout(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, EASE.inout(curve, 0, n / leave), EASE.inout(startY, endY, (enter + hold + n) / total));
}

// One lap of the fjord: start straight, lantern esses, climb, hairpin, water run, festival finish.
export function buildAuroraFjordTrack(seed = 7) {
  const rng = makeSeededRandom(seed * 7919 + 13);
  const segments = [];
  addRoad(segments, 25, 25, 25, 0, 0);        // start / finish straight
  addRoad(segments, 30, 30, 30, 2, 6);        // gentle right, rising
  addRoad(segments, 25, 25, 25, -3, -4);      // lantern esses left
  addRoad(segments, 25, 25, 25, 3, 10);       // climb toward the falls
  addRoad(segments, 20, 20, 20, 0, 14);       // summit straight
  addRoad(segments, 30, 35, 30, -5, -18);     // big downhill hairpin left
  addRoad(segments, 25, 25, 25, 2, -6);       // fjord water run
  addRoad(segments, 25, 30, 25, 4, 4);        // village sweep right
  addRoad(segments, 20, 20, 20, -2, 8);       // pine climb
  addRoad(segments, 30, 30, 30, 5, -12);      // aurora drop, hard right
  addRoad(segments, 25, 25, 25, -4, -2);      // final esses
  addRoad(segments, 20, 25, 20, 0, 0);        // festival run to the arch
  // Flatten the very end back to the start height so the loop joins cleanly.
  const endY = lastY(segments);
  for (let i = 0; i < segments.length; i++) {
    const t = i / segments.length;
    segments[i].p1.world.y -= endY * t * t;
    segments[i].p2.world.y -= endY * Math.pow((i + 1) / segments.length, 2);
  }

  decorateRoadside(segments, rng);
  placeItemRowsAndBoostPads(segments);

  const trackLength = segments.length * SEG_LEN;
  return { segments, trackLength, minimap: buildMinimapOutline(segments) };
}

function decorateRoadside(segments, rng) {
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    // Glowing edge lanterns alternate sides every few segments.
    if (i % 6 === 0) seg.sprites.push({ kind: 'lantern', offset: -1.55, hue: i % 12 === 0 ? '#ffb347' : '#4de3ff' });
    if (i % 6 === 3) seg.sprites.push({ kind: 'lantern', offset: 1.55, hue: i % 12 === 3 ? '#ff6ec7' : '#7dff9a' });
    // Snow pines and rocks scattered beyond the lanterns.
    if (rng() < 0.55) seg.sprites.push({ kind: 'pine', offset: -(2.3 + rng() * 3.4), size: 0.8 + rng() * 0.9 });
    if (rng() < 0.55) seg.sprites.push({ kind: 'pine', offset: 2.3 + rng() * 3.4, size: 0.8 + rng() * 0.9 });
    if (rng() < 0.16) seg.sprites.push({ kind: 'rock', offset: (rng() < 0.5 ? -1 : 1) * (2.0 + rng() * 1.6), size: 0.6 + rng() * 0.8 });
    if (rng() < 0.10) seg.sprites.push({ kind: 'snowman', offset: (rng() < 0.5 ? -1 : 1) * (1.95 + rng() * 0.7), size: 0.8 });
    // Festival banner arches and cabins at intervals.
    if (i % 90 === 45) seg.sprites.push({ kind: 'bannerArch', offset: 0 });
    if (i % 130 === 70) seg.sprites.push({ kind: 'cabin', offset: rng() < 0.5 ? -3.6 : 3.6, size: 1 });
  }
}

function placeItemRowsAndBoostPads(segments) {
  for (let i = 40; i < segments.length; i += 52) segments[i].itemRow = true;
  const pads = [120, 300, 470, 640];
  pads.forEach((idx, k) => { if (segments[idx]) segments[idx].boostPad = [2, -1, 1, 2][k]; });
}

export function segmentAt(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}

// A designed circuit outline for the minimap, sampled evenly around the lap.
function buildMinimapOutline(segments) {
  const control = [
    [0, 46], [34, 44], [52, 30], [44, 12], [58, -6], [46, -26],
    [20, -20], [8, -38], [-16, -44], [-38, -32], [-30, -12],
    [-52, 2], [-58, 24], [-38, 40], [-16, 34],
  ];
  const pts = [];
  const samples = 220;
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * control.length;
    const i0 = Math.floor(t) % control.length;
    const frac = t - Math.floor(t);
    const p0 = control[(i0 + control.length - 1) % control.length];
    const p1 = control[i0];
    const p2 = control[(i0 + 1) % control.length];
    const p3 = control[(i0 + 2) % control.length];
    const catmull = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * frac
      + (2 * a - 5 * b + 4 * c - d) * frac * frac
      + (-a + 3 * b - 3 * c + d) * frac * frac * frac);
    pts.push({
      x: catmull(p0[0], p1[0], p2[0], p3[0]),
      y: catmull(p0[1], p1[1], p2[1], p3[1]),
      seg: Math.floor((i / samples) * segments.length),
    });
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  pts.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
  return { pts, minX, maxX, minY, maxY };
}

export function minimapPoint(minimap, segIndex, box) {
  const pts = minimap.pts;
  let best = pts[0], bestD = 1e9;
  for (const p of pts) { const d = Math.abs(p.seg - segIndex); if (d < bestD) { bestD = d; best = p; } }
  const sx = box.w / Math.max(1, minimap.maxX - minimap.minX);
  const sy = box.h / Math.max(1, minimap.maxY - minimap.minY);
  const s = Math.min(sx, sy) * 0.92;
  const ox = box.x + box.w / 2 - ((minimap.minX + minimap.maxX) / 2) * s;
  const oy = box.y + box.h / 2 - ((minimap.minY + minimap.maxY) / 2) * s;
  return { x: ox + best.x * s, y: oy + best.y * s };
}

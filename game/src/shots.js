// shots.js - deterministic staged scenes for screenshots, rendered by the game's own code.
// Usage: ?shot=cover|grid|item|finish&seed=7
import { TOTAL_LAPS } from './config.js';
import { showBanner, burstParticles } from './items.js';

export function parseShotRequest() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return { shot, seed: parseInt(params.get('seed') || '7', 10) || 7 };
}

function setRacer(state, index, dist, x, speed, extra = {}) {
  const r = state.racers[index];
  r.dist = dist; r.x = x; r.speed = speed; r.lane = x;
  Object.assign(r, extra);
  return r;
}

function spawnConfetti(state, count) {
  const cols = ['#ff3d8a', '#ffe135', '#4de3ff', '#7dff9a', '#ff9f1c', '#c77dff'];
  for (let i = 0; i < count; i++) {
    state.confetti.push({
      x: state.rng() * 1280, y: state.rng() * 620,
      vx: (state.rng() - 0.5) * 60, vy: 60 + state.rng() * 130,
      w: 8 + state.rng() * 9, h: 5 + state.rng() * 7,
      rot: state.rng() * 6.28, vr: (state.rng() - 0.5) * 7,
      color: cols[i % cols.length],
    });
  }
}

// Places every racer and HUD value so each screenshot tells its story at a glance.
export function stageShotScene(state, shot) {
  const lapLen = state.track.trackLength;
  state.mode = 'race';
  state.raceTime = 74.32;
  state.skyTime = 3.7;
  state.cameraHeight = 1150;
  state.cameraBack = 0;
  state.playerKartWidth = 305;
  state.banner = null;
  state.confetti = [];
  state.peels = [];
  state.orbs = [];
  state.particles = [];

  if (shot === 'grid') {
    state.mode = 'countdown';
    state.countdownT = 2.2; // two red lights lit, showing 2
    state.raceTime = 0;
    state.cameraHeight = 2350;
    state.cameraBack = 3300;
    state.playerKartWidth = 205;
    // Grid slots already placed by placeOnStartGrid; nudge the camera story:
    // player 8th at the back, seven rivals in two columns under the arch.
    state.racers.forEach(r => { r.lap = 1; r.speed = 0; });
    state.player.bestLapTime = null;
    return;
  }

  if (shot === 'cover') {
    // Mid-race hero: lap 2, running 3rd, drifting with sparks, item boxes ahead.
    const base = lapLen + 25400; // just before an item row on a curving stretch
    setRacer(state, 0, base, -0.18, 11200, { lap: 2, item: 'turbo', drifting: true, drift: 1, driftCharge: 1.35, steerVis: 0.9, bestLapTime: 41.86, boostT: 0 });
    setRacer(state, 1, base + 2100, 0.42, 10800, { lap: 2 });
    setRacer(state, 4, base + 3600, -0.45, 10900, { lap: 2 });
    setRacer(state, 2, base - 1500, 0.62, 10700, { lap: 2 });
    setRacer(state, 3, base - 3400, -0.55, 10600, { lap: 2 });
    setRacer(state, 5, base - 4800, -0.6, 10400, { lap: 2 });
    setRacer(state, 6, base - 7200, 0.3, 10300, { lap: 2 });
    setRacer(state, 7, base - 9800, -0.3, 10100, { lap: 2 });
    burstParticles(state, state.player, '#ff9f1c', 10);
    return;
  }

  if (shot === 'item') {
    // Item moment: shield bubble up, spark orb flying, rival spinning on a peel.
    const base = lapLen * 1 + 33400;
    setRacer(state, 0, base, 0.1, 11000, { lap: 2, item: 'spark', shieldT: 5, steerVis: -0.4, bestLapTime: 40.92 });
    setRacer(state, 4, base + 2400, -0.35, 2600, { lap: 2, spinT: 1.1, spinAngle: 1.15 });
    setRacer(state, 1, base + 5200, 0.5, 10800, { lap: 2 });
    setRacer(state, 2, base + 7400, -0.2, 10700, { lap: 2 });
    setRacer(state, 3, base - 3000, -0.55, 10500, { lap: 2 });
    setRacer(state, 5, base - 5600, 0.45, 10400, { lap: 2 });
    setRacer(state, 6, base - 8100, -0.25, 10200, { lap: 2 });
    setRacer(state, 7, base - 10900, 0.35, 10000, { lap: 2 });
    state.peels.push({ dist: base + 2150, x: -0.35, owner: 0, age: 2 });
    state.peels.push({ dist: base + 9800, x: 0.4, owner: 1, age: 3 });
    state.orbs.push({ dist: base + 1650, x: 0.38, owner: 0, speed: 17500, age: 0.2, target: null });
    burstParticles(state, state.racers[4], '#ffe135', 16);
    showBanner(state, 'ITEM!', 2.5, '#ffe135');
    return;
  }

  if (shot === 'finish') {
    // Crossing the checkered arch first, confetti falling, full results table.
    const finishDist = lapLen * TOTAL_LAPS;
    setRacer(state, 0, finishDist - 900, 0, 11800, {
      lap: TOTAL_LAPS, finished: true, finishTime: 128.44, bestLapTime: 40.87, boostT: 0.8, item: null,
    });
    const gaps = [2.4, 4.1, 6.8, 9.3, 12.6, 15.9, 19.4];
    const order = [1, 4, 2, 3, 5, 6, 7];
    order.forEach((idx, i) => {
      setRacer(state, idx, finishDist - 2600 - i * 2100, (i % 2 === 0 ? 0.45 : -0.45), 10500, {
        lap: TOTAL_LAPS, finished: true, finishTime: 128.44 + gaps[i],
      });
    });
    state.mode = 'finish';
    state.raceTime = 128.44;
    state.cameraHeight = 1450;
    state.cameraBack = 1900;
    spawnConfetti(state, 190);
    return;
  }

  // Unknown shot name falls back to the cover scene.
  stageShotScene(state, 'cover');
}

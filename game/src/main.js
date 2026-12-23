// main.js - game state, input, the race loop and lap/place bookkeeping.
import { VIEW_W, VIEW_H, TOTAL_LAPS, DIFFICULTIES, clamp } from './config.js';
import { makeSeededRandom } from './random.js';
import { buildAuroraFjordTrack } from './track.js';
import { createRacerGrid, placeOnStartGrid } from './karts.js';
import { steerRivalKart, rivalItemBrain } from './ai.js';
import { updatePlayerKart, resolveKartBumping } from './physics.js';
import { useHeldItem, updateItemsInWorld, buildItemBoxField, updateItemBoxPickups, showBanner } from './items.js';
import { renderRaceScene, drawSnowfall } from './render-road.js';
import {
  drawRaceHud, drawCountdown, drawTitleScreen, drawResultsScreen, drawPauseOverlay, drawConfetti,
} from './render-hud.js';
import * as sfx from './audio.js';
import { parseShotRequest, stageShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const shotRequest = parseShotRequest();
const seed = shotRequest ? shotRequest.seed : (Date.now() % 100000);

const state = {
  mode: 'title', // title | countdown | race | finish | paused
  pausedFrom: 'race',
  rng: makeSeededRandom(seed),
  track: buildAuroraFjordTrack(7),
  racers: createRacerGrid(),
  difficulties: DIFFICULTIES,
  difficultyIndex: 1,
  difficulty: DIFFICULTIES[1],
  itemBoxes: [],
  peels: [], orbs: [], particles: [], confetti: [],
  banner: null,
  raceTime: 0,
  countdownT: 0,
  countdownBeepStage: 4,
  skyTime: 0,
  skyScroll: 0,
  shake: 0,
  bumpCooldown: 0,
  muted: false,
  cameraHeight: 1150,
  cameraBack: 0,
  playerKartWidth: 305,
  lastPlace: 8,
  placeFlashT: 0,
  snowflakes: [],
};
state.player = state.racers[0];
state.itemBoxes = buildItemBoxField(state.track);
placeOnStartGrid(state.racers);
state.player.dist = 30000; // title attract roll starts mid-circuit
updatePlaces(state);

const snowRng = makeSeededRandom(99);
for (let i = 0; i < 130; i++) {
  state.snowflakes.push({
    x: snowRng() * VIEW_W, y: snowRng() * VIEW_H,
    r: 1 + snowRng() * 2.6, a: 0.35 + snowRng() * 0.6,
    fall: 34 + snowRng() * 70, drift: (snowRng() - 0.5) * 36,
  });
}

if (shotRequest) {
  stageShotScene(state, shotRequest.shot);
  updatePlaces(state);
  // Staged scenes freeze gameplay but keep sky/snow/confetti alive for the capture.
  state.stagedShot = shotRequest.shot;
}

const input = { up: false, down: false, left: false, right: false, drift: false };

function resetRace() {
  state.rng = makeSeededRandom(seed + Math.floor(Math.random() * 1000));
  state.racers = createRacerGrid();
  state.player = state.racers[0];
  placeOnStartGrid(state.racers);
  state.itemBoxes = buildItemBoxField(state.track);
  state.peels = []; state.orbs = []; state.particles = []; state.confetti = [];
  state.banner = null;
  state.raceTime = 0;
  state.lastPlace = 8;
  state.cameraHeight = 1950;
  state.cameraBack = 2100;
  state.playerKartWidth = 225;
  updatePlaces(state);
}

function startCountdown() {
  resetRace();
  state.mode = 'countdown';
  state.countdownT = 3.6;
  state.countdownBeepStage = 4;
  sfx.initAudio();
  sfx.startMusic();
}

function updatePlaces(s) {
  const sorted = [...s.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
  sorted.forEach((r, i) => { r.place = i + 1; });
}

function checkLapAndFinish(racer) {
  const lapLen = state.track.trackLength;
  const lapNow = clamp(Math.floor(Math.max(0, racer.dist) / lapLen) + 1, 1, TOTAL_LAPS);
  if (lapNow > racer.lap && !racer.finished) {
    const lapTime = state.raceTime - racer.lapStart;
    racer.lastLapTime = lapTime;
    if (racer.bestLapTime == null || lapTime < racer.bestLapTime) racer.bestLapTime = lapTime;
    racer.lapStart = state.raceTime;
    racer.lap = lapNow;
    if (racer.isPlayer) {
      if (lapNow === TOTAL_LAPS) { showBanner(state, 'FINAL LAP!', 2.0, '#ff3d8a'); sfx.playLapJingle(true); }
      else { showBanner(state, 'LAP ' + lapNow + '!', 1.5, '#7ee8fa'); sfx.playLapJingle(false); }
    }
  }
  if (!racer.finished && racer.dist >= lapLen * TOTAL_LAPS) {
    racer.finished = true;
    racer.finishTime = state.raceTime;
    racer.lap = TOTAL_LAPS;
    if (racer.isPlayer) finishRace();
  }
}

function finishRace() {
  state.mode = 'finish';
  updatePlaces(state);
  const won = state.player.place === 1;
  sfx.playFinishFanfare(won);
  spawnConfetti(won ? 220 : 90);
  // Rivals keep rolling in the background and get stamped times as they cross.
  for (const r of state.racers) {
    if (!r.finished) {
      const remaining = state.track.trackLength * TOTAL_LAPS - r.dist;
      r.finishTime = state.raceTime + Math.max(0.8, remaining / 9800);
    }
  }
  // Re-rank finished racers by stamped time so the table is final.
  const sorted = [...state.racers].sort((a, b) => a.finishTime - b.finishTime);
  sorted.forEach((r, i) => { r.place = i + 1; r.finished = true; });
}

function spawnConfetti(count) {
  const cols = ['#ff3d8a', '#ffe135', '#4de3ff', '#7dff9a', '#ff9f1c', '#c77dff'];
  for (let i = 0; i < count; i++) {
    state.confetti.push({
      x: Math.random() * VIEW_W, y: -30 - Math.random() * 320,
      vx: (Math.random() - 0.5) * 70, vy: 90 + Math.random() * 150,
      w: 8 + Math.random() * 9, h: 5 + Math.random() * 7,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8,
      color: cols[i % cols.length],
    });
  }
}

function updateConfetti(dt) {
  for (const c of state.confetti) {
    c.x += (c.vx + Math.sin(state.skyTime * 3 + c.rot) * 30) * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    if (c.y > VIEW_H + 30) { c.y = -30; c.x = Math.random() * VIEW_W; }
  }
}

function updateSnow(dt) {
  const wind = state.player.speed / 11800 * -60;
  for (const f of state.snowflakes) {
    f.y += f.fall * dt;
    f.x += (f.drift + wind) * dt;
    if (f.y > VIEW_H + 6) { f.y = -6; f.x = Math.random() * VIEW_W; }
    if (f.x < -6) f.x = VIEW_W + 6;
    if (f.x > VIEW_W + 6) f.x = -6;
  }
}

function tickTimers(racer, dt) {
  if (racer.boostT > 0) racer.boostT -= dt;
  if (racer.shieldT > 0) racer.shieldT -= dt;
  if (racer.rouletteT > 0) {
    racer.rouletteT -= dt;
    if (racer.rouletteT <= 0 && racer.rouletteItem) {
      racer.item = racer.rouletteItem;
      racer.rouletteItem = null;
    }
  }
}

function updateRace(dt) {
  state.raceTime += dt;
  state.bumpCooldown = Math.max(0, state.bumpCooldown - dt);
  state.shake = Math.max(0, state.shake - dt * 1.6);

  updatePlayerKart(state, dt, input);
  for (const racer of state.racers) {
    if (racer.isPlayer) continue;
    steerRivalKart(state, racer, dt);
    rivalItemBrain(state, racer, dt);
  }
  resolveKartBumping(state);
  updateItemBoxPickups(state, dt);
  updateItemsInWorld(state, dt);
  for (const racer of state.racers) {
    tickTimers(racer, dt);
    checkLapAndFinish(racer);
  }
  const prevPlace = state.player.place;
  updatePlaces(state);
  if (state.player.place < prevPlace && state.raceTime > 3) {
    showBanner(state, 'POS ' + state.player.place + '/8!', 1.0, '#7dff9a');
  } else if (state.player.place > prevPlace && state.raceTime > 3 && !state.banner) {
    showBanner(state, 'POS ' + state.player.place + '/8', 0.9, '#ffb3b3');
  }
  // Camera settles from the grid view into the chase view after GO.
  state.cameraHeight += (1150 - state.cameraHeight) * Math.min(1, dt * 1.4);
  state.cameraBack += (0 - state.cameraBack) * Math.min(1, dt * 1.4);
  state.playerKartWidth += (305 - state.playerKartWidth) * Math.min(1, dt * 1.4);
  sfx.updateEngineSound(Math.abs(state.player.speed) / 11800, true);
}

function update(dt) {
  state.skyTime += dt;
  state.skyScroll += state.player.speed * dt * 0.004;
  updateSnow(dt);
  if (state.banner) state.banner.t -= dt;

  if (state.stagedShot) {
    // Frozen staged scene: only ambient motion so screenshots stay composed.
    if (state.mode === 'finish') updateConfetti(dt * 0.35);
    return;
  }

  if (state.mode === 'title') {
    // Slow attract roll behind the title, rivals parked out of shot.
    state.player.dist += 2600 * dt;
    if (state.player.dist > state.track.trackLength * 0.6) state.player.dist = 30000;
    for (const r of state.racers) if (!r.isPlayer) r.dist = state.player.dist - 30000 - r.index * 1200;
    state.player.x = Math.sin(state.skyTime * 0.5) * 0.35;
    state.player.speed = 2600;
    sfx.updateEngineSound(0, false);
  } else if (state.mode === 'countdown') {
    state.countdownT -= dt;
    const stage = state.countdownT > 2.6 ? 3 : state.countdownT > 1.7 ? 2 : state.countdownT > 0.8 ? 1 : 0;
    if (stage < state.countdownBeepStage) {
      state.countdownBeepStage = stage;
      sfx.playCountdownBeep(stage === 0);
      if (stage === 0) showBanner(state, 'GO!', 0.9, '#2bff9e');
    }
    // Revving on the grid.
    for (const r of state.racers) r.steerVis = Math.sin(state.skyTime * 9 + r.wobble) * 0.08;
    sfx.updateEngineSound(input.up ? 0.35 : 0.08, true);
    if (state.countdownT <= 0) {
      state.mode = 'race';
      state.raceTime = 0;
      for (const r of state.racers) r.lapStart = 0;
    }
  } else if (state.mode === 'race') {
    updateRace(dt);
  } else if (state.mode === 'finish') {
    updateConfetti(dt);
    // Player rolls to a stop under the arch.
    state.player.speed = Math.max(0, state.player.speed - 3200 * dt);
    state.player.dist += state.player.speed * dt;
    for (const r of state.racers) if (!r.isPlayer) { r.dist += r.speed * 0.4 * dt; }
    sfx.updateEngineSound(Math.abs(state.player.speed) / 11800, state.player.speed > 200);
  }
}

function render() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 22, (Math.random() - 0.5) * state.shake * 16);
  }
  renderRaceScene(ctx, state);
  ctx.restore();
  drawSnowfall(ctx, state);

  if (state.mode === 'title') {
    drawTitleScreen(ctx, state);
  } else if (state.mode === 'countdown') {
    drawRaceHud(ctx, state);
    drawCountdown(ctx, state);
  } else if (state.mode === 'race') {
    drawRaceHud(ctx, state);
  } else if (state.mode === 'finish') {
    drawRaceHud(ctx, state);
    drawConfetti(ctx, state);
    drawResultsScreen(ctx, state);
  } else if (state.mode === 'paused') {
    drawRaceHud(ctx, state);
    drawPauseOverlay(ctx, state);
  }
}

let lastTime = performance.now();
function frame(now) {
  const dt = clamp((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  if (state.mode !== 'paused') update(dt);
  else state.skyTime += dt * 0.2;
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- Input: keyboard and mouse ----
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'drift', ShiftRight: 'drift', Space: 'drift',
};

window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.repeat) return;
  sfx.initAudio();
  if (e.code === 'KeyM') {
    state.muted = sfx.setMuted(!state.muted);
  } else if (e.code === 'Digit1' && state.mode === 'title') {
    state.difficultyIndex = 0; state.difficulty = DIFFICULTIES[0];
  } else if (e.code === 'Digit2' && state.mode === 'title') {
    state.difficultyIndex = 1; state.difficulty = DIFFICULTIES[1];
  } else if (e.code === 'ArrowLeft' && state.mode === 'title') {
    state.difficultyIndex = 0; state.difficulty = DIFFICULTIES[0];
  } else if (e.code === 'ArrowRight' && state.mode === 'title') {
    state.difficultyIndex = 1; state.difficulty = DIFFICULTIES[1];
  } else if (e.code === 'Enter') {
    if (state.mode === 'title' || state.mode === 'finish') startCountdown();
  } else if (e.code === 'KeyR') {
    if (state.mode === 'finish' || state.mode === 'paused' || state.mode === 'race') startCountdown();
  } else if (e.code === 'KeyE') {
    if (state.mode === 'race') useHeldItem(state, state.player);
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state.mode === 'race' || state.mode === 'countdown') {
      state.pausedFrom = state.mode;
      state.mode = 'paused';
      sfx.updateEngineSound(0, false);
    } else if (state.mode === 'paused') {
      state.mode = state.pausedFrom;
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = false; e.preventDefault(); }
});

canvas.addEventListener('pointerdown', () => {
  sfx.initAudio();
  if (state.stagedShot) return;
  if (state.mode === 'title' || state.mode === 'finish') startCountdown();
  else if (state.mode === 'race') useHeldItem(state, state.player);
});

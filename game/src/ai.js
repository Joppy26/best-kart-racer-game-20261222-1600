// ai.js - rival drivers: racing line, rubber-banding, peel dodging and item brains.
import { PLAYER_MAX_SPEED, BOOST_SPEED, CENTRIFUGAL, clamp } from './config.js';
import { segmentAt } from './track.js';
import { useHeldItem } from './items.js';

export function steerRivalKart(state, racer, dt) {
  const seg = segmentAt(state.track, Math.max(0, racer.dist));
  const ahead = segmentAt(state.track, Math.max(0, racer.dist) + 2600);

  if (racer.spinT > 0) {
    racer.spinT -= dt;
    racer.spinAngle += dt * 14;
    racer.speed = Math.max(0, racer.speed - 9000 * dt);
    racer.dist += racer.speed * dt;
    return;
  }

  // Pick a lane: apex of the coming curve, plus personal wander, minus peel danger.
  racer.laneT -= dt;
  if (racer.laneT <= 0) {
    racer.laneT = 1.2 + state.rng() * 2.2;
    racer.lane = clamp(-ahead.curve * 0.14 + (state.rng() - 0.5) * 1.15, -0.85, 0.85);
  }
  let targetX = racer.lane;
  for (const peel of state.peels) {
    const gap = peel.dist - racer.dist;
    if (gap > 300 && gap < 2600 && Math.abs(peel.x - racer.x) < 0.55) {
      if (state.rng() < 0.75) targetX = clamp(peel.x + (peel.x > 0 ? -0.95 : 0.95), -0.9, 0.9);
    }
  }
  // Aim at item rows when empty-handed.
  if (!racer.item && racer.rouletteT <= 0) {
    const lapLen = state.track.trackLength;
    for (const box of state.itemBoxes) {
      if (box.respawnT > 0) continue;
      const lapBase = Math.floor(Math.max(0, racer.dist) / lapLen) * lapLen;
      const gap = (lapBase + box.dist) - racer.dist;
      if (gap > 400 && gap < 4200) { targetX = box.x; break; }
    }
  }
  const steer = clamp((targetX - racer.x) * 1.7, -1, 1);
  racer.steerVis += (steer - racer.steerVis) * Math.min(1, dt * 6);
  racer.drifting = Math.abs(seg.curve) > 3.4 && racer.speed > PLAYER_MAX_SPEED * 0.6;
  racer.drift = racer.drifting ? Math.sign(seg.curve) : 0;
  racer.x += steer * 1.55 * dt;
  racer.x -= seg.curve * (racer.speed / PLAYER_MAX_SPEED) * CENTRIFUGAL * dt * 1.15;
  racer.x = clamp(racer.x, -1.25, 1.25);

  // Target speed: skill and difficulty, slowed for sharp curves, mild rubber-band to the player.
  const difficulty = state.difficulty.aiSpeed;
  let target = PLAYER_MAX_SPEED * 0.93 * racer.skill * difficulty;
  target *= 1 - Math.min(0.30, Math.abs(ahead.curve) * 0.045);
  const gapToPlayer = racer.dist - state.player.dist;
  if (gapToPlayer > 9000) target *= 0.94;        // leader eases off a touch
  else if (gapToPlayer < -9000) target *= 1.045; // trailer gets a tow
  if (racer.boostT > 0) target = BOOST_SPEED * 0.96;
  if (Math.abs(racer.x) > 1.02) target = Math.min(target, 5200);
  const accel = racer.speed < target ? 5600 : 9000;
  racer.speed += clamp(target - racer.speed, -accel * dt, accel * dt);
  racer.dist += racer.speed * dt;
}

export function rivalItemBrain(state, racer, dt) {
  racer.itemCooldown -= dt;
  if (!racer.item || racer.itemCooldown > 0 || racer.spinT > 0) return;
  const playerGap = state.player.dist - racer.dist;
  let fire = false;
  if (racer.item === 'turbo') fire = Math.abs(segmentAt(state.track, Math.max(0, racer.dist)).curve) < 2.2;
  else if (racer.item === 'shield') fire = state.rng() < 0.02;
  else if (racer.item === 'banana') fire = playerGap < -600 && playerGap > -7000 ? state.rng() < 0.05 : state.rng() < 0.006;
  else if (racer.item === 'spark') fire = playerGap > 1200 && playerGap < 9500 ? state.rng() < 0.06 : state.rng() < 0.004;
  if (fire) {
    useHeldItem(state, racer);
    racer.itemCooldown = 2.5 + state.rng() * 3;
  }
}

// physics.js - player driving feel: steering, drift with mini-turbo, off-road, bumping.
import { PLAYER_MAX_SPEED, BOOST_SPEED, OFFROAD_MAX_SPEED, ACCEL, BRAKE, REVERSE_MAX, CENTRIFUGAL, clamp } from './config.js';
import { segmentAt } from './track.js';
import { burstParticles, showBanner } from './items.js';
import * as sfx from './audio.js';

export function updatePlayerKart(state, dt, input) {
  const p = state.player;
  const seg = segmentAt(state.track, Math.max(0, p.dist));
  const speedRatio = Math.abs(p.speed) / PLAYER_MAX_SPEED;
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  p.steerVis += (steer - p.steerVis) * Math.min(1, dt * 10);

  if (p.spinT > 0) {
    p.spinT -= dt;
    p.spinAngle += dt * 14;
    p.speed = Math.max(0, p.speed - 9000 * dt);
    p.dist += p.speed * dt;
    return;
  }

  // Drift: hold Shift/Space while steering at speed. Charge builds sparks, release pays a mini-turbo.
  const wantDrift = input.drift && steer !== 0 && p.speed > PLAYER_MAX_SPEED * 0.42;
  if (wantDrift && !p.drifting) { p.drifting = true; p.drift = steer; p.driftCharge = 0; }
  if (p.drifting) {
    if (!input.drift || p.speed < PLAYER_MAX_SPEED * 0.3) {
      if (p.driftCharge > 0.55) {
        p.boostT = Math.max(p.boostT, p.driftCharge > 1.25 ? 1.15 : 0.65);
        showBanner(state, p.driftCharge > 1.25 ? 'SUPER MINI-TURBO!' : 'MINI-TURBO!', 0.9, '#4de3ff');
        sfx.playTurbo();
        burstParticles(state, p, '#4de3ff', 14);
      }
      p.drifting = false; p.drift = 0; p.driftCharge = 0;
    } else {
      p.driftCharge = Math.min(1.6, p.driftCharge + dt);
      const sparkColor = p.driftCharge > 1.25 ? '#ff9f1c' : p.driftCharge > 0.55 ? '#4de3ff' : '#ffffff';
      if (state.rng() < 0.85) {
        state.particles.push({
          dist: p.dist - 200, x: p.x - p.drift * 0.35, h: 0.12,
          vx: -p.drift * (0.8 + state.rng()), vh: 0.8 + state.rng() * 1.4,
          life: 0.45, color: sparkColor, size: 6 + state.rng() * 7,
        });
      }
    }
  }

  const steerPower = p.drifting ? 2.55 : 1.95;
  const steerDir = p.drifting ? p.drift * 0.72 + steer * 0.55 : steer;
  p.x += steerDir * steerPower * dt * (0.35 + speedRatio * 0.85);
  // Curves throw the kart outward; drifting grips harder.
  p.x -= seg.curve * speedRatio * CENTRIFUGAL * dt * (p.drifting ? 0.55 : 1) * 2.1;

  const offRoad = Math.abs(p.x) > 1.02;
  let maxSpeed = p.boostT > 0 ? BOOST_SPEED : PLAYER_MAX_SPEED;
  if (offRoad && p.boostT <= 0) maxSpeed = OFFROAD_MAX_SPEED;
  if (input.up) p.speed += ACCEL * dt * (p.boostT > 0 ? 1.5 : 1);
  else if (input.down) p.speed -= (p.speed > 400 ? BRAKE : ACCEL * 0.7) * dt;
  else p.speed -= 2600 * dt; // coast down
  if (offRoad && p.speed > OFFROAD_MAX_SPEED && p.boostT <= 0) p.speed -= 8200 * dt;
  p.speed = clamp(p.speed, REVERSE_MAX, maxSpeed + 400);
  if (p.speed > maxSpeed) p.speed = Math.max(maxSpeed, p.speed - 5200 * dt);

  p.x = clamp(p.x, -2.35, 2.35);
  p.dist += p.speed * dt;
  if (p.dist < -3600) { p.dist = -3600; p.speed = Math.max(0, p.speed); }

  // Boost pads painted on the road.
  if (seg.boostPad !== 0) {
    const padX = seg.boostPad === 2 ? 0 : seg.boostPad * 0.62;
    if (Math.abs(p.x - padX) < 0.5 && p.speed > 3000 && p.boostT < 0.7) {
      p.boostT = 0.95;
      sfx.playTurbo();
      showBanner(state, 'BOOST PAD!', 0.7, '#7dff9a');
    }
  }
}

// Soft kart-to-kart contact: shove sideways, scrub the faster kart's speed, little thud.
export function resolveKartBumping(state) {
  const racers = state.racers;
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i], b = racers[j];
      const dz = a.dist - b.dist;
      if (Math.abs(dz) > 420) continue;
      const dx = a.x - b.x;
      if (Math.abs(dx) > 0.62) continue;
      const push = (0.62 - Math.abs(dx)) * 0.5 * (dx >= 0 ? 1 : -1);
      a.x = clamp(a.x + push, -2.3, 2.3);
      b.x = clamp(b.x - push, -2.3, 2.3);
      const faster = a.speed > b.speed ? a : b;
      const slower = faster === a ? b : a;
      if (Math.abs(dz) < 300) faster.speed = Math.max(slower.speed * 0.96, faster.speed - 2600 * 0.016);
      if ((a.isPlayer || b.isPlayer) && Math.abs(a.speed) > 4000 && state.bumpCooldown <= 0) {
        sfx.playBump();
        state.bumpCooldown = 0.35;
        state.shake = Math.max(state.shake, 0.25);
      }
    }
  }
}

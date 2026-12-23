// items.js - item boxes, the roulette, and what each item does when fired.
import { ITEMS, clamp } from './config.js';
import * as sfx from './audio.js';

// Position-aware odds: leaders get defence, trailers get comebacks. Keeps races close.
export function rollItemBox(racer, rng) {
  const place = racer.place;
  const weights = place <= 2
    ? { turbo: 2, shield: 4, banana: 4, spark: 1 }
    : place <= 5
      ? { turbo: 3, shield: 3, banana: 2, spark: 3 }
      : { turbo: 5, shield: 2, banana: 1, spark: 4 };
  let total = 0;
  for (const k of ITEMS) total += weights[k];
  let roll = rng() * total;
  for (const k of ITEMS) { roll -= weights[k]; if (roll <= 0) return k; }
  return 'turbo';
}

export function startItemRoulette(state, racer) {
  if (racer.item || racer.rouletteT > 0) return false;
  racer.rouletteT = 1.1;
  racer.rouletteItem = rollItemBox(racer, state.rng);
  if (racer.isPlayer) { sfx.playItemPickup(); showBanner(state, 'ITEM!', 0.9, '#ffe135'); }
  return true;
}

export function showBanner(state, text, seconds, color = '#ffffff') {
  state.banner = { text, t: seconds, max: seconds, color };
}

// Fire the held item. Returns true if something happened.
export function useHeldItem(state, racer) {
  if (!racer.item || racer.spinT > 0 || racer.finished) return false;
  const item = racer.item;
  racer.item = null;
  if (item === 'turbo') {
    racer.boostT = Math.max(racer.boostT, 1.6);
    if (racer.isPlayer) sfx.playTurbo();
    burstParticles(state, racer, '#ff9f1c', 16);
  } else if (item === 'shield') {
    racer.shieldT = 6;
    if (racer.isPlayer) sfx.playShield();
  } else if (item === 'banana') {
    dropBananaPeel(state, racer);
  } else if (item === 'spark') {
    fireSparkOrb(state, racer);
  }
  return true;
}

export function dropBananaPeel(state, racer) {
  state.peels.push({ dist: racer.dist - 500, x: racer.x, owner: racer.index, age: 0 });
  if (state.peels.length > 24) state.peels.shift();
}

export function fireSparkOrb(state, racer) {
  state.orbs.push({
    dist: racer.dist + 600, x: racer.x, owner: racer.index,
    speed: racer.speed + 6500, age: 0, target: null,
  });
  if (racer.isPlayer) sfx.playSparkShot();
}

// A hit spins the victim out unless a shield eats it.
export function hitRacer(state, victim, sourceLabel) {
  if (victim.finished || victim.spinT > 0) return false;
  if (victim.shieldT > 0) {
    victim.shieldT = 0;
    burstParticles(state, victim, '#6ee7ff', 18);
    if (victim.isPlayer) showBanner(state, 'SHIELD SAVED YOU!', 1.2, '#6ee7ff');
    return true;
  }
  victim.spinT = 1.5;
  victim.spinAngle = 0;
  victim.speed *= 0.25;
  burstParticles(state, victim, '#ffe135', 20);
  if (victim.isPlayer) { sfx.playSpinOut(); showBanner(state, sourceLabel || 'SPUN OUT!', 1.3, '#ff6b6b'); }
  return true;
}

export function burstParticles(state, racer, color, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      dist: racer.dist, x: racer.x, h: 0.4 + state.rng() * 0.8,
      vx: (state.rng() - 0.5) * 2.4, vh: 1 + state.rng() * 2.2,
      life: 0.7 + state.rng() * 0.5, color, size: 5 + state.rng() * 9,
    });
  }
}

// Advance peels, orbs and particles; resolve hits against every racer.
export function updateItemsInWorld(state, dt) {
  for (const peel of state.peels) peel.age += dt;
  state.peels = state.peels.filter(peel => {
    if (peel.age > 40) return false;
    for (const r of state.racers) {
      if (r.index === peel.owner && peel.age < 1.2) continue;
      if (Math.abs(r.dist - peel.dist) < 320 && Math.abs(r.x - peel.x) < 0.42 && r.speed > 1500) {
        hitRacer(state, r, 'BANANA PEEL!');
        return false;
      }
    }
    return true;
  });

  state.orbs = state.orbs.filter(orb => {
    orb.age += dt;
    if (orb.age > 4) return false;
    // Home gently toward the nearest racer ahead of the shooter.
    let best = null, bestGap = 9000;
    for (const r of state.racers) {
      if (r.index === orb.owner) continue;
      const gap = r.dist - orb.dist;
      if (gap > -200 && gap < bestGap) { best = r; bestGap = gap; }
    }
    if (best) orb.x += clamp(best.x - orb.x, -1.6 * dt, 1.6 * dt);
    orb.dist += orb.speed * dt;
    state.particles.push({
      dist: orb.dist, x: orb.x, h: 0.55, vx: 0, vh: 0,
      life: 0.3, color: '#c77dff', size: 10,
    });
    if (best && Math.abs(best.dist - orb.dist) < 380 && Math.abs(best.x - orb.x) < 0.55) {
      hitRacer(state, best, 'SPARK ORB HIT!');
      return false;
    }
    return true;
  });

  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.h += p.vh * dt;
    p.vh -= 5.5 * dt;
    if (p.h < 0.05) { p.h = 0.05; p.vh = 0; }
  }
  state.particles = state.particles.filter(p => p.life > 0);
}

// Item rows live on fixed track segments; each box respawns a few seconds after a pickup.
export function buildItemBoxField(track) {
  const boxes = [];
  track.segments.forEach(seg => {
    if (!seg.itemRow) return;
    for (const x of [-0.92, 0, 0.92]) {
      boxes.push({ segIndex: seg.index, dist: seg.index * 200, x, respawnT: 0 });
    }
  });
  return boxes;
}

export function updateItemBoxPickups(state, dt) {
  const lapLen = state.track.trackLength;
  for (const box of state.itemBoxes) {
    if (box.respawnT > 0) { box.respawnT -= dt; continue; }
    for (const r of state.racers) {
      if (r.item || r.rouletteT > 0 || r.finished) continue;
      const lapBase = Math.floor(Math.max(0, r.dist) / lapLen) * lapLen;
      for (const base of [lapBase, lapBase + lapLen]) {
        const boxDist = base + box.dist;
        if (Math.abs(r.dist - boxDist) < 340 && Math.abs(r.x - box.x) < 0.5) {
          if (startItemRoulette(state, r)) box.respawnT = 6;
          break;
        }
      }
    }
  }
}

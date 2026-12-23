// karts.js - the eight racers and the vector kart sprite every screen shares.
export const RACER_DEFS = [
  { name: 'YOU · FENN', short: 'FENN', animal: 'fox', color: '#ff7a1a', dark: '#c24e00', fur: '#ffb066', scarf: '#19d3c5', skill: 1, aggression: 0.5 },
  { name: 'MIRA', short: 'MIRA', animal: 'owl', color: '#7c4dff', dark: '#4a2bb3', fur: '#cfc4ff', scarf: '#ffe135', skill: 0.99, aggression: 0.7 },
  { name: 'BRUNO', short: 'BRUNO', animal: 'bear', color: '#2e9e5b', dark: '#17663a', fur: '#c98d5e', scarf: '#ff5252', skill: 0.965, aggression: 0.9 },
  { name: 'PIP', short: 'PIP', animal: 'penguin', color: '#2196f3', dark: '#0d5aa8', fur: '#f4f8ff', scarf: '#ff9f1c', skill: 0.975, aggression: 0.4 },
  { name: 'ZARA', short: 'ZARA', animal: 'cat', color: '#ff3d8a', dark: '#b3125c', fur: '#ffd1e3', scarf: '#39c2ff', skill: 0.985, aggression: 0.8 },
  { name: 'OTTO', short: 'OTTO', animal: 'otter', color: '#00b8a9', dark: '#00796e', fur: '#d9a066', scarf: '#ff3d8a', skill: 0.955, aggression: 0.5 },
  { name: 'LUNA', short: 'LUNA', animal: 'rabbit', color: '#b388ff', dark: '#7a4fd0', fur: '#ffffff', scarf: '#7dff9a', skill: 0.97, aggression: 0.35 },
  { name: 'KODA', short: 'KODA', animal: 'wolf', color: '#ffd21f', dark: '#c79a00', fur: '#b8c4d4', scarf: '#7c4dff', skill: 0.96, aggression: 0.65 },
];

export function createRacerGrid() {
  return RACER_DEFS.map((def, i) => ({
    ...def,
    index: i,
    isPlayer: i === 0,
    dist: 0, x: 0, speed: 0,
    lap: 1, finished: false, finishTime: null, place: i + 1,
    item: null, rouletteT: 0, rouletteItem: null,
    shieldT: 0, spinT: 0, spinAngle: 0, boostT: 0, slowT: 0,
    steerVis: 0, drift: 0, driftCharge: 0, drifting: false,
    lane: 0, laneT: 0, itemCooldown: 2 + i, wobble: i * 1.7,
    lapStart: 0, lastLapTime: null, bestLapTime: null,
  }));
}

// Grid slots: two columns behind the start line, player starts 8th and fights forward.
export function placeOnStartGrid(racers) {
  const order = [1, 2, 3, 4, 5, 6, 7, 0]; // rival indices front to back, player last
  order.forEach((racerIdx, slot) => {
    const r = racers[racerIdx];
    const row = Math.floor(slot / 2);
    r.dist = -(row * 950 + 700 + (slot % 2) * 190);
    r.x = slot % 2 === 0 ? -0.48 : 0.48;
    r.speed = 0; r.lap = 1; r.finished = false; r.finishTime = null;
    r.item = null; r.rouletteT = 0; r.shieldT = 0; r.spinT = 0; r.boostT = 0;
    r.lane = r.x;
  });
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draws one kart seen from behind. (x, y) is the ground contact point, w is kart width in px.
export function drawKartSprite(ctx, x, y, w, racer, opts = {}) {
  const h = w * 0.92;
  const steer = opts.steer || 0;
  const bounce = opts.bounce || 0;
  const spin = racer.spinT > 0 ? Math.sin(racer.spinAngle) : 0;
  ctx.save();
  ctx.translate(x, y + bounce);
  if (racer.spinT > 0) ctx.scale(Math.max(0.25, Math.abs(Math.cos(racer.spinAngle))), 1);
  ctx.rotate(steer * 0.06 + spin * 0.25);

  // Ground shadow and underglow.
  ctx.fillStyle = 'rgba(2,6,24,0.45)';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.56, h * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.color + '55';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.03, w * 0.48, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();

  // Boost flames.
  if (racer.boostT > 0) {
    const flick = 0.8 + Math.random() * 0.5;
    for (const side of [-1, 1]) {
      const fx = side * w * 0.22, fy = -h * 0.16;
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + h * 0.42 * flick);
      grad.addColorStop(0, '#fff6b0'); grad.addColorStop(0.4, '#ff9f1c'); grad.addColorStop(1, 'rgba(255,60,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.07, fy); ctx.lineTo(fx + w * 0.07, fy);
      ctx.lineTo(fx + side * w * 0.03, fy + h * 0.42 * flick);
      ctx.closePath(); ctx.fill();
    }
  }

  // Rear wheels with hubcaps.
  for (const side of [-1, 1]) {
    const wx = side * w * 0.42, wy = -h * 0.20, ww = w * 0.20, wh = h * 0.40;
    ctx.fillStyle = '#141824';
    roundedRect(ctx, wx - ww / 2, wy - wh / 2, ww, wh, ww * 0.35); ctx.fill();
    ctx.fillStyle = '#2c3550';
    roundedRect(ctx, wx - ww / 2, wy - wh / 2, ww, wh * 0.3, ww * 0.3); ctx.fill();
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath(); ctx.arc(wx, wy, ww * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(wx, wy, ww * 0.13, 0, Math.PI * 2); ctx.fill();
  }

  // Kart body: wide rear shell, spoiler, exhausts, number plate.
  ctx.fillStyle = racer.dark;
  roundedRect(ctx, -w * 0.46, -h * 0.44, w * 0.92, h * 0.34, w * 0.10); ctx.fill();
  ctx.fillStyle = racer.color;
  roundedRect(ctx, -w * 0.44, -h * 0.52, w * 0.88, h * 0.34, w * 0.12); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundedRect(ctx, -w * 0.40, -h * 0.52, w * 0.80, h * 0.10, w * 0.05); ctx.fill();
  // Spoiler wing on two struts.
  ctx.fillStyle = racer.dark;
  ctx.fillRect(-w * 0.30, -h * 0.66, w * 0.07, h * 0.16);
  ctx.fillRect(w * 0.23, -h * 0.66, w * 0.07, h * 0.16);
  ctx.fillStyle = racer.color;
  roundedRect(ctx, -w * 0.50, -h * 0.74, w * 1.0, h * 0.11, w * 0.04); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-w * 0.50, -h * 0.70, w * 1.0, h * 0.035);
  // Exhaust pipes.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#9fb2d8';
    ctx.beginPath(); ctx.arc(side * w * 0.22, -h * 0.17, w * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#232a42';
    ctx.beginPath(); ctx.arc(side * w * 0.22, -h * 0.17, w * 0.033, 0, Math.PI * 2); ctx.fill();
  }
  // Number plate.
  ctx.fillStyle = '#ffffff';
  roundedRect(ctx, -w * 0.13, -h * 0.40, w * 0.26, h * 0.17, w * 0.03); ctx.fill();
  ctx.fillStyle = '#16203c';
  ctx.font = '900 ' + Math.max(8, w * 0.16) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(racer.index + 1), 0, -h * 0.31);

  drawDriver(ctx, w, h, racer, steer);

  // Shield bubble.
  if (racer.shieldT > 0) {
    const pulse = 1 + Math.sin(performance.now() / 160) * 0.03;
    ctx.strokeStyle = 'rgba(110,220,255,0.95)';
    ctx.lineWidth = Math.max(2, w * 0.025);
    ctx.fillStyle = 'rgba(80,200,255,0.16)';
    ctx.beginPath(); ctx.arc(0, -h * 0.42, w * 0.62 * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(0, -h * 0.42, w * 0.62 * pulse, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  }
  ctx.restore();
}

function drawDriver(ctx, w, h, racer, steer) {
  const lean = steer * w * 0.05;
  // Seat back and jacket.
  ctx.fillStyle = '#232a42';
  roundedRect(ctx, -w * 0.24, -h * 0.68, w * 0.48, h * 0.30, w * 0.08); ctx.fill();
  ctx.fillStyle = racer.dark;
  roundedRect(ctx, -w * 0.20 + lean, -h * 0.72, w * 0.40, h * 0.26, w * 0.09); ctx.fill();
  // Arms to the wheel.
  ctx.strokeStyle = racer.dark;
  ctx.lineWidth = w * 0.09; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.18 + lean, -h * 0.62); ctx.lineTo(-w * 0.30 + lean, -h * 0.50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.18 + lean, -h * 0.62); ctx.lineTo(w * 0.30 + lean, -h * 0.50); ctx.stroke();
  // Scarf fluttering behind.
  const wave = Math.sin(performance.now() / 90 + racer.wobble) * w * 0.05;
  ctx.fillStyle = racer.scarf;
  ctx.beginPath();
  ctx.moveTo(-w * 0.10 + lean, -h * 0.74);
  ctx.quadraticCurveTo(-w * 0.34 + lean, -h * 0.70 + wave, -w * 0.44 + lean, -h * 0.56 + wave * 1.6);
  ctx.quadraticCurveTo(-w * 0.26 + lean, -h * 0.58, -w * 0.06 + lean, -h * 0.64);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-w * 0.15 + lean, -h * 0.78, w * 0.30, h * 0.07);

  // Head with animal ears.
  const hx = lean, hy = -h * 0.86, hr = w * 0.21;
  ctx.fillStyle = racer.fur;
  drawEars(ctx, hx, hy, hr, racer.animal);
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
  // Muzzle / face patch seen from behind-side.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(hx, hy + hr * 0.38, hr * 0.55, hr * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  if (racer.animal === 'penguin') {
    ctx.fillStyle = '#1b2440';
    ctx.beginPath(); ctx.arc(hx, hy - hr * 0.18, hr * 0.92, Math.PI, Math.PI * 2); ctx.fill();
  }
  if (racer.animal === 'owl') {
    ctx.fillStyle = '#ffffff';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * hr * 0.38, hy - hr * 0.05, hr * 0.30, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#16203c';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * hr * 0.38, hy - hr * 0.05, hr * 0.13, 0, Math.PI * 2); ctx.fill(); }
  }
  // Goggles strap.
  ctx.fillStyle = '#16203c';
  ctx.fillRect(hx - hr, hy - hr * 0.42, hr * 2, hr * 0.20);
  ctx.fillStyle = '#7ee8fa';
  roundedRect(ctx, hx - hr * 0.62, hy - hr * 0.48, hr * 1.24, hr * 0.34, hr * 0.14); ctx.fill();
}

function drawEars(ctx, hx, hy, hr, animal) {
  ctx.save();
  if (animal === 'fox' || animal === 'cat' || animal === 'wolf') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + s * hr * 0.75, hy - hr * 0.55);
      ctx.lineTo(hx + s * hr * 1.05, hy - hr * 1.55);
      ctx.lineTo(hx + s * hr * 0.15, hy - hr * 0.95);
      ctx.closePath(); ctx.fill();
    }
  } else if (animal === 'rabbit') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hx + s * hr * 0.42, hy - hr * 1.45, hr * 0.26, hr * 0.85, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (animal === 'bear' || animal === 'otter') {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * hr * 0.78, hy - hr * 0.78, hr * 0.38, 0, Math.PI * 2); ctx.fill(); }
  } else if (animal === 'owl') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + s * hr * 0.85, hy - hr * 0.6);
      ctx.lineTo(hx + s * hr * 1.0, hy - hr * 1.25);
      ctx.lineTo(hx + s * hr * 0.3, hy - hr * 0.95);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawNameTag(ctx, x, y, racer, scale = 1) {
  const label = racer.short;
  ctx.save();
  ctx.font = '800 ' + Math.round(17 * scale) + 'px system-ui, sans-serif';
  const tw = ctx.measureText(label).width + 18 * scale;
  ctx.fillStyle = 'rgba(8,12,34,0.78)';
  roundedRect(ctx, x - tw / 2, y - 15 * scale, tw, 30 * scale, 9 * scale); ctx.fill();
  ctx.fillStyle = racer.color;
  ctx.beginPath(); ctx.arc(x - tw / 2 + 13 * scale, y, 6 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 7 * scale, y + 1);
  // Little pointer triangle.
  ctx.fillStyle = 'rgba(8,12,34,0.78)';
  ctx.beginPath(); ctx.moveTo(x - 7 * scale, y + 15 * scale); ctx.lineTo(x + 7 * scale, y + 15 * scale); ctx.lineTo(x, y + 24 * scale); ctx.closePath(); ctx.fill();
  ctx.restore();
}

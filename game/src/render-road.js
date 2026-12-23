// render-road.js - the pseudo-3D fjord: aurora sky, segment road, roadside sprites, karts.
import { VIEW_W, VIEW_H, SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, DRAW_DIST, FOG_DENSITY, clamp } from './config.js';
import { segmentAt } from './track.js';
import { drawKartSprite, drawNameTag } from './karts.js';
import { makeSeededRandom } from './random.js';

const STARS = (() => {
  const rng = makeSeededRandom(4242);
  return Array.from({ length: 170 }, () => ({ x: rng(), y: rng() * 0.42, r: 0.8 + rng() * 1.8, tw: rng() * 6.28 }));
})();

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW_W / 2 + p.screen.scale * p.camera.x * VIEW_W / 2);
  p.screen.y = Math.round(VIEW_H / 2 - p.screen.scale * p.camera.y * VIEW_H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * VIEW_W / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function drawAuroraSky(ctx, state) {
  const t = state.skyTime;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  sky.addColorStop(0, '#050a2e');
  sky.addColorStop(0.45, '#12245e');
  sky.addColorStop(0.8, '#1d4a7a');
  sky.addColorStop(1, '#2a7a8c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars.
  for (const s of STARS) {
    const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.9 + s.tw));
    ctx.fillStyle = 'rgba(255,255,255,' + (a * 0.9).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(s.x * VIEW_W, s.y * VIEW_H, s.r, 0, Math.PI * 2); ctx.fill();
  }
  // Moon with halo.
  const mx = VIEW_W * 0.84, my = VIEW_H * 0.13;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 110);
  halo.addColorStop(0, 'rgba(255,250,210,0.55)'); halo.addColorStop(1, 'rgba(255,250,210,0)');
  ctx.fillStyle = halo; ctx.fillRect(mx - 120, my - 120, 240, 240);
  ctx.fillStyle = '#fff8d6';
  ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8dfae';
  ctx.beginPath(); ctx.arc(mx - 12, my - 6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 14, my + 12, 5, 0, Math.PI * 2); ctx.fill();

  drawAuroraRibbon(ctx, t, 0.10, '#2bff9e', 0.5);
  drawAuroraRibbon(ctx, t * 0.8 + 2.1, 0.17, '#19d3c5', 0.42);
  drawAuroraRibbon(ctx, t * 0.62 + 4.4, 0.24, '#c77dff', 0.30);

  drawMountainLayer(ctx, state, 0.40, '#16295c', '#dfeaff', 0.35);
  drawMountainLayer(ctx, state, 0.47, '#0d1c42', '#cfe4ff', 0.6);

  // Fjord water band with aurora reflections at the horizon.
  const waterY = VIEW_H * 0.545;
  const water = ctx.createLinearGradient(0, waterY, 0, VIEW_H * 0.66);
  water.addColorStop(0, '#175a7d'); water.addColorStop(1, '#0c2c50');
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, VIEW_W, VIEW_H * 0.66 - waterY);
  for (let i = 0; i < 46; i++) {
    const rx = ((i * 173 + Math.sin(t * 1.3 + i) * 26) % VIEW_W + VIEW_W) % VIEW_W;
    const ry = waterY + 6 + (i % 7) * 11;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(43,255,158,0.35)' : i % 3 === 1 ? 'rgba(110,231,255,0.32)' : 'rgba(255,250,210,0.30)';
    ctx.fillRect(rx, ry, 34 + (i % 5) * 14, 3);
  }
  const snowGround = ctx.createLinearGradient(0, VIEW_H * 0.60, 0, VIEW_H);
  snowGround.addColorStop(0, '#8fb4dd');
  snowGround.addColorStop(1, '#c3dcf5');
  ctx.fillStyle = snowGround;
  ctx.fillRect(0, VIEW_H * 0.645, VIEW_W, VIEW_H * 0.355);
}

function drawAuroraRibbon(ctx, t, baseY, color, alpha) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    for (let x = -40; x <= VIEW_W + 40; x += 32) {
      const y = VIEW_H * baseY
        + Math.sin(x * 0.0042 + t * 0.55 + layer) * 42
        + Math.sin(x * 0.011 - t * 0.34) * 17
        + layer * 26;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = VIEW_W + 40; x >= -40; x -= 32) {
      const y = VIEW_H * baseY
        + Math.sin(x * 0.0042 + t * 0.55 + layer) * 42
        + Math.sin(x * 0.011 - t * 0.34) * 17
        + layer * 26 + 86 - layer * 16;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, VIEW_H * baseY - 60, 0, VIEW_H * baseY + 150);
    grad.addColorStop(0, color + '00');
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, color + '00');
    ctx.globalAlpha = alpha * (1 - layer * 0.26);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.restore();
}

function drawMountainLayer(ctx, state, baseY, color, snowColor, parallax) {
  const offset = ((state.player.x * 60 + state.skyScroll * parallax) % 640 + 640) % 640;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H * 0.56);
  const peaks = [];
  for (let x = -640; x <= VIEW_W + 640; x += 160) {
    const px = x - offset;
    const peakY = VIEW_H * baseY + ((Math.sin(x * 0.017 + parallax * 9.0) * 0.5 + 0.5) * -70) - 26;
    peaks.push({ px: px + 80, peakY });
    ctx.lineTo(px, VIEW_H * 0.56);
    ctx.lineTo(px + 80, peakY);
    ctx.lineTo(px + 160, VIEW_H * 0.56);
  }
  ctx.lineTo(VIEW_W, VIEW_H * 0.56);
  ctx.closePath(); ctx.fill();
  // Snow caps.
  ctx.fillStyle = snowColor;
  for (const p of peaks) {
    ctx.beginPath();
    ctx.moveTo(p.px - 30, p.peakY + 34);
    ctx.lineTo(p.px, p.peakY);
    ctx.lineTo(p.px + 30, p.peakY + 34);
    ctx.lineTo(p.px + 12, p.peakY + 26);
    ctx.lineTo(p.px, p.peakY + 38);
    ctx.lineTo(p.px - 13, p.peakY + 25);
    ctx.closePath(); ctx.fill();
  }
}

const ROAD_COLORS = [
  { road: '#3a4266', rumble: '#ff3d6e', lane: '#ffe9a8', snow: '#b9d6f2', edge: '#4de3ff' },
  { road: '#424b73', rumble: '#f4f7ff', lane: null, snow: '#a9c8ec', edge: '#ff6ec7' },
];

export function renderRaceScene(ctx, state) {
  drawAuroraSky(ctx, state);
  const track = state.track;
  const segments = track.segments;
  const player = state.player;
  const position = Math.max(-3600, player.dist);
  const lapLen = track.trackLength;
  const positionInLap = ((position % lapLen) + lapLen) % lapLen;
  const baseSegment = segmentAt(track, positionInLap);
  const basePct = ((positionInLap % SEG_LEN) / SEG_LEN);
  const playerSegment = baseSegment;
  const playerPct = basePct;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPct;

  const camH = state.cameraHeight || CAM_H;
  const camBack = state.cameraBack || 0;
  const cameraZ = positionInLap - camBack;
  let maxY = VIEW_H;
  let x = 0;
  let dx = -(baseSegment.curve * basePct);

  const spriteQueue = [];

  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.exp(-FOG_DENSITY * Math.pow(n / DRAW_DIST, 2) * 2.2);
    seg.clip = maxY;
    const loopZ = seg.looped ? track.trackLength : 0;
    project(seg.p1, player.x * ROAD_W - x, playerY + camH, cameraZ - loopZ);
    project(seg.p2, player.x * ROAD_W - x - dx, playerY + camH, cameraZ - loopZ);
    x += dx;
    dx += seg.curve;

    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawRoadSegment(ctx, seg);
    maxY = seg.p1.screen.y;

    for (const sprite of seg.sprites) spriteQueue.push({ seg, sprite });
    if (seg.index === 0) spriteQueue.push({ seg, sprite: { kind: 'finishArch', offset: 0 } });
    if (seg.itemRow) {
      for (const box of state.itemBoxes) {
        if (box.segIndex === seg.index && box.respawnT <= 0) {
          spriteQueue.push({ seg, sprite: { kind: 'itemBox', offset: box.x } });
        }
      }
    }
    if (seg.boostPad !== 0) {
      spriteQueue.push({ seg, sprite: { kind: 'boostPad', offset: seg.boostPad === 2 ? 0 : seg.boostPad * 0.62 } });
    }
  }

  // World objects (peels, orbs, particles, rival karts) join the same far-to-near pass.
  const worldQueue = collectWorldSprites(ctx, state, position);
  const all = spriteQueue.map(q => ({ z: q.seg.p1.camera.z, draw: () => drawRoadsideSprite(ctx, state, q.seg, q.sprite) }));
  for (const item of worldQueue) all.push(item);
  all.sort((a, b) => b.z - a.z);
  for (const item of all) item.draw();

  // Player kart, big in the foreground.
  const bounce = Math.abs(player.speed) > 500 ? Math.sin(state.skyTime * 26) * 2.2 * (Math.abs(player.speed) / 11800) : 0;
  const playerW = state.playerKartWidth || 300;
  const driftLean = player.drifting ? player.drift * 26 : 0;
  drawKartSprite(ctx, VIEW_W / 2 + driftLean, VIEW_H - 26 + bounce, playerW, player, {
    steer: player.steerVis + (player.drifting ? player.drift * 0.7 : 0),
    bounce: 0,
  });
  if (player.drifting) drawDriftSparks(ctx, state, player);
}

function drawRoadSegment(ctx, seg) {
  const c = ROAD_COLORS[seg.colorBand];
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const r1 = p1.w * 0.16, r2 = p2.w * 0.16;
  // Snow field either side.
  ctx.fillStyle = c.snow;
  ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  // Glowing rumble strips and the road itself.
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
  // Neon edge lines.
  const e1 = Math.max(1, p1.w * 0.022), e2 = Math.max(1, p2.w * 0.022);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + e1, p1.y, p2.x - p2.w + e2, p2.y, p2.x - p2.w, p2.y, c.edge);
  polygon(ctx, p1.x + p1.w - e1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2, p2.y, c.edge);
  // Lane dashes.
  if (c.lane) {
    const l1 = Math.max(1, p1.w * 0.028), l2 = Math.max(1, p2.w * 0.028);
    for (const laneX of [-0.5, 0, 0.5]) {
      polygon(ctx,
        p1.x + laneX * p1.w - l1 / 2, p1.y, p1.x + laneX * p1.w + l1 / 2, p1.y,
        p2.x + laneX * p2.w + l2 / 2, p2.y, p2.x + laneX * p2.w - l2 / 2, p2.y, c.lane);
    }
  }
  // Start / finish checkers painted across the line.
  if (seg.index < 2) {
    const cols = 8;
    for (let i = 0; i < cols; i++) {
      const t0 = -1 + (i / cols) * 2, t1 = -1 + ((i + 1) / cols) * 2;
      polygon(ctx,
        p1.x + t0 * p1.w, p1.y, p1.x + t1 * p1.w, p1.y,
        p2.x + t1 * p2.w, p2.y, p2.x + t0 * p2.w, p2.y,
        (i + seg.index) % 2 === 0 ? '#ffffff' : '#141824');
    }
  }
  // Fog toward the horizon.
  if (seg.fog < 0.98) {
    ctx.fillStyle = 'rgba(24,44,92,' + (1 - seg.fog).toFixed(3) + ')';
    ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  }
}

function spriteScreenPos(seg, offset) {
  const scale = seg.p1.screen.scale;
  const x = seg.p1.screen.x + scale * offset * ROAD_W * VIEW_W / 2;
  const y = seg.p1.screen.y;
  return { x, y, scale };
}

function drawRoadsideSprite(ctx, state, seg, sprite) {
  const { x, y, scale } = spriteScreenPos(seg, sprite.offset);
  const unit = seg.p1.screen.w; // road half-width in px at this segment
  if (y > seg.clip + 4 && sprite.kind !== 'bannerArch' && sprite.kind !== 'finishArch') {
    // Still draw tall sprites whose base is clipped by a hill crest.
    if (y - unit > seg.clip) return;
  }
  ctx.save();
  if (seg.clip < VIEW_H) {
    ctx.beginPath(); ctx.rect(0, 0, VIEW_W, seg.clip); ctx.clip();
  }
  if (sprite.kind === 'pine') drawPineTree(ctx, x, y, unit * 0.85 * (sprite.size || 1));
  else if (sprite.kind === 'lantern') drawLantern(ctx, x, y, unit * 0.42, sprite.hue, state.skyTime);
  else if (sprite.kind === 'rock') drawSnowRock(ctx, x, y, unit * 0.4 * (sprite.size || 1));
  else if (sprite.kind === 'snowman') drawSnowman(ctx, x, y, unit * 0.34);
  else if (sprite.kind === 'cabin') drawCabin(ctx, x, y, unit * 1.15);
  else if (sprite.kind === 'bannerArch') drawBannerArch(ctx, seg, state, false);
  else if (sprite.kind === 'finishArch') drawBannerArch(ctx, seg, state, true);
  else if (sprite.kind === 'itemBox') drawItemBox(ctx, x, y, unit * 0.21, state.skyTime);
  else if (sprite.kind === 'boostPad') drawBoostPad(ctx, seg, sprite.offset, state.skyTime);
  ctx.restore();
}

function drawPineTree(ctx, x, y, h) {
  if (h < 4) return;
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(x - h * 0.035, y - h * 0.22, h * 0.07, h * 0.22);
  const layers = [[0.34, 0.18], [0.27, 0.44], [0.19, 0.68]];
  for (const [halfW, base] of layers) {
    ctx.fillStyle = '#0f5c46';
    ctx.beginPath();
    ctx.moveTo(x - h * halfW, y - h * base);
    ctx.lineTo(x, y - h * (base + 0.42));
    ctx.lineTo(x + h * halfW, y - h * base);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(x - h * halfW * 0.45, y - h * (base + 0.24));
    ctx.lineTo(x, y - h * (base + 0.42));
    ctx.lineTo(x + h * halfW * 0.45, y - h * (base + 0.24));
    ctx.lineTo(x, y - h * (base + 0.30));
    ctx.closePath(); ctx.fill();
  }
  // Festival baubles on bigger trees.
  if (h > 60) {
    const cols = ['#ff3d8a', '#ffe135', '#4de3ff', '#7dff9a'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 2.4) * h * 0.16, y - h * (0.3 + i * 0.11), Math.max(1.6, h * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLantern(ctx, x, y, h, hue, t) {
  if (h < 3) return;
  ctx.strokeStyle = '#2a3352';
  ctx.lineWidth = Math.max(1, h * 0.05);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  const glow = ctx.createRadialGradient(x, y - h, 1, x, y - h, h * 0.55);
  glow.addColorStop(0, hue);
  glow.addColorStop(1, hue + '00');
  ctx.globalAlpha = 0.55 + Math.sin(t * 3 + x) * 0.12;
  ctx.fillStyle = glow;
  ctx.fillRect(x - h * 0.55, y - h * 1.55, h * 1.1, h * 1.1);
  ctx.globalAlpha = 1;
  ctx.fillStyle = hue;
  ctx.beginPath(); ctx.arc(x, y - h, Math.max(1.5, h * 0.13), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y - h, Math.max(0.8, h * 0.055), 0, Math.PI * 2); ctx.fill();
}

function drawSnowRock(ctx, x, y, h) {
  if (h < 3) return;
  ctx.fillStyle = '#5a6b8c';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.7, y); ctx.lineTo(x - h * 0.35, y - h * 0.7);
  ctx.lineTo(x + h * 0.25, y - h); ctx.lineTo(x + h * 0.72, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#eaf3ff';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.35, y - h * 0.7); ctx.lineTo(x + h * 0.25, y - h);
  ctx.lineTo(x + h * 0.45, y - h * 0.62); ctx.lineTo(x - h * 0.05, y - h * 0.55);
  ctx.closePath(); ctx.fill();
}

function drawSnowman(ctx, x, y, h) {
  if (h < 4) return;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y - h * 0.28, h * 0.30, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - h * 0.72, h * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.72); ctx.lineTo(x + h * 0.30, y - h * 0.68); ctx.lineTo(x, y - h * 0.64);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff3d8a';
  ctx.fillRect(x - h * 0.20, y - h * 0.56, h * 0.40, h * 0.09);
  ctx.fillStyle = '#16203c';
  ctx.beginPath(); ctx.arc(x - h * 0.07, y - h * 0.78, h * 0.028, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + h * 0.07, y - h * 0.78, h * 0.028, 0, Math.PI * 2); ctx.fill();
}

function drawCabin(ctx, x, y, w) {
  if (w < 8) return;
  const h = w * 0.62;
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(x - w / 2, y - h * 0.62, w, h * 0.62);
  ctx.fillStyle = '#4a2c17';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - h * 0.62); ctx.lineTo(x, y - h * 1.12); ctx.lineTo(x + w * 0.62, y - h * 0.62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - h * 0.62); ctx.lineTo(x, y - h * 1.12); ctx.lineTo(x + w * 0.62, y - h * 0.62);
  ctx.lineTo(x + w * 0.40, y - h * 0.62); ctx.lineTo(x, y - h * 0.94); ctx.lineTo(x - w * 0.40, y - h * 0.62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x - w * 0.32, y - h * 0.48, w * 0.22, h * 0.26);
  ctx.fillRect(x + w * 0.12, y - h * 0.48, w * 0.22, h * 0.26);
}

function drawBannerArch(ctx, seg, state, isFinish) {
  const p = seg.p1.screen;
  const unit = p.w;
  if (unit < 6) return;
  const halfSpan = p.w * 1.28;
  const topY = p.y - unit * 1.55;
  const pillarW = Math.max(2, unit * 0.14);
  // Pillars with candy stripes.
  for (const side of [-1, 1]) {
    const px = p.x + side * halfSpan;
    ctx.fillStyle = isFinish ? '#16203c' : '#7c2d5e';
    ctx.fillRect(px - pillarW / 2, topY, pillarW, p.y - topY);
    ctx.fillStyle = isFinish ? '#ffffff' : '#ffd76a';
    const stripes = 6;
    for (let i = 0; i < stripes; i += 2) {
      const sy = topY + ((p.y - topY) / stripes) * i;
      ctx.fillRect(px - pillarW / 2, sy, pillarW, (p.y - topY) / stripes);
    }
    // Lantern ball on top.
    ctx.fillStyle = isFinish ? '#ffe135' : '#ff6ec7';
    ctx.beginPath(); ctx.arc(px, topY - unit * 0.08, Math.max(2, unit * 0.09), 0, Math.PI * 2); ctx.fill();
  }
  // Banner beam.
  const beamH = unit * 0.34;
  ctx.fillStyle = isFinish ? '#ffffff' : '#ff3d8a';
  ctx.fillRect(p.x - halfSpan, topY, halfSpan * 2, beamH);
  if (isFinish) {
    const cols = 16;
    for (let i = 0; i < cols; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#141824' : '#ffffff';
      ctx.fillRect(p.x - halfSpan + (halfSpan * 2 / cols) * i, topY, halfSpan * 2 / cols, beamH * 0.42);
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#141824';
      ctx.fillRect(p.x - halfSpan + (halfSpan * 2 / cols) * i, topY + beamH * 0.42, halfSpan * 2 / cols, beamH * 0.20);
    }
  }
  ctx.fillStyle = isFinish ? '#16203c' : '#ffffff';
  ctx.font = '900 ' + Math.max(7, unit * 0.21) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(isFinish ? 'FINISH · AURORA DRIFT GP' : 'AURORA DRIFT GP', p.x, topY + beamH * (isFinish ? 0.80 : 0.52));
  // Bunting triangles under the beam.
  const cols = ['#ff3d8a', '#ffe135', '#4de3ff', '#7dff9a', '#ff9f1c'];
  const flags = 12;
  for (let i = 0; i < flags; i++) {
    const fx = p.x - halfSpan + (halfSpan * 2 / flags) * (i + 0.5);
    const sag = Math.sin((i / (flags - 1)) * Math.PI) * unit * 0.10;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.moveTo(fx - unit * 0.07, topY + beamH + sag);
    ctx.lineTo(fx + unit * 0.07, topY + beamH + sag);
    ctx.lineTo(fx, topY + beamH + sag + unit * 0.17);
    ctx.closePath(); ctx.fill();
  }
}

function drawItemBox(ctx, x, y, size, t) {
  if (size < 3) return;
  const bob = Math.sin(t * 3.2 + x * 0.05) * size * 0.14;
  const cy = y - size * 0.95 + bob;
  const glow = ctx.createRadialGradient(x, cy, 1, x, cy, size * 1.5);
  glow.addColorStop(0, 'rgba(255,225,53,0.65)');
  glow.addColorStop(1, 'rgba(255,225,53,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - size * 1.5, cy - size * 1.5, size * 3, size * 3);
  ctx.save();
  ctx.translate(x, cy);
  ctx.rotate(Math.sin(t * 2 + x) * 0.16);
  const grad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#7ee8fa'); grad.addColorStop(0.5, '#c77dff'); grad.addColorStop(1, '#ff3d8a');
  ctx.fillStyle = grad;
  const r = size * 0.18;
  ctx.beginPath();
  ctx.moveTo(-size / 2 + r, -size / 2);
  ctx.arcTo(size / 2, -size / 2, size / 2, size / 2, r);
  ctx.arcTo(size / 2, size / 2, -size / 2, size / 2, r);
  ctx.arcTo(-size / 2, size / 2, -size / 2, -size / 2, r);
  ctx.arcTo(-size / 2, -size / 2, size / 2, -size / 2, r);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, size * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 ' + size * 0.72 + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.04);
  ctx.restore();
  // Shadow blob.
  ctx.fillStyle = 'rgba(10,20,50,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y - 2, size * 0.42, size * 0.10, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBoostPad(ctx, seg, offset, t) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const w1 = p1.w * 0.34, w2 = p2.w * 0.34;
  const x1 = p1.x + offset * p1.w, x2 = p2.x + offset * p2.w;
  const pulse = 0.65 + Math.sin(t * 7) * 0.35;
  polygon(ctx, x1 - w1, p1.y, x1 + w1, p1.y, x2 + w2, p2.y, x2 - w2, p2.y, 'rgba(43,255,158,' + (0.35 * pulse).toFixed(2) + ')');
  ctx.fillStyle = 'rgba(255,255,255,' + (0.75 * pulse).toFixed(2) + ')';
  ctx.beginPath();
  ctx.moveTo(x1, p1.y - (p1.y - p2.y) * 0.85);
  ctx.lineTo(x1 - w1 * 0.55, p1.y - (p1.y - p2.y) * 0.25);
  ctx.lineTo(x1 + w1 * 0.55, p1.y - (p1.y - p2.y) * 0.25);
  ctx.closePath(); ctx.fill();
}

// Rival karts, peels, orbs and particles projected into the same space as the road.
function collectWorldSprites(ctx, state, playerDist) {
  const items = [];
  const track = state.track;
  const playerSeg = segmentAt(track, Math.max(0, playerDist));
  const basePct = (Math.max(0, playerDist) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * basePct;
  const camH = state.cameraHeight || CAM_H;
  const cameraZ = playerDist - (state.cameraBack || 0);

  function projectWorld(dist, xOffset, height = 0) {
    // Walk the curve accumulation the same way the road pass does, via segment lookup.
    const wrapped = ((dist % track.trackLength) + track.trackLength) % track.trackLength;
    const seg = segmentAt(track, wrapped);
    const pct = (wrapped % SEG_LEN) / SEG_LEN;
    const worldY = seg.p1.world.y + (seg.p2.world.y - seg.p1.world.y) * pct + height;
    // Approximate the road centre offset by reusing the segment's projected centre when available.
    const relZ = dist - cameraZ;
    if (relZ < 60 || relZ > DRAW_DIST * SEG_LEN) return null;
    const scale = CAM_DEPTH / relZ;
    let centreX = VIEW_W / 2;
    let centreY = null;
    if (seg.p1.screen && seg.p1.camera.z > 0 && seg.p1.screen.y > 0) {
      centreX = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct;
      centreY = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
    }
    const screenX = centreX + scale * (xOffset - state.player.x) * ROAD_W * VIEW_W / 2 * 0.5
      + scale * xOffset * ROAD_W * 0; // lateral offset relative to road centre below
    const lateral = scale * xOffset * ROAD_W * VIEW_W / 2;
    const baseY = centreY != null ? centreY : VIEW_H / 2 - scale * (worldY - (playerY + camH)) * VIEW_H / 2;
    return { x: centreX + lateral - scale * state.player.x * 0, y: baseY, scale, relZ, seg };
  }

  for (const racer of state.racers) {
    if (racer.isPlayer) continue;
    const pos = projectWorld(racer.dist, racer.x);
    if (!pos) continue;
    const kartW = clamp(pos.scale * 600000, 6, 330);
    items.push({
      z: pos.relZ,
      draw: () => {
        ctx.save();
        if (pos.seg.clip < VIEW_H) { ctx.beginPath(); ctx.rect(0, 0, VIEW_W, Math.max(pos.seg.clip, pos.y)); ctx.clip(); }
        drawKartSprite(ctx, pos.x, pos.y, kartW, racer, { steer: racer.steerVis });
        if (pos.relZ < 15000 && kartW > 42) {
          drawNameTag(ctx, pos.x, pos.y - kartW * 1.18, racer, clamp(kartW / 150, 0.7, 1.15));
        }
        ctx.restore();
      },
    });
  }

  for (const peel of state.peels) {
    const pos = projectWorld(peel.dist, peel.x);
    if (!pos) continue;
    const s = clamp(pos.scale * 150000, 3, 84);
    items.push({ z: pos.relZ, draw: () => drawBananaPeel(ctx, pos.x, pos.y, s) });
  }
  for (const orb of state.orbs) {
    const pos = projectWorld(orb.dist, orb.x, 500);
    if (!pos) continue;
    const s = clamp(pos.scale * 135000, 4, 76);
    items.push({ z: pos.relZ, draw: () => drawSparkOrb(ctx, pos.x, pos.y - s * 1.6, s, state.skyTime) });
  }
  for (const p of state.particles) {
    const pos = projectWorld(p.dist, p.x, p.h * 700);
    if (!pos) continue;
    const s = clamp(pos.scale * 85000 * (p.size / 8), 2, 24);
    items.push({
      z: pos.relZ,
      draw: () => {
        ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(pos.x, pos.y - p.h * s * 2.2, s, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      },
    });
  }
  return items;
}

function drawBananaPeel(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(10,20,50,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.8, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe135';
  for (const a of [-0.9, -0.3, 0.3, 0.9]) {
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.28, -s * 0.75, s * 0.05, -s * 1.15);
    ctx.quadraticCurveTo(-s * 0.22, -s * 0.7, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8a6d00';
  ctx.fillRect(-s * 0.09, -s * 0.34, s * 0.18, s * 0.34);
  ctx.restore();
}

function drawSparkOrb(ctx, x, y, s, t) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, s * 2.2);
  glow.addColorStop(0, 'rgba(199,125,255,0.85)');
  glow.addColorStop(1, 'rgba(199,125,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - s * 2.2, y - s * 2.2, s * 4.4, s * 4.4);
  ctx.fillStyle = '#e9d5ff';
  ctx.beginPath(); ctx.arc(x, y, s * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c77dff';
  ctx.lineWidth = Math.max(1.5, s * 0.12);
  for (let i = 0; i < 5; i++) {
    const a = t * 9 + i * 1.256;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6);
    ctx.lineTo(x + Math.cos(a + 0.5) * s * 1.15, y + Math.sin(a + 0.5) * s * 1.15);
    ctx.stroke();
  }
}

function drawDriftSparks(ctx, state, player) {
  const color = player.driftCharge > 1.25 ? '#ff9f1c' : player.driftCharge > 0.55 ? '#4de3ff' : '#ffffff';
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 14; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const sx = VIEW_W / 2 + side * 128 + (state.rng() - 0.5) * 60 - player.drift * 30;
    const sy = VIEW_H - 44 + (state.rng() - 0.5) * 26;
    ctx.globalAlpha = 0.5 + state.rng() * 0.5;
    ctx.beginPath(); ctx.arc(sx, sy, 3 + state.rng() * 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Falling snow over everything, denser near the camera.
export function drawSnowfall(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const flake of state.snowflakes) {
    ctx.globalAlpha = flake.a;
    ctx.beginPath(); ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

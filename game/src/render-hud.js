// render-hud.js - lap counter, position tower, minimap, item slot, banners and screens.
import { VIEW_W, VIEW_H, TOTAL_LAPS, ITEM_LABEL, ITEM_COLOR, formatRaceTime, ordinal, clamp } from './config.js';
import { minimapPoint } from './track.js';
import { drawKartSprite } from './karts.js';

function panel(ctx, x, y, w, h, radius = 16, fill = 'rgba(7,12,36,0.72)') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(126,232,250,0.45)';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function bigText(ctx, text, x, y, size, color = '#ffffff', align = 'left', weight = 900) {
  ctx.save();
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size * 0.14);
  ctx.strokeStyle = 'rgba(5,10,34,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawLapCounter(ctx, state) {
  const p = state.player;
  panel(ctx, 22, 20, 252, 104);
  bigText(ctx, 'LAP ' + Math.min(p.lap, TOTAL_LAPS) + '/' + TOTAL_LAPS, 42, 58, 46, '#ffe135');
  bigText(ctx, 'POS ' + p.place + '/8', 42, 102, 30, '#7ee8fa');
}

export function drawRaceClock(ctx, state) {
  panel(ctx, VIEW_W - 274, 20, 252, 104);
  bigText(ctx, 'TIME ' + formatRaceTime(state.raceTime), VIEW_W - 42, 52, 30, '#ffffff', 'right');
  bigText(ctx, 'BEST ' + formatRaceTime(state.player.bestLapTime), VIEW_W - 42, 88, 24, '#7dff9a', 'right');
  bigText(ctx, state.difficulty.name, VIEW_W - 42, 114, 17, '#c9d6ff', 'right', 700);
}

export function drawPositionTower(ctx, state) {
  const sorted = [...state.racers].sort((a, b) => a.place - b.place);
  const x = 22, y = 140, w = 196, rowH = 31;
  panel(ctx, x, y, w, rowH * 8 + 14);
  sorted.forEach((r, i) => {
    const ry = y + 8 + i * rowH;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(255,225,53,0.28)';
      ctx.fillRect(x + 6, ry, w - 12, rowH - 3);
    }
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(x + 24, ry + rowH / 2 - 1, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText((i + 1) + '  ' + r.short, x + 42, ry + rowH / 2);
    if (r.finished) {
      ctx.fillStyle = '#7dff9a';
      ctx.textAlign = 'right';
      ctx.fillText('FIN', x + w - 12, ry + rowH / 2);
    }
  });
}

export function drawItemSlot(ctx, state) {
  const p = state.player;
  const cx = VIEW_W / 2, y = 24, size = 92;
  panel(ctx, cx - size / 2 - 52, y, size + 104, size + 60, 18, 'rgba(7,12,36,0.78)');
  bigText(ctx, 'ITEM', cx, y + 17, 17, '#c9d6ff', 'center', 800);
  const boxY = y + 30;
  const held = p.rouletteT > 0 ? p.rouletteItem : p.item;
  // Slot background.
  ctx.save();
  ctx.fillStyle = held ? ITEM_COLOR[held] : 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  const r = 14, bx = cx - size / 2, by = boxY;
  ctx.moveTo(bx + r, by);
  ctx.arcTo(bx + size, by, bx + size, by + size, r);
  ctx.arcTo(bx + size, by + size, bx, by + size, r);
  ctx.arcTo(bx, by + size, bx, by, r);
  ctx.arcTo(bx, by, bx + size, by, r);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  if (held) {
    drawItemIcon(ctx, held, cx, boxY + size / 2 - 8, size * 0.62);
    bigText(ctx, ITEM_LABEL[held], cx, boxY + size - 13, 16, '#16203c', 'center', 900);
    if (p.rouletteT <= 0) bigText(ctx, 'E / CLICK TO USE', cx, y + size + 46, 16, '#ffe135', 'center', 800);
  } else {
    bigText(ctx, '?', cx, boxY + size / 2, 52, 'rgba(255,255,255,0.5)', 'center');
  }
}

export function drawItemIcon(ctx, item, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'turbo') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-size * 0.34, size * 0.30);
    ctx.quadraticCurveTo(0, -size * 0.55, size * 0.34, size * 0.30);
    ctx.quadraticCurveTo(0, size * 0.08, -size * 0.34, size * 0.30);
    ctx.fill();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.moveTo(-size * 0.17, size * 0.30);
    ctx.quadraticCurveTo(0, -size * 0.22, size * 0.17, size * 0.30);
    ctx.quadraticCurveTo(0, size * 0.14, -size * 0.17, size * 0.30);
    ctx.fill();
  } else if (item === 'shield') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.42);
    ctx.quadraticCurveTo(size * 0.40, -size * 0.30, size * 0.36, 0);
    ctx.quadraticCurveTo(size * 0.30, size * 0.34, 0, size * 0.46);
    ctx.quadraticCurveTo(-size * 0.30, size * 0.34, -size * 0.36, 0);
    ctx.quadraticCurveTo(-size * 0.40, -size * 0.30, 0, -size * 0.42);
    ctx.fill();
    ctx.fillStyle = '#39c2ff';
    ctx.beginPath(); ctx.arc(0, -size * 0.02, size * 0.17, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'banana') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = size * 0.17; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -size * 0.12, size * 0.34, Math.PI * 0.15, Math.PI * 0.95);
    ctx.stroke();
    ctx.strokeStyle = '#8a6d00';
    ctx.lineWidth = size * 0.08;
    ctx.beginPath(); ctx.moveTo(size * 0.30, -size * 0.30); ctx.lineTo(size * 0.40, -size * 0.46); ctx.stroke();
  } else if (item === 'spark') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = size * 0.07; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.30, Math.sin(a) * size * 0.30);
      ctx.lineTo(Math.cos(a + 0.45) * size * 0.48, Math.sin(a + 0.45) * size * 0.48);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawSpeedometer(ctx, state) {
  const p = state.player;
  const kmh = Math.round(Math.abs(p.speed) / 11800 * 168);
  const x = VIEW_W - 262, y = VIEW_H - 128;
  panel(ctx, x, y, 240, 106);
  bigText(ctx, String(kmh), x + 128, y + 46, 58, p.boostT > 0 ? '#ff9f1c' : '#ffffff', 'right');
  bigText(ctx, 'km/h', x + 218, y + 58, 22, '#c9d6ff', 'right', 700);
  // Speed bar.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 18, y + 78, 204, 12);
  const ratio = clamp(Math.abs(p.speed) / 15800, 0, 1);
  const grad = ctx.createLinearGradient(x + 18, 0, x + 222, 0);
  grad.addColorStop(0, '#2bff9e'); grad.addColorStop(0.65, '#ffe135'); grad.addColorStop(1, '#ff5252');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 18, y + 78, 204 * ratio, 12);
  if (p.drifting || p.driftCharge > 0) {
    bigText(ctx, p.driftCharge > 1.25 ? 'DRIFT MAX!' : 'DRIFT...', x + 120, y - 20, 24,
      p.driftCharge > 1.25 ? '#ff9f1c' : '#4de3ff', 'center');
  }
}

export function drawMinimap(ctx, state) {
  const box = { x: 24, y: VIEW_H - 216, w: 208, h: 192 };
  panel(ctx, box.x - 8, box.y - 30, box.w + 16, box.h + 42);
  bigText(ctx, 'FJORD CIRCUIT', box.x + box.w / 2, box.y - 14, 16, '#c9d6ff', 'center', 800);
  const inner = { x: box.x + 8, y: box.y + 6, w: box.w - 16, h: box.h - 12 };
  // Track outline, thick dark underlay then bright centre line.
  const pts = state.track.minimap.pts.map(p => {
    const sx = inner.w / Math.max(1, state.track.minimap.maxX - state.track.minimap.minX);
    const sy = inner.h / Math.max(1, state.track.minimap.maxY - state.track.minimap.minY);
    const s = Math.min(sx, sy) * 0.92;
    const ox = inner.x + inner.w / 2 - ((state.track.minimap.minX + state.track.minimap.maxX) / 2) * s;
    const oy = inner.y + inner.h / 2 - ((state.track.minimap.minY + state.track.minimap.maxY) / 2) * s;
    return { x: ox + p.x * s, y: oy + p.y * s };
  });
  for (const [width, color] of [[13, '#16203c'], [8, '#7ee8fa']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.closePath(); ctx.stroke();
  }
  // Start line marker.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141824';
  ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, 3, 0, Math.PI * 2); ctx.fill();
  // Racer dots, player last with a white ring.
  const segLen = 200;
  const sorted = [...state.racers].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  for (const r of sorted) {
    const segIndex = Math.floor(Math.max(0, r.dist) / segLen) % state.track.segments.length;
    const pt = minimapPoint(state.track.minimap, segIndex, inner);
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, r.isPlayer ? 9 : 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = r.isPlayer ? '#ffffff' : 'rgba(5,10,34,0.8)';
    ctx.lineWidth = r.isPlayer ? 3.5 : 2;
    ctx.stroke();
  }
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.banner.t <= 0) return;
  const b = state.banner;
  const age = b.max - b.t;
  const scale = age < 0.16 ? 0.6 + (age / 0.16) * 0.5 : 1.1 - Math.min(0.1, (age - 0.16) * 0.2);
  const alpha = b.t < 0.3 ? b.t / 0.3 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW_W / 2, VIEW_H * 0.34);
  ctx.scale(scale, scale);
  bigText(ctx, b.text, 0, 0, 74, b.color, 'center');
  ctx.restore();
}

export function drawCountdown(ctx, state) {
  const t = state.countdownT; // 3.6 down to 0
  const lightsOn = t > 2.6 ? 1 : t > 1.7 ? 2 : t > 0.8 ? 3 : 0;
  const go = t <= 0.8;
  // Light gantry panel.
  panel(ctx, VIEW_W / 2 - 190, 150, 380, 118, 22, 'rgba(7,12,36,0.85)');
  for (let i = 0; i < 3; i++) {
    const cx = VIEW_W / 2 - 104 + i * 104;
    const on = go ? true : i < lightsOn;
    ctx.fillStyle = go ? '#2bff9e' : on ? '#ff3b30' : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(cx, 208, 40, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    if (on) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(cx - 13, 194, 11, 0, Math.PI * 2); ctx.fill();
    }
  }
  const label = go ? 'GO!' : String(Math.max(1, Math.ceil(t - 0.8)));
  bigText(ctx, label, VIEW_W / 2, 356, go ? 120 : 104, go ? '#2bff9e' : '#ffe135', 'center');
  bigText(ctx, 'AURORA DRIFT GP · 3 LAPS · 8 RACERS', VIEW_W / 2, 442, 26, '#ffffff', 'center', 800);
}

export function drawTitleScreen(ctx, state) {
  // Dim the live scene behind the title.
  ctx.fillStyle = 'rgba(4,8,30,0.38)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, 'AURORA DRIFT GP', VIEW_W / 2, 118, 96, '#ffffff', 'center');
  bigText(ctx, 'NEON FJORD KART CUP', VIEW_W / 2, 182, 40, '#2bff9e', 'center');
  bigText(ctx, '8 racers · 3 laps · items, drifts and boost pads under the northern lights',
    VIEW_W / 2, 228, 24, '#e6efff', 'center', 700);

  // Hero karts row.
  const heroes = [state.racers[1], state.racers[0], state.racers[4]];
  heroes.forEach((r, i) => {
    drawKartSprite(ctx, VIEW_W / 2 + (i - 1) * 300, 470, i === 1 ? 290 : 225, r, { steer: (i - 1) * 0.5 });
  });

  // Difficulty choice.
  state.difficulties.forEach((d, i) => {
    const x = VIEW_W / 2 + (i - 0.5) * 430 - 200;
    const selected = state.difficultyIndex === i;
    panel(ctx, x, 512, 400, 86, 18, selected ? 'rgba(255,225,53,0.92)' : 'rgba(7,12,36,0.78)');
    bigText(ctx, (i + 1) + '  ' + d.name, x + 200, 542, 32, selected ? '#16203c' : '#ffffff', 'center');
    bigText(ctx, d.blurb, x + 200, 576, 19, selected ? '#3a4266' : '#c9d6ff', 'center', 700);
  });

  panel(ctx, VIEW_W / 2 - 470, 620, 940, 128, 18);
  bigText(ctx, 'W / ↑ accelerate    S / ↓ brake + reverse    A D / ← → steer', VIEW_W / 2, 652, 25, '#ffffff', 'center', 800);
  bigText(ctx, 'SHIFT / SPACE drift (release for mini-turbo)    E / CLICK use item', VIEW_W / 2, 690, 25, '#7ee8fa', 'center', 800);
  const pulse = 0.72 + Math.sin(state.skyTime * 4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  bigText(ctx, 'PRESS ENTER OR CLICK TO RACE', VIEW_W / 2, 728, 30, '#ffe135', 'center');
  ctx.restore();
}

export function drawResultsScreen(ctx, state) {
  ctx.fillStyle = 'rgba(4,8,30,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const p = state.player;
  const won = p.place === 1;
  bigText(ctx, won ? '1st PLACE!' : ordinal(p.place) + ' PLACE', VIEW_W / 2, 92, 88, won ? '#ffe135' : '#ffffff', 'center');
  bigText(ctx, won ? 'AURORA CUP CHAMPION' : 'AURORA DRIFT GP · FINAL RESULTS', VIEW_W / 2, 152, 30, '#2bff9e', 'center');
  if (won) drawTrophy(ctx, VIEW_W / 2 - 330, 120, 92);
  if (won) drawTrophy(ctx, VIEW_W / 2 + 330, 120, 92);

  const sorted = [...state.racers].sort((a, b) => a.place - b.place);
  const x = VIEW_W / 2 - 330, y = 208, w = 660, rowH = 50;
  panel(ctx, x, y, w, rowH * 8 + 58, 20, 'rgba(7,12,36,0.88)');
  bigText(ctx, 'POS', x + 58, y + 30, 20, '#c9d6ff', 'center', 800);
  bigText(ctx, 'RACER', x + 150, y + 30, 20, '#c9d6ff', 'left', 800);
  bigText(ctx, 'TIME', x + w - 110, y + 30, 20, '#c9d6ff', 'center', 800);
  sorted.forEach((r, i) => {
    const ry = y + 52 + i * rowH;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(255,225,53,0.30)';
      ctx.fillRect(x + 10, ry + 3, w - 20, rowH - 6);
    }
    bigText(ctx, ordinal(i + 1), x + 58, ry + rowH / 2, 30, i === 0 ? '#ffe135' : '#ffffff', 'center');
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(x + 122, ry + rowH / 2, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    bigText(ctx, r.name, x + 152, ry + rowH / 2, 27, '#ffffff', 'left', 800);
    const timeText = r.finishTime != null ? formatRaceTime(r.finishTime) : '+' + ((sorted[0].finishTime || 0) + (8 - i) * 1.7).toFixed(1) + 's';
    bigText(ctx, r.finishTime != null ? timeText : formatRaceTime((sorted[0].finishTime || 90) + i * 2.3),
      x + w - 110, ry + rowH / 2, 26, '#7ee8fa', 'center', 800);
  });

  const grade = p.place === 1 ? 'S' : p.place <= 3 ? 'A' : p.place <= 5 ? 'B' : 'C';
  bigText(ctx, 'GRADE ' + grade + '   ·   BEST LAP ' + formatRaceTime(p.bestLapTime), VIEW_W / 2, y + rowH * 8 + 96, 30, '#ffe135', 'center');
  const pulse = 0.72 + Math.sin(state.skyTime * 4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  bigText(ctx, 'PRESS R OR CLICK TO RACE AGAIN', VIEW_W / 2, y + rowH * 8 + 142, 28, '#ffffff', 'center');
  ctx.restore();
}

function drawTrophy(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffd21f';
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, -s * 0.42);
  ctx.lineTo(s * 0.34, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.34, s * 0.08, 0, s * 0.16);
  ctx.quadraticCurveTo(-s * 0.34, s * 0.08, -s * 0.34, -s * 0.42);
  ctx.fill();
  ctx.strokeStyle = '#ffd21f';
  ctx.lineWidth = s * 0.09;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * s * 0.40, -s * 0.24, s * 0.17, side > 0 ? -1.2 : Math.PI - 1.9, side > 0 ? 1.9 : Math.PI + 1.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c79a00';
  ctx.fillRect(-s * 0.07, s * 0.14, s * 0.14, s * 0.24);
  ctx.fillRect(-s * 0.26, s * 0.38, s * 0.52, s * 0.11);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 ' + s * 0.4 + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('1', 0, -s * 0.16);
  ctx.restore();
}

export function drawPauseOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(4,8,30,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, 'PAUSED', VIEW_W / 2, 300, 84, '#ffffff', 'center');
  bigText(ctx, 'P / ESC resume · R restart race · M mute ' + (state.muted ? '(muted)' : ''), VIEW_W / 2, 380, 28, '#c9d6ff', 'center', 700);
  bigText(ctx, 'W accelerate · S brake · A/D steer · SHIFT drift · E item', VIEW_W / 2, 432, 25, '#7ee8fa', 'center', 700);
}

export function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
}

export function drawRaceHud(ctx, state) {
  drawLapCounter(ctx, state);
  drawRaceClock(ctx, state);
  drawPositionTower(ctx, state);
  drawItemSlot(ctx, state);
  drawMinimap(ctx, state);
  drawSpeedometer(ctx, state);
  drawBanner(ctx, state);
  if (state.muted) bigText(ctx, 'MUTED (M)', VIEW_W - 42, 150, 18, '#ffb3b3', 'right', 800);
}

// EMBERGARDEN renderer: every pixel is drawn with canvas vector shapes —
// no images, no fonts from the network. One screen: header with the season
// calendar, seed pouch on the left, beds as the hero in the middle, harvest
// basket on the right.
import { CROPS, CROP_ORDER, SEASON_DAYS, SEASON_NAME, MOISTURE_MAX } from './config.js';
import { bedRect, bedAt, isMature, cropStage, sellPrice, gradeFor, seedCardRect, toolButtonRect, LEFT_PANEL_W, RIGHT_PANEL_X, HEADER_H } from './world.js';

const C = {
  bg: '#e9f1dc', panel: '#f7f3e8', panelEdge: '#d8cdb4',
  header: '#c96f4a', headerDark: '#a85438', ink: '#2e3b2a',
  softInk: '#5c6b52', soilDry: '#8a6a4f', soilWet: '#6b4a33',
  soilEdge: '#5d3f2a', gold: '#e8a91c', cream: '#fff8e7',
  blue: '#3d8bfd', red: '#d7263d', green: '#3f9e4d',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- crop drawings: recognisable at every stage ----
function drawCrop(ctx, cropId, stage, cx, cy, s) {
  const c = CROPS[cropId];
  const soilY = cy + 34 * s;
  if (stage === 0) {
    leaf(ctx, cx - 4 * s, soilY, 14 * s, -0.5, c.leaf);
    leaf(ctx, cx + 4 * s, soilY, 14 * s, 0.5, c.leaf);
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx, soilY); ctx.lineTo(cx, soilY - 16 * s); ctx.stroke();
    leaf(ctx, cx, soilY - 12 * s, 16 * s, -0.7, c.leaf);
    leaf(ctx, cx, soilY - 12 * s, 16 * s, 0.7, c.leaf);
    leaf(ctx, cx, soilY - 16 * s, 14 * s, 0, c.leaf);
    return;
  }
  if (stage === 2) {
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(cx, soilY); ctx.lineTo(cx, soilY - 26 * s); ctx.stroke();
    for (const a of [-0.9, -0.3, 0.4, 0.9]) leaf(ctx, cx, soilY - 22 * s, 22 * s, a, c.leaf);
    // small fruit hint
    ctx.fillStyle = c.body;
    ctx.beginPath(); ctx.arc(cx, soilY - 4 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // stage 3: mature, crop-specific
  if (cropId === 'radish') {
    ctx.fillStyle = c.body;
    ctx.beginPath(); ctx.arc(cx, soilY - 2 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b9322a';
    ctx.beginPath(); ctx.arc(cx - 6 * s, soilY - 8 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    for (const a of [-0.8, -0.2, 0.5]) leaf(ctx, cx, soilY - 18 * s, 26 * s, a, c.leaf);
  } else if (cropId === 'carrot') {
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.moveTo(cx - 12 * s, soilY - 20 * s);
    ctx.lineTo(cx + 12 * s, soilY - 20 * s);
    ctx.lineTo(cx, soilY + 12 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d97a1a'; ctx.lineWidth = 2 * s;
    for (const yy of [-12, -4]) {
      ctx.beginPath(); ctx.moveTo(cx - 8 * s, soilY + yy * s); ctx.lineTo(cx + 8 * s, soilY + yy * s); ctx.stroke();
    }
    for (const a of [-1.0, -0.4, 0.2, 0.8]) leaf(ctx, cx, soilY - 20 * s, 24 * s, a, c.leaf);
  } else if (cropId === 'pumpkin') {
    ctx.fillStyle = c.body;
    ctx.beginPath(); ctx.ellipse(cx, soilY - 6 * s, 30 * s, 24 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d98a12'; ctx.lineWidth = 2 * s;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, soilY - 6 * s, 8 * s, 24 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx + 10 * s, soilY - 28 * s); ctx.quadraticCurveTo(cx + 26 * s, soilY - 40 * s, cx + 18 * s, soilY - 48 * s); ctx.stroke();
    leaf(ctx, cx - 8 * s, soilY - 28 * s, 20 * s, -0.6, c.leaf);
  } else { // emberberry
    ctx.fillStyle = '#2e6b34';
    ctx.beginPath(); ctx.arc(cx - 14 * s, soilY - 10 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 14 * s, soilY - 10 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, soilY - 22 * s, 18 * s, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.shadowColor = '#ff5a3c'; ctx.shadowBlur = 12 * s;
    ctx.fillStyle = c.body;
    for (const [dx, dy] of [[-12, -16], [8, -24], [0, -8], [16, -12], [-4, -28]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, soilY + dy * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawWeed(ctx, cx, cy, s) {
  ctx.strokeStyle = '#4a7c3a'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
  for (const [dx, h, a] of [[-14, 26, -0.4], [-5, 34, -0.1], [5, 30, 0.15], [14, 24, 0.45]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * s, cy);
    ctx.quadraticCurveTo(cx + (dx + a * 30) * s, cy - h * 0.6 * s, cx + (dx + a * 44) * s, cy - h * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#7fb069';
  ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('WEED', cx, cy - 42 * s);
}

function drawWithered(ctx, cx, cy, s) {
  ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
  for (const [dx, h] of [[-10, 22], [0, 28], [10, 20]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * s, cy);
    ctx.lineTo(cx + (dx + 6) * s, cy - h * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a7a5a';
  ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('WITHERED', cx, cy - 36 * s);
}

function drawCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // body
  ctx.fillStyle = '#4a90d9';
  rr(ctx, -22 * s, -14 * s, 40 * s, 28 * s, 8 * s);
  ctx.fill();
  ctx.strokeStyle = '#2f6db3'; ctx.lineWidth = 2 * s; ctx.stroke();
  // spout
  ctx.strokeStyle = '#2f6db3'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16 * s, -4 * s); ctx.lineTo(34 * s, 6 * s); ctx.stroke();
  // rose head
  ctx.fillStyle = '#7fb3e8';
  ctx.beginPath(); ctx.arc(36 * s, 8 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
  // handle
  ctx.strokeStyle = '#2f6db3'; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.arc(-24 * s, 0, 12 * s, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  // water level window
  ctx.fillStyle = '#bfe0ff';
  rr(ctx, -14 * s, -6 * s, 20 * s, 12 * s, 4 * s); ctx.fill();
  ctx.restore();
}

function droplet(ctx, x, y, r) {
  ctx.fillStyle = C.blue;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r, y + r * 0.4, x, y + r);
  ctx.quadraticCurveTo(x - r, y + r * 0.4, x, y - r);
  ctx.fill();
}

function drawBed(ctx, state, i) {
  const bed = state.beds[i];
  const r = bedRect(i);
  const wet = bed.moisture > 0;
  // soil
  ctx.fillStyle = wet ? C.soilWet : C.soilDry;
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  ctx.strokeStyle = C.soilEdge; ctx.lineWidth = 2; ctx.stroke();
  // furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 3;
  for (const fy of [r.y + 60, r.y + 110, r.y + 160]) {
    ctx.beginPath(); ctx.moveTo(r.x + 12, fy); ctx.lineTo(r.x + r.w - 12, fy); ctx.stroke();
  }
  const cx = r.x + r.w / 2, soilY = r.y + 118;
  if (bed.weed) drawWeed(ctx, cx, soilY, 1);
  else if (bed.withered) drawWithered(ctx, cx, soilY, 1);
  else if (bed.crop) {
    drawCrop(ctx, bed.crop, cropStage(bed), cx, soilY - 40, 1);
    if (isMature(bed)) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ RIPE — HARVEST ★', cx, r.y + 26);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = 'italic 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', cx, soilY);
  }
  // growth pips: filled dots = days grown; the day counter sits one row up
  // so it never collides with the moisture drops at the bottom-right.
  if (bed.crop) {
    const c = CROPS[bed.crop];
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${bed.growth}/${c.days}d`, r.x + 18, r.y + r.h - 36);
    for (let k = 0; k < c.days; k++) {
      ctx.fillStyle = k < bed.growth ? '#ffd94d' : 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(r.x + 18 + k * 16, r.y + r.h - 16, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // moisture drops under the bed
  for (let k = 0; k < MOISTURE_MAX; k++) {
    const dx = r.x + r.w - 24 - k * 20, dy = r.y + r.h - 16;
    if (k < bed.moisture) droplet(ctx, dx, dy, 7);
    else {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(dx, dy, 6, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // hover highlight
  if (state.mouse && bedAt(state.mouse.x, state.mouse.y) === i && state.phase === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
    rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 12); ctx.stroke();
  }
}

function drawHeader(ctx, state) {
  ctx.fillStyle = C.header;
  ctx.fillRect(0, 0, 1280, HEADER_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🌻 EMBERGARDEN', 16, 42);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffe9d6';
  ctx.fillText(`${SEASON_NAME} season · 10 days`, 16, 58);
  // calendar strip: 10 day cells
  const cw = 46, ch = 40, cx0 = 400, cy0 = 12;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = cx0 + (d - 1) * (cw + 4);
    const isNow = d === state.day;
    const isPast = d < state.day;
    const isBonus = d === 9 || d === 10;
    ctx.fillStyle = isNow ? '#ffd94d' : isPast ? '#8a5a44' : '#f7f3e8';
    rr(ctx, x, cy0, cw, ch, 8); ctx.fill();
    ctx.fillStyle = isNow ? '#5d3f2a' : isPast ? '#d8cdb4' : '#5d3f2a';
    ctx.font = `bold ${isNow ? 18 : 15}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cw / 2, cy0 + 25);
    if (isBonus) {
      ctx.fillStyle = '#d7263d';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('★2x', x + cw / 2, cy0 + 38);
    }
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${state.coins} coins`, 1264, 30);
  ctx.fillText(`★ ${state.earned} score`, 1264, 54);
  ctx.textAlign = 'left';
}

function drawSeedCard(ctx, state, k) {
  const id = CROP_ORDER[k];
  const c = CROPS[id];
  const r = seedCardRect(k);
  const selected = state.tool === `seed:${id}`;
  const locked = !!(c.plantUntilDay && state.day > c.plantUntilDay);
  ctx.fillStyle = selected ? '#fff3c4' : C.panel;
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.strokeStyle = selected ? C.gold : C.panelEdge; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
  // mini crop icon
  drawCrop(ctx, id, 3, r.x + 34, r.y + 58, 0.55);
  ctx.fillStyle = C.ink; ctx.textAlign = 'left';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(c.name, r.x + 62, r.y + 24);
  ctx.font = '12px sans-serif'; ctx.fillStyle = C.softInk;
  ctx.fillText(`${c.days} days · sells ${c.sell}c`, r.x + 62, r.y + 42);
  ctx.fillText(c.blurb, r.x + 62, r.y + 58);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = locked ? C.red : C.ink;
  ctx.fillText(locked ? 'too late' : `seeds ×${state.seeds[id]}  [${c.key}]`, r.x + 62, r.y + 76);
  // buy button: small, top-right corner, clear of the name line
  ctx.fillStyle = state.coins >= c.cost ? '#3f9e4d' : '#b9b09a';
  rr(ctx, r.x + r.w - 30, r.y + 6, 22, 24, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('+', r.x + r.w - 19, r.y + 24);
  ctx.font = '10px sans-serif';
  ctx.fillText(`${c.cost}c`, r.x + r.w - 19, r.y + 44);
  ctx.textAlign = 'left';
}

function drawToolButton(ctx, state, k, label, icon) {
  const r = toolButtonRect(k);
  const tools = ['water', 'harvest', 'shovel'];
  const selected = state.tool === tools[k];
  ctx.fillStyle = selected ? '#dbeafe' : C.panel;
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.strokeStyle = selected ? C.blue : C.panelEdge; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
  ctx.fillStyle = C.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${icon} ${label}`, r.x + 12, r.y + 26);
  if (selected) {
    ctx.fillStyle = C.blue; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('IN HAND', r.x + r.w - 10, r.y + 26);
    ctx.textAlign = 'left';
  }
}

function drawLeftPanel(ctx, state) {
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, HEADER_H, LEFT_PANEL_W, 800 - HEADER_H);
  ctx.fillStyle = C.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('SEED POUCH', 12, 96);
  ctx.font = '12px sans-serif'; ctx.fillStyle = C.softInk;
  ctx.fillText('click a card to plant · + buys a seed', 12, 114);
  for (let k = 0; k < CROP_ORDER.length; k++) drawSeedCard(ctx, state, k);
  ctx.fillStyle = C.ink; ctx.font = 'bold 15px sans-serif';
  ctx.fillText('TOOLS', 12, 524);
  drawToolButton(ctx, state, 0, 'Watering can', '💧');
  drawToolButton(ctx, state, 1, 'Harvest', '🧺');
  drawToolButton(ctx, state, 2, 'Shovel', '🪏');
  ctx.font = '12px sans-serif'; ctx.fillStyle = C.softInk;
  ctx.fillText('keys: 1-4 seeds · W water', 12, 690);
  ctx.fillText('H harvest · X shovel', 12, 708);
  ctx.fillText('Space: end day · R: restart', 12, 726);
}

function drawRightPanel(ctx, state) {
  ctx.fillStyle = C.panel;
  ctx.fillRect(RIGHT_PANEL_X, HEADER_H, 1280 - RIGHT_PANEL_X, 800 - HEADER_H);
  ctx.fillStyle = C.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('HARVEST BASKET', RIGHT_PANEL_X + 16, 96);
  let y = 126;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    ctx.fillStyle = C.ink; ctx.font = '14px sans-serif';
    ctx.fillText(`${c.name}`, RIGHT_PANEL_X + 16, y);
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.basket[id]}`, 1264, y);
    ctx.textAlign = 'left';
    y += 26;
  }
  ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(RIGHT_PANEL_X + 16, y + 4); ctx.lineTo(1264, y + 4); ctx.stroke();
  y += 34;
  ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = C.ink;
  ctx.fillText('SEASON BONUS', RIGHT_PANEL_X + 16, y);
  y += 24;
  ctx.font = '13px sans-serif'; ctx.fillStyle = C.softInk;
  ctx.fillText('Emberberry harvested on', RIGHT_PANEL_X + 16, y); y += 20;
  ctx.fillText('days 9-10 pays DOUBLE', RIGHT_PANEL_X + 16, y); y += 20;
  ctx.fillText('(80c instead of 40c).', RIGHT_PANEL_X + 16, y); y += 20;
  ctx.fillText('Plant it by day 3!', RIGHT_PANEL_X + 16, y);
  // End Day button
  ctx.fillStyle = '#3f9e4d';
  rr(ctx, RIGHT_PANEL_X + 16, 700, 176, 56, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('☀ End Day', RIGHT_PANEL_X + 104, 736);
  ctx.textAlign = 'left';
  ctx.font = '12px sans-serif'; ctx.fillStyle = C.softInk;
  ctx.fillText(`Day ${state.day} of ${SEASON_DAYS}`, RIGHT_PANEL_X + 16, 780);
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
    droplet(ctx, p.x, p.y, 5);
  }
  ctx.globalAlpha = 1;
}

function drawCanInHand(ctx, state) {
  if (state.tool !== 'water' || state.phase !== 'play') return;
  const m = state.mouse;
  drawCan(ctx, m.x + 10, m.y - 6, 1, -0.35);
  // droplets while the mouse is down
  if (state.particles.length === 0) {
    // a gentle hint of water at the spout
    droplet(ctx, m.x + 46, m.y + 8, 4);
  }
}

function drawToast(ctx, state) {
  if (!state.toast) return;
  ctx.font = 'bold 16px sans-serif';
  const w = ctx.measureText(state.toast).width + 28;
  ctx.fillStyle = 'rgba(46,59,42,0.92)';
  rr(ctx, (1280 - w) / 2, 756, w, 32, 16); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(state.toast, 640, 777);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(46,59,42,0.88)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#fff8e7';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('🌻 EMBERGARDEN', 640, 190);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('One rooftop. Twelve beds. Ten days of spring.', 640, 235);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  const lines = [
    'Plant seeds from your pouch, water them so the soil stays moist,',
    'and harvest when the crop is ripe. Water carries between days —',
    'dry soil stalls growth, and two dry days withers a crop.',
    'Fast radish pays now. Slow pumpkin pays big. Emberberry, planted',
    'by day 3 and picked on days 9-10, pays DOUBLE.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 300 + i * 28));
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Click anywhere to start  ·  1-4 seeds · W water · H harvest · Space end day', 640, 520);
  ctx.textAlign = 'left';
}

function drawDayEnd(ctx, state) {
  const s = state.daySummary;
  ctx.fillStyle = 'rgba(46,59,42,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = C.panel;
  rr(ctx, 390, 240, 500, 300, 18); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = C.ink; ctx.textAlign = 'center';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Day ${s.day} ends — night falls`, 640, 300);
  ctx.font = '20px sans-serif';
  ctx.fillText(`🌱 ${s.grew} crop${s.grew === 1 ? '' : 's'} grew a stage`, 640, 350);
  ctx.fillText(`💧 ${s.dried} bed${s.dried === 1 ? '' : 's'} went dry — water them!`, 640, 384);
  if (s.sprouted) ctx.fillText(`🌿 ${s.sprouted} weed${s.sprouted === 1 ? '' : 's'} sprouted on empty beds`, 640, 418);
  if (s.withered) ctx.fillText(`🥀 ${s.withered} crop${s.withered === 1 ? '' : 's'} withered`, 640, 452);
  ctx.fillStyle = C.gold; ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Click to start the next day', 640, 500);
  ctx.textAlign = 'left';
}

function drawSeasonEnd(ctx, state) {
  const g = gradeFor(state.earned);
  ctx.fillStyle = 'rgba(46,59,42,0.85)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = C.panel;
  rr(ctx, 340, 150, 600, 500, 18); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = C.ink; ctx.textAlign = 'center';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('🌻 Season complete!', 640, 210);
  ctx.font = 'bold 56px sans-serif'; ctx.fillStyle = C.gold;
  ctx.fillText(`★ ${state.earned} coins`, 640, 280);
  ctx.font = 'bold 28px sans-serif'; ctx.fillStyle = C.ink;
  ctx.fillText(`Grade ${g.label} — ${g.title}`, 640, 330);
  ctx.font = '18px sans-serif'; ctx.fillStyle = C.softInk;
  ctx.fillText(`Planted ${state.stats.planted} · Watered ${state.stats.watered} · Harvested ${state.stats.harvested}`, 640, 375);
  let y = 420;
  for (const id of CROP_ORDER) {
    ctx.fillText(`${CROPS[id].name}: ${state.basket[id]} harvested`, 640, y);
    y += 28;
  }
  ctx.fillStyle = '#3f9e4d';
  rr(ctx, 490, 620, 300, 52, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText('↻ Play again (R)', 640, 653);
  ctx.textAlign = 'left';
}

export function render(ctx, state) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, 1280, 800);
  // garden backdrop
  ctx.fillStyle = '#dce8c8';
  rr(ctx, 208, 64, 864, 736, 0); ctx.fill();
  drawHeader(ctx, state);
  drawLeftPanel(ctx, state);
  drawRightPanel(ctx, state);
  for (let i = 0; i < state.beds.length; i++) drawBed(ctx, state, i);
  // footer hint
  ctx.fillStyle = C.softInk; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Tip: moist soil grows crops overnight. A ripe crop sparkles — harvest it before the day ends.', 224, 792);
  drawParticles(ctx, state);
  drawCanInHand(ctx, state);
  drawToast(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'dayend') drawDayEnd(ctx, state);
  else if (state.phase === 'seasonend') drawSeasonEnd(ctx, state);
}

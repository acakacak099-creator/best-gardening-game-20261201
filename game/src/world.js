// EMBERGARDEN state + rules. One season, ten days, twelve beds.
// A crop grows one stage per day-end only while its soil is moist; dry soil
// stalls growth, and two dry days in a row withers it. Water carries between
// days, so the real choice is what to plant now versus what the season pays
// for later — fast radish now, or slow pumpkin, or emberberry for the
// double-pay days 9-10.
import { CROPS, CROP_ORDER, SEASON_DAYS, START_COINS, MOISTURE_MAX, WATER_GAIN, WITHER_AFTER_DRY_DAYS, WEED_CHANCE_PER_EMPTY_BED, GRADES, BEDS_COLS, BEDS_ROWS } from './config.js';
import { mulberry32 } from './random.js';

// ---- layout (shared with render.js and input hit-testing) ----
export const BED_X0 = 224, BED_Y0 = 88, BED_W = 196, BED_H = 200, BED_GAP_X = 16, BED_GAP_Y = 16;
export const LEFT_PANEL_W = 208, RIGHT_PANEL_X = 1072;
export const HEADER_H = 64;

export function bedRect(i) {
  const col = i % BEDS_COLS, row = Math.floor(i / BEDS_COLS);
  return {
    x: BED_X0 + col * (BED_W + BED_GAP_X),
    y: BED_Y0 + row * (BED_H + BED_GAP_Y),
    w: BED_W, h: BED_H,
  };
}
export function bedAt(x, y) {
  for (let i = 0; i < BEDS_COLS * BEDS_ROWS; i++) {
    const r = bedRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

export function emptyBed() {
  return { crop: null, growth: 0, moisture: 0, weed: false, withered: false, dryDays: 0 };
}

export function newGame(seed) {
  const rng = mulberry32(seed);
  const seeds = {};
  for (const id of CROP_ORDER) seeds[id] = CROPS[id].seedCount;
  const basket = {};
  for (const id of CROP_ORDER) basket[id] = 0;
  return {
    seed, rng,
    phase: 'title', // title | play | dayend | seasonend
    day: 1,
    coins: START_COINS,
    earned: 0, // total coins earned = score
    seeds, basket,
    tool: 'water',
    beds: Array.from({ length: BEDS_COLS * BEDS_ROWS }, () => emptyBed()),
    particles: [], // water droplets {x,y,vy,life}
    toast: null, toastUntil: 0,
    frame: 0,
    stats: { planted: 0, watered: 0, harvested: 0, cleared: 0 },
    daySummary: null,
    mouse: { x: 640, y: 400 },
  };
}

export function isMature(bed) {
  return bed.crop !== null && bed.growth >= CROPS[bed.crop].days;
}
export function cropStage(bed) {
  if (bed.crop === null) return -1;
  const c = CROPS[bed.crop];
  const f = bed.growth / c.days;
  if (f <= 0) return 0;
  if (f < 0.5) return 1;
  if (f < 1) return 2;
  return 3;
}
export function canPlantCrop(state, cropId) {
  const c = CROPS[cropId];
  if (c.plantUntilDay && state.day > c.plantUntilDay) return false;
  return true;
}
export function sellPrice(state, cropId) {
  const c = CROPS[cropId];
  if (c.bonusDays && c.bonusDays.includes(state.day)) return c.sell * 2;
  return c.sell;
}
export function gradeFor(earned) {
  for (const g of GRADES) if (earned >= g.min) return g;
  return GRADES[GRADES.length - 1];
}

function toast(state, text) {
  state.toast = text;
  state.toastUntil = state.frame + 150; // ~2.5s at 60fps
}

function spawnDroplets(state, rect) {
  for (let k = 0; k < 14; k++) {
    state.particles.push({
      x: rect.x + 20 + state.rng() * (rect.w - 40),
      y: rect.y + 30 + state.rng() * 30,
      vy: 2 + state.rng() * 2,
      life: 40 + Math.floor(state.rng() * 20),
    });
  }
}

export function plantBed(state, i, cropId) {
  const bed = state.beds[i];
  const c = CROPS[cropId];
  if (bed.crop !== null) return 'taken';
  if (bed.weed) return 'weed';
  if (bed.withered) return 'withered';
  if (!canPlantCrop(state, cropId)) return 'too-late';
  if (state.seeds[cropId] <= 0) return 'no-seed';
  state.seeds[cropId]--;
  bed.crop = cropId;
  bed.growth = 0;
  bed.dryDays = 0;
  state.stats.planted++;
  return 'ok';
}

export function waterBed(state, i) {
  const bed = state.beds[i];
  if (bed.crop === null && !bed.weed && !bed.withered) return 'empty';
  bed.moisture = Math.min(MOISTURE_MAX, bed.moisture + WATER_GAIN);
  bed.dryDays = 0;
  state.stats.watered++;
  spawnDroplets(state, bedRect(i));
  return 'ok';
}

export function harvestBed(state, i) {
  const bed = state.beds[i];
  if (bed.crop === null) return 'empty';
  if (!isMature(bed)) return 'not-ready';
  const price = sellPrice(state, bed.crop);
  state.basket[bed.crop]++;
  state.coins += price;
  state.earned += price;
  state.stats.harvested++;
  state.beds[i] = emptyBed();
  state.beds[i].moisture = 0;
  return 'ok';
}

export function clearBed(state, i) {
  const bed = state.beds[i];
  if (bed.weed) {
    state.beds[i] = emptyBed();
    state.stats.cleared++;
    return 'ok';
  }
  if (bed.withered) {
    state.beds[i] = emptyBed();
    state.stats.cleared++;
    return 'ok';
  }
  return 'nothing';
}

// ---- day end: the growth tick. Moisture dries, crops grow on moist soil,
// dry beds stall and can wither, empty beds may sprout weeds. ----
export function endDay(state) {
  let grew = 0, dried = 0, sprouted = 0, withered = 0;
  for (const bed of state.beds) {
    if (bed.crop !== null) {
      if (bed.moisture > 0) {
        bed.growth = Math.min(CROPS[bed.crop].days, bed.growth + 1);
        bed.dryDays = 0;
        grew++;
      } else {
        bed.dryDays++;
        dried++;
        if (bed.dryDays >= WITHER_AFTER_DRY_DAYS) {
          bed.withered = true;
          bed.crop = null;
          withered++;
        }
      }
    }
    bed.moisture = Math.max(0, bed.moisture - 1);
    if (bed.crop === null && !bed.weed && !bed.withered && state.rng() < WEED_CHANCE_PER_EMPTY_BED) {
      bed.weed = true;
      sprouted++;
    }
  }
  state.daySummary = { grew, dried, sprouted, withered, day: state.day };
  if (state.day >= SEASON_DAYS) {
    state.phase = 'seasonend';
  } else {
    state.day++;
    state.phase = 'dayend';
  }
  return state.daySummary;
}

// ---- input routing: clicks and keys, by phase ----
export function applyClick(state, x, y, audio) {
  state.mouse = { x, y };
  if (state.phase === 'title') {
    state.phase = 'play';
    audio.dayEnd();
    return;
  }
  if (state.phase === 'seasonend') {
    // Clicking the restart button area restarts; anywhere else does nothing.
    if (x >= 490 && x <= 790 && y >= 620 && y <= 672) {
      const seed = state.seed;
      const fresh = newGame(seed);
      Object.assign(state, fresh, { phase: 'play' });
      audio.dayEnd();
    }
    return;
  }
  if (state.phase === 'dayend') {
    state.phase = 'play';
    return;
  }
  // --- play phase ---
  // Seed cards (left panel): body selects, "+" buys one more seed.
  const card = seedCardAt(x, y);
  if (card) {
    const { cropId, buy } = card;
    if (buy) {
      const c = CROPS[cropId];
      if (state.coins >= c.cost) {
        state.coins -= c.cost;
        state.seeds[cropId]++;
        audio.coin();
        toast(state, `Bought 1 ${c.name} seed (-${c.cost}c)`);
      } else {
        audio.error();
        toast(state, 'Not enough coins for that seed');
      }
      return;
    }
    if (!canPlantCrop(state, cropId)) {
      audio.error();
      toast(state, `${CROPS[cropId].name} can only be planted days 1-3`);
      return;
    }
    state.tool = `seed:${cropId}`;
    audio.plant();
    return;
  }
  // Tool buttons (left panel, under the seed cards).
  const tool = toolButtonAt(x, y);
  if (tool) {
    state.tool = tool;
    audio.plant();
    return;
  }
  // End Day button (right panel bottom).
  if (x >= 1088 && x <= 1264 && y >= 700 && y <= 756) {
    const s = endDay(state);
    audio.dayEnd();
    if (state.phase === 'seasonend') audio.seasonEnd();
    toast(state, `Day ${s.day} done: ${s.grew} grew, ${s.dried} dry`);
    return;
  }
  // Beds.
  const i = bedAt(x, y);
  if (i >= 0) {
    const bed = state.beds[i];
    if (state.tool === 'water') {
      const r = waterBed(state, i);
      if (r === 'ok') audio.water();
      else { audio.error(); toast(state, 'Nothing to water here'); }
    } else if (state.tool === 'harvest') {
      const r = harvestBed(state, i);
      if (r === 'ok') { audio.harvest(); audio.coin(); }
      else if (r === 'not-ready') { audio.error(); toast(state, 'Not ripe yet — wait for the next day'); }
      else { audio.error(); toast(state, 'Nothing ripe to harvest'); }
    } else if (state.tool === 'shovel') {
      const r = clearBed(state, i);
      if (r === 'ok') audio.weed();
      else { audio.error(); toast(state, 'Nothing to clear here'); }
    } else if (state.tool.startsWith('seed:')) {
      const cropId = state.tool.slice(5);
      const r = plantBed(state, i, cropId);
      if (r === 'ok') audio.plant();
      else {
        audio.error();
        toast(state, r === 'taken' ? 'Bed already planted'
          : r === 'weed' ? 'Clear the weeds first (shovel)'
          : r === 'withered' ? 'Clear the withered plant first (shovel)'
          : r === 'no-seed' ? `Out of ${CROPS[cropId].name} seeds — buy more (+)`
          : r === 'too-late' ? `${CROPS[cropId].name} can only be planted days 1-3`
          : 'Cannot plant here');
      }
    }
    return;
  }
  void bed;
}

export function applyKey(state, key, audio) {
  if (state.phase === 'title' && (key === 'Enter' || key === ' ')) {
    state.phase = 'play';
    return;
  }
  if (state.phase === 'seasonend' && (key === 'r' || key === 'R')) {
    const fresh = newGame(state.seed);
    Object.assign(state, fresh, { phase: 'play' });
    return;
  }
  if (state.phase !== 'play') {
    if (state.phase === 'dayend' && (key === 'Enter' || key === ' ')) state.phase = 'play';
    return;
  }
  for (const id of CROP_ORDER) {
    if (key === CROPS[id].key) {
      if (!canPlantCrop(state, id)) { audio.error(); toast(state, `${CROPS[id].name} can only be planted days 1-3`); return; }
      state.tool = `seed:${id}`;
      return;
    }
  }
  if (key === 'w' || key === 'W') state.tool = 'water';
  else if (key === 'h' || key === 'H') state.tool = 'harvest';
  else if (key === 'x' || key === 'X') state.tool = 'shovel';
  else if (key === 'Enter' || key === ' ') {
    const s = endDay(state);
    audio.dayEnd();
    if (state.phase === 'seasonend') audio.seasonEnd();
    toast(state, `Day ${s.day} done: ${s.grew} grew, ${s.dried} dry`);
  } else if (key === 'r' || key === 'R') {
    const fresh = newGame(state.seed);
    Object.assign(state, fresh, { phase: 'play' });
  }
}

// Seed card geometry (left panel). Each card: body + a small "+" buy button.
export function seedCardAt(x, y) {
  const cardX = 12, cardW = 184, cardH = 86, gap = 10, y0 = 132;
  if (x < cardX || x >= cardX + cardW) return null;
  for (let k = 0; k < CROP_ORDER.length; k++) {
    const cy = y0 + k * (cardH + gap);
    if (y >= cy && y < cy + cardH) {
      const buy = x >= cardX + cardW - 30 && y >= cy + 6 && y < cy + 30;
      return { cropId: CROP_ORDER[k], buy };
    }
  }
  return null;
}
export function seedCardRect(k) {
  return { x: 12, y: 132 + k * 96, w: 184, h: 86 };
}
export function toolButtonAt(x, y) {
  const bx = 12, bw = 184, bh = 40, y0 = 536;
  const tools = ['water', 'harvest', 'shovel'];
  if (x < bx || x >= bx + bw) return null;
  for (let k = 0; k < tools.length; k++) {
    const by = y0 + k * (bh + 8);
    if (y >= by && y < by + bh) return tools[k];
  }
  return null;
}
export function toolButtonRect(k) {
  return { x: 12, y: 536 + k * 48, w: 184, h: 40 };
}

// Per-frame update: particles fall, toast expires.
export function update(state) {
  state.frame++;
  for (const p of state.particles) {
    p.y += p.vy;
    p.life--;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < 800);
  if (state.toast && state.frame > state.toastUntil) state.toast = null;
}

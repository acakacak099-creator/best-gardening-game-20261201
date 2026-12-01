// Deterministic staged states for screenshots: ?shot=title|play|water|dayend
// plus ?seed=N. Each stage sets the world explicitly (no real play), so the
// same URL always renders the same frame.
import { newGame, emptyBed } from './world.js';

function setBed(state, i, crop, growth, moisture) {
  state.beds[i] = { ...emptyBed(), crop, growth, moisture, dryDays: 0 };
}

export function stageShot(state, shot) {
  if (shot === 'title') {
    state.phase = 'title';
    return;
  }
  if (shot === 'play') {
    // Day 5, mid-season: mixed growth stages across the beds, can in hand.
    state.phase = 'play';
    state.day = 5;
    state.coins = 34;
    state.earned = 62;
    state.tool = 'water';
    setBed(state, 0, 'radish', 2, 3);      // ripe radish
    setBed(state, 1, 'carrot', 2, 2);      // half-grown carrot
    setBed(state, 2, 'pumpkin', 3, 3);     // young pumpkin
    setBed(state, 3, 'emberberry', 4, 2);  // growing emberberry
    setBed(state, 4, 'radish', 1, 1);      // sprout, drying
    setBed(state, 5, 'carrot', 4, 3);      // ripe carrot
    state.beds[6] = { ...emptyBed(), weed: true };
    setBed(state, 7, 'pumpkin', 1, 0);     // dry pumpkin sprout
    setBed(state, 8, 'carrot', 1, 2);
    setBed(state, 9, 'radish', 2, 2);
    state.seeds = { radish: 3, carrot: 2, pumpkin: 1, emberberry: 0 };
    state.basket = { radish: 4, carrot: 2, pumpkin: 0, emberberry: 0 };
    state.mouse = { x: 560, y: 330 };       // can hovers a bed, mid-water
    state.particles = [
      { x: 540, y: 260, vy: 2, life: 30 },
      { x: 580, y: 280, vy: 2, life: 25 },
      { x: 560, y: 300, vy: 2, life: 35 },
    ];
    return;
  }
  if (shot === 'water') {
    // Day 3: watering in action — droplets over a thirsty bed, can in hand.
    state.phase = 'play';
    state.day = 3;
    state.coins = 18;
    state.earned = 12;
    state.tool = 'water';
    setBed(state, 0, 'radish', 1, 1);
    setBed(state, 1, 'radish', 2, 3);
    setBed(state, 2, 'carrot', 1, 0);      // dry, about to be watered
    setBed(state, 3, 'emberberry', 1, 2);
    setBed(state, 4, 'carrot', 2, 1);
    setBed(state, 5, 'pumpkin', 0, 2);
    state.beds[6] = { ...emptyBed(), weed: true };
    setBed(state, 8, 'radish', 0, 3);
    state.seeds = { radish: 4, carrot: 3, pumpkin: 2, emberberry: 1 };
    state.basket = { radish: 1, carrot: 0, pumpkin: 0, emberberry: 0 };
    state.mouse = { x: 700, y: 320 };
    state.particles = [
      { x: 690, y: 250, vy: 2, life: 30 },
      { x: 720, y: 270, vy: 2, life: 28 },
      { x: 705, y: 290, vy: 2, life: 34 },
      { x: 735, y: 255, vy: 2, life: 22 },
    ];
    return;
  }
  if (shot === 'dayend') {
    // Day 8 ends: the night summary over a garden that visibly grew.
    state.phase = 'play';
    state.day = 8;
    state.coins = 58;
    state.earned = 118;
    state.tool = 'harvest';
    setBed(state, 0, 'pumpkin', 7, 2);     // ripe pumpkin
    setBed(state, 1, 'carrot', 4, 3);      // ripe carrot
    setBed(state, 2, 'emberberry', 5, 2);  // almost ripe, bonus days ahead
    setBed(state, 3, 'radish', 2, 3);
    setBed(state, 4, 'carrot', 3, 1);
    setBed(state, 5, 'radish', 1, 0);
    state.beds[6] = { ...emptyBed(), weed: true };
    setBed(state, 7, 'pumpkin', 4, 2);
    state.seeds = { radish: 2, carrot: 1, pumpkin: 0, emberberry: 0 };
    state.basket = { radish: 8, carrot: 5, pumpkin: 1, emberberry: 0 };
    state.mouse = { x: 320, y: 200 };
    // show the day-end overlay for this shot
    state.daySummary = { grew: 5, dried: 2, sprouted: 1, withered: 0, day: 8 };
    state.phase = 'dayend';
    return;
  }
}

export function parseShot() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot'), seed: Number(q.get('seed') || '1') || 1 };
}

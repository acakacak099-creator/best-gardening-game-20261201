// EMBERGARDEN boot + loop. Fixed 60Hz steps, seeded RNG, staged shots for
// screenshots (?shot=title|play|water|dayend&seed=N).
import { newGame, applyClick, applyKey, update } from './world.js';
import { render } from './render.js';
import { stageShot, parseShot } from './shots.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const { shot, seed } = parseShot();
const state = newGame(seed);
const input = createInput(canvas);
const audio = createAudio();

if (shot) stageShot(state, shot);

// expose for play-testing / automation hooks
window.__ember = { state, input, stageShot, newGame };

// Staged shots (?shot=) freeze the world exactly as stageShot built it, so
// the same URL always renders the same frame. Live play simulates normally.
let last = performance.now();
let acc = 0;
function frame(now) {
  if (!shot) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      update(state);
      for (const c of input.consumeClicks()) applyClick(state, c.x, c.y, audio);
      for (const k of input.consumeKeys()) applyKey(state, k, audio);
      state.mouse = { x: input.x, y: input.y };
    }
  }
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

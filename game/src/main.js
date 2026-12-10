// Stonewind Pass entry point: keyboard turns, seed from the URL, restart/new seed.
import { newRun, move, eatRation } from './world.js';
import { resolveChoice } from './encounters.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
let seed = params.get('seed') || 'STONEWIND-1';
let state = newRun(seed);
if (params.get('shot')) stageShot(params.get('shot'), state);
render(state);
window.__shotReady = true;

const MOVES = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
                arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
addEventListener('keydown', event => {
  const k = event.key.toLowerCase();
  if (k === 'r') { state = newRun(seed); render(state); return; }
  if (k === 'n') { seed = `PASS-${Math.floor(Math.random() * 90000 + 10000)}`; state = newRun(seed); render(state); return; }
  if (state.over) return;
  if (['1', '2', '3', '4'].includes(k)) resolveChoice(state, Number(k));
  else if (k === 'e') eatRation(state);
  else if (MOVES[k]) { event.preventDefault(); move(state, ...MOVES[k]); }
  else return;
  render(state);
});

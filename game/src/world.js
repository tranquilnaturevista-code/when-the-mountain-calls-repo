// The seeded pass: nine connected regions, one quest, gear-gated dangers,
// and a pass that changes once the quest is done and you turn for home.
import { makeRng, pick, randInt } from './rng.js';
import { REGION_NAMES, GEAR, GEAR_BY_REGION, GATES, FOES, QUESTS } from './data.js';

export const W = 30, H = 16;
const key = (x, y) => `${x},${y}`;

export function newRun(seed) {
  const rng = makeRng(seed);
  const questKind = pick(rng, Object.keys(QUESTS));
  const targetRegion = randInt(rng, 8, 9);
  const quest = QUESTS[questKind];
  const state = {
    seed, rng, questKind, quest, targetRegion,
    region: 1, x: 2, y: 8, hp: 12, maxHp: 12, stones: 3, rations: 2,
    gear: [], turn: 0, opening: 0, encounter: null, changed: false,
    objectiveDone: false, over: null, cause: '', visited: new Set([1]),
    regions: new Map(), log: [], stats: { bested: 0, fed: 0, feints: 0, thrown: 0 },
    clue: `TRUE CLUE: ${quest.target} waits in Region ${targetRegion} (${REGION_NAMES[targetRegion - 1]}), ` +
          `past flood, dark and ice. Gear opens each danger; then come home west.`,
  };
  log(state, `Seed ${seed}: ${quest.verb}. Cross 9 regions, then return home.`);
  log(state, state.clue);
  return state;
}
export function log(state, line) { state.log.push(line); if (state.log.length > 30) state.log.shift(); }

// Build (or rebuild, after the pass changes) one region's grid, foes and items.
export function regionData(state, n) {
  const cacheKey = `${n}:${state.changed && n < state.targetRegion ? 'changed' : 'calm'}`;
  if (state.regions.has(cacheKey)) return state.regions.get(cacheKey);
  const rng = makeRng(`${state.seed}:region:${n}:${cacheKey}`);
  const grid = Array.from({ length: H }, () => Array(W).fill('.'));
  for (let x = 0; x < W; x++) { grid[0][x] = '#'; grid[H - 1][x] = '#'; }
  for (let y = 0; y < H; y++) { grid[y][0] = '#'; grid[y][W - 1] = '#'; }
  const mid = 6 + Math.floor(rng() * 5);
  // Scatter rock, pine and scree, then carve a winding trail west-to-east.
  for (let i = 0; i < 85; i++) {
    const x = randInt(rng, 1, W - 2), y = randInt(rng, 1, H - 2);
    grid[y][x] = pick(rng, ['#', '#', '+', '+', '^', '^', '.']);
  }
  let y = mid;
  for (let x = 1; x < W - 1; x++) {
    grid[y][x] = rng() < 0.18 ? '^' : '.';
    if (rng() < 0.35) y = Math.max(2, Math.min(H - 3, y + (rng() < 0.5 ? -1 : 1)));
    grid[y][x] = '.';
  }
  grid[mid][0] = '<'; grid[mid][W - 1] = n === 9 ? '#' : '>';
  if (n === 1) grid[mid][0] = 'H'; // home: win by returning here, quest done
  const gate = GATES[n];
  if (gate) for (let gy = 1; gy < H - 1; gy++) grid[gy][W - 4] = gate.tile;
  if (n === 3) for (let gy = 2; gy < H - 2; gy++) if (rng() < 0.7) grid[gy][10] = '~';
  if (n === 5) for (let i = 0; i < 40; i++) grid[randInt(rng, 1, H - 2)][randInt(rng, 12, W - 6)] = ':';
  if (n === 7) for (let i = 0; i < 26; i++) grid[randInt(rng, 1, H - 2)][randInt(rng, 8, W - 6)] = '=';
  const changed = state.changed && n < state.targetRegion;
  if (changed) {
    // The return journey: flood spreads, rockfall blocks the old trail,
    // but the fall opens a scree ledge along the north wall.
    for (let gy = 1; gy < H - 1; gy++) if (gy !== 2) grid[gy][14] = '~';
    for (let gy = 3; gy < H - 1; gy++) grid[gy][20] = '%';
    for (let x = 4; x < W - 4; x++) grid[2][x] = '^';
    grid[2][14] = '^'; grid[2][20] = '^';
  }
  const items = new Map();
  // Items only land on tiles reachable from the west exit without crossing a
  // gate, so required gear can never be sealed behind rock or its own danger.
  const reachable = new Set([key(1, mid)]); const queue = [[1, mid]];
  while (queue.length) {
    const [cx, cy] = queue.pop();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || reachable.has(key(nx, ny))) continue;
      if ('#%'.includes(grid[ny][nx]) || (gate && grid[ny][nx] === gate.tile)) continue;
      reachable.add(key(nx, ny)); queue.push([nx, ny]);
    }
  }
  const place = (glyph, kind) => {
    for (let tries = 0; tries < 80; tries++) {
      const x = randInt(rng, 3, W - 7), yy = randInt(rng, 2, H - 3);
      if ('.^+'.includes(grid[yy][x]) && reachable.has(key(x, yy)) && !items.has(key(x, yy))) { items.set(key(x, yy), { glyph, kind, x, y: yy }); return; }
    }
  };
  if (GEAR_BY_REGION[n] && !state.gear.includes(GEAR_BY_REGION[n])) place(GEAR[GEAR_BY_REGION[n]].glyph, `gear:${GEAR_BY_REGION[n]}`);
  place('p', 'stones'); place('f', 'ration'); if (n % 3 === 0) place('!', 'tonic');
  const foes = [];
  const foeCount = n === 1 ? 1 : Math.min(3, 1 + Math.floor(n / 3)) + (changed ? 1 : 0);
  for (let i = 0; i < foeCount; i++) {
    const base = FOES[Math.min(FOES.length - 1, Math.floor(rng() * Math.min(FOES.length, 2 + n / 2)))];
    foes.push({ ...base, hp: base.hp + Math.floor(n / 4), maxHp: base.hp + Math.floor(n / 4),
                x: randInt(rng, 16, W - 6), y: randInt(rng, 2, H - 3), intent: base.intent, stunned: 0, shieldUsed: false });
  }
  let objective = null;
  if (n === state.targetRegion && !state.objectiveDone) {
    objective = { x: W - 3, y: 3, glyph: state.quest.glyph };
    grid[3][W - 3] = '.'; grid[3][W - 4] = '.'; grid[4][W - 3] = '.';
  }
  const data = { n, name: REGION_NAMES[n - 1], grid, mid, items, foes, objective, changed, gate };
  state.regions.set(cacheKey, data);
  return data;
}
export const tileAt = (state, x, y) => regionData(state, state.region).grid[y]?.[x] ?? '#';
export const foeAt = (state, x, y) => regionData(state, state.region).foes.find(f => f.x === x && f.y === y);

function enterRegion(state, n, fromWest) {
  state.region = n;
  const d = regionData(state, n);
  state.x = fromWest ? 1 : W - 2; state.y = d.mid;
  state.encounter = null;
  const first = !state.visited.has(n); state.visited.add(n);
  log(state, `— Region ${n}/9: ${d.name}${d.changed ? ' (CHANGED: flood spread, rockfall %, new scree ledge ^ along the north)' : ''} —`);
  if (d.gate && !state.gear.includes(d.gate.gear)) log(state, `Ahead: ${d.gate.label}.`);
  if (first && n === state.targetRegion) log(state, `The clue was true: ${state.quest.target} is here (${state.quest.glyph}).`);
}

// One keyboard turn of movement. Returns true if the turn was spent.
export function move(state, dx, dy) {
  if (state.over) return false;
  const nx = state.x + dx, ny = state.y + dy;
  const d = regionData(state, state.region);
  const tile = tileAt(state, nx, ny);
  if (tile === '>' && state.region < 9) { state.turn++; enterRegion(state, state.region + 1, true); foeTurn(state); return true; }
  if (tile === '<' && state.region > 1) { state.turn++; enterRegion(state, state.region - 1, false); foeTurn(state); return true; }
  if (tile === 'H') {
    if (state.objectiveDone) return endRun(state, 'win', 'You came home through the changed pass.');
    log(state, 'Home is behind you — the mountain still calls. Quest first.'); return false;
  }
  const gate = d.gate;
  if (gate && tile === gate.tile && !state.gear.includes(gate.gear)) {
    log(state, `Blocked: ${gate.label}. Find the gear first — it is behind you, not ahead.`); return false;
  }
  if (tile === '#' || tile === '%') { log(state, tile === '%' ? 'Rockfall % blocks the old trail. The scree ledge ^ north is open.' : 'Solid rock.'); return false; }
  const foe = foeAt(state, nx, ny);
  if (foe) { state.encounter = foe; log(state, `${foe.name} ${foe.glyph} blocks you — ${foe.tell}. Choose 1-4.`); return false; }
  if (state.encounter) { // fleeing an encounter provokes a parting hit
    hurt(state, Math.max(1, state.encounter.dmg - 1), `fleeing the ${state.encounter.name}`);
    log(state, `You break away — the ${state.encounter.name} lands a parting hit.`);
    state.encounter = null;
    if (state.over) return true;
  }
  state.x = nx; state.y = ny; state.turn++;
  pickUp(state, d);
  if (d.objective && nx === d.objective.x && ny === d.objective.y) completeObjective(state, d);
  foeTurn(state);
  return true;
}
function pickUp(state, d) {
  const item = d.items.get(key(state.x, state.y));
  if (!item) return;
  d.items.delete(key(state.x, state.y));
  if (item.kind.startsWith('gear:')) {
    const g = item.kind.slice(5); state.gear.push(g);
    log(state, `GEAR: ${GEAR[g].name} ${item.glyph} — ${GEAR[g].use}.`);
  } else if (item.kind === 'stones') { state.stones += 3; log(state, '+3 throwing stones p.'); }
  else if (item.kind === 'ration') { state.rations += 1; log(state, '+1 ration f (bait a foe, or eat with E).'); }
  else if (item.kind === 'tonic') { state.hp = Math.min(state.maxHp, state.hp + 4); log(state, 'Tonic ! +4 HP.'); }
}
function completeObjective(state, d) {
  if (state.questKind !== 'relic' && !state.gear.includes('salt')) {
    log(state, 'It repels you — you need Warding salt (Region 7) to face it.'); return;
  }
  state.objectiveDone = true; state.changed = true; d.objective = null;
  state.regions.clear();
  log(state, `QUEST DONE: ${state.quest.done}`);
  log(state, 'Now backtrack west to H. Flood, rockfall and new foes wait on the way back.');
}
export function hurt(state, dmg, cause) {
  state.hp -= dmg;
  if (state.hp <= 0) { state.hp = 0; endRun(state, 'death', `Slain ${cause} in Region ${state.region} (${REGION_NAMES[state.region - 1]}).`); }
}
export function endRun(state, kind, cause) {
  state.over = kind; state.cause = cause; state.encounter = null;
  log(state, kind === 'win' ? '*** YOU WIN — the mountain lets you go. ***' : '*** YOU DIE — the run ends. ***');
  return true;
}
// Foes drift toward @; stepping within reach starts an encounter with a telegraphed intent.
export function foeTurn(state) {
  if (state.over || state.encounter) return;
  const d = regionData(state, state.region);
  for (const foe of d.foes) {
    const dist = Math.abs(foe.x - state.x) + Math.abs(foe.y - state.y);
    if (dist > 7 || foe.stunned > 0) { foe.stunned = Math.max(0, foe.stunned - 1); continue; }
    if (tileAt(state, foe.x, foe.y) === '~' && state.turn % 2 === 0) continue; // flood slows foes
    const stepX = Math.sign(state.x - foe.x), stepY = Math.sign(state.y - foe.y);
    const tries = Math.abs(state.x - foe.x) > Math.abs(state.y - foe.y) ? [[stepX, 0], [0, stepY]] : [[0, stepY], [stepX, 0]];
    for (const [dx, dy] of tries) {
      const nx = foe.x + dx, ny = foe.y + dy;
      if ('.^+:~=<>H'.includes(tileAt(state, nx, ny)) && !foeAt(state, nx, ny) && !(nx === state.x && ny === state.y)) { foe.x = nx; foe.y = ny; break; }
    }
    if (Math.abs(foe.x - state.x) + Math.abs(foe.y - state.y) <= 2) {
      state.encounter = foe;
      log(state, `ENCOUNTER: ${foe.name} ${foe.glyph} (HP ${foe.hp}) — it will ${foe.intent}: ${foe.tell}. Choose 1-4.`);
      break;
    }
  }
}
export function eatRation(state) {
  if (state.over || state.encounter) return;
  if (state.rations < 1) { log(state, 'No rations left.'); return; }
  state.rations--; state.hp = Math.min(state.maxHp, state.hp + 4); state.turn++;
  log(state, 'You eat a ration: +4 HP. (Or bait a foe with it instead.)');
  foeTurn(state);
}

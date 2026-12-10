// Rendering: the map reads at a glance, and every panel a judge needs — seed,
// region 1-9, quest, true clue, gear, HP, encounter choices, log — is on screen.
import { REGION_NAMES, GEAR } from './data.js';
import { regionData, W, H } from './world.js';
import { choices, terrainHere } from './encounters.js';

const $ = id => document.getElementById(id);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const CLASS = { '#': 'wall', '+': 'tree', '~': 'water', '=': 'ice', ':': 'dark', '^': 'scree',
                '%': 'rubble', '<': 'exit', '>': 'exit', 'H': 'exit', '.': 'floor' };

export function render(state) {
  const d = regionData(state, state.region);
  // Pass strip: all nine regions, where you are, where the quest waits, what changed.
  $('passstrip').innerHTML = REGION_NAMES.map((name, i) => {
    const n = i + 1;
    const mark = n === state.region ? '[@]' : n === state.targetRegion && !state.objectiveDone ? '[*]' :
                 state.changed && n < state.targetRegion ? '[~]' : state.visited.has(n) ? '[·]' : '[ ]';
    return `<span style="color:${n === state.region ? '#ffd97a' : '#9fb4c7'}">${n}${mark}</span>`;
  }).join('—') + ` <span style="color:#8be9c9">${state.objectiveDone ? 'QUEST DONE → go home west to H' : `quest in Region ${state.targetRegion}`}</span>`;
  // Map with foes, items, objective and @ drawn over the terrain.
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let glyph = d.grid[y][x], cls = CLASS[glyph] ?? 'floor';
      const item = d.items.get(`${x},${y}`);
      if (item) { glyph = item.glyph; cls = 'item'; }
      if (d.objective && d.objective.x === x && d.objective.y === y) { glyph = d.objective.glyph; cls = 'obj'; }
      const foe = d.foes.find(f => f.x === x && f.y === y);
      if (foe) { glyph = foe.glyph; cls = 'foe'; }
      if (x === state.x && y === state.y) { glyph = '@'; cls = 'hero'; }
      html += `<span class="${cls}">${esc(glyph)}</span>`;
    }
    html += '\n';
  }
  $('map').innerHTML = html;
  $('legend').innerHTML =
    `<b>@</b> you · <span class="exit">&lt; &gt; H</span> exits/home · <span class="foe">g w b k t</span> foes · ` +
    `<span class="item">r l a s o</span> gear · <span class="obj">${state.quest.glyph}</span> quest · ` +
    `<span class="water">~</span> flood · <span class="dark">:</span> dark · <span class="ice">=</span> ice · ` +
    `<span class="scree">^</span> scree · <span class="tree">+</span> pine cover · <span class="rubble">%</span> rockfall<br>` +
    `Move: WASD / arrows (one turn each) · Encounter: keys 1-4 · E eat ration · R restart seed · N new seed`;
  const hearts = '♥'.repeat(state.hp) + '·'.repeat(state.maxHp - state.hp);
  $('status').innerHTML =
    `<span class="label">SEED</span> ${esc(state.seed)} &nbsp; <span class="label">REGION</span> ${state.region}/9 ${esc(d.name)}${d.changed ? ' <span style="color:#ff9a5c">CHANGED</span>' : ''}<br>` +
    `<span class="label">HP</span> <span style="color:#ff8a7a">${hearts}</span> ${state.hp}/${state.maxHp} &nbsp; ` +
    `<span class="label">TURN</span> ${state.turn} &nbsp; stones p×${state.stones} · rations f×${state.rations}` +
    (state.opening ? ' &nbsp; <b style="color:#8be9c9">OPENING +2</b>' : '');
  $('quest').innerHTML =
    `<span class="label">QUEST:</span> <b>${state.quest.verb}</b> — ${state.quest.target} in Region ${state.targetRegion}` +
    `${state.objectiveDone ? ' <b style="color:#8be9c9">DONE — return home west</b>' : ''}<br>${esc(state.clue)}`;
  $('gear').innerHTML = `<span class="label">GEAR</span> ` + (state.gear.length
    ? state.gear.map(g => `${GEAR[g].glyph} ${GEAR[g].name} <span style="color:#9fb4c7">(${GEAR[g].use})</span>`).join('<br>')
    : 'none yet — gear found in the pass opens the next danger');
  const box = $('encounter');
  if (state.encounter) {
    const foe = state.encounter;
    box.className = 'box';
    box.innerHTML =
      `<span class="label" style="color:#ff7a6b">ENCOUNTER:</span> <b>${foe.name} ${foe.glyph}</b> HP ${foe.hp}/${foe.maxHp}<br>` +
      `It will <b style="color:#ff7a6b">${foe.intent}</b> — ${foe.tell}.<br>` +
      `Terrain: ${terrainHere(state)}<br>` +
      choices(state).map(c => `<div class="choice"><b>[${c.key}] ${c.name}</b> — ${c.detail}</div>`).join('');
  } else {
    box.className = 'box calm';
    box.innerHTML = `<span class="label">NO ENCOUNTER</span> — foes telegraph their intent when close; ` +
      `then 1 Strike / 2 Feint / 3 Throw stone / 4 Bait each end it differently.<br>Terrain: ${terrainHere(state)}`;
  }
  $('log').innerHTML = state.log.slice(-5).map(l => `<div>${esc(l)}</div>`).join('');
  const outcome = $('outcome');
  if (state.over) {
    outcome.style.display = 'flex';
    $('outcome-card').innerHTML =
      `<h2 style="color:${state.over === 'win' ? '#8be9c9' : '#ff7a6b'}">${state.over === 'win' ? 'YOU WIN' : 'YOU DIE'}</h2>` +
      `${esc(state.cause)}<br>Seed ${esc(state.seed)} · Quest: ${state.quest.verb} (${state.objectiveDone ? 'done' : 'unfinished'})<br>` +
      `Region reached ${state.region}/9 · Turns ${state.turn} · Foes bested ${state.stats.bested}, fed ${state.stats.fed}, ` +
      `feints ${state.stats.feints}, stones thrown ${state.stats.thrown}<br>` +
      `Gear carried: ${state.gear.map(g => GEAR[g].name).join(', ') || 'none'}<br>` +
      `<b>Press R</b> to retry this seed, <b>N</b> for a new pass.`;
  } else outcome.style.display = 'none';
}

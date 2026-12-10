// Screenshot scenes (?shot=cover|map|changed|end): each stages a real run state
// through the game's own rules so the frame is what play really looks like.
import { regionData, log, endRun } from './world.js';
import { resolveChoice } from './encounters.js';

function teleport(state, region, x, y) {
  state.region = region; state.visited.add(region);
  const d = regionData(state, region);
  state.x = x; state.y = y;
  d.grid[y][x] = '^'; // scree: the terrain edge the cover encounter shows
  return d;
}
export function stageShot(name, state) {
  if (name === 'map') return; // fresh run, Region 1: quest, clue and the whole pass
  if (name === 'cover') {
    // Mid ordinary encounter in Region 4: gear carried, intent telegraphed,
    // a feint already landed so OPENING and the four choices all read at once.
    state.gear = ['rope', 'shield']; state.hp = 9; state.visited = new Set([1,2,3,4]); state.turn = 41; state.stones = 2;
    const d = teleport(state, 4, 14, 8);
    const foe = d.foes[0];
    Object.assign(foe, { glyph: 'g', name: 'Crag Goat', hp: 4, maxHp: 6, dmg: 2,
                         intent: 'CHARGE', tell: 'lowers its horns — a charge is coming', x: 16, y: 8 });
    d.foes = [foe];
    state.encounter = foe;
    log(state, 'ENCOUNTER: Crag Goat g (HP 6) — it will CHARGE: lowers its horns.');
    resolveChoice(state, 2); // feint: charge misses, opening gained, foe staggered
    foe.intent = 'CHARGE'; foe.tell = 'lowers its horns — a charge is coming';
    state.encounter = foe;
    d.grid[state.y][state.x] = '^';
    log(state, 'It paws the scree and will CHARGE again. Your move: 1-4.');
    return;
  }
  if (name === 'changed') {
    // The way back: quest done, Region 3 flooded and rockfallen, ledge open.
    state.gear = ['rope', 'shield', 'lantern', 'axe', 'salt'];
    state.objectiveDone = true; state.changed = true; state.regions.clear();
    state.hp = 8; state.turn = 96; state.visited = new Set([1,2,3,4,5,6,7,8,9]);
    teleport(state, 3, 8, 2);
    log(state, `QUEST DONE: ${state.quest.done}`);
    log(state, '— Region 3/9: Drowned Ford (CHANGED: flood spread, rockfall %, new scree ledge ^ north) —');
    log(state, 'The old trail is drowned and blocked. Cross on the scree ledge ^, rope in hand.');
    return;
  }
  if (name === 'end') {
    state.gear = ['rope', 'shield']; state.hp = 0; state.turn = 58; state.visited = new Set([1,2,3,4,5,6]); state.stats = { bested: 3, fed: 1, feints: 4, thrown: 2 };
    teleport(state, 6, 15, 8);
    log(state, 'Toll Troll t SWEEPS you for 3 HP. You: 0/12.');
    endRun(state, 'death', 'Slain by the Toll Troll in Region 6 (White Shoulder).');
  }
}

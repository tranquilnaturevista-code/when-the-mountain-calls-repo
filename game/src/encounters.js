// Ordinary encounters are the game: every foe telegraphs its intent, and the
// four answers end the fight differently — damage, position, resources, loot.
import { TERRAIN } from './data.js';
import { regionData, tileAt, hurt, log, foeTurn } from './world.js';

export function terrainHere(state) { return TERRAIN[tileAt(state, state.x, state.y)] ?? TERRAIN['.']; }

// The four choices, with live costs, exactly as the panel shows them.
export function choices(state) {
  const foe = state.encounter;
  const strike = 2 + (state.gear.includes('axe') ? 1 : 0) + (state.opening ? 2 : 0) +
                 (foe?.intent === 'STAGGERED' ? 2 : 0);
  return [
    { key: '1', name: 'STRIKE', detail: `${strike} dmg${state.opening ? ' (opening!)' : ''}; foe hits back ${foe?.intent === 'STAGGERED' ? 0 : foe?.dmg} if it lives` },
    { key: '2', name: 'FEINT', detail: `dodge the ${foe?.intent}; gain OPENING (+2 next strike)${foe?.intent === 'CHARGE' ? '; charger crashes for 2' : ''}` },
    { key: '3', name: 'THROW STONE', detail: `1 stone (have ${state.stones}); ${tileAt(state, state.x, state.y) === '^' ? 2 : 1} dmg + STUN: intent cancelled` },
    { key: '4', name: 'BAIT', detail: `1 ration (have ${state.rations}); foe leaves fed — safe, but no loot` },
  ];
}
function foeHitsBack(state, foe) {
  if (foe.intent === 'STAGGERED' || foe.stunned > 0) { log(state, `${foe.name} is staggered — no hit back.`); return; }
  let dmg = foe.dmg;
  if (tileAt(state, state.x, state.y) === '+') { dmg = Math.ceil(dmg / 2); log(state, 'Pine cover + halves the hit.'); }
  if (state.gear.includes('shield') && !foe.shieldUsed) { dmg = Math.ceil(dmg / 2); foe.shieldUsed = true; log(state, 'Oak buckler o halves the first hit.'); }
  hurt(state, dmg, `by the ${foe.name}'s ${foe.intent}`);
  log(state, `${foe.name} ${foe.intent}S you for ${dmg} HP. You: ${state.hp}/${state.maxHp}.`);
}
function removeFoe(state, foe, how) {
  const d = regionData(state, state.region);
  d.foes = d.foes.filter(f => f !== foe);
  state.encounter = null; state.opening = 0;
  if (how === 'bested') { state.stats.bested++; state.stones += 1; log(state, `${foe.name} bested! Loot: +1 stone. HP ${state.hp}/${state.maxHp}.`); }
  if (how === 'fed') { state.stats.fed++; log(state, `${foe.name} takes the bait and wanders off. No loot, no wound.`); }
}
// Resolve choice 1-4. Invalid choices (no stone/ration) cost no turn.
export function resolveChoice(state, n) {
  const foe = state.encounter;
  if (!foe || state.over) return false;
  if (n === 3 && state.stones < 1) { log(state, 'No stones to throw — pick another answer.'); return false; }
  if (n === 4 && state.rations < 1) { log(state, 'No ration to bait with — pick another answer.'); return false; }
  state.turn++;
  if (n === 1) {
    const dmg = 2 + (state.gear.includes('axe') ? 1 : 0) + (state.opening ? 2 : 0) + (foe.intent === 'STAGGERED' ? 2 : 0);
    foe.hp -= dmg; state.opening = 0;
    log(state, `STRIKE: ${dmg} dmg to ${foe.name} (HP ${Math.max(0, foe.hp)}/${foe.maxHp}).`);
    if (foe.hp <= 0) removeFoe(state, foe, 'bested'); else { foeHitsBack(state, foe); foe.intent = foe.intent === 'STAGGERED' ? foeIntent(foe) : foe.intent; }
  } else if (n === 2) {
    state.stats.feints++; state.opening = 1;
    log(state, `FEINT: the ${foe.intent} misses clean. You gain OPENING (+2 next strike).`);
    if (foe.intent === 'CHARGE') { foe.hp -= 2; log(state, `${foe.name} crashes into rock: 2 dmg (HP ${Math.max(0, foe.hp)}/${foe.maxHp}).`); }
    // Step sideways to a free tile so the dodge is visible on the map.
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nx = state.x + dx, ny = state.y + dy;
      if ('.^+:~='.includes(tileAt(state, nx, ny))) { state.x = nx; state.y = ny; break; }
    }
    if (foe.hp <= 0) removeFoe(state, foe, 'bested'); else foe.intent = 'STAGGERED';
  } else if (n === 3) {
    state.stones--; state.stats.thrown++;
    const dmg = tileAt(state, state.x, state.y) === '^' ? 2 : 1;
    foe.hp -= dmg; foe.stunned = 1;
    log(state, `THROW STONE: ${dmg} dmg${dmg === 2 ? ' (scree ^ edge)' : ''} and STUN — the ${foe.intent} is cancelled. Stones left: ${state.stones}.`);
    if (foe.hp <= 0) removeFoe(state, foe, 'bested'); else foe.intent = 'STAGGERED';
  } else if (n === 4) {
    state.rations--;
    log(state, `BAIT: you toss a ration${state.gear.includes('salt') ? ' dusted with warding salt' : ''}. Rations left: ${state.rations}.`);
    removeFoe(state, foe, 'fed');
  }
  if (!state.encounter && !state.over) foeTurn(state);
  return true;
}
function foeIntent(foe) {
  return { g: 'CHARGE', w: 'LUNGE', b: 'AIM', k: 'DIVE', t: 'SWEEP', B: 'MAUL' }[foe.glyph] ?? 'LUNGE';
}

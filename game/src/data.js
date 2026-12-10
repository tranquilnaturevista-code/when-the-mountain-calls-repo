// Names, gear, foes and quests for Stonewind Pass. All text and ASCII art original.
export const REGION_NAMES = [
  'Trailhead Pines', 'Goat Steps', 'Drowned Ford', 'Lantern Hollow', 'Wind Gallery',
  'White Shoulder', 'Ice Teeth', 'Shrine Shelf', 'The Howling Crown',
];
// Gear is found before the danger it opens: rope before the ford, lantern before
// the dark hollow, ice axe before the ice teeth, salt before the quest itself.
export const GEAR = {
  rope:    { glyph: 'r', name: 'Rope & pitons',  use: 'cross flood ~' },
  lantern: { glyph: 'l', name: 'Storm lantern',  use: 'light dark :' },
  axe:     { glyph: 'a', name: 'Ice axe',        use: 'climb ice =; strike +1' },
  salt:    { glyph: 's', name: 'Warding salt',   use: 'face curse/beast' },
  shield:  { glyph: 'o', name: 'Oak buckler',    use: 'halves first hit' },
};
export const GEAR_BY_REGION = { 2: 'rope', 4: 'shield', 5: 'lantern', 6: 'axe', 7: 'salt' };
// East gates: the tile column you must cross to leave a region, and its key gear.
export const GATES = {
  3: { tile: '~', gear: 'rope',    label: 'flooded ford ~ — needs Rope & pitons (Region 2)' },
  5: { tile: ':', gear: 'lantern', label: 'pitch-dark gallery : — needs Storm lantern (Region 5)' },
  7: { tile: '=', gear: 'axe',     label: 'ice wall = — needs Ice axe (Region 6)' },
};
export const FOES = [
  { glyph: 'g', name: 'Crag Goat',    hp: 4, dmg: 2, intent: 'CHARGE',  tell: 'lowers its horns — a charge is coming' },
  { glyph: 'w', name: 'Rock Wraith',  hp: 5, dmg: 2, intent: 'LUNGE',   tell: 'leans back, claws spread — it will lunge' },
  { glyph: 'b', name: 'Pass Bandit',  hp: 6, dmg: 3, intent: 'AIM',     tell: 'raises a sling — a stone is coming' },
  { glyph: 'k', name: 'Kite Harrier', hp: 3, dmg: 2, intent: 'DIVE',    tell: 'circles high — it will dive at you' },
  { glyph: 't', name: 'Toll Troll',   hp: 9, dmg: 3, intent: 'SWEEP',   tell: 'hefts its club wide — a sweep is coming' },
];
export const QUESTS = {
  relic: { verb: 'RECOVER THE RELIC', glyph: '*', target: 'the Sun Relic',
           done: 'You lift the Sun Relic. Behind you, the pass groans and shifts…' },
  curse: { verb: 'BREAK THE CURSE', glyph: '&', target: 'the Cursed Shrine',
           done: 'Salt hisses on the shrine. The curse breaks — and the pass shifts…' },
  beast: { verb: 'DRIVE OUT THE BEAST', glyph: 'B', target: 'the Crown Beast',
           done: 'The Crown Beast flees over the ridge. The pass shifts behind you…' },
};
export const TERRAIN = {
  '^': 'scree ^ — thrown stones hit +1 and stun longer',
  '~': 'flood ~ — foes wading here are slowed',
  '+': 'pine cover + — foe hits on you are halved',
  '.': 'open trail — no terrain edge',
  '=': 'ice = — feints slide you two tiles',
  ':': 'darkness : — lantern light keeps your feint true',
};

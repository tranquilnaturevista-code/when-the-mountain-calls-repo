[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tranquilnaturevista-code/when-the-mountain-calls-repo/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tranquilnaturevista-code/when-the-mountain-calls-repo/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# Stonewind Pass — When the Mountain Calls

An original ASCII roguelike: one adventurer `@` crosses a seeded mountain pass
of **nine connected regions**, one keyboard turn at a time. Each seed sets
exactly one quest — **recover the relic, break the curse, or drive out the
beast** — and a true clue on screen names the region where it waits. Gear
found in the pass opens the next danger (rope for the flood, lantern for the
dark, ice axe for the ice wall, warding salt for the quest itself). Finish
the quest and the pass **changes behind you**: flood spreads, rockfall blocks
the old trail, a scree ledge opens — and you must backtrack home through it.
Death ends the run with an outcome report; so does coming home.

**Entry for the [make.fun bounty "When the Mountain Calls: The ASCII Roguelike"](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)** ($8, winner-take-all, closes 2026-12-16 13:00 UTC).

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). No network, no install, no build step. Add
`?seed=YOURSEED` to the URL for a specific pass.

- **Move:** WASD or arrow keys — one turn each. Foes move when you do.
- **Ordinary encounters are the game.** Every foe telegraphs its intent
  (CHARGE, LUNGE, AIM, DIVE, SWEEP) and you answer with one of four choices,
  each ending the fight differently:
  1. **Strike** — damage now, but the foe hits back if it lives.
  2. **Feint** — dodge the telegraphed attack, step aside, gain OPENING
     (+2 next strike); a charging foe crashes into rock for 2.
  3. **Throw stone** — spend a stone to stun and cancel the intent
     (stronger from scree `^`).
  4. **Bait** — spend a ration; the foe leaves fed. Safe, but no loot.
  Terrain matters: pine cover `+` halves hits, flood `~` slows foes,
  scree `^` strengthens thrown stones. Gear matters too: the oak buckler
  halves the first hit, the ice axe adds strike damage, the lantern keeps
  feints true in the dark. Fleeing mid-encounter provokes a parting hit.
- **Gear gates danger:** flooded ford `~` needs rope (Region 2), the dark
  gallery `:` needs the storm lantern, the ice wall `=` needs the ice axe,
  and curse/beast quests need warding salt. The panel always shows seed,
  region 1–9, quest, true clue, gear, HP and the log.
- **The pass changes:** after the quest, regions behind you flood, rockfall
  `%` blocks the old trail and a scree ledge `^` opens along the north wall,
  with fresh foes. Reach home `H` in Region 1 to win.
- **Death** ends the run with an outcome report (seed, quest, region, turns,
  foes bested/fed, gear). **E** eats a ration (+4 HP), **R** retries the
  seed, **N** rolls a new pass.

## Structure

- `game/index.html` — page shell and styling (offline, no network requests)
- `game/src/rng.js` — seeded randomness (same seed, same pass)
- `game/src/data.js` — region names, gear, gates, foes, quests, terrain
- `game/src/world.js` — nine-region generation, movement, gates, changed pass
- `game/src/encounters.js` — telegraphed intents and the four tactical choices
- `game/src/render.js` — ASCII map plus seed/quest/clue/gear/HP/log panels
- `game/src/shots.js` — screenshot scenes staged through the real rules
- `game/src/main.js` — keyboard input and seed handling
- `main.ts` + `vendor/makefun-game.ts` — make.fun dossier hand-in (kit library, unchanged)
- `screenshots/` — four real renders; the first by name is the cover

## Credits

All ASCII art, text and code are original to this entry; no external asset
packs or libraries are used.

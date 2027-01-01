# The owner's 15 notes, checked against the game of 2026-12-31

Notes: [FEEDBACK-2026-12-28](../FEEDBACK-2026-12-28.md). Checked at 566bafb plus the two fixes below. "Seen" means a picture from the running game was looked at; "suite" means a check in the running game; the rest was read in the code or tested on the CPU.

| # | Note | State | Evidence |
|---|---|---|---|
| 1 | Looking around drags the hands off the ladder | done | `climbHands` in `src/player/hands.js` fixes the palms to the rungs. All 47 climbs of the city have rungs. Suite `ladderGrip` 47 ok; seen looking 70 degrees aside |
| 2 | Controls are not explained | done, one card added | First-time cards in `src/ui/guide.js`: binoculars and tagging, stone, grenade, mines, takedown, alarm box, bandage, dark. New: the drop from above. Seen |
| 3 | T throws stones, G grenades | done | `src/core/input.js` |
| 4 | Jump takedown, better falls and deaths | done as far as asked; one kind of takedown | Drop from an edge: suite `tactics`, [ledge-drop](ledge-drop.md). New: he is held, then falls (below). Seen |
| 5 | More health for heavies | done otherwise | A front plate takes 60 points, back and head are weak (`src/ai/targets.js`); suite `tactics` |
| 6 | Baths impossible by stealth, alarms out of reach | partly | Boxes can be shot, with noise (suite `tactics`). Zaira unseen in 19 of 24 bot runs ([suites-repair](suites-repair.md)). The sniper now looks south ([baths-watch](baths-watch.md)). Otar, Luka and the south box unseen: still no run on record |
| 7 | Winter: shot on the lift | done | Sitting still hides her, and the prompt says so; the lift's stop has its own line. Suite `winter` 58 ok, among them a whole ride unnoticed. Turning or drawing a gun still gives her away, by design |
| 8 | Seen on roofs too easily | done as the owner decided | Calm men in the street do not look up steeper than 35 degrees (suite `tactics`); far sight belongs to roof snipers (`roof-sight-test`). From farther off, below 35 degrees, a street soldier can still see a roof edge |
| 9 | No enterable, destructible houses | partly | Ten furnished houses whose doors, panes and furniture break: 5 in the Baths, 5 in Sololaki (suite `homes` 68 ok). Farther north there are open rooms (five shops, Hotel Lile, West Clinic, the cook's house) and 40 public stairwells, but no such house |
| 10 | Which assets and optimizations | a question, answered in chat 2026-12-28 | Nothing to check in the game |
| 11 | Progression not measured well | done | `node tools/review.mjs --summary` sums up the play log; run today, it works. Changes stay with the owner |
| 12 | Sololaki does not look like night | done in the campaign, open in replays | Arrival from a noon Baths is at 21:39 and dawn waits for the mission: run and seen today with `tools/test-sololaki-night.mjs`. A replay from the mission list still starts at 06:51 ([stairs-suite](stairs-suite.md)); waits for the owner |
| 13 | Bunker is not dark | partly | See below |
| 14 | Offer "Next mission" | done | `src/ui/screens.js`; `replay-screens-test` clicks it for every mission but the last, both map sizes. In the campaign the result screen returns to the city |
| 15 | Open world of all Tbilisi; the wheel hangs in the air | partly; wheel done | Baths to Mtatsminda is one city with fixed streets and changing patrols and convoys; the rest of Tbilisi is not built. The wheel's feet each stand on the ground below them, near and in the skyline. The near one was seen |

## Fixed here

- **Drop card.** The first time an edge offers "Drop takedown", a card shows: stand over him, F, hide him. Also a page in the field guide.
- **Takedown from behind.** The soldier collapsed at the key press, 0.4 s before the knife reached him; the pose made for being held was never used. Now he is pulled back with his hands at his throat until the strike, then falls as before. He counts as dead from the key press, as before, so nothing changes for guards, noise or score. Drops and shots are untouched.

## The bunker in the city is lighter than the one that was fixed

The fix of 2026-12-28 (0d5935a) was made on Vera Park's own map. Lamp Nine is now played in the city's copy of the shelter, and two parts of it do not apply there:

| | Vera Park's own map | City, as played |
|---|---|---|
| Seen in full darkness, walking / crouched | 4 m / 3 m | 14 m / 9 m |
| Two dead lamp circuits (west gallery, south return) | yes | no, those lamps burn |

Cause: `cap` in `src/ai/dark.js` uses the open hillside's ranges for the whole city (6f50a02), also underground; `src/city/shelter-geometry.js` never got the dead circuits from `src/world/shelter.js`. Measured in the city: with the power on 46 % of the floor is fully lit and 41 % black; with it off 98 % is black. It looks dark in the pictures and the torch is useful. Not changed, because both would change how well guards see. If the owner agrees it is about ten lines: ask `chapters.inside` in `cap` and `bodyCap`, and share the two circuits.

## Larger items, plans only

- **Houses farther north (9).** Two per district first (Rustaveli, Vera), on ground-floor lots of the survey frontage that no shop or stairwell uses. Files: `src/world/homes.js` (addresses), `src/city/frontage.js` (openings), a layout step in `src/city/survey-resume.js` for saves inside the new walls. Risk: collision and navigation change, so a new nav bake and a look at patrols and missions nearby.
- **More kinds of takedown (4).** One from the side and one for heavies, chosen by angle: poses in `src/player/hands.js` and `src/actors/poses.js`, choice in `src/player/combat.js`. Risk: low for play, much looking at pictures.
- **Quiet way to Otar and Luka (6).** Runs of `tools/test-baths-quiet.mjs` from several starts. If none succeeds, move one more round, which the owner has allowed.
- **More of Tbilisi (15).** District by district as in PLAN.md, each with its own bake. No short version.

## Questions for the owner

1. Bunker: may guards see as badly in the city's shelter as on its own map, with the two circuits dead?
2. Replays of The Stairs at night too? (already question 7 in [QUESTIONS](../QUESTIONS.md))

## Checked

- `node --no-warnings tools/gpu.mjs tools/test-owner-notes.mjs`: pictures and the numbers above, no game errors. Positions are staged there.
- `check.mjs --only ladderGrip,tactics,melee,carry,loot,homes,winter`: 263 ok, 0 failed.
- New CPU tests: `tools/takedown-hold-test.mjs`, one more in `tools/holster-hint-test.mjs`.
- `npm test`: 2027 passed, 0 failed, 2 skipped.

## Not proved

- Nobody has played these; all runs are bots or staged. The takedown was seen on a rifleman standing on a roof, not on a heavy, a seated man or a stair.
- The skyline wheel from the Baths was read in the code, not photographed.
- The bunker with its power off was measured, not photographed: the mission sets the switch back every step, so that part was taken out of the probe after its run.

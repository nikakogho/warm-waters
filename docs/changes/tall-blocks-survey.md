# Tall blocks, a shared lift and the ridge: survey

2026-12-31, for milestones 8 and 9. A survey only: nothing under `src` has changed and the game was not run. Numbers come from CPU scripts over the real full-scale city: collision, survey houses, army places and the player's own movement code.

**In short**

- Seven of the 37 shut blocks are worth opening. Six need only iron ladders like those already in the game: no new collision, so no navigation bake. The seventh is the 14-storey block and the only good customer for a second lift.
- Three more can already be reached by climbing across from an open roof. The other 27 can stay shut.
- One shared lift module makes sense, small, taken out of `roof-hoist.js`. The funicular, chairlift, car winch and "resistance lifts" are different things and should stay as they are.
- Ridge defences on the hillside: **not worth it**. If the owner wants the site, put it on the plateau, which is already solid ground.
- **First step: the ladder on block 12415, Rustaveli.**

## 1. What is open today

77 survey blocks have five or more storeys and are solid. 40 are open by an inside stairwell (`sadarbazo-lots.js`), which soldiers use too. One of them, 45395, also has the outside hoist. Other ways up lead to lower houses: 10 roof posts with their own ladder or outside stair, the two side-route roofs, and two houses with paired ladders beside a yard.

"Shut" means no stairs. A scripted player using `movement.js`, sent across every gap between roofs, still got onto six of the 37:

| Block | From | Way back |
| --- | --- | --- |
| 15644, then 15642 | open 19161, a 1.5 m climb | yes, unhurt |
| 53826 | open 21507, a 2.0 m drop | yes, unhurt |
| 53823 | open 21507, a 5 m jump | **none found**; only on to 64292, 16 m up |
| 37118 | open 37117, a 6 m jump, about 34 damage | **none found**, 23 m up |
| 40683 | open 40684, a 3.5 m jump, about 17 damage | **none found**; one more drop costs about 63 |

The last three are possible traps, and a quiet save up there could keep the player there. Try them by hand. 53823 and 37118 have a clear wall for a ladder down.

## 2. The 37, ranked

A place counts when at least a quarter of it is in view from one spot on the roof edge, within 130 m. Solid houses, scenery houses and the scenic second row block the view; trees and props do not. Score = weight (base, prison, fort 3; picket, depot 2; checkpoint, sniper 1) x share seen, divided by 1 + the number of open roofs that already see the place. It ranks; it is not a measure of fun. "Mission" is metres to a chapter door, if under 130.

| # | Block | Middle x, z | District | Storeys / m | Pickets | Depots | Forts | Bases | Prisons | Checkpoints, snipers | Score | Mission | Advice |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: | --- | --- |
| 1 | 12415 | -858, -895 | rustaveli | 6 / 21 | 2 | - | 1 | 1 | - | 1 | 3.8 | - | **open** |
| 2 | 29047 | -1773, -1800 | vera | 6 / 20 | - | 1 | - | - | - | 1 | 2.3 | - | **open** |
| 3 | 21943 | -1825, -1937 | vera | 5 / 18 | - | 1 | 1 | - | - | - | 2.1 | - | shut |
| 4 | 19076 | -1500, -837 | mast | 8 / 28 | 1 | 2 | - | - | - | 1 | 1.4 | mast 49 | shut |
| 5 | 32327 | -1088, -678 | mast | 14 / 54 | - | - | 1 | - | 1 | 2 | 1.3 | - | **open** |
| 6 | 9147 | -1834, -2163 | vera | 6 / 20 | 1 | 1 | - | - | 1 | 1 | 1.3 | vera 17 | shut |
| 7 | 4061 | -687, -584 | liberty | 5 / 16 | 2 | 1 | - | - | 1 | - | 1.2 | winter 65 | **open** |
| 8 | 16726 | -1231, -1264 | rustaveli | 5 / 17 | - | 1 | - | - | - | 2 | 1.2 | - | shut |
| 9 | 16731 | -1223, -1292 | rustaveli | 6 / 19 | - | 1 | - | - | - | 2 | 1.2 | - | **open** |
| 10 | 19075 | -1526, -831 | mast | 8 / 27 | 1 | 1 | - | - | - | 1 | 1.2 | mast 24 | shut |
| 11 | 23406 | -1691, -1839 | vera | 5 / 18 | 1 | - | - | - | - | 2 | 1.2 | - | **open** |
| 12 | 402 | -1010, -546 | liberty | 5 / 19 | - | 1 | - | - | - | 3 | 1.1 | - | **open** |
| 13 | 53815 | -1504, -801 | mast | 6 / 20 | 1 | 1 | - | - | - | 1 | 1.1 | mast 37 | shut |
| 14 | 53819 | -1446, -825 | mast | 6 / 21 | - | 2 | - | - | - | 2 | 0.9 | mast 97 | shut |
| 15 | 40686 | -1749, -2023 | vera | 5 / 17 | - | 1 | - | - | - | 3 | 0.9 | - | shut |
| 16 | 45168 | -1607, -861 | mast | 7 / 24 | 1 | - | - | - | - | 1 | 0.8 | mast 51 | shut |
| 17 | 45167 | -1549, -850 | mast | 7 / 24 | 1 | - | - | - | - | 1 | 0.6 | mast 32 | shut |
| 18 | 53838 | -1306, -889 | mast | 6 / 22 | - | 1 | - | - | - | 2 | 0.6 | - | shut |
| 19 | 10596 | -1780, -1943 | vera | 5 / 18 | - | - | 1 | - | - | 2 | 0.5 | - | shut |
| 20 | 35914 | -1473, -1493 | rustaveli | 5 / 16 | 1 | 1 | - | - | - | - | 0.5 | rustaveli 119 | shut |
| 21 | 53826 | -1411, -869 | mast | 5 / 18 | - | 1 | - | - | - | 1 | 0.5 | - | on foot already |
| 22 | 15644 | -1985, -2008 | vera | 6 / 21 | 1 | 1 | - | - | - | - | 0.4 | - | on foot already |
| 23 | 59420 | -1845, -2032 | vera | 5 / 17 | - | - | 1 | - | - | 1 | 0.4 | - | shut |
| 24 | 29294 | -785, -434 | liberty | 7 / 23 | - | 1 | - | - | - | 2 | 0.4 | winter 129 | shut |
| 25 | 53811 | -1342, -986 | rustaveli | 6 / 20 | - | 1 | - | - | - | - | 0.4 | - | shut |
| 26 | 37118 | -1192, -1033 | rustaveli | 7 / 23 | - | 1 | - | - | - | - | 0.4 | - | shut |
| 27 | 6158 | -1633, -1868 | vera | 5 / 17 | 1 | - | - | - | - | 1 | 0.3 | - | shut |
| 28 | 62938 | -1599, -1590 | rustaveli | 5 / 16 | - | 1 | - | - | - | 1 | 0.3 | - | shut |
| 29 | 15642 | -2006, -2025 | vera | 6 / 21 | - | 1 | - | - | - | - | 0.3 | - | on foot already |
| 30 | 32950 | -1239, -1122 | rustaveli | 6 / 20 | - | 1 | - | - | - | - | 0.3 | - | shut |
| 31 | 40683 | -1693, -2030 | vera | 6 / 20 | - | - | - | - | - | 1 | 0.2 | - | shut |
| 32 | 13255 | -1292, -820 | mast | 9 / 33 | - | - | - | - | - | 2 | 0.2 | - | shut |
| 33 | 53823 | -1397, -841 | mast | 6 / 21 | - | - | - | - | - | 1 | 0.1 | - | shut |
| 34 | 32987 | -1310, -1025 | rustaveli | 5 / 18 | - | - | - | - | - | - | 0.0 | - | shut |
| 35 | 46591 | -1371, -1045 | rustaveli | 6 / 21 | - | - | - | - | - | - | 0.0 | - | shut |
| 36 | 46598 | -1379, -1006 | rustaveli | 5 / 17 | - | - | - | - | - | - | 0.0 | - | shut |
| 37 | 6498 | -1347, -1114 | rustaveli | 5 / 20 | - | - | - | - | - | - | 0.0 | - | shut |

Metres are roof above the lowest ground at the walls.

### The seven

| Order | Block | What the player gains | Way up | Foot (x, z) | Links |
| ---: | --- | --- | --- | --- | --- |
| 1 | 12415 | Over half of the Rustaveli base, from 21 m; no open roof shows it. Also Parliament picket (new), Lower avenue picket, depot fort, both men of the Parliament checkpoint | ladder, 21.3 m | (-863.4, -826.9), 48 m from the nearest picket. The other wall, (-913.3, -921.4), is 21 m from the checkpoint | none |
| 2 | 29047 | The whole Vera mast from 45 m; no open roof shows it. Metro checkpoint | ladder, 20.4 m | (-1765.8, -1806.8) | a hard drop to 29049 |
| 3 | 23406 | Park and Metro checkpoints, Upper avenue picket | ladder, 16.5 m | (-1676.3, -1832.6) | 23410 and 23412, by a step |
| 4 | 16731 | Side street reserve (one open roof sees it), camera checkpoint, the camera sniper from 26 m | ladder, 19.4 m | (-1224.1, -1296.1) | a drop to 16732 |
| 5 | 4061 | Square and Abkhazi pickets, Square lockup, a quarter of the Liberty prison | ladder down from the open roof of 12807, 9.5 m; a second to the street, 16.4 m | roof (-704.2, -585.1); street (-645.7, -569.3) | 12807: a roof route with two ends |
| 6 | 402 | Hill road reserve from 22 m, climb checkpoint, two snipers | ladder down from the open roof of 54635, 19.4 m | roof (-1032.8, -559.1) | 54635 |
| 7 | 32327 | Fuel fort and Mast prison, over half of each; climb checkpoint | lift, 46 m | (-1110.4, -653) | none |

- Each foot has a clear column to the roof and a walkable way to the pavement in the static collision. Lamps, trees, awnings and parked traffic still need a look.
- 21943 scores third but its foot is 8 m from the barracks fort's guards, and 29047 shows the same mast. 9147 is 17 m from the Vera chapter door. 19076, 19075 and 53815 stand round the Mast chapter door and show only what two or three open roofs already show. Leave all five shut.
- 4061 is 65 m from the Winter door. It is the only one of the seven within 130 m of a chapter door.
- 32327 failed its stair trial because a returning soldier did not reach the street. The cause is not recorded. If that is cured, plain stairs are better than a lift, since soldiers can follow.

## 3. The lift

| What exists | What it is | Use it? |
| --- | --- | --- |
| `roof-hoist.js` | Outside cradle at 45395, two stops. The player is carried in `scene` mode, so he cannot fall through | **the base** |
| `funicular.js`, `summit.js` | Paired cars on a slope; compact and full-scale city | only the running-gear sound |
| `snow/lift.js` | Chairlift in the winter chapter | no |
| `base-winch.js` | Pulls a stuck car free. Carries nobody | no |
| `passage.js` ("resistance lifts") | Fast travel on the map | no |

### One module: `src/city/lift-ride.js`

`createLift(g, {id, stops, deck, park, speed, art, stairs})` returns `update, active, snapshot, restore`. Places live in a small table, `lift-sites.js`.

| Topic | Rule |
| --- | --- |
| States | `parked`, `called`, `boarding`, `moving`, `leaving`, `halted` |
| Carrying | As now: `scene` mode, feet set from the deck each frame. Only the last step hands him back, by `teleport` to a tested stop. No moving collision |
| Before a ride | On foot, on the ground, hands free, whole shaft and both walk-offs clear |
| Power cut | `grid.darkAt(pos)`: a parked lift does not answer. A moving one halts; hold E to crank down to the lower stop at 0.6 m/s. Never locked in |
| Save | None during a ride: `checkpoint.quiet()` already refuses `scene` mode. Save only which stop the cradle is at. Old saves: parked |
| Reload, menu | Back to the stop he left, as `roof-hoist.mjs` already tests. Death leaves him where he is |
| Guards | They never ride. With stairs they use them. Without, they hold the foot |
| Sound | Motor loop from `funicular.js` moved to `ride-sound.js`, plus today's two knocks and noise (30 m at the start, 19 m on arrival) |

| File | Change |
| --- | --- |
| `lift-ride.js`, `lift-sites.js`, `ride-sound.js` | new |
| `roof-hoist.js` | keeps only the look and the shaft test; its ride code goes |
| `systems.js` | saves the lift |
| `funicular.js` | imports its sound from the new file; `summit.js` gets it through `funicular.js` as now |
| `roof-check.js` | reads the lift's block from the table instead of a fixed number |
| `tools/lib/roof-hoist.mjs`, new `tools/lift-ride-test.mjs` | tests |

Twelve other open blocks of seven or more storeys also have room for a lift. They have stairs, so I would not add any.

## 4. The ridge

**What is there.** The hillside is a picture. `skyridge.js` draws it in the background pass, with no collision, no navigation and no shadows. Solid ground ends 34 m from the road, except for yards cut into the hill (Mast base, Mast prison) and the plateau at y 331 with the tower and fair. The plateau already has 15 guards.

**The risk.**

- Of the hill above the Mast roads, 48 % is steeper than 27 degrees and 19 % steeper than 35.
- Only one place would earn a bunker: above the Mast base, which no open roof shows. The best spot found, (-1652, -560), sees 36 % of that yard, but the ground there changes by 52 m across a 24 m square. No spot with less than 12 m of change sees more than 2 %.
- So it needs a new yard cut into the picture beside a cut that already exists, an outer wall against falls, and a gallery. I tried only straight galleries, from the hill road to the flattest spot behind the base: all ran under the base and came out of the slope before the end.

**Verdict: not worth it on the hillside.**

**If the owner still wants the site: Upper Battery, on the plateau.** A low earth-banked concrete shelter, 24 x 16 m, built on top of the ground at about (-2331, -803), between the tower yard and the fair and outside both guarded zones. The spot is flat and empty in the collision data.

- Front door to the garden lane, crawl gap at the back, a generator outside: cut it and one man comes to look.
- Inside: a map table that marks up to two unknown Mast sites, as at Relay No. 6. No new weapon.
- Men: move three of the 15 rather than add any. That is the owner's choice.
- Shut while One More Turn runs, because that chapter uses the same plateau.
- Weak point: it is far from every street post, so it gives a small raid and no view of use.

## 5. Cost and order

Limits today: ribbon 114,844 of 115,000 triangles, so **nothing may be added in `buildRibbon`**. Street stream 7,192,868 of 8,000,000 bytes. Ladders and lift art go into other batches and count against neither.

| Item | Triangles | New collision | Navigation bake | Street stream |
| --- | --- | --- | --- | --- |
| One ladder | about 550 for 12 m, 900 for 20 m | none | no | 0 |
| The seven ladders for blocks 1 to 6 (two more against the traps: 2,000) | about 5,600 | none | no | 0 |
| Lift at 45395, today | 1,048; 3 meshes, 71 kB | none | no | 0 |
| Lift at 32327 | about 1,500 | none | no | 0 |
| Stairwell, for comparison | 1,940 (5 storeys) to 4,152 (12) | 350 to 830 triangles | **yes** | small, door cut |
| Upper Battery | about 3,000, like the clinic rooms | yes | **yes**, and the Mast chapter again | 0 |

| Step | Merge alone | Tests |
| ---: | --- | --- |
| 1 | Ladder on 12415: one shared ladder builder out of `roof-entry.js`, a table of places. The present test counts four ladders and 2,400 triangles; raise both | `roof-entry-test` for the new place: street to foot, climb, roof, back. Then one live look and a climb by hand |
| 2 | Ladders on 29047, 23406, 16731 | the same, one row each |
| 3 | Roof ladders 12807 to 4061 and 54635 to 402, the street ladder of 4061; ladders down from 53823 and 37118 if the traps are real | the same, plus a Winter start |
| 4 | `lift-ride.js` with 45395 as its only user, no change to the player | today's hoist test unchanged; new: power cut at each state, reload, death, old save; `test-roof-hoist.mjs` live |
| 5 | 32327: find out why the soldier failed. Stairs if cured (bake), otherwise the lift | `sadarbazo-world-test` or the lift test; Mast prison and fuel fort seen from the roof |
| 6 | Upper Battery, only on the owner's word | plateau navigation, all `mast*-test`, One More Turn live |

## Questions for the owner

1. **Difficulty:** soldiers cannot follow up a ladder. Are six more such roofs all right, or should snipers and roof patrols cover some?
2. **Difficulty:** 12415 looks into the Rustaveli base from 21 m. Is that a fair reward, or too good a rifle position?
3. **Difficulty:** if 32327 gets a lift and no stairs, soldiers can only wait at the bottom. Acceptable?
4. **Difficulty:** should a power cut stop lifts, given that the player can cause one himself?
5. Is the Upper Battery wanted at all, or is milestone 8 finished with the Pump House?

## Not checked

- Nothing was seen in the game: looks, light, props at the ladder feet, whether trees hide the views.
- Views come from single points at eye height, and a yard is a grid of points, not real men. Old Town houses are not in the view test; none of the 37 stands near them.
- The jumps were made by a script with exact timing. The traps need a person.
- How well guards see a player on these new roofs.
- The Upper Battery was checked only for empty, flat ground. Triangle figures marked "about" are estimates.

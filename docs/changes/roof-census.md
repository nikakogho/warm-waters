# Common stairs and roof access

The source census captures the initial geometry screen. The fitted addresses below use the actual layout registrations and a broader search. From the repository root run `node tools/roof-census.mjs` for a short inventory or append `--json` for every assessed lot. No renderer, packaged files, saved games or nav bakes are needed. The tool builds the actual graded ribbon, uses the revised approach polygons, calls the seeded Old Town house builder and captures Compact terrace colliders. Custom shells are reviewed separately below.

## Layout 15

The Full survey has street-to-roof stairways in **47 of 77** physical buildings of five storeys or more and **21 of 49** four-storey buildings. Compact keeps five stairways. Other buildings may have ladders or reachable neighbours.

The new tall addresses are 13255, 15644, 21943, 23406, 32950, 53815 and 53823. A narrow stair with a rear exit shifted 4.5 m along the facade clears the obstruction at 23406. At 53823 the rear landing gives a second way down alongside the sprint jump to 21507. The 14-storey 32327 still failed soldier return. Two four-storey candidates displaced Liberty and Vera raid sites and two failed patrol checks. All four stay closed.

Sixteen extra ladders provide five street exits and eleven transfers between roofs. The chained climbs are 5864 to 61059 to 61062, and 64740 to 64742 to 6798. The street behind 5862 is a 58.5 m walk around the block. The 51 survey ladders together use 20,704 triangles, up 5,848. They add no solid collision. Soldiers use the stairways.

The full `node tools/roof-ways.mjs` sweep after the first 15 ladders found 229 reachable survey roofs of 444. Five had no damage-free exit. The last ladder links two already reachable roofs. A focused rerun verified zero-damage crossings 9509 → 40685 → 40678 and 9507 → 9510 → 40678, then the ladder to 40698, a step to 9508 and its street ladder. This resolves the five in the sampled graph. The full sweep was not repeated after that ladder. Sampling assumes a connected roof and does not prove escape from every landing.

With other survey content held fixed, the 28 stairways changed the main batch and scene by +5,498 resident triangles, +11,426 at detail level 1 and +28,704 at level 2. Collision grew by 11,958 triangles. The union of 24 m square grids around those entrances grew from 12,190 to 19,525 navigation nodes. These isolated CPU measurements exclude the extra ladders and describe local navigation only.

Run `node tools/sadarbazo-world-test.mjs` to check pavement approach, player travel, pursuit, timed investigation and save recovery. Set `WW_WALKUP_GAUGE=1` for 60 Hz soldier clearance. Use `WW_DESCENT_NAV=1` only with a matching bake. The separate `node tools/roof-check-test.mjs` exercises ambient patrols. Run `node tools/roof-entry-test.mjs` for ladder approaches and chained transfers. For four staged ladder inputs in Electron use `node tools/gpu.mjs tools/test-roof-ladders.mjs --sample`. Enemy decisions are paused for that probe.

### Returning to the beat

The patrol timer counts each eligible occupied roof within 110 m while roaming. Across 68 beat endpoints the mean number of eligible stairways within that distance grew from 1.515 to 2.985, with a maximum of eight instead of five. At least one was in range at 64 endpoints, previously 50. This screen compares the same streets and the same military exclusions with and without the layout 15 stairways, assuming occupation everywhere. It measures potential timer speed. Actual dispatches still require available soldiers, a close enough beat and no other active check.

At the 53823 test position the count went from four to six. With full occupation and normal rebel presence the mean countdown between checks there drops from 225 to 150 seconds. In a trial at the shortest normal interval the pair inspected 53823, came down and took a second assignment to 33314 before reaching the far end of the street round. The single-trip test defers the next assignment while observing both ends. A separate test lets the second assignment proceed and checks its roof visit and return. No new soldiers or changes to the per-roof timer.

## Fitted addresses through layout 13

Full layout 12 opened 19 five-storey-or-taller survey buildings. Layout 13 adds 21, bringing the total to **40 of 77** physical survey lots in that height class. The remaining 37 are outside this retrofit. The two shared Old Town districts and the Compact alternative are separate from that denominator.

| Full district | Physical 5+ | Layout 12 | Added in 13 | Now | New addresses |
| --- | ---: | ---: | ---: | ---: | --- |
| Liberty | 7 | 4 | 0 | 4 | — |
| Rustaveli | 25 | 11 | 2 | 13 | 57541, 58997 |
| Vera | 21 | 2 | 8 | 10 | 9144, 9500, 19161, 19584, 27387, 28790, 40684, 40699 |
| Mast | 22 | 2 | 9 | 11 | 8704, 13094, 18019, 19074, 22763, 32437, 33314, 54635, 62450 |
| Stairs extension | 2 | 0 | 2 | 2 | 36198, 47911 |
| Total | 77 | 19 | 21 | 40 | |

District follows occupation at the working entrance, otherwise the initial candidate or first corner. Building 54635 spans a district boundary. Its first corner was counted in Liberty, while its entrance opens in Mast. Both the initial and current classifications total 77. Each numbered address is keyed by seed and first corner in `src/city/sadarbazo-lots.js`.

The 40 addresses comprise 15 five-storey, 12 six-storey, 6 seven-storey, 4 eight-storey, and one each with 10, 11 and 12 storeys. These are exact generator counts. The survey roof sits **3.2 m per storey above the highest corner**, so 8704 has 38.4 m of generated wall there. Sloping ground can expose more height at an entrance. The stair builder fits integer flights to actual roof and sill elevations. No claim is made about real-world storeys, habitable floor space or the number of ordinary buildings outside these generators.

The 21 additions include 11 stairwells on stepped facades, 5 shifted entries on single runs, 4 narrower cores and one entrance across a court. At 19161 on Kostava, a 4 m shift clears the metal obstruction. The door is about 20.1 m from the street centre, about 13 m back from the tested pavement point. The ribbon reports 25.6 m because it adds 5.5 m to local lane distances. At 23406 the physical route still failed. At 32327, a 14-storey block, a returning soldier failed to regain the street. Both remain closed.

Compact keeps **four of five** eligible five-storey terraces and one four-storey Vera pilot. The preliminary isolated fixture passed all five taller lots. The western neighbour overlaps the block at (−228, −513.25), so this particular address remains excluded. The two market alleys approach from cross streets rather than the avenue.

Run `node tools/sadarbazo-world-test.mjs` for integrated Motor, public approach and pursuit checks. The temporary 60 Hz trial exercised all 19 existing Full addresses and 22 proposed additions, with 40 passing and 32327 failing. These are CPU checks. The packaged city, final nav bake and individual visual door clearance need separate review.

## Initial residential stock screen

| Generator | In scope | 3+ storeys | 4+ | 5+ | At least 16 m on downhill side | Preliminary 3+ fits | Of those, 5+ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Full, survey frontage | 444 | 287 | 126 | 77 | 80 | 72 | 21 |
| Compact, terrace modules | 39 | 27 | 16 | 5 | 5 | 25 | 5 |
| Shared Stairs | 145 | 44 | 0 | 0 | 9 | 1 | 0 |
| Shared Baths | 175 | 46 | 0 | 0 | 3 | 4 | 0 |

Choose one northern layout and add the two shared rows once. Old Town counts include 4 Stairs and 9 Baths special addresses in the first column only. The split follows the city map's x = −200 boundary. Survey storeys are generator counts. Compact counts come from actual height divided by 3.28 m. Old Town uses the built reference floor to eave divided by the storey height (estimated 3.175 m unless overridden). Downhill is roof or eave minus lowest sampled ground, using corners in the north and quarter edges in Old Town. A steep plinth can look taller than the habitable part.

Excluded from the ordinary stock are 154 distant survey lots without collision, 2,013 scenic skyblock source rows, the cinematic backdrop, six boundary-only old house lids per layout, Compact's non-solid back rows, and 58 solid Compact terrace lots beyond our conservative street limits (centres east of x = −136 or north of z = −550). The latter rule deliberately skips some edge masonry outside the signed cordon. A collision lid alone does not establish that a building can be reached from a public street.

## Historical screen of 37 tall survey blocks without stairs in layout 13

Use `node tools/roof-census.mjs --json` and filter lots with a `reason`. The screen records the last viable step in a standard entrance search, with observed movement failures taking precedence. The first four rows describe constraints on one design. They do not rule out custom entrances.

| First issue to resolve | Count | Seeds |
|---|---:|---|
| No street-facing midpoint within the 23 m screen. Check side courts and actual footways. | 20 | 29294, 32987, 40686, 59420, 10596, 15642, 15644, 62938, 402, 29047, 45167, 45168, 19075, 19076, 16726, 16731, 53826, 53838, 6498, 12415 |
| Qualifying wall shorter than 11 m. Test narrow or external stairs. | 7 | 40683, 53811, 53815, 53819, 46591, 46598, 6158 |
| Street face changes grade by over 1.25 m. Test stepped stoops and both transitions. | 2 | 13255, 53823 |
| Standard centre core or approach fails fit. Review shifted openings and clearance. | 5 | 32950, 35914, 9147, 37118, 4061 |
| Movement or pursuit failed | 3 | 21943 guard clearance, 23406 physical traversal, 32327 soldier return |

The full baked graph test uses real Old Town grade at the seam. It checks all 40 Full and 5 Compact buildings against a player motor in both directions and a soldier assigned a destination on the roof and then the pavement. An ordinary investigation can turn back after 45 seconds. There is no ambient AI scouting assignment to each rooftop. Current forces pursue through stairs and cannot board the hoist.

## Pilot shortlist

The geometry pass samples a 5.2 × 8.7 m dogleg core plus side clearance, a two metre apron, local slope under the vestibule and first ascending run, and a plausible integer number of 2.85–3.55 m rises. Survey entries use existing centre door bays on unsplit street faces. Old and Compact entries use face midpoints. Results are provisional and include no movement, prop, combat or pathfinding guarantee. `entry.sign` is one workable side, `entry.h` is pavement height, and `entry.sill` a trial rise above pavement. Actual tuned doors can shift to fit the one metre navigation grid. Always identify survey lots by seed **and** first vertex. Seeds 35914 and 18019 recur among physical city lots.

Reserve the covered route and existing paired escapes, rooftop sentries and the side-route chain. Survey 23745, 22643 and 22645 have fewer than five floors but a downhill wall at least 16 m high. The geometry pass was conservative. It did not search for shifted entrances, split wall runs or compact stairs.

Old Town 613 (east-facing Baths apartment) and 869 (Stairs, by the seam) are initial geometry candidates. Also check 599, 614 and 827. A road distance of 99 means a street approach has not been established. Keep named properties, occupied interiors, authored house options, boundary crossings and nearby alarm, climbing and zipline endpoints out of automatic retrofits. Addresses 611 and 628 carry 5+ source tags but render lower. Tall downhill faces occur at Stairs 1061, 1062, 1182, 1183, 1197, 1200, 1265, 1267 and 1272, and Baths 596, 842 and 1350. These need slope-specific solutions. Keep 1200's existing roof route intact.

The initial isolated movement sweep found 19 of 21 Full candidates. Both 40699 and 21943 showed guard clipping. The narrow variant and revised steering subsequently opened 40699. Keep 21943 closed until the AI path can be demonstrated. The census itself performs no movement simulation.

## Bespoke buildings and protected routes

- Full `survey-landmarks.js` has Parliament (109 × 38 m, 23 m solid), Opera (39.2 × 41 m, 15 m solid plus a 6 m visual upper volume), station (9 m) and City Hall (7 m). A service stair at Parliament needs its own portico and objective review. The Opera upper volume needs matching collision before admitting players. The avenue church's 18 m central drum is a landmark. The hotel has a 3.9 m working lobby plus 9.9 m of solid upper mass. Keep the records, phone, patrol and breaker route clear.
- Compact `boulevard.js` has seven authored solids. Three ordinary 18 m fronts at (−274, −258), (−326, −330) and (−282, −437) are strong second-wave candidates. Other ordinary blocks are 14 m. Parliament is 16 m and Opera 15 m. Here the builder's n counts facade bays. Preserve the Two Cups cellar and courtyard.
- Stairs custom IDs 1225, 1224, 1212 and 1238 cover two churches, the bell tower and Ateshgah. Baths 600, 603, 605, 620, 621, 623, 625, 1307 and 1343 include bath terraces, domes, sacred architecture and mission paths. Retain existing decks, Narikala, zipline approaches and the 654 external stair. Tall spires, watch towers and radio masts are separate traversal objects.
- Six research compounds already have dedicated access through a maintenance hatch on a 6 m roof outside the vault. Prison wings have a 4.5 m roof. Keep these, fort roofs and guard platforms under their encounter designers.

## Integration gates

1. Cut the facade, trim, plinth, collision and lid together. Full uses `frontage.js` and `C.walls` plus `C.poly`, roof at highest corner + 3.2 n. Compact uses `uptown.js`, one plaster box and overlapping trim extending 0.37 m above the collision lid. Old `buildings.js` may use hips, soffits, a flat parapet or an inset plateau. An uncut soffit can still hide the last flight.
2. Keep essential stairs and walls resident. Put wear and fine rails in existing detail batches. Low quality can omit near detail. `DetailStream` unloads render meshes only, so measure collider triangles, nav nodes, resident bytes and build time before scaling up.
3. Scope guard pathfinding to each stair and roof. The normal ribbon nav mask covers 18 m and the outer fence lies near 34.17 m. Check for hidden fences through the rear of the building and prevent escapes into scenic ground. Keep roof landings separate from underground paths at the same x,z.
4. Verify walking up and down without jumping, chasing in both directions, corners and headroom, save and recovery, view from the street, falling and rooftop sightlines. Check an occupied and liberated district. A failed narrow fit is a reason to change the entrance or stair form, never to add an invisible ramp or unlock every objective from above.

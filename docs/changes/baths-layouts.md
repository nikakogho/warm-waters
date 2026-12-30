# Which Baths did we play?

Measured on main at `2e367a8` on 2026-12-30, before the replay routing change. **All three use the same Warm Water mission, spawn and objective placements.** Compact and Full-scale share the joined Old Town. The standalone map has different edges, terrain grading, lighting and collision. A replay button can change which world it loads. Record the runtime map and campaign state independently.

## Identifying a run

These are the query flags **at module evaluation** for `mission=baths`, after any launcher rewrite. Check `g.world.MAP.city` and `g.world.uptown?.survey` in the running game. Record whether it is a new campaign, a restored save or a replay, the build, profile, difficulty and rendering preset. A city map alone does not establish campaign progression.

| World | Additional flags | Old Town fine grid x, z (metres) | Samples | Old Town player bounds x, z |
| --- | --- | --- | ---: | --- |
| Standalone Abanotubani | none | −200…130, −100…175 | 91,356 | −190…120, −92…165 |
| Compact | city=1 | −525…130, −180…175 | 233,536 | −497…120, −180…165 |
| Full-scale | city=1&survey=1 | same as Compact | 233,536 | same as Compact |

[Map selection](../../src/world/maps/index.js) uses the mission map and city flag. [World construction](../../src/world/index.js) selects the extension. Compact adds `buildUptown` north to z = −575, with navigation restricted there to x = −480…−135. Full-scale adds `buildSurvey` at the −180 seam. Its measured road limits start at x = −2010, z = −2260. Player bounds extend west to −2520 for the hill. Navigation samples selected strips and disconnected sites. These are bounds, not traversable rectangular acreage.

## Measured static differences

The common origin is Royal Bath, with x east and z south. The [original brief](../CONTRACT.md) places the player at Narikala. [Map credits](../../README.md) identify OpenStreetMap and Overture data and AWS terrain. [buildGeo](../../src/world/geo.js) refines the shared `geo-data.json` into a 1 m grid, then applies smoothing, street, stream and authored edits. This is an adapted game map.

* Both joined modes combine the Baths and Sololaki fixtures and keep the original tower as the Baths lookout. [City map](../../src/world/maps/city.js) runs the Baths ledge edit plus [street grading](../../src/world/maps/old-town-road.js). Nine building IDs receive corner adjustments along the driving approaches. Both cities use the same lanes. The standalone footprint stays as authored.
* Across all 80,238 integer x,z samples in standalone player bounds, Full-scale and Compact heights matched exactly. Against standalone, both changed 1,106 points by over 0.00001 m, including 460 by over 0.1 m. The largest difference was 0.749 m at (−150, −92), from 8.965 to 9.714 m. All changes fell within x = −190…91, z = −92…2. This measures the heightfield, excluding roofs, decks and placed objects.
* The standalone lighting volume is `assets/gi.bin`. Joined Old Town sets `gi:null` because neither single-district volume covers the expanded grid. Both campaigns install [weather](../../src/city/weather.js), initially 06:51, with a saved 30× clock. A different dawn colour or shadow in the same pose is expected.
* [Terrain](../../src/world/terrain.js) adds the Baths junction paint and verge in the survey path. Full-scale cuts back the dry riverbed along x = −46…130, with cut rows between z = −179 and −132, and supplies a physical [quay](../../src/world/quay.js). This is north of standalone bounds. Coarse backdrop meshes are scenery. A visible bank or building beyond the playable edge does not imply a walkable district.

| Old Town construction stage | Standalone | Compact | Full-scale |
| --- | ---: | ---: | ---: |
| Footprints selected by play filter, including custom | 152 | 320 | 320 |
| Ordinary house builder calls | 143 | 307 | 307 |
| Extra solid edge footprints | 10 | 6 | 6 |
| Road records / bridge records | 213 / 12 | 387 / 13 | 387 / 13 |
| Fine terrain collision triangles | 136,336 | 373,164 | 361,370 |
| Additional quay collision triangles | 0 | 0 | 704 |
| Fine terrain triangles centred in standalone bounds | 118,458 | 118,456 | 118,456 |
| Fixed cypress entries / hide zones | 67 / 26 | 85 / 44 | 85 / 44 |
| Fixed alarms / ziplines / authored climbs | 2 / 1 / 3 | 5 / 2 / 8 | 5 / 2 / 8 |

Counts exclude the northern extensions. Fine terrain only counts the indexed meshes returned by `terrain`, classified by walking surface. It excludes houses, props, bridges, perimeter walls, interactables and dynamic bodies. The quay is counted separately from its stone triangles in `Colliders`. Ground beneath fully masked building cells can be omitted. Changed footprint selection and road materials affect the result. Matching terrain totals do not establish identical cover, visibility or AI movement. In particular, joining also expands the vegetation scatter rectangle and combines prop lists.

## Story, saves and what has actually been played

[Warm Water](../../src/missions/baths.js) supplies the authored 15 guards, five reinforcement origins, two active alarms, three captives, six ammunition and six medical pickups, five barrels and five documents. [Marker resolution](../../src/world/level.js) starts the player at (−118.7, 45, 21.2) facing (−2, 8). The cable runs from (−120.6, 17.6) to (−31.5, −27.4). The flag is at (−12.2, −1.417, −13). Full-scale and Compact resolved layouts matched exactly. Standalone marker differences were under 0.000000000001 m. AI subsequently snaps spawns to the navigation mesh. The comparison precedes that step, alarm responses and all live district activity.

The stages are scout, descend, clear, raise the flag. Scouting asks for three tags but can advance by moving over 38 m from spawn or reaching the descent condition. In [story completion](../../src/story/index.js) standalone enters its outro/results. A campaign keeps player control, sends `city:complete` and opens free roam. [Territories](../../src/city/territories.js) credits Baths via the opening mission in either layout. There is no Baths entry in [the district war plan](../../src/city/war-plan.js). Extra city alarm boxes and military sites are not additional Warm Water objectives.

The [Betlemi handoff](../../src/city/campaign.js) at (−464, −131.5) requires a calm, grounded, living player on foot within 3.5 m, available to interact. It changes to The Stairs in place with gear and prior world state. Standalone checkpoints and the profile-specific city save use different slots. A city resume requires matching layout, mission and a valid checkpoint. A fresh campaign clears the city slot.

* [Full-scale Rebel play log](baths-play.md) records two automated, vulnerable input runs from the menu through the handoff, five deaths during clearing, and two unseen cable rides. The bot knew positions. These runs do not measure human difficulty or establish standalone or Compact completion.
* [Opening comparison](opening-scenery.md) uses [a held camera test](../../tools/test-opening-views.mjs). With `--compact` it records all three modes, using 15 poses over 14 forward steps at 30 Hz. This tests the opening view. It does not test a liberation, saved game or mission-to-mission continuity.
* The bare reload loss reported in the earlier play log was a defect. Commit `0e6d01e` changed the handoff to align the saved mission and browser address, with rollback on history failure. Verify both the normal Reload campaign action and an actual page reload after the first successful Stairs save. A save rejected on a mismatched route can still cause a fresh chapter restart. Treat that as a regression risk, especially when changing replay routing.
* Intentional map edges, differences in global illumination and the survey quay should stay distinct from defects such as invisible solid houses on the seam, a river spike, or a campaign save leaking into replay. The CPU checks below guard selected geometry only. Save isolation and runtime collisions still require live tests.

## Reproduction

Run a fresh Node process per flag set because the map is chosen at import. Set `globalThis.location.search` before dynamic imports, parse a new copy of `src/world/geo-data.json`, call `buildGeo`, then use the initial fields, deck-aware ground callback and `parts.prepare` from `src/world/index.js`. Compare `level(G).layout(baths)`, `heightAt` for integer x,z in the inclusive shared bounds and the play and edge predicates. For collision use [the opening river fixture](../../tools/opening-river-test.mjs) with the prepared map, sum each returned index count divided by three and test x,z triangle centroids against the standalone bounds. The three CPU suites below passed all nine tests at audit time. No native run was made for this document.

```sh
node --test tools/city-geometry-test.mjs tools/quay-test.mjs tools/opening-river-test.mjs
```

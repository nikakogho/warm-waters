# Every district is a war of its own

Owner's decision, 2026-12-30. Before, one captured yard or one mission and a relay freed a district. Now (full-scale city only):

**Free** = base + all mini outposts + the district's main mission, in any order. Supply dumps, signal towers, lockups, reserve posts and informants are optional; each takes one thing from the army and thins it out.

| District | Base | Outposts | Others | Main mission |
| --- | --- | --- | --- | --- |
| Sololaki | Detention yard | 2 | supply, tower, informant | Two Cups |
| Freedom Square | Supply depot | 3 | lockup, reserve, tower, informant | The Second Winter |
| Rustaveli | Signals station | 4 | supply, lockup, reserve, 2 informants | Last Dispatch |
| Vera Park | Garrison | 3 | supply, lockup, tower, informant | Lamp Nine |
| Mtatsminda | Fuel yard | 2 | supply, tower, informant | One More Turn |

- `src/city/war-plan.js`: places, weights, names. `src/city/war.js`: state, from receipts (`war:<id>`, `fort:<id>`, `mission:<id>`) only.
- `war.density(district)`: 1.5 untouched, .35 when all is gone but the mission, times .75 once the mission is done. `army-day.js` multiplies it with the difficulty.
- `war.holds(place, district)`: a street belongs to its nearest outpost; checkpoints, beats, flags, roof posts and posts there go with it, before the whole district is free.
- `war.works(kind, district)`: supply = convoys, tower = calls for help, lockup = arrests, reserve = replacements and second teams. A district without such a place is served by its neighbours until it is free.
- `war.force(chapter)`: soldiers in the main mission, 2 to 1 times the authored number; `lock` when it begins.
- Old saves: districts freed under the earlier rule stay free.
- The story keeps its order (winter, Two Cups, Lamp Nine, Last Dispatch, One More Turn). Places can be taken in any district at any time.

## Main missions (`src/city/war-force.js`)

`companions(g, specs)(force)` gives every post of a mission a second man (riflemen, own numbers unchanged), up to twice the list. Used by `avenue.js`, `shelter.js`, `kitchen.js`, `mast-guards.js`; for the winter level `trips.js` reads the locked force from the city save and `main.js` calls `reinforce`. The number is fixed when the mission begins and kept in the save. Mtatsminda's yard empties once the district is free. Test: `tools/test-war-missions.mjs`.

## Informants (`src/city/war-informants.js`)

Six neighbours by day, one or two per district. Whoever is seen with a gun in hand or wanted has 4.5 s until one phones the garrison. Spoken to alone and with the gun away they stop (60 lari, free once an outpost of the district has fallen) and mark every place of the district. They cannot be hurt. Test: `tools/test-war-informants.mjs`.

## Map

Left panel (arrow keys): what frees the district, what weakens it, how strong it still is. `O`: all known places, the player's own district first. Base and outposts are always shown, the rest once the player has been within 95 m or an informant has told him.

## For Codex

- `territories.js`: in the full-scale city `liberated()` asks `war.free()`. Relays pay as before but are no longer needed for a district. `g.city.war.win(district)` does a whole district in tests.
- New solids and props at the places: **bake navigation and texture tiles again** when integrating.

Also here: **leaves and checkpoint boards block soldiers' sight** (`src/city/leaf-cover.js`, through `g.city.steam.blocks`), owner's decision of the same day.

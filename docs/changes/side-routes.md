# Side routes: three ways beside the avenue to Freedom Square

`src/city/side-routes.js`, one call in `survey.js`. All three work in both directions, by day and night. Coordinates are x, z; metres are along `roads[0]`.

| Route | From | To | What it is |
| --- | --- | --- | --- |
| `yard`, 101 m | brick gate, 92 m, (-487, -229) | public garden, 245 m, (-564, -258) | Italian yard, covered passage with a corner under house 362, lane along the boundary wall |
| `stairs`, 169 m | blue gate, 288 m, (-626, -286) | arch, 418 m, (-702, -330) | stairs between two houses, six roofs and a plank bridge round the bend, a stair tower into a yard |
| `roofs`, 326 m | red gate in the side street 20 m up from 350 m, (-641, -376) | side street 30 m from the avenue at 630 m, (-690, -528) | yard, stair tower, twelve roofs above the avenue, stair tower |

- `u.sideRoutes.paths` holds the walking lines. The navigation grows 2.6 m either side of them and nowhere else. Stairs are slopes for the body, no ladders, so soldiers can follow.
- Rails are solid only from .55 to .86 m: one sees and shoots past them. Low walls along the street edges of the roofs hide a crouching man.
- `frontage.js` asks `wallOpenings()` which pieces of a wall stay open. Only house 362 has any. The generated footprints are untouched.
- Gate and passage lamps join `G.lampsLit`: they share the four street lights that follow the player, and count as light for stealth like the old town's lamps.
- Size: 19,000 triangles, 4,700 of them always present, 1.3 MB, in the city's own batches. Not in the 8 MB of `frontage-test` or the triangles of `ribbon-test`.

Checks: `node --test tools/side-routes-test.mjs` (walks, isolated navigation, size) and `node tools/gpu.mjs tools/test-side-routes.mjs [walk|look|all] [hour]` (the running game, six walks with W held, pictures in shots/side-routes).

For the lead: new solids and new navigation, so the packaged navigation has to be baked again. No soldier uses the routes on purpose yet, and nothing on the map points to them. Falling off a roof hurts as anywhere else.

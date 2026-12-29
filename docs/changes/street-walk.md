# Street walk: the way from the baths to Freedom Square, part 1

First milestone of docs/PLAN.md, street part only. The firefight and the detour baselines are not started.

- `tools/walk-city.mjs`: a repeatable baseline. 36 pictures along the route the map itself draws, with draws and triangles. `node tools/gpu.mjs tools/walk-city.mjs after 36 13 before` stands in the same places as an earlier run called `before`.
- **Parked cars** (`src/city/parked-cars.js`): 275 Ladas along the kerbs of both avenues, always in the same places. Solid, opaque to sight, clear of traffic turns, crossings, side streets, shops, posts, forts and mission stops. Any of them can be stolen under the existing rules; at most three stolen ones exist, the furthest goes back to its place. Saved with the other stolen cars; older saves load.
- From the baths up to metre 290 only single cars, because rows hid the commuters of the first drive (`tools/commuters-test.mjs`).
- City Hall's long back wall was blank pink plaster facing the walk. It has two rows of arched windows now.

Checks: 1067 CPU tests; `check.mjs --only vera` 60, `--only tactics` 11; `test-parked-cars`, `test-hijack`, `test-traffic-crash`, `test-escape-routes`. Cost at a busy spot: 8 draws, 264k triangles, 34.0 against 35.5 ms in one run and 35.3 against 34.8 in another.

For the lead: the new colliders change the navigation, so the packaged navigation has to be baked again. Cars in the row do not burn or lose glass until stolen; bullets and explosions only meet a solid box.

## Part 2: the four spots named after part 1

- `src/city/street-dressing.js`: six small public gardens on the bare strips and round Freedom Square: 33 lime trees, 12 benches, 3 shut kiosks, hedges with gaps, tufts. Trees and tufts are shared instances (`assets/nature/linden.glb`, now used and credited; `core/props.js` loads one-file models with nodes near, mid, far). The rest is 164 KB of near detail, outside the 8 MB that `frontage-test` counts.
- The leaves use a matte material and the light tree from about 37 m on. The first version cost 4 to 14 ms round the square; the last measurement was about 1 ms (30.2 to 32.3 with, 28.5 to 30.3 without).
- Asphalt: the dark patches in the tile are nearly gone, because they repeated every six metres. Repairs, sealed cracks and covers (`avenueWear`) are placed one by one instead, only on the first 820 m: the street's 115,000 triangle limit is almost used up (114,406). Drain grates on side streets went from nine bars to five to make room. Raise the limit if you want repairs on the whole avenue.
- The brick yard beside the road at 612 m: coping, piers, plaster panels and a vine; windows, courses and ivy on the bare house walls.

Checks: 1070 CPU tests, Vera 60, tactics 11, `test-escape-routes` on the final version; `test-parked-cars` before the last material and road changes. For the lead: bake the texture tiles again as well as the navigation. Not checked: the gardens at night and in rain, soldiers walking among the hedges.

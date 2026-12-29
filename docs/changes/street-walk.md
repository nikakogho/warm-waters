# Street walk: the way from the baths to Freedom Square, part 1

First milestone of docs/PLAN.md, street part only. The firefight and the detour baselines are not started.

- `tools/walk-city.mjs`: a repeatable baseline. 36 pictures along the route the map itself draws, with draws and triangles. `node tools/gpu.mjs tools/walk-city.mjs after 36 13 before` stands in the same places as an earlier run called `before`.
- **Parked cars** (`src/city/parked-cars.js`): 275 Ladas along the kerbs of both avenues, always in the same places. Solid, opaque to sight, clear of traffic turns, crossings, side streets, shops, posts, forts and mission stops. Any of them can be stolen under the existing rules; at most three stolen ones exist, the furthest goes back to its place. Saved with the other stolen cars; older saves load.
- From the baths up to metre 290 only single cars, because rows hid the commuters of the first drive (`tools/commuters-test.mjs`).
- City Hall's long back wall was blank pink plaster facing the walk. It has two rows of arched windows now.

Checks: 1067 CPU tests; `check.mjs --only vera` 60, `--only tactics` 11; `test-parked-cars`, `test-hijack`, `test-traffic-crash`, `test-escape-routes`. Cost at a busy spot: 8 draws, 264k triangles, 34.0 against 35.5 ms in one run and 35.3 against 34.8 in another.

For the lead: the new colliders change the navigation, so the packaged navigation has to be baked again. Cars in the row do not burn or lose glass until stolen; bullets and explosions only meet a solid box.

Still poor on this walk, in order: bare green strips at 756 m (right) and 972 m (left); the wide empty asphalt, which has the same dark patches everywhere; the brick gable at 612 m; the empty lawns round Freedom Square. The street geometry budget has about 0.07 MB left, so filling the strips needs either a higher budget or savings elsewhere.

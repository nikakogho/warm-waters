# Invisible obstacles on the road

Owner's report: "some places on the map have invisible bumps that you crash your car into, like one near sololaki".

**Cause.** `world/index.js` makes surveyed houses solid when they are centred outside the play area but reach into it. `world/far.js` is meant to draw those same houses, but past the old northern edge (z < -180) it leaves them out, because the surveyed city has its own streets there. Three houses stayed solid, 8 to 15 m high, with nothing to see. They stood across the left half of the first avenue, which is the right-hand lane when one drives back to Betlemi.

| Where (x, z) | Street | Before | After |
| --- | --- | --- | --- |
| -427..-445, -180..-196 | Betlemi St | solid from 1.7 m off the centre line, hits of 11 to 15 m/s | free |
| -478..-498, -200..-210 | Lado Asatiani St | solid from 3.2 m | free |
| -497..-512, -197..-208 | Lado Asatiani St | solid from 3.2 m, hits of 12 to 20 m/s; the player's saloon lost 51 of 320 hull points here | free |

**Fix.** `edgeHouses()` in `world/maps/old-town-road.js` picks the solid houses with the rule far.js draws by. Crash damage, `body.js` and `physics.js` are unchanged.

**Looked for and not found.** All 1.0 million points of 0.4 m on asphalt and paving were compared with the drawn geometry: no other solid without something drawn on it, no visible ground below the solid ground. Steps in the asphalt: none. Saloon, scout, bus and truck over 240 km of virtual driving at 12 and 20 m/s: no knock from a seam, a triangle edge or a change of grade.

**Still there, and visible.** The small brick house 1180 at (-411, -178) stands with a corner on the asphalt where Betlemi meets the avenue. Lamp posts and house corners narrow the old-town lane, e.g. (-266, -124) and (-214, -105).

**Checks.** `node --test tools/road-bumps-test.mjs` (5 s, in `npm test`) and `node tools/gpu.mjs tools/test-road-bumps.mjs` (the loaded city, then the player's car under W A S D from Betlemi and back; pictures in `shots/road-bumps`, the old solids in red). Both skip solids named `metal#door-parked-*` and `metal#door-army-*`, which are drawn and switched by their own modules.

The collision changed, so the packaged navigation has to be baked again.

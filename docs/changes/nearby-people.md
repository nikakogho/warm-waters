# Two neighbours at the Baths start

Turn toward the church from the opening view. The player stays at (-118.7, 45, 21.2). After three quarters of a second the two residents are beside the wooden stand. Their feet are 1.4 m apart in plan.

| Resident | Original | Updated |
| --- | --- | --- |
| Walker w0 at (-125.5, 30.5) | civilian0 | civilian3, outfit 0. Dark hair, ochre sweater |
| Vakhtang n0 at (-126.5, 29.5) | civilian0 | civilian0, outfit 1. Flat cap, blue sweater |

The two originally shared a face, cap and clothes. Walking speed, pauses and saved route positions are unchanged. The Compact terrace walkers now have stable IDs. The Full boulevard crowd assigns colours to each route and companion, including after a pooled actor changes jobs. It prefers the same body when available within the existing ten-person cap. Body identity for anonymous passers-by can still vary when a different rig is free.

## Native check

Run `node tools/gpu.mjs tools/test-nearby-people.mjs after` on a development checkout. The probe captures the original camera and then turns toward the pair without moving the player or the residents. The JSON for each mode records positions, keys, palette indices, time, layout, replay state and engine errors.

Local images under `shots/benchmark/residents-before` and `shots/benchmark/residents-after` use the same mode names with `-spawn.jpg` and `-turn.jpg`. The baseline used source snapshot 873560ff with local assets, Full and Compact campaign only. Both showed the matching flat caps. The integrated run started at f64d6b09 and ended at b7e341a1 during parallel work. Full and Compact each passed in campaign and Baths replay with no game errors. In all four updated views the figure nearer the steps wears blue and the walker on the left wears ochre. These are development captures. The local images are outside Git.

Run `node tools/civilian-look-test.mjs` for the resident unload and return check, and the paired walker reuse check.

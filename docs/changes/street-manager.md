# Pedestrian city integration

The common survey frame is the centre of each road measured in metres. The facing direction of a shop points toward the road. Features that sit on the same pavement need a reservation against the corresponding road and the nearest other segment, including the lower station branch.

## Interfaces and findings

- The first shop shell projected 1.31 m into the road. The corrected 13 m anchor puts its front wall about 10.29 m from the centre, with a little over 0.5 m behind the roof before the nearest mapped building. All five shops use the same local geometry for walls and collision.
- The first paired route passed 8 cm from the guard at the camera checkpoint. After excluding the whole guard patrol segment I found no route within 65 cm. The survey now has 106 walking routes and four pedestrian crossings, selected from 40 painted crossings. Do not assume that every zebra has pedestrians.
- Journey call boxes and shop counters remain separate. For survey departures the last operation is reached from the lower funicular station. Phone directions reuse the map pin action. Chapters still cross a page boundary. Automatic return and staged victory probes do not establish a complete playthrough.
- A one-off geometry check on the integrated source used the static physics BVH for the ribbon, frontage, landmarks and shop counters with a constant 8.52 m Old Town edge. A 0.35 m radius and 1.85 m tall capsule was sampled every 0.2 m on walking lines including companions, patrols and zebra stripes, plus parking, chapter, board and counter approaches. All 28,721 samples cleared the static walls and ceilings. The five northern resident anchors, Nardi table and test approach also cleared. Dynamic actors, cars and the original Old Town are outside this check.
- On a synthetic 75 degree camera traversal of both roads, followed by a jump outside the streaming envelope, the survey-only detail batches peaked at 37, 59 and 85 loaded cells out of 345 at Low, High and Ultra. High selected at most 1,708,122 bytes of mesh arrays. All allocated meshes retired. This excludes static geometry, CPU source buffers, the rest of the city, texture memory and driver overhead. Use the packaged benchmark to estimate actual memory.

## Navigation packaging

Run these from the development checkout with the package environment flag unset.

    node tools/gpu.mjs tools/bake-start.mjs --index
    node --test tools/nav-index-test.mjs

The first command loads each level through the renderer with an isolated profile. It checks the engine's own cache keys and records successful hits in ignored assets/baked/nav-index.json. In case of misses it prints a targeted rebake command. Normal bakes refresh the corresponding entries. A plain --check remains read only. Re-index after switching a shared asset directory to a different branch or importing external bakes.

Release excludes the local metadata and temporary files. A complete index lets the packager omit unreferenced nav graphs. If any index entry or graph is missing, the packager keeps candidate graphs. An outdated graph can never substitute for the correct graph at runtime because the engine requests the exact content key and verifies the stored digest. A missing cache costs startup time. Original graph files remain available to other branches.

On 28 December all nine development levels returned cache hits. The runtime measured 396,909 survey nodes and 407,335 compact city nodes including dynamic links. The release filter retained nine graphs totalling 62,009,800 bytes from 15 candidates totalling 127,776,960 bytes. The six omissions include both superseded survey data and older development caches. This comparison uses all candidate files at the time of the scan. It does not measure the net difference between releases.

The observed graph key prefixes in layout order were baths cca88ca5, stairs 20fccce3, winter 3b64b469, cups 29249ea6, vera facea57d, rustaveli 3421b1fa, mast 60619a8f, city 6d7959bc and survey 0a0ec487. Use the full current keys in the local index for verification. Do not pin those prefixes into the release script.

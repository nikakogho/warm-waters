# Old Tbilisi opening scenery

## Reference capture

Use `shots/benchmark/openA2` from packaged revision `0d141bd`, Ultra, scale 1, 2560 × 1600. The native files are local and ignored by Git. Reproduce with `node tools/gpu.mjs tools/test-opening-views.mjs <new-label> openA2` and set `WW_PACKAGED=1` for a packaged run. Without a saved baseline omit the last argument. The first openA attempt still had the scope prewarm overlay. Discard it.

The probe enters the Baths mission in both layouts. It starts with `?mission=baths&auto=1&hold=1` and adds `city=1&survey=1` for Full-scale. It does not launch Stairs. Use 30 distinct simulation/render ticks, then eight render frames. Compare the raw renderer PNGs at 1:1. Desktop capture rounding may differ by one pixel. Each crop starts at y=384 and is 853 × 544, with crop1 starting at x=853. Compare the HUD separately.

`src/missions/baths.js` starts at (-118.7, 21.2) in x,z looking toward (-2, 8). `src/world/level.js` resolves ground and yaw. Frame zero in both native runs had eye (-118.7, 46.62, 21.2), quaternion (−0.02982349, −0.66565259, −0.02664031, 0.74518956) and vertical FOV 75°. Frame 14 after walking forward was (−116.84066, 46.62364, 20.97064). Keep the test to these 15 poses. Longer walks leave the overlook.

| Baseline | Frame 0 calls | Submitted triangles | Frame 14 calls | Submitted triangles |
| --- | ---: | ---: | ---: | ---: |
| Baths | 877 | 4,361,438 | 876 | 4,327,982 |
| Full-scale | 1,173 | 5,703,524 | 1,147 | 5,716,322 |

These are scene-pass counters. They include other work such as reflections and shadows. Neither these numbers nor the simulation step times measure GPU frame time or unique visible geometry.

## What is actually on screen

`src/cine/index.js` creates the background with `createBackdrop`. In `src/cine/post.js`, ScenePass copies the camera pose and projection settings, renders that scene with clip distances 4–16,000 m, clears depth, then renders the world at 0.05–1,500 m. A foreground triangle overwrites a background building regardless of distance. In particular, the word “far” in a mesh name does not identify its depth pass.

| Source | Geometry and material | Depth |
| --- | --- | --- |
| `src/world/index.js`, `buildings.js`, `landmarks.js` | Houses on mapped polygons, custom baths, openings, roofs and joinery. `w:opaque` and `w:cutout`. | World |
| `src/world/terrain.js` | Fine 1 m terrain split into 55 m patches. The 5 m surround `w:far-ground` has no colliders. | World |
| `src/world/far.js` | Outside the house zone, mapped polygons still carry real roofs, selected trim, ground-level skirts and a procedural window shader. `w:far-*` uses 175 m cells and `w:far-wall-*` uses 230 m cells. Separate mapped river and Metekhi geometry. | World |
| `src/cine/backdrop.js`, `far-data.js` | `far-city` uses centre, oriented rectangle and height records, generated roofs and shader façades. `far-terrain` and `far-water` have independent elevations. | Background |
| `src/city/skyridge.js`, `skyblocks.js` | Full-scale adds blended relief and traced second-row shells, suppressing selected raw building boxes. | Background |

Baths assigns house detail by footprint centre in x=[−196,126], z=[−97,171]. Full-scale uses x=[−505,126], z=[−180,171]. Custom sites are handled separately. Edge colliders do not guarantee a matching visible house. Standalone loads `assets/gi.bin` by default. The joined city map opts out of that standalone lighting volume.

At the baseline, the far-world building selection used a 335 m half-width around (0,0) in Baths and (−190,0) in the joined city. Thus the eastern limit moved from x=335 to x=145 while the foreground terrain still extended to x=345. Full-scale additionally delegated the region north of z=−180 to the survey. The background's inner exclusion has 330 m half-width. This explains why a nearly identical camera can see coarse earth over a different building. The eastern footprint restoration targets x=140…330 and z=−180…330. Keep corresponding background exclusions synchronized and verify the result against openA2.

## Projected scale and first hits

CPU reconstruction used the recorded frame-zero projection, the footprint builders, actual façades and skyline, and separate nearest-hit queries in world-then-background priority. For the area table a 2 px grid covers x=[1090,1590), y=[680,925). Count hits within each footprint plus 0.75 m (0.8 m for the box), multiply by four, and count distinct mesh/face-index pairs. Bay and floor spacing are projected wall edges divided by face UV repeats. Areas include trim and roof hits and omit fine terrain, foliage, props, actors and UI. These are estimates for sizing work, not hardware visibility counters. A separate terrain-inclusive probe isolates the river seam below.

| Layout and target | Front wall projection | Bay × floor | Approx. first-hit pixels | Sampled triangles |
| --- | ---: | ---: | ---: | ---: |
| Baths #468 Mercure Tbilisi Old Town | 155 × 59 | 10.3 × 9.8 | 6,428 | 109 |
| Baths #473 house | 55 × 19 | 9.2 × 9.3 | 756 | 17 |
| Full-scale background box centred (297,−22), 97 × 47 m, bearing field 11° | 124 × 48 including skirt | 7.3 × 10.0 | 6,872 | 11 |

At (1280,820) the standalone façade belongs to #468 near (204,14,−15). Full-scale hit the background near (247,10,−20). At (1430,780) the standalone roof belongs to #473 near (228,26,32). Both layouts hit #488 near (147,11,−9) at (1280,855), house #614 near (89,14,−31) at (1140,877), Abanotubani #600 at (1290,950) and Royal Bath #621 at (1270,1050). Numbers refer to the local building array in `geo-data.json`, not public OSM IDs. The baseline capped #468 at six floors despite its recorded eight.

## Cost and acceptance checks

- `src/world/textures.js` uses two 51-layer 512² RGBA8 arrays, sRGB colour and linear detail. The baked foliage array has ten 1024² RGBA8 layers. Together these cost 142 MiB at level zero, about 189 MiB with full mip chains before driver overhead. This is neither total VRAM nor a per-resolution render-target estimate. The arrays use trilinear mip filtering. Window bays on distant walls come from `src/world/facade.js` via the material shaders. At these projected scales, improving roof silhouette, wall depth, contrast and footprint placement takes priority over a larger tile atlas.
- `src/world/batch.js` uses 66 m base, 44 m mid, 22 m fine and 22 m replacement cells. `lod.js` and `detail-stream.js` use mid/fine/maximum mid-shadow distances of 62/0/0, 80/20/0, 120/34/60 and 190/52/90 m from Low to Ultra. Cell radii are subtracted before the visibility comparison and zoom scales detail range. Joined city detail prefetches 24 m ahead of each threshold and evicts beyond 54 m extra. The coarse mapped houses instead use build-time visibility from candidate viewpoints, including selected rooftop details. They do not promote to full interiors when zoomed.
- Survey improvements already include the distant quay, Metekhi rock and approach, separate Peace Bridge canopy and deck, and suppression of two overlapping bridge boxes. These do not address the standalone hillside. In openA2 the flat shoreline cut, pale river transition and vanishing hotel are separate defects. Do not delete shoreline apartment #92 to remove the apparent river chimney.
- The chimney at x=936…954, y=816…848 came from one foreground row falling to the sunken river bed. The survey-only fix hands seven 5 m cells at x=[310,345), z=[−180,−175) to the backdrop. `node --test tools/opening-river-test.mjs tools/riverbank-test.mjs` checks 20 rays, retained surrounding terrain and backdrop geometry. Before/after hashes of terrain collider positions and indices matched for Full-scale, Compact and standalone Baths. The far mesh lost 14 triangles. This changes neither the navigation bake nor texture sources.
- Validate fixes from matched native views in both layouts. Inspect moving roof edges, street-to-river seams and contact shadows, then check a second angle at street height. Account for new draw calls, triangles and resident textures. A clean central crop alone cannot verify the skyline, occlusion at the far bank, low-tier detail transitions or performance.

## Packaged comparison at cbe14cb

The replay and campaign use the same starting lens. Compare each to its own earlier capture because the campaign changes the time of day, weather and loaded map. The camera positions, rotations and fields of view matched for all 15 poses per layout. The foreground masonry, hill planting and hotel changed in both modes. The joined city also regained 126 building footprints, and the river no longer shows an isolated upright tooth. At this distance the bright water transition and repetitive apartment blocks remain visible.

| Opening, 2560 × 1600 | Draws, before → after | Submitted triangles, before → after | Change |
| --- | --- | --- | --- |
| Replay | 877 → 879 | 4,361,438 → 3,828,570 | −12.2% |
| Full-scale | 1,173 → 1,179 | 5,703,524 → 5,166,025 | −9.4% |

The main saving came from simplifying branch geometry on distant Jacarandas while preserving leaf cards. See the matched tree-only run in [vehicle and foliage notes](vehicle-foliage-notes.md). The 2560 × 1600 result used Ultra at 100% render scale. A CSS viewport of 1707 × 1067 and device ratio 1.5 gave a desktop screenshot of 2561 × 1601 with HUD. The clean files come directly from the 2560 × 1600 renderer. These held captures do not test automatic quality changes. See the [preset and lighting audit](renderer-notes.md) and [people and weapons audit](actor-notes.md).

Use the following local files under shots/benchmark. They are reproducible outputs kept out of Git.

- opening-overlook.jpg compares the entire composition at spawn.
- opening-details.jpg puts matching parts of the skyline side by side.
- opening-approach.jpg shows the walk toward the edge of the overlook.
- openA2 and openB hold the original captures and per-step camera samples. For either baths or full, use the files ending in -clean.png and -crop1.png to inspect individual windows.

The paired cameras revealed a new slit under the irregular roof of building #538 at screen x=2421, y=480 in the right crop of the Full-scale opening. Revision e31e459 adds an underside to that roof only, costing 18 triangles. The openB photos predate this correction.

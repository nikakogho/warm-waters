# Native visual benchmark

Use a fresh directory for each run on the same machine. One hidden native launch, new player profile, High at 1280 × 720 and full render scale. No lighting changes. Allow about 75 MiB per run. Run from the game repository.

```powershell
node tools/gpu.mjs tools/test-visual-benchmark.mjs gardenA
node tools/gpu.mjs tools/test-visual-benchmark.mjs gardenB gardenA
node tools/test-visual-benchmark.mjs gardenB gardenA --verify-only
```

Open `shots/benchmark/gardenA` and the candidate side by side. The optional second label checks resolution, quality, simulation rate and every reference camera's coordinates, orientation and FOV, rounded to four decimals. This allows extra shots at the end. The script stages the roaming chapter and rescue receipt. It moves the observer and lens on a fixed rail to keep the streaming and actor detail systems active. This cannot test collision or walking feasibility.

| Evidence | Inspect |
| --- | --- |
| `vista.png` | Skyline across the Mtkvari, uninterrupted green land below Avlabari |
| `neighbour.png`, `garden.png` | Otar's rolled sleeves and wrists. Tree silhouettes against sky and wall |
| `patrol.png`, `avenue.png` | First-person rifle and checkpoint. Repeating window bays from road level |
| `track-000.jpg` through `track-216.jpg` | Parliament approach, 2 m sideways glance and return. Inspect at 24 fps, especially 080–136 for armour, foot contact and pavement joins |
| `path-000.jpg` through `path-072.jpg` | Additional pavement approach and stationary hold, first available in the second run |

**Limits.** The rail passes through traffic around frames 054–076 and 140–162. Ignore those for visual comparisons including `guard-18.png`. The numbered guard stills denote longitudinal distance, not optical range. Traffic, idle poses and combatants may vary. A planted sentry cannot substantiate gait quality. These captures hide the interface. Use `test-visual-baseline.mjs` for HUD comparison.

`stats.json` contains scene draws, triangles, the Parliament guard's LOD and position, and one CPU draw submission per camera. Capture readback stalls the pipeline. These are geometry comparisons, not FPS or GPU time. Use `perf-route.mjs` for moving performance. Check actual picture changes and count increases at the same camera before accepting a change.

Set `$env:WW_PACKAGED='1'` before launching to check the executable. Remove it afterwards. The test reads the route from the checkout, so use the corresponding source revision. The final command only reads saved statistics and never launches the game. A mismatched camera fails at the first unequal sample. Compare guard LOD differences separately since a changed threshold may be intentional.

## First paired check

`before` (0ba98f9 plus local rug edits) versus `after` (e7d3db7 plus the five art files listed in stats). The original check flagged a negative zero in the quaternion at frame 040. Comparing both serialized reports confirms zero camera delta across 225 shared frames at the recorded precision. LOD went 2 → 1 at frame 006, 1 → 0 at 079 and 0 → 1 at 144 in both. The 217 shared tracking frames had median calls 839 → 844 and median triangles 2,043,424 → 2,052,000. Several changes and moving vehicles share the scene, so these differences do not isolate any individual asset.

## Comparing the released build

The first Windows comparison used `WW_PACKAGED=1` and labels `release after`. The game executable was built at fc4dec3. Keep source and package aligned when repeating the test because the route coordinates are read from the checkout. A dirty working tree listed in a packaged report describes local source, not the code inside that executable.

On this machine, `shots/benchmark/comparison.png` is a still overview. The ignored local directories `before`, `after` and `release` keep their stills, cited frames, transition samples and complete telemetry. The remaining frame sequences were archived as `track.mp4` and `path.mp4` where applicable, at 24 frames per second. Use the clips to locate a problem and the original stills or a fresh run to check fine texture. The 217-frame rail and the 73-frame pavement test have different camera paths. Compare like with like. Only the rail was captured in the original baseline.

## Civilian stride and river

```powershell
node tools/gpu.mjs tools/test-visual-benchmark.mjs strideA --stride
node tools/gpu.mjs tools/test-visual-benchmark.mjs strideB strideA --stride
node tools/test-visual-benchmark.mjs strideB strideA --verify-only
```

Use fresh labels for another pair. This variant retains the garden, vista, patrol, neighbour and avenue cameras. `verge.png` checks the pavement at the tree. `bank.png` looks from near the road, `metekhi.png` from the authored river overlook. `quay-000.jpg` through 072 and `avlabari.png` use the coarse grade under the scenic paving. The observer stays inland. Test actual player access separately.

The camera follows a staged civilian5 along 11.2 metres of the Parliament pavement at 1.4 m/s. Use `walker-40.png`, 25, 10 and 3 for eye-level comparisons. `stride-000.jpg` to 192 approach and hold at 3 m from frame 096. A tree occludes part of the close pass around frame 145. Root positions and cameras must match. In stats, joints are world positions of right and left feet, right and left hands and hips. Verify-only prints correlation of the right-minus-left wrist and foot displacements along travel over the 97 close samples. A negative value means opposing movement. Hip excursion is relative to root height. Neither measures ground contact.

First native pair, packaged 5f4fe1f to development a666129 with local art changes. All 279 cameras matched. Civilian detail changed at 016 and 081 in both. Arm and leg correlation went from +0.625 to −0.953 and hip range from 35.9 to 23.2 mm. Median draws across the stride sequence rose from 989 to 994, triangles from 1,857,947 to 1,885,183. The local `shots/benchmark/stride-comparison.mp4` shows synchronized centre crops, original on the left.

The dry-looking river in the Metekhi view warrants a separate check. At every integer point inside the river polygon on x −130…120 and z −179…−101 (6,143 samples), the city fine terrain from `buildGeo` stood above `RIVER_Y` (−13.2 m). The surrounding coarse terrain sinks the bed. Confirm the playable boundary and collision before changing either surface.

The next paired check, strideB to strideC, restored visible water and removed the sky seam. The 279 shared views matched. Median quay calls held at 680 and triangles rose from 1,671,064 to 1,674,309. All 73 original quay lenses sit on the land side of the new barrier but 5.09–5.22 m above the fine grid. Keep this established camera for comparison. New runs append `bank-foot.png` from the actual player eye after two seconds of forward movement from (70, −122), checking at least four metres of progress and a dry finish. The original 279 frames precede that addition. Keep stats, PNGs and representative frame samples when archiving sequences. The verifier reads saved statistics independently of the JPEGs.

## Verify a staged Windows build

When a migration needs checking before the normal build is replaced, build from a committed revision with `node tools/release.mjs --out "dist/Warm Water.candidate"`. In a dedicated shell set both `WW_PACKAGED=1` and `WW_CANDIDATE=1`. Then run the benchmark or `node tools/gpu.mjs tools/test-quay.mjs`. The launch line prints the version read from the candidate. Use the same revision for the release after verifying, and clean the separate candidate directory. Probes outside this example may still read the normal build's version for their own reports.

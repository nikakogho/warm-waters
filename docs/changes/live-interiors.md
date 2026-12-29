# Full-scale city interiors and traffic

On main. Runtime through 0528b03. Use docs/CITY.md for the player route. Read cookhouse.md, supply-road.md, crew.md and sidecars.md in this directory for details. Full-scale campaign chapters use the existing player, scene, navigation, renderer and traffic. The local chapter receipt remains the only source of the 750 XP and 210 cash. Do not launch a prepared operation for these sites. Compact city and mission replay still use the original scripts. Gudauri and Mtatsminda remain staged.

The survey installs the two mission factories. The courtyard is open and the shaft transfers the player within the scene. The Vera plan becomes available on pickup. Point the compass back to the shaft during later visits. Keep world.navAreas aligned with the shelter cast, since the street and shelter belong to separate navigation components. Layout version 4 moves old saves inside the new house footprint back to the pavement. Preserve the gate opening and all v4 saves.

## Reproducing the checks

Use node tools/gpu.mjs before each of the following tools, one at a time. Set WW_PACKAGED=1 for the installed build.

- tools/test-gates.mjs checks locked notices, save refusal, return to the street and live kitchen entry.
- tools/test-continuity.mjs --vera --resume checks object identity, simulates plan pickup and exercises a page reload. Omit both flags for kitchen entry.
- tools/test-cookhouse.mjs and tools/test-kitchen.mjs cover traversal and mission logic separately. The kitchen test stages positions and pauses pursuit during escape.
- tools/test-shelter-city.mjs stages player positions and advances the broadcast clock. It checks interaction, lighting, the eleven deployed guards and completion.
- tools/test-relief.mjs --survey --post=hill stages a truck at its scheduled stop. The road tests separately drive to the stops.

## Packaged High preset on the RTX 5060 Laptop

Build 86e7404. Later changes adjusted Vera lighting response, character facing and revisit guidance. Run tools/budget.mjs --survey using the GPU queue. Each row is a fixed view in the same session. Working set and dedicated video memory are process totals. GPU utilisation has only four samples per view. The test excludes first entry into the shelter and active fighting.

| View | RAM MiB | VRAM MiB | CPU cores | GPU 3D % | Median GPU ms | p95 frame ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baths 720p | 3616 | 2382 | 2.61 | 30 | 10.15 | 22.9 |
| Baths 1080p | 3571 | 2646 | 2.64 | 45 | 10.47 | 22.3 |
| Baths 1440p | 3458 | 2718 | 2.56 | 76 | 11.76 | 21.2 |
| Baths 2160p | 3440 | 3386 | 2.94 | 100 | 22.40 | 33.9 |
| Freedom 1080p | 3480 | 2544 | 2.62 | 32 | 9.58 | 19.9 |

Compared with f34bd85 in avenue.md, p95 at 2160p increased from 27.6 to 33.9 ms while median GPU time changed by 0.2 ms. Repeat under matched load before assigning a cause. The smaller resolutions stayed within the previous p95 times. No graphics presets or difficulty levels changed.

## Subsequent comparison with CITY-001 and VEH-001

Packaged 68867fd, same hardware, High preset and fixed views. Working set includes Electron processes. Four utilisation samples per scene, rounded. Treat as snapshots rather than minimum requirements or an isolated change in cost.

| View | RAM MiB | VRAM MiB | CPU cores | GPU 3D % | Median GPU ms | p95 frame ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baths 720p | 4314 | 2316 | 2.19 | 42 | 8.81 | 11.5 |
| Baths 1080p | 3571 | 2690 | 2.18 | 65 | 6.78 | 11.6 |
| Baths 1440p | 3570 | 2714 | 2.64 | 100 | 11.81 | 14.6 |
| Baths 2160p | 3550 | 3368 | 2.43 | 100 | 21.83 | 37.9 |
| Freedom 1080p | 3585 | 2543 | 2.22 | 47 | 6.88 | 10.9 |

At 2160p p95 rose from 33.9 ms. The first sample at 720p includes a larger working set than subsequent views. Do not attribute either change to one asset. Measure during a live encounter before increasing the default draw distance.

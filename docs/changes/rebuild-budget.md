# City hardware budget

Run from the main Windows checkout. Reserve the GPU with the shared launcher and leave the package untouched until it exits. This opens a hidden Electron window with an isolated user profile. No captures or game saves remain in the repository.

    $env:WW_PACKAGED='1'
    node tools/gpu.mjs tools/budget.mjs

For a short trial at a single resolution, append 1080. Other accepted heights are 720, 1440 and 2160. Pass the same height list in the same order when comparing two releases. Remove the environment variable for development source. Run the full list before and after a release that changes geometry, shaders, traffic, AI, navigation or startup resources.

## Baseline 63054f8

Fresh city campaign, Abanotubani overlook at (-118.7, 45, 21.2), High quality, RTX 5060 Laptop GPU via ANGLE D3D11, Intel Core i7-14650HX, 24 logical processors. Measurements were taken on the development laptop during other development work. The GPU queue prevented other game tests from running alongside this one.

| Buffer | Working set MiB | Private commit MiB | Dedicated GPU MiB | Shared GPU MiB | CPU cores | 3D busy | Step interval p50 / p95 ms | GPU time p50 ms | Frames |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1280 × 720 | 5195 | 9018 | 4382 | 2182 | 2.25 | 42% | 10.0 / 11.3 | 7.94 | 665 |
| 1920 × 1080 | 5055 | 9202 | 4784 | 2183 | 2.17 | 75% | 10.1 / 11.4 | 7.79 | 707 |
| 2560 × 1440 | 5059 | 9394 | 4833 | 2191 | 2.72 | ~100% | 12.4 / 14.2 | 12.42 | 558 |
| 3840 × 2160 | 5062 | 10091 | 5615 | 2192 | 2.56 | ~100% | 23.0 / 31.0 | 23.00 | 371 |

The observed frame rate for this isolated fixed-step test was 98.66, 99.19, 84.40 and 46.59 updates per second. The scene pass reported approximately 990 calls and 5.2 million triangles at this view. The 4K GPU time alone exceeds the 16.67 ms budget for a 60 Hz frame. Prioritize reducing expensive full-resolution effects and overly complex distant geometry. Diagnose CPU or engine throttling separately before drawing conclusions about lower resolutions.

## What the columns measure

- One game instance resizes progressively from 720p to 4K. Every row verifies both the GL drawing buffer and postprocess read target. The desktop and actual window size remain unchanged. Each size gets 20 warm-up frames followed by a one-pixel readback fence. The timed loop calls the game step hook with a fixed 1/60 s simulation tick and a real draw, yielding through a zero-delay timer. Navigation, actors, weather and HUD remain active. The camera remains at spawn. Timing includes scheduling and driver backpressure. The results describe the test scene only. A moving combat scene, display presentation and a cold launch have different costs.
- Electron lists only its own application process IDs. The Windows sampler totals their resident working sets and private committed bytes, and samples their dedicated and shared GPU allocations through GPU Process Memory counters. Memory columns are the maximum of four samples per row, after warm-up. Working sets can count shared pages twice. Private commit can be backed by RAM or paging. GPU allocations can overlap system memory or appear in several processes. Do not add these columns together. The measurements are observed usage, not recommended minimum specifications.
- CPU cores are process CPU seconds divided by elapsed wall seconds. Divide by 24 on this machine for the fraction of the entire CPU. The GPU column is the average busiest 3D engine attributed to those PIDs per sample. Timing skew can put a saturated counter slightly above 100%. Missing Windows counter data is recorded as null. Timer queries use EXT_disjoint_timer_query_webgl2 to sample GPU execution independently. At baseline 332, 348, 24 and 14 valid query results were available respectively. Avoid comparing small timing differences from one trial. The CPU-side stepMs field includes time waiting for the graphics driver.
- Before declaring a regression, repeat the same run after closing competing heavy workloads. Compare the same quality, resolution order, level, preset and laptop power state. Review the map drive test separately for stalls, and monitor a full play session for peak working set and long-term memory growth. This benchmark reports neither absolute hardware requirements nor worst-case resource use.

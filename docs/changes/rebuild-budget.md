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

## Rebuilt compact city · 3cf6179

The same four-resolution run used the same spawn position, renderer, quality, graphics adapter and 24 logical CPUs. The installed game was held fixed. The two benchmark runs used independent disposable profiles.

| Buffer | Working set MiB | Private commit MiB | Dedicated GPU MiB | Shared GPU MiB | CPU cores | 3D busy | Step interval p50 / p95 ms | GPU time p50 ms | Frames |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1280 × 720 | 4202 | 5656 | 2449 | 719 | 2.24 | 42% | 10.0 / 11.3 | 7.91 | 660 |
| 1920 × 1080 | 4102 | 5895 | 2706 | 627 | 2.25 | 70% | 10.1 / 11.8 | 7.52 | 657 |
| 2560 × 1440 | 3651 | 5631 | 2771 | 647 | 2.74 | ~100% | 10.8 / 16.4 | 12.32 | 540 |
| 3840 × 2160 | 3615 | 6245 | 3443 | 648 | 2.35 | ~100% | 10.7 / 40.9 | 22.94 | 310 |

At 1080p High the sampled dedicated allocation was 2,078 MiB lower (43%), summed working sets were 953 MiB lower (19%) and private commit was 3,307 MiB lower (36%) than on 63054f8. This compares whole builds. See [the scan-residency tests](rebuild-render.md) for the isolated texture changes. Read working-set values in the context of OS trimming and deferred cleanup as the game runs. Decreasing working sets across a sweep do not imply that higher resolution saves RAM.

Fixed-step throughput was 98.50, 97.61, 84.39 and 46.90 updates per second, with 330, 325, 26 and 13 valid GPU queries. At 4K the CPU can queue several quick draws and then wait on the GPU, so reciprocal median step interval overstates sustained throughput. The 3D engine still reached saturation, and p95 was worse in this trial. The memory savings are much clearer than any change in frame rate.

## Survey mode

    $env:WW_PACKAGED='1'
    node tools/gpu.mjs tools/budget.mjs --survey

The tool verifies that the game actually selected survey mode. It keeps the comparison series at the overlook, then returns to 1080p and stages a single on-foot view on the Rustaveli kerb looking toward the column in Freedom Square. It stows the weapon first. This view includes the effects of previously having run at 4K. To omit the prior 4K resize, pass --survey 1080 for a fresh profile with just the spawn and street measurements.

### Survey results · 3cf6179

The check confirmed survey mode, the same spawn coordinates and the same GPU on High. The street trial ended at (-801.91, 22, -626.84).

| Site · buffer | Working set MiB | Private commit MiB | Dedicated GPU MiB | Shared GPU MiB | CPU cores | 3D busy | Step interval p50 / p95 ms | GPU time p50 ms | Frames |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Overlook · 1280 × 720 | 4145 | 5658 | 2433 | 718 | 2.26 | 42% | 9.9 / 11.3 | 8.45 | 663 |
| Overlook · 1920 × 1080 | 4065 | 5905 | 2697 | 624 | 2.19 | 71% | 9.9 / 11.1 | 7.00 | 671 |
| Overlook · 2560 × 1440 | 3626 | 5670 | 2757 | 634 | 2.71 | ~100% | 11.4 / 14.4 | 11.99 | 585 |
| Overlook · 3840 × 2160 | 3606 | 6176 | 3430 | 647 | 2.38 | ~100% | 10.8 / 38.3 | 22.34 | 300 |
| Freedom Square · 1920 × 1080 | 3523 | 5411 | 2534 | 662 | 2.16 | 49% | 9.0 / 10.3 | 6.44 | 720 |

Fixed-step throughput was 99.02, 100.98, 87.33, 48.28 and 109.14 updates per second in table order. The corresponding GPU query counts were 330, 331, 26, 12 and 359. At 1080p the compact and survey overlook trials differed by 37 MiB of working set and 9 MiB of dedicated allocation, small differences for single-run sampling. At the staged street corner, the scene pass reported 866 calls and 1.91 million triangles compared with 953 calls and 5.16 million triangles at the survey overlook. This cheaper view does not establish a route-wide performance gain. At 4K both layouts remained GPU-limited.

## Street pass on 99f610c

Packaged survey mode, High. Same laptop and fixed-step method as above. The first four rows share one process and increasing resolutions. The fifth row returns to 1080p after 4K. The last two rows are an independent 1080p launch in a fresh profile.

| Scene | Working set MiB | Dedicated GPU MiB | CPU cores | 3D busy | Step p50 / p95 ms | Median GPU ms | Timing queries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Overlook 720p | 4130 | 2315 | 2.28 | 41% | 9.9 / 11.3 | 8.32 | 330 |
| Overlook 1080p | 3934 | 2690 | 2.18 | invalid | 9.9 / 11.2 | 6.69 | 330 |
| Overlook 1440p | 3613 | 2743 | 2.66 | 100% | 10.4 / 14.5 | 11.57 | 27 |
| Overlook 2160p | 3574 | 3399 | 2.65 | 100% | 18.0 / 33.1 | 21.13 | 20 |
| Freedom Square 1080p after 4K | 3495 | 2527 | 2.16 | 22% | 16.8 / 27.9 | 9.74 | 274 |
| Overlook 1080p fresh | 4127 | 2480 | 2.27 | 63% | 10.0 / 11.6 | 6.72 | 305 |
| Freedom Square 1080p fresh | 4019 | 2503 | 2.19 | 46% | 9.6 / 11.0 | 6.28 | 325 |

Windows reported an impossible 4.57e13 percent mean for one engine row. The probe now counts valid samples, tolerates counter skew up to 110 percent and returns null below three valid samples. Both repeat rows had four valid samples. These counters and the independent WebGL timer queries measure different things. The square was slower following the 4K pass. This test cannot attribute that difference to resizing, clock speeds, other work or a persistent issue. The fresh 1080p trial did not reproduce the slowdown. 4K is still GPU limited. See [the controlled pass comparison](street-cine.md) for the isolated renderer change.

# District integration · 28 December 2026

Start with the [player guide](../CITY.md). For development see [clearance and migration](district-manager.md), [map](district-map.md), [control](district-control.md), [street network](district-lanes.md), [residents](district-sidelife.md), [Metro](district-metro.md), [summit](district-summit.md), [story](district-gates.md), [stock](district-goods.md), [Nardi](district-nardi.md) and [visual review](district-visualreview.md).

## Reproduce

    node --test --test-concurrency=3 tools/*-test.mjs tools/test-uptown.mjs src/ai/test/tactics.mjs
    node --no-warnings tools/district-clearance.mjs
    node tools/lanes-ground.mjs
    node tools/gpu.mjs tools/test-grid.mjs
    node tools/gpu.mjs tools/test-caches.mjs
    node tools/gpu.mjs tools/test-survey.mjs --map --views
    node tools/gpu.mjs tools/budget.mjs --survey

Set WW_PACKAGED=1 in the shell for packaged GPU tests. Use the shared queue with isolated profiles. Clear the variable before baking. Changes to city bounds require rebuilding navigation with node tools/gpu.mjs tools/bake-start.mjs survey --nav-only --verify before release.

The first cache trial exposed a western recovery clamp inside Kostava. The old executable left the player 14.14 m away. Survey limits now include every centreline point plus the barrier width and one terrain step. The 80,314 clearance samples check the player margin as well as collision, including 84 positions near caches. The 378 pairs cover representative pins. Neither check simulates moving traffic.

Packaged 8bfa2d3 took the scout 5,851 m to Vera and back with 100 player and 320 vehicle health, no incidents, no errors, 105 of 642 detail cells loaded at peak. The script places the player once and then uses controls. It skips most rendering. This run predates the Kostava clamp correction and follows the main road. Separate isolated side-road trials checked both directions. The grid test reached five switches and tripped 15 lamps at one cabinet. Sampled local light went from 0.568 to zero and recovered after repair.

## Windows measurements

Package e805887 with the summit and caches, before the recovery margin change. RTX 5060 Laptop, High, 100% render scale, one process tree resizing in sequence. Fixed camera with controlled simulation. The two memory columns show process working set and dedicated GPU memory in MiB. They are observations, not minimum requirements.

| View | CPU cores | GPU 3D % | Median GPU ms | RAM | VRAM | p95 frame ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baths 720p | 1.99 | 13 | 11.37 | 3862 | 2378 | 35.7 |
| Baths 1080p | 2.03 | 20 | 12.56 | 3670 | 2615 | 35.2 |
| Baths 1440p | 1.93 | 28 | 13.64 | 3636 | 2686 | 35.3 |
| Baths 2160p | 2.08 | 77 | 20.18 | 3439 | 3367 | 32.8 |
| Freedom 1080p | 1.79 | 19 | 9.43 | 3426 | 2599 | 32.1 |

GPU utilisation uses just three or four valid samples per view. One 4K sample was invalid. Treat utilisation as approximate. The earlier 8bfa2d3 1080p Baths probe measured 20.8 ms p95 and 12.04 ms median GPU time. Frame pacing varied considerably even when GPU time was similar. Profile foreground driving and combat before promising a frame rate. The Baths view submits about 5.2 million triangles versus about 2 million at Freedom Square.

## What to tackle next

Fill the exposed sides of the courtyard and dispatch gates without blocking pedestrian and mission paths. Close the grass gaps around Lermontovi. Add traffic to side streets only after junction yielding works. Full-scale Metro compresses station access and pauses surface simulation. The summit is a carriage viewpoint. Later operations need coordinated world transforms, mission navigation and activation rules to remove scene changes. Keep the existing difficulty and avoid skipping the authored opening scenes.

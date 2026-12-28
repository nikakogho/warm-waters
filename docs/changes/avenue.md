# Last Dispatch on full-scale streets

Runtime f34bd85. The compact layout and standalone replay still use the authored Rustaveli level. Full-scale campaign play uses src/city/avenue.js in the existing world. After Lamp Nine the active gate saves the player's entry into street play. Once the gate accepts, there is no away receipt, child renderer, separate level or loadout change. The ordinary campaign receipt pays once upon safe handover. Roll Call is still needed for control.

## State and encounter rules

The street version is a new staging of the same story. It uses the two original notes, the radio and Rustaveli Metro exit. It has three guarded field chests along the avenue instead of replicating the standalone cinematic, all its tents, its full 17-man roster and its dedicated vehicles. Nine additional guards work alongside ordinary posts, the armoured patrol and the six limited pursuit slots. Dispatch guards use normal sight and sound even for holstered players within 22 metres. Pilfering equipment in view can generate a report. The game warns about the cordon on approach.

City checkpoints store chapters.avenue with running, bits and roster. Bits 1 and 2 mark the two papers in either order. Disconnecting the set after both sets bit 4. Zero health indicates an eligible vacancy. A negative value excludes a surrendered guard from resupply. Live health persists, but individual patrol positions and surrender poses within this detail are not persisted across a cold restart. Story progress is restored after city systems. Avoid checking the live roaming flag in the early restore path.

The dispatch desk in posts.js supplies the three teams from the same eight-person pool as other occupied posts. The shared roadhead is the first rifleman's position. Completing the operation recalls pending troops. The two paper chests and radio are merged visual props with no additional collision. City layout switching and resistance lifts are blocked during this operation. Ordinary Metro, vehicles, power switches and street alarms remain active.

## Checks

    node --test tools/avenue-test.mjs tools/doorsteps-test.mjs tools/posts-test.mjs tools/dispatch-intel-test.mjs
    node --no-warnings tools/district-clearance.mjs
    node tools/gpu.mjs tools/test-avenue.mjs
    node tools/gpu.mjs tools/test-avenue-resume.mjs
    node tools/gpu.mjs tools/test-intercept.mjs

Set WW_PACKAGED=1 for the Windows build. Use separate profiles and the shared GPU queue. The walkthrough grants earlier progress, moves by keyboard into the gate, stages the four approaches, freezes AI during object checks and suppresses the note modal. It uses real hold input and verifies the same world and a paid receipt. A first attempt remained blocked at the turn-in under alert. The passing run holstered and simulated waiting for the search to end. The intercept test stages casualties and an explosion event on a moving truck and checks its two troop losses and map cleanup. See [relief](relief.md) for route limitations and [operation stage](operation-stage.md) for other chapters.

Next test a full stealth approach without staging positions. Pay particular attention to search duration, the northern checkpoint, abandoning the radio area mid-fight, a quiet walk to the Metro and the role of the two existing guards at Parliament.

## Resource check

Packaged f34bd85 on RTX 5060 Laptop. Use WW_PACKAGED=1 with node tools/gpu.mjs tools/budget.mjs --survey for the same High fixed-camera test. Process working set and dedicated GPU memory in MiB. The probe resizes one session. RAM may fall when cached resources are reclaimed. The percentages cover only three or four valid Windows utilisation samples per view and are approximate. These snapshots exclude staged mission preloading.

| Scene | Working set | VRAM | CPU cores | GPU 3D % | Median GPU ms | p95 frame ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baths 720p | 3867 | 2316 | 2.42 | 21 | 11.14 | 23.8 |
| Baths 1080p | 3692 | 2679 | 2.38 | 29 | 11.87 | 23.4 |
| Baths 1440p | 3659 | 2703 | 2.40 | 44 | 12.89 | 23.0 |
| Baths 2160p | 3477 | 3416 | 2.85 | 100 | 22.20 | 27.6 |
| Freedom 1080p | 3485 | 2543 | 2.47 | 24 | 10.74 | 20.7 |

Only 18 GPU timing samples resolved at 4K, compared with more than 270 at each lower size. 4K is GPU limited here. For a representative budget during operation handoff, see the separate [Vera and Cups measurements](operation-stage.md). Do not project the idle street figures onto a firefight.

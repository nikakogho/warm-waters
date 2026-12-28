# High-resolution frame cost

At 3840 × 2160 High the renderer now skips the MSAA resolve of the backdrop depth immediately before clearing that depth. It still resolves the colour and the near scene. A closed aperture passes the HDR source directly to grading and bloom. The final shader adds the bloom pyramid with the same non-premultiplied alpha factor used by Three r180. Keeping the source pristine matters because reflections and temporal AA sample it on subsequent frames. Shots with an active aperture still render the depth-of-field gather. Presets, output dimensions and effect sampling rates stay unchanged.

Run from a development checkout with Git history and no WW_PACKAGED variable.

    node tools/gpu.mjs tools/cine-ab.mjs

The test imports the scene and post passes plus grading shader from b9258c8, removes its two local modules on exit, and alternates those passes and the current passes on one frozen surveyed overlook. The test uses the same loaded scene, renderer and full-size targets for both paths. It samples full render GPU time with disjoint timer queries in eight blocks of ten frames, dropping disjoint blocks. Captures go to shots/milestones/cine-before.jpg and cine-after.jpg. The pixel comparison uses the uncompressed 4K output.

| Path | Queries | p25 ms | Median ms | p75 ms |
| --- | ---: | ---: | ---: | ---: |
| b9258c8 passes | 40 | 19.93 | 20.89 | 22.31 |
| Fused grade | 40 | 18.69 | 19.53 | 20.74 |

On the development laptop the two shots looked alike. Maximum absolute channel change was 1 on the 0–255 scale, mean 0.005. No GL or game errors. The measured 6.5% drop still leaves this view above a 60 Hz frame budget. A single still overlook does not measure presentation, simulation, cinematic focus changes, combat or the full route. Recheck the blend factor and source history if upgrading Three.

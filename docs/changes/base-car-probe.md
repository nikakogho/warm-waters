# Driving into a manned base

`node --no-warnings tools/gpu.mjs tools/test-base-car.mjs [--site=mast] [--sim]` (not run yet, waiting for the graphics queue). `--sim` skips pictures; otherwise they go to `shots/bases/car-<site>-*.jpg`.

Given to the player: free roam, the tier-1 pass, a saloon at the foot of the ramp and one start beside it. The rest is keys: walk to the reader, E, walk back, E into the car, wait until the officer's walk leaves the lane, drive in, stand 3 s under fire, back out. No god mode or health edits.

Fails when: a prompt is missing, the reader raises suspicion, the car hits something above 3 m/s, nobody notices or shoots, inner gates open, or the player or car is lost. The output always holds health and hull lost, shots by weapon, broken windows, flat tyres, killed soldiers, alarm and wanted state, so a death is reported as a finding and not as a broken script.

`tools/base-car-test.mjs` checks the same key logic on the CPU with the real Mast ramp, gate and car body, without soldiers: up, stop before the inner officer's walk, back out, lane kept within 2.4 m, no bump.

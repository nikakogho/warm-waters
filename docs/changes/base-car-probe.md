# Driving into a manned base

`node --no-warnings tools/gpu.mjs tools/test-base-car.mjs [--site=mast] [--sim]`. `--sim` skips pictures; otherwise they go to `shots/bases/car-<site>-*.jpg`.

Given to the player: free roam, the tier-1 pass, a saloon at the foot of the ramp and one start beside it. The rest is keys: walk to the reader, E, walk back, E into the car, wait until the officer's walk leaves the lane, drive in, stand 3 s under fire, back out. No god mode or health edits.

Fails when: a prompt is missing, the reader raises suspicion, the car hits something above 3 m/s, nobody notices or shoots, inner gates open, or the player or car is lost. The output always holds health and hull lost, shots by weapon, broken windows, flat tyres, killed soldiers, alarm and wanted state, so a death is reported as a finding and not as a broken script.

`tools/base-car-test.mjs` checks the same key logic on the CPU with the real Mast ramp, gate and car body, without soldiers: up, stop before the inner officer's walk, back out, lane kept within 2.4 m, no bump.

## Result, one run on 2986440 (main 1240851), Mast, rebel, about 7 in the morning
Passed. The reader opened the gate and the garrison stayed calm. In the car: 4.5 s from 75 m to the stop at z=47, first sighting as it stopped, first shots within 3 s, alarm after 3.5 s. Backed out to z=74 after 8.9 s inside and on the ramp. 136 shots (93 rifle, 25 machine gun, 17 pistol, 1 sniper): health 100 to 96 (lowest 92), hull 320 to 199, 3 windows, no flat tyre, engine whole, nobody run over, no bump, inner gates shut.

Seen: the hint still says "Steal from behind, pass 2" at the wheel under fire. Three earlier runs failed in the script itself: with drawing switched off before the first frame the weapons never finish warming up and take no input.

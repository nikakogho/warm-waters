# Street witnesses and rain gear

In the surveyed city, a loaded relief truck passing a calm walker in sight can give their district one resistance sighting. The walker stops and turns, and a free-handed companion points. Empty trucks, disabled drivers, alarmed walks and people on crossings give no report. Rain and darkness reduce sight. The resistance ledger checks the live dispatch number and owns deduplication across saves. Street attention and conversations are transient.

A road inspection draws attention without revealing the relief route. A spike-strip impact or fort alarm scatters locals. After fleeing, walkers hold back before they resume errands or accept courier work. During curfew groups hurry home in occupied streets. In liberated districts they can linger for evening conversations.

Solo walkers sometimes exchange the shopping bag for a rain umbrella. Changes to an existing prop wait until the walker is over 24 m away, so a walker followed continuously may keep their umbrella open or stay bareheaded across a weather transition. No indoor or mission actors are added.

## Cost and checks

The ten-rig pool is unchanged. Each visible umbrella uses one draw and 332 triangles with vertex colours, one shared material and up to three cached geometries. The distance cutoff is 55 m. The witness poll spends up to two line-of-sight tests every 0.45 seconds across both event types, only near a matching vehicle. No extra saved routes, textures or simulation for distant groups.

Run `node --no-warnings --test tools/curbside-test.mjs tools/pedestrians-test.mjs tools/resistance-test.mjs tools/survey-life-test.mjs tools/sidecars-test.mjs` for 42 passing checks. Run `node tools/gpu.mjs tools/test-curbside.mjs` for the staged rainy Freedom Square check. It emits inspection and spike-strip events beside an actual walker, with the game simulation handling attention and flight. The check passed on route 8 with a holstered weapon and zero game errors. The walker watched the stop, then panicked when the trap fired. A ray test against the live truck was outside this probe. The generated frame goes to `shots/milestones/curbside.jpg`.

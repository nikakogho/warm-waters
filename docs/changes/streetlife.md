# Street witnesses and rain gear

In the surveyed city, a loaded relief truck passing a calm walker in sight can give their district one resistance sighting. The walker stops and turns, and a free-handed companion points. Empty trucks, disabled drivers, alarmed walks and people on crossings give no report. Rain and darkness reduce sight. The resistance ledger checks the live dispatch number and owns deduplication across saves. Street attention and conversations are transient.

A road inspection draws attention without revealing the relief route. A spike-strip impact or fort alarm scatters locals. After fleeing, walkers hold back before they resume errands or accept courier work. During curfew groups hurry home in occupied streets. In liberated districts they can linger for evening conversations.

Solo walkers sometimes exchange the shopping bag for a rain umbrella. Changes to an existing prop wait until the walker is over 24 m away, so a walker followed continuously may keep their umbrella open or stay bareheaded across a weather transition. No indoor or mission actors are added.

## Cost and checks

The ten-rig pool is unchanged. Each visible umbrella uses one draw and 332 triangles with vertex colours, one shared material and up to three cached geometries. The distance cutoff is 55 m. The witness poll spends up to two line-of-sight tests every 0.45 seconds across both event types, only for matching vehicles. No extra saved routes, textures or simulation for distant groups.

Run `node --no-warnings --test tools/curbside-test.mjs tools/pedestrians-test.mjs tools/resistance-test.mjs tools/survey-life-test.mjs tools/sidecars-test.mjs` for 47 passing checks. Run `node tools/gpu.mjs tools/test-curbside.mjs` for the staged rainy Freedom Square check. It emits inspection and spike-strip events beside an actual walker, with the game simulation handling attention and flight. The check passed on route 8 with a holstered weapon and zero game errors. The walker watched the stop, then panicked when the trap fired. A ray test against the live truck was outside this probe. The generated frame goes to `shots/milestones/curbside.jpg`.

## Connected errands and remote sightings

Commit 051b69b joins 18 pairs of compatible straight solo walks, sampling the gap at 25 cm intervals on the paved band, away from job boards, crossings and other fixtures. One walker covers both segments. The redundant return segment retains its old save index but spawns nobody. An older save still loads, although a person on a changed return segment can appear farther along the street. These are longer pavement walks, not a general pathfinder. The separate road crossing actors still wait for traffic.

The runtime found 30 suitable window stops among 237 surveyed storefronts, including 18 food destinations. Dry daytime shoppers face the matching display and pause. At a cafe, wine cellar or bakery they come away with a market bag. The transfer is implied, with no interior shop visit or persistent purchase. A local waves at a rescued parcel and bystanders scatter if the soldiers seize it.

Offscreen pedestrian positions now use the same two-ray budget to notice loaded relief trucks. Only scheduled, calm walkers qualify. An alarm near an unloaded walker prevents reports while the street is unsafe. No new character, path job or save field. The 300 s street-watch run recorded Rustaveli and Vera sightings before an interception.

The Electron probe `node tools/gpu.mjs tools/test-errands.mjs` sets midday, holsters the weapon, disables enemy AI and places a shopper just before their assigned stop. Route 0 paused at a wine shop and walked away carrying groceries. No errors. Reviewed `shots/milestones/errands.jpg`. The four pavement and traffic suites plus resistance passed 47 checks, including both directions of every joined walk and a distant witness after a fort alarm.

# Continuous city integration review

Branch city/manager. The integrator applies commits to main and owns release. Use docs/LOG.md for final build numbers. The new campaign has a single city scene and physics world. Its authored northern streets are a compressed extension. The separate chapter maps remain available for replay.

## Invariants

- Use world.MAP.city for campaign checks. world.map follows the active chapter for Sololaki stealth. Do not make the Baths inherit bunker visibility from a global power system. Each occupied watchtower needs its own spawn and platform.
- Story checkpoint and Continue data for campaign play are isolated from standalone saves. Do not mix the story checkpoint with the campaign envelope, which also carries prior liberation, convoy and radio job state.
- Keep ambient traffic separate from ai.enemies. Current story objectives, reinforcement logic and checkpoint validation assume all non-reinforcement enemy IDs belong to the active garrison.
- The Metro and movement tests share the GPU. Run one at a time through node tools/gpu.mjs. Use WW_PACKAGED=1 to exercise the installed build with a disposable profile.

## Directed acceptance

- node tools/gpu.mjs tools/test-city-switch.mjs passed on the integration checkout on 28 December. It stages 15 garrison kills, positions the player near the flag, holds E, and confirms continued play. At the staged Betlemi meeting, the player remains in free roam until E. All 14 Stairs soldiers, three radios and the generator load in the same world. It checks watchtower separation, daylight outside the Baths, and standalone save isolation.
- The switch test then opens the Continue URL in the same disposable profile. It recovered the exact meeting position, roof phase, 75 HP, a 293 HP scout, and four weapons including a pistol with two rounds. It does not exercise the main menu button or prove mission difficulty.
- For player movement and feasibility see tools/test-city.mjs and the traversal agent notes. The results above use staged positioning. They do not establish a continuous input-only campaign clear.
- node tools/gpu.mjs tools/test-city-jobs.mjs passed on the integration checkout around 199bbb6. The test positions Tako near the long roof, stages tags and freezes the Stairs garrison through extraction. E cuts power and recovers all three radios. The test then resumes garrison updates, with damage still suppressed. It checks the collision floor at each cabinet and finds a nearby place to stand with line of sight, verifies grounded feet, holds E, and checks the resulting relay events in order. Liberty Square, Rustaveli, Vera Park and Mtatsminda all worked. The two street repeaters sent alerts. After the search, the serialized save had all four relay bits and the roaming state. No renderer errors.
- An earlier trial left the garrison frozen throughout and could not save after Roll Call. Restoring normal updates after Stairs let the save succeed. Keep live defenders after extraction and give the convoy time to calm down. The test reads the serialized saved job. It does not launch a separate post-Roll Call session.
- The switch test predates the live contact mesh. Run it again against the current package when changing the meeting, defenses or save format. Use traversal evidence in docs/changes for actual no-damage-suppression routes.

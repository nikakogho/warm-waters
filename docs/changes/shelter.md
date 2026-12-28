# Lamp Nine in the full-scale city

The covered Vera gate leads into the existing city scene. The short shaft transition moves the player from pavement to the foot of the ladder through a fade. The shaft itself is capped below the terrain. Hold E at the base to return, including before the mission is finished. Gate entry saves a quiet checkpoint. The compact city and standalone replay keep the original Vera level.

## Scene and mission

- `src/city/shelter-geometry.js` translates the original bunker to [-1857, -14, -2204]. It includes the diesel hall at -15.5. The city shares its static collision and navigation grid with the bunker. The two disconnected components are both eligible for enemy movement via `world.navAreas`. Removing that list can silently snap soldiers onto public streets above the rooms.
- Room meshes, scanned props and the two lighting volumes initialize on first descent. The baked illumination uses about 23.86 MiB of texture data. The CPU geometry test measures these uploads. It does not measure total VRAM. Textures stay resident for later visits.
- `src/city/shelter.js` owns the gate, eleven guards, two story actors, plan, five optional notes, switch, torches, loudspeaker broadcast and return. The city version condenses the standalone staging. Gia and Vetrov are protected conversation actors. The original park cinematic, camera network, door puzzles and alternate escape ending remain in standalone replay.
- `chapters.shelter` stores mission progress, guard health, power and read notes. The plan, Gia, key and completed broadcast advance the mask through 1, 3, 7 and 15. The broadcast restarts at the desk after a reload partway through. Return after the broadcast issues the normal chapter receipt. A later visit should never award it twice.

## Checks

Run `node tools/shelter-geometry-test.mjs` for collision and the lighting swap. Run `node tools/gpu.mjs tools/test-shelter-city.mjs` for the campaign route. The latter stages prior receipts, walks through the gate, freezes enemy decisions after deployment, places the player by each interaction and uses held E. It suspends audio output to accelerate the real decoded broadcast on its simulation clock. After the receipt it restores the active operation, unfreezes enemy decisions and approaches the duty guard. At close range the guard may surrender. This test does not establish combat balance or assess spatial audio. Screenshots go under `shots/milestones/vera-city-*.jpg`.

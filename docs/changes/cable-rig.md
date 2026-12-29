# Cable trolley and hand contact

The old camera-relative fists floated around the wire. The crossbar now has a rounded grip, a stop at each end and a pair of side plates around a flanged sheave. Both wrists follow that bar. Looking up, down or behind rotates the view independently. The first-person assembly hides during binocular use and on dismount.

src/player/movement.js exposes the current ride for reading. No travel timing, damage, input or boarding rules change. src/player/cable-rig.js follows the same 18 straight spans and 1.2% sag as src/world/climbs.js. Update both if cable geometry changes. The wheel is unanimated. One lazy mesh, 2,400 triangles and one additional draw in view. Uses the existing first-person arms and no new textures.

Run node --test tools/cable-rig-test.mjs to check locking through free look, joint distances, camera framing, binocular return and mesh reuse. Run node tools/gpu.mjs tools/test-city-mast-climb.mjs to inspect shots/milestones/city-climb-cable.jpg. This fixture stages previous progress and defeated guards to isolate the whole traversal.

The joint mast traversal passed in development with the new crossbar visible in the ride screenshot. The pulley is above frame when looking downhill. Nineteen cable, weapon and flight CPU checks passed.

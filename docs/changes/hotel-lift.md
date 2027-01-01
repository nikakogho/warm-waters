# Iveria scenic lift

The game's tower has three stops, the lobby, the nineteenth floor and the roof. The intervening floors are scenery. The bronze framing, timber car, destination panel and glass rear wall are an original design. The stop heights and the mechanics are fictional.

## Riding

At the rear of the lobby, call an absent car with E at the brass button to the right of the doors. Walk into the open car and look at the two illuminated buttons below the window. The lower destination is on the left, the higher one on the right. Aim at the desired button and press E. Look around during the ride. When the doors open, turn around and walk out. The car waits for another call. It does not take prisoners or escorts.

## Collision and recovery

The cab uses the same scene movement convention as the funicular. The player's horizontal position is retained while the cab and player move vertically along a continuous eased trajectory. Walking resumes once the landing opens. The physical shutter collision stays engaged throughout a trip. A floor pad and ceiling at each landing give the ordinary walking motor a stable surface without rebuilding the world's collision tree. The pads have no rendered triangles. AI and portable props do not ride. A live guard blocking the door prevents departure.

Checkpointing requires grounded walking. Reloading a stopped passenger opens that landing. An interrupted ride resumes at the most recent valid checkpoint. No moving floor state enters campaign saves.

## Asset comparison

- [Simple Elevator with Animation by lhaegy.fu](https://sketchfab.com/3d-models/simple-elevator-with-animation-770488a2f94a453fb90a7445bda63cd0) lists 5.2k triangles and CC Attribution. Pre-authored animation would still need synchronizing with the three physical shutters.
- [Passenger Elevator Cabin on Mint](https://mint.gg/free-3d-models/passenger-elevator-cabin) lists CC0 and one mesh with three textures. Its fixed shell would require cutting the panoramic rear and separating the doors.
- [Elevator by Poly by Google](https://poly.pizza/m/aZ7y77mq_u6) is a stylised CC Attribution model. It offered little advantage over the existing hotel material atlas.

No third-party lift assets were imported. Cab meshes and panel textures are built lazily within 145 metres of the tower.

## Tests

Run `node --test tools/hotel-lift-test.mjs tools/hotel-architecture-test.mjs` to exercise all six directed rides, interlocks, checkpoint recovery and walking surfaces in a rotated tower. Run `node tools/gpu.mjs tools/test-hotel-lift.mjs` after the survey bake for the integrated walking, panel, interrupted reload and rooftop return proof. Captures are local in `shots/hotel-lift`.

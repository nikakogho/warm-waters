# Two optional descents

Main commit f9a1714 uses the flight controller in df41e8e. Only the launch rail is marked. The raised cross and arrows were removed in 18a9072. The physics, free look, opening time, sound and hands belong to the flight controller. No new collision meshes or nav bake are required.

- One More Turn. Take the relay radio on the 70 m balcony. Face the striped west rail between the ladder and cable, then hold E. Glide straight ahead and open the parachute with Space at the signal. The aim point is (-195, 12) in X/Z. The original cable still works. Landing off target does not block the objective. Reach the operator under the wheel to finish.
- Full-scale city after The Stairs. Ride up the funicular. Walk about 12 m left from the upper station towards the striped railing. Press E to launch down the slope. Opening at the signal on a straight glide brings you down beside the lower station road. The operator remains available by taking the funicular again. The jump is unavailable during other active operations.
- The city starts the flight on the outside of the summit railing, beyond the invisible retaining wall. A safe landing disconnected from the street grid returns the player to the lower station. Crashing or failing to open a parachute can still kill the player. The location check uses one bounded path query upon touchdown.

## Checks

Run node --no-warnings --test tools/mast-jump-test.mjs for eligibility, a refused launch, reset and retry. Run the following scripts one at a time via node tools/gpu.mjs.

- tools/test-mast-jump.mjs first exercises all three ladders, the cable and final objective with a staged base and invulnerability. A second run places the player by the radio, freezes enemy decisions and uses normal E and Space inputs. Landing at (-197.25, -4.08, 12.13) left full health and a nav route to the wheel. It checks a mission restart, without simulating a complete death and disk reload. Reviewed shots/milestones/andza-1.jpg and andza-2.jpg.
- tools/test-summit-jump.mjs stages roaming and lower station approach. It uses the real ride, skip, lateral walk, E launch and Space at world height 220. The trial landed at (-1440.99, 77.51, -798.05), 7.2 m from the street centre. Reviewed shots/milestones/summit-jump-hillside.jpg and summit-jump-ground.jpg.
- tools/test-flight.mjs separately checks the no-parachute crash. The probes cover fixed inputs. They do not establish combat difficulty, safe approaches from every direction or complete coverage of off-map recoveries.

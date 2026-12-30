# Lermontovi under fire

Run `node tools/gpu.mjs tools/test-red-rug.mjs` in development, or append `peek`, `rug` or `street` for a single run. Each run starts a fresh Stairs session on Rebel. The probe advances the story to roaming, sets afternoon, warms the district, then stages the player on Lermontovi by the picket. It requests a pistol and tries to fire skyward. The final probe renders five startup frames so weapon prewarming completes before it checks for the player shot. The probe checks real garrison sightings and enemy fire before branching. Movement from the staged start uses controls with live enemies, damage, healing and collision. There is no rescue teleport in these runs.

## Initial detection-only observations

These early samples skipped weapon prewarming. The player was spotted and fired upon, but the attempted sky shot did not fire.

| Branch | Observation |
| --- | --- |
| Straight through both arches | 7/7 waypoints. 54 HP at the turn, 6 at the far mouth. Died within two seconds of stopping there. |
| Stay on the street for 55 more metres | 6/6 waypoints. 48.5 HP at the turn, 2.5 low, recovered to 14 HP at the pause. Heat 5. |
| Stop behind the inside right pier of the second arch | 9/9 waypoints. 67 HP in cover, peeked for 0.2 seconds, returned and recovered to 75 HP. Heat 5. |

The first two runs used the working tree at ff46d18. The third ran at 536bb39 with expanded sight logging. Patrols and shots vary independently and the two branches end at different places. These are individual outcomes, not comparative survival rates. A combat death is recorded as an outcome. A living player blocked short of a waypoint, missing pursuit at the branch or an automatic rescue fails the probe.

The peek run checked unobstructed eye-to-eye lines to living enemies within 110 m. This measures potential exposure, not a firing decision. There were no lines behind the pier at local (34.8, 2.9). At (34.8, 0.75) the Lermontovi patrol had a line at 36 m and four Liberty picket guards had lines at 52–64 m, all in combat. Returning behind the pier broke every line. Four seconds later a pursuing Lermontov picket guard had a line from 15 m. This is temporary cover. The final version adds two yellow, white-banded pots on the inner pier. The shelf is decoration only, with no new colliders, path changes or combat adjustments.

## Native verification after adding the cue

Ran the peek route on the development build with rendered warmup. A pistol shot registered at 1.27 s, the picket spotted the player at 1.72 s and enemy fire began at 2.65 s. The player passed all nine points with no rescues or game errors. Both Lermontovi patrol guards and three Liberty guards had a line at the peek. None had one immediately after the retreat. The player ended at 25 HP, heat 5. The street and straight-through samples above have not been repeated with the sky shot.

The peek route writes `shots/milestones/red-rug.jpg` when it reaches the middle of the court. Low health washes out the yellow, but the raised pair to the right of the red rug remains distinct from the single terracotta pots on the ground.

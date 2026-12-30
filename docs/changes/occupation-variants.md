# Local guard routines

## What the player can learn

The fourteen street posts share four plans. The camp, box, kiosk and fenced yard already give each lot different cover and different sleeping positions. The pavement guard used to walk the same five stops at every one. A shorter patrol that never reaches the far corner gives the player a reliable side to approach. A full crossing leaves a longer opening behind the guard. The watch at the entrance faces the opposite lane at selected posts. The telephone still brings actual riflemen from a neighbour.

The five larger forts already have distinct relief rosters and specialized objectives. Vary how long their sentries leave the alarm, console and phone unwatched by changing where each patrol turns. Preserve the station numbers so wounded replacements, surrendered men and surviving truck passengers keep their original duties.

| District | Prison | Military base |
| --- | --- | --- |
| Baths | A guard pauses in the middle of the courtyard. The long screened service lane gives cover to someone who follows the other patrol. | The second officer stops on the central road. A service guard covers the western lab door. |
| Stairs | A short patrol guards the staff entrance. Ringing the bell can draw the yard patrol away, while a heavy stays in the hall. | The outer guard turns back halfway through each leg. Wait for him to head north before entering at the wicket. |
| Liberty | The papers officer checks the service hall. A crossing rifle stays near the cells when the yard bell rings. | The outer officers cross in opposite directions and a heavy guards the fence. |
| Rustaveli | The rear patrol doubles as the eastern lookout. Its long walk leaves the shorter hall patrol exposed. | The inner officer rarely leaves the reader. A breach draws the crossing sentry away from the side door. |
| Vera | The gate officer faces the approach. The service sentry stays near the wing during a diversion. | The inner ring starts behind the vault. The first officer pauses by the main checkpoint. |
| Mast | A heavy guards the rear walk. The courtyard sentry seldom reaches the west side. | The hall heavy holds his post during an outer breach. The third pass travels the full perimeter of the vault. |

## Boundaries and checks

Use only ordinary infantry roles. The AI gives officers a pistol, riflemen their standard rifle, heavy guards an LMG and the tower watches their sniper rifles. Base and prison officers use their local alarm circuit, so damaging the circuit disables the call. A flank guard ignores a scripted diversion and still reacts normally to sightings, nearby fighting and independent noises.

Do not add patrol slots, detection rays, random reinforcements or separate save state. Fort replacements still arrive on the existing transport. Deaths and surrender remain persistent. A prison is complete after all twelve people escape. Freeing the first prisoner alone leaves the garrison active. Once all twelve escape, surviving ground guards leave one at a time as soon as the fighting stops. They remain visible on their way out. Tower sentries retire out of sight.

Run `node --test tools/occupation-variants-test.mjs` for the authored circuits, guard counts and collision checks. Run the prison and base navigation tests against the current survey geometry and check the live mission routes before release. Capsule clearance by itself does not guarantee a connection to the city's navigation graph.

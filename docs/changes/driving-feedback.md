# Owner's driving feedback, put together

Four pieces, each with its own note: `side-routes.md`, `road-bumps.md`, `army-presence.md`, `giant-buildings.md`. Found while testing them together:

- **Drivers look ahead** (`meets` in `city/life.js`): civilian cars and calm patrols stop when the player comes the other way on their side, round a bend too. A stream of the new cars sent through the bend at 178 m hit the test car in 4 of 4 runs before and 0 of 4 after. Patrols do not wait once the player is wanted.
- **No braking for whoever follows**: the older rule that stops traffic before a sharp bend also fired for a player driving behind. Now only for one who comes the other way.
- **Patrols keep their side in sharp bends** (`inLane` in `city/supply-road.js`): 0.6 m from the middle before at Vera, 2.6 m now. The regular convoy keeps its old route, because a junction on it did not take the change.
- `survey-scout` stands at the kerb instead of the middle of the road.
- `test-scout-long` drives on the right, slows for checkpoints, queues, and fails after 40 s in a jam. `test-survey` and `test-scout-trip` allow for the start at the kerb.

Checks on this version: 1088 CPU tests, district clearance, Vera 60, tactics 11, army presence, traffic crash, survey, scout trip, scout long (6 of 6), hijack, convoy, road bumps. Side routes and the backdrop scan ran before the traffic changes.

Frame time against main (medians, three runs each, six places): 9.1 to 10.3 ms before, 9.9 to 11.6 ms now. Most at Rustaveli, about 1.2 ms.

For the lead: bake navigation and texture tiles again. `test-convoy` failed now and then on main as well (1 of 4). More guards near the player is a consequence of the owner's request; no difficulty number changed.

Not checked: checkpoints at night, on low quality, or in a long played session. Soldiers have not been seen on the side routes. The brick house at -411,-178 still has a corner on the asphalt.

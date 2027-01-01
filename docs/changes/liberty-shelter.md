# Liberty Square shelter

This fictional civil-defence hall sits on the surveyed service network between the existing Rustaveli Avenue entrance and Relay No. 6. It is separate from the passenger line and takes no train. Start at the stair house on Rustaveli at (-909, -822). At the foot turn left, take the right bend and turn right into the first green spur. From Relay 6 take the west corridor, turn right and then left. Both openings are unbolted. The service gallery remains open alongside the hall.

The 26 × 40 m hall centres on (-904, 15.5, -760) with two four-metre doors to the east. The screens break sight down the arcade. Across the hall, the station master's desk, folding cots and dispatch room share a passage behind their partition. The narrowest clearance between the cot line and the ends of the partitions is 1.83 m. A shared sheet of Georgian and English signs leads through the turns. The underground map shows the shelter, screens, desk, offices and piers.

Before insertion, a survey collider scan found zero triangle bounding boxes intersecting the proposed shell, including the wall thickness. A 25 cm ground sample gave a minimum height of 22.63 m across the footprint, leaving 2.15 m over the structural slab. No additional pavement opening is needed. The survey navigation mask includes the hall and both short approaches. The hall roof uses the existing ceiling exclusion. Like the original service passage, the approach ceiling can yield isolated grid cells. The local graph test checks that guards cannot reach them from the relay.

## Reproduction

- node tools/subsurface-station-test.mjs walks the existing stair, both approaches, desk, cots, dispatch, four patrol lanes and relay with the standing player motor. It tests cover and local guard paths through the surveyed static geometry.
- node tools/subsurface-test.mjs covers the original stairs, locks and relay route.
- node tools/tunnel-map-test.mjs covers sheet selection, label placement and the underground map boundary.
- node tools/gpu.mjs tools/test-shelter-walk.mjs stages a noon start outside the stair house in the full city and steers with forward input. It captures the public route through the nave to the second spur under shots/benchmark/shelter-walk.

## Native check

The development build on 483a7bda passed the public walk with the dispatch room detour. The only teleport staged the pavement start. All 20 forward-input waypoints finished within 10 cm horizontally, with the player alive and back in the gallery. No game errors were reported. The run checked the loaded machine and breaker by scene name. The seven captures under shots/benchmark/shelter-walk show the stairs, north spur, nave, refuge doorway, breaker, soda machine and south opening. This Baths walk covers public geometry. The separate Last Departure test exercises the post-story guards.

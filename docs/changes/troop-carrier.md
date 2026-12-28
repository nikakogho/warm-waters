# Street replacement transport

The campaign reuses the military truck on the avenue. No second remote simulation runs. The same live mesh, speed, vehicle avoidance, player collision, blast radius, wreck and salvage logic apply. Soldiers aboard use the truck hull for cover. Until deployment they are manifest entries with seated visual proxies. They cannot be individually shot or tagged through the curtain. The driver and depot boarding are abstracted.

## Contract

- The post service owns replacement stock, departure conditions, types, losses, exit validation and foot patrols. It gives life.transport.dispatch a position and one or two entries with distinct id and type. A busy or destroyed truck rejects dispatch.
- dropArc picks a straight part of the actual circuit within 65 m, with the rear exit nearest the station. Compact can serve Square, Camera, Parliament and Park. Survey can serve Camera and Parliament. Hill is outside both circuits. A road extension needs a fresh corner, traffic, approach and pedestrian clearance audit.
- stop is in metres on the patrol loop. eta estimates seconds at cruising speed, ignoring traffic. The driver slows to a halt. A blocked exit gets a 12-second window, then the truck keeps its passengers for another lap. A car blocking the road can delay the truck indefinitely.
- On release(id) the surviving passenger leaves the list and the truck waits at least 1.6 seconds before it moves. On destruction, the outstanding manifest stays readable for casualty accounting until the post service calls cancel(). A wreck cannot make another delivery.
- life.snapshot stores the ticket beside existing route position and hull data. While the ticket is active, life.sent blocks a second reserve pair from using the same truck. Layout changes discard the stale arc and credit surviving passengers back to current reserve stock, capped at eight. This does not revive wrecks.
- Compared with the ordinary near truck, the full load adds 1,472 triangles and 117,472 bytes of vertex and index buffers. Mesh materials are shared. Two seat variants are allocated lazily. The truck adds at most three visible meshes. The curtain rolls up on approach and closes after the stop. No additional textures, AI slots or per-frame route planning.

## Reproduce

Run node --test tools/convoy-test.mjs tools/transfer-test.mjs. The eleven tests include a five-vehicle trip on the survey loop, a blocked stop and return, save restoration with one man already off the truck, destruction while occupied and stock protection on layout changes. The survey trip simulates the traffic and excludes the player path, parked cars, pedestrians and patrol AI. The rest of deployment has a separate in-game test.

Run node tools/gpu.mjs tools/test-tailgate.mjs for a staged compact close-up with automatic unloading disabled. This probe stages the truck at its stop and leaves movement, controls and ballistic damage for other tests.

The staged Compact trial passed. The first frame in shots/milestones/tailgate-closed.jpg is during the opening movement. The second in shots/milestones/tailgate-open.jpg shows both the heavy and rifleman sitting under the rolled canopy. Both were visually checked. The standing guard in the fixture belongs to the street roster. This is a visual check, not a replacement event.

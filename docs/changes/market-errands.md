# Market errands and civilian routines

Runtime revisions 553df4a, df828e1, f795612. The full-scale pedestrian pool still caps at ten rigs including companions. Distant active walks advance their existing saved phase at a reduced update rate (0.28 seconds). Crossings wait for an actual car check. No new save fields, path requests or collision meshes.

- Liberation extends local walks from 07:00 through 22:30, in addition to original shifts. A nearby person can stay until the player moves away. In both layouts six neighbours can discuss changes after liberation. Existing requests and recent reports about player conduct still take precedence.
- Some daytime shoppers carry canvas bags with bread, apples and greens. A left-hand pose holds the grip while the right arm can wave or shelter the head. Rig reset discards foot targets on pool reuse. The existing pedestrian animations and leg IK still apply.
- Gunfire and explosions interrupt errands. Civilians run along their own pavement section, pause to look back and resume at staggered times 14–26 seconds after the last nearby threat. They do not choose interior shelter or independently shop at a counter. Fear and the carried prop are local to the current visit.
- One opaque draw for each visible bag below 39 m of camera-adjusted distance. Three shared styles of 1,280 triangles and 61,492 bytes each plus one shared material. No new textures or external assets.

## Checks

    node --no-warnings --test tools/residents-survey-test.mjs tools/pedestrians-test.mjs
    node tools/gpu.mjs tools/test-groceries.mjs

Seventeen focused offline checks passed. The first four staged views at 17:00 showed some pooled walkers sinking on a change of elevation. Added a rig reset and a 45 m vertical relocation test. The capture writes shots/milestones/errands.jpg in an isolated profile.

The second run reached four shoppers with zero runtime errors. Grip heights measured 0.787–0.882 m. Three shots show grounded pedestrians after the elevation fix. The fourth neighbour was already close enough to wave and is partially out of frame. No full campaign or frame-time benchmark was run for this change.

## Local drivers on six side streets

Each surveyed side street gets one sedan. They share existing geometry and use the usual traffic damage, pedestrian yielding, collision and save logic. The cars travel up to 7.6 m/s and brake ahead of curves. They turn within each street to keep the main supply route clear. Kiacheli's steep hairpin is outside its loop. This version does not simulate trips between streets or overtaking around parked vehicles on narrow roads.

- Run `node --test tools/sidecars-test.mjs` to check pavement clearance at all four corners of the car, independent traffic routes, shared geometry, full circuits, individual damage on restore and pedestrians crossing all six streets.
- Run `node tools/gpu.mjs tools/test-sidecars.mjs` to stage the player in front of each driver in the survey city. This writes `shots/milestones/sidecars.jpg`. The six drivers stopped at 3.24 m center distance, resumed to 6.86 m/s within two seconds, and retained their positions through a traffic snapshot and restore. These are straight road trials.

All six routes together use 7,097 samples over 4.61 km, including each return leg. A standalone Node check on this machine took 26 ms for the first build and 3–10 ms for repeated builds. These are one-time route generation costs, separate from the frame cost of vehicles, collision checks and drawing.

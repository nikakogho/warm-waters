# Survey street landmarks

The geographical campaign places the Freedom Monument, the Old Town Hall, the Parliament frontage, the Opera, the lower funicular building and part of Vera Park using metre coordinates relative to the Royal Bath. See the survey controller in src/city/survey.js and the facade anchors in src/city/survey-landmarks.js. The separate older campaign still calls the same clock and column builders at their default positions.

## Sources and limits

The site alignment uses © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), from the local atlas survey. The Town Hall faces along the north edge of way 75312921. The Opera aligns with the southwest frontage of 59151604. Lower station geometry is an interpretation of the building around way 496798233. The Opera, the Hall and the column reuse Warm Water geometry. See [the photo guide](tbilisi-reference.md) and [the streetscape notes](living-streetscape.md) for details. The tall arches on Parliament are informed by the [Parliament building description](https://www.lonelyplanet.com/points-of-interest/parliament-building/1464249). The spur approaches the station from [Chonkadze Street](https://visit-tbilisi.com/mtatsminda-park/).

The six landmarks establish sightlines from the playable route. They are exterior scenery. A facade anchor marks its entrance wall, so centroids on the reference atlas need not coincide with it. The wings, heights, materials, Vera planting, station portal, stepped approaches and exact bay counts are artistic approximations. The terrain is the corridor's fitted grade. In particular the far side of Parliament Square and the park interior extend beyond the walkable ribbon. No added interiors, ride, district loading or military checkpoints are implied here.

## Cost and checks

No new textures, shaders or downloads. Existing street materials and spatial batches host these pieces. The isolated generated geometry measured 34,866 triangles in 27 cell groups, of which 13 are streamed detail. Positions, normals, UVs, colour, effects and indices occupy 2,362,116 bytes in total after trimming. That figure counts geometry only and excludes temporary build buffers, driver allocations, actor memory and application overhead. Other batches share cells in the full scene.

- node --test tools/survey-landmarks-test.mjs tools/test-uptown.mjs ran nine checks after the approach detail pass. Both city variants passed. Collider edges are sampled every half metre against the route. Changing the anchor, depth or rotation requires rechecking road clearance and rebaking the survey navigation.
- node tools/gpu.mjs tools/shot-survey-landmarks.mjs stages nine standing viewpoints on the survey and opens the tactical map. Files go under shots/milestones/survey-landmarks.jpg and survey-roadmap.jpg. This is a visual test. Use the separate driving probe to check continuous movement.

The integrated Electron run captured all six sites and three street approaches. It reported 416 nearby blocks, 241 solid shells, 389 detailed frontages and 305 trees, with zero game errors. The initial captures showed floating background buildings at the Vera end of the route. The frontage work addresses that separately. The first contact sheet predates the final Parliament step and Opera apron adjustment.

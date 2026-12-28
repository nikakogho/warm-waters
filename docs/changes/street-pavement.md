# Survey kerbs and lanterns

Commits e602e1d, f69f4c0 and e32ea84 on main. The survey navigation bake must include the new solid objects. The gameplay manager owns the packaged bake.

The 40 authored pedestrian crossings use metres along the survey. Positions are gameplay choices on straight stretches and do not claim to match every real-world traffic control. Each crossing connects both 11 m walks. Stop lines face opposite directions. The asphalt border follows the actual clipped road through branches and hairpins. Gutters, kerbs and paint sit flush so the tyres and walkers use the existing ground. The crossings do not give AI traffic new right-of-way rules.

Use crossings(roads) and streetFixtures(roads,distance) from src/city/pavement.js. Reserve new shop, parking or mission approaches in reserve before changing props. The signs face approaching right-hand traffic. There are 34 solid benches and 192 lanterns. All the lamps use the existing four-light night pool. They participate in visibility calculations. One query takes at most one square root regardless of the number of lamps. Lantern frames and sign detail use streamed batches. No new texture or model files.

## Verification

- node --test tools/pavement-test.mjs tools/ribbon-test.mjs tools/weather-test.mjs tools/survey-shops-test.mjs tools/pedestrians-test.mjs passed 18 checks. This includes 58,952 ground samples, strip clearance and paint elevation.
- node tools/survey-ground.mjs passed the 5,781 m Vera and 3,806 m station trials without impacts, airborne samples or flips. This checks the terrain BVH with a scout and automated control inputs.
- Standalone ribbon grew from 73,798 to 113,344 visual triangles and from 25,286 to 27,998 collision triangles. The complete ribbon geometry buffers measure 8,140,960 bytes for the base and 262,752 bytes for detail before driver overhead or batching with other city content. These are offline totals across the whole route.
- node tools/gpu.mjs tools/shot-pavement.mjs stages six daytime and two night street views into shots/milestones/pavement.jpg. Daylight inspection caught a green cast from painted metal on the crossing. The second run confirmed white paint, the blue pedestrian symbol and warm pools of light at night. 192 lamps, no game errors. Tree crowns partially obscure some lanterns and signs. Several road sections still have large grassy gaps between walks and buildings.

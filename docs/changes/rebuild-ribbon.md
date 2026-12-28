# Survey road geometry

The Betlemi seam, Liberty, Rustaveli and Vera use the three survey legs from the Royal Bath frame in [the route dataset](tbilisi-route.md). The lower funicular branch follows the outbound drive leg. Source road lines © OpenStreetMap contributors, ODbL 1.0. These traces preserve original junctions and lengths. The survey includes one-way segments traversed in reverse, so do not use these traces for real-world directions.

## Building and querying

- Call buildRibbon(G,B,C,mats,scene,data) in src/city/ribbon.js after preparing Old Town heights. The returned ground(x,z) is the triangle interpolation used for vehicles and pedestrians. Outside the strip it may be undefined. Call roadHeight(x,z) for remote scenery. The grade is authored between measured chapter elevation anchors. Old Town edge heights override it for the first 30 m.
- World collision needs C.walls with closed=false around the old area, beginning and ending on the old north edge. The default closes a loop. The strip guards its own perimeter, with lower sightline barriers near major landmarks. Invisible upper collision keeps players inside these low overlooks.
- The asphalt and shoulders use one signed distance threshold per material over shared triangles. Hairpins, the square and the funicular fork share one physical surface. Asphalt half-width is approximately 10 m, flush paver shoulders reach 15 m, public space stops near 34 m and visual ground continues to about 44 m. These widths are gameplay choices. Exact curbs, junction signs, lane counts and legal driving restrictions remain unsurveyed.
- For building or tree exclusion use makeSurvey(data).distance(x,z). Queries within 64 m are exact. It can return Infinity farther away. Distances and road point coordinates are in metres. Keep driver lanes, activities and foot traffic separate. Place crossings where controllers can actually reach both shoulders.
- The 6 m grid is generated in buckets around the routes. The retained membership set backs only ground queries. A 1 m edge row follows each old terrain vertex and joins the coarse strip. Navigation is limited to an 18 m half-width in the north. Static road collision is resident across the strip. No terrain work runs every frame.

## Checks and cost

Run node --test tools/ribbon-test.mjs. Four checks passed including 58,952 physical raycasts across the centre, lanes and shoulders, barrier probes at Vera, Rustaveli and lower station, and a ray crossing the Betlemi join. Peak sampled slope was 26.2%. The isolated build produced 73,798 graphics triangles and 25,286 collision triangles. The 87–166 ms construction measurements on this machine include JS mesh accumulation and exclude scene upload, BVH construction, facades, AI, navigation and rendering. Use tools/survey-ground.mjs for controller clearance and the integrator's Electron check for the combined street. Rerun nav baking after changing physical triangles or the navigation mask.

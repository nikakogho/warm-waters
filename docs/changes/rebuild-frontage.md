# Survey street frontage

The new geographic route uses the existing Royal Bath metre frame. Only the survey layout imports this module. The older campaign grid and the standalone levels keep their existing art.

## Reproduction and data

- Source geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived building footprints in src/world/frontage-data.js are available under the [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The attribution in game credits still applies. See living-atlas.md and tbilisi-route.md for source acquisition.
- To regenerate from the same Overpass cache, run python tools/geo/frontage.py with Shapely 2.x from the repository root. The generator reads shots/atlas/osm.json locally. The cache is ignored. Only the 62 kB generated file is required in the shipped game. Add --check to compare without writing.
- The 416 building shells are based on clipped, simplified exterior polygons within the corridor. Heights use recorded levels if available and seeded, approximate district heights otherwise. Styles, window bays, trees, shutters and awnings are procedural. Entrances are facade detail. Footprints are altered at the road setback and the separately modelled civic landmarks. These shells do not claim architectural survey accuracy or enterable interiors.
- Each generated row contains a seed, floor count, material flags and clockwise world x/z polygon. The tactical map receives the same rows via uptown.footprintsSurvey. Corridor walls, trees and the authored skyline remain separate.

## Geometry budget

At 2126ce9 the isolated frontage adds 241 collision shells and 305 trees. Render buffers for static walls, roofs and trees totalled 3,087,504 bytes across 134 frustum-culled meshes for the entire route. Shader windows use the existing farWall program. The game streams the 388 near-detail runs in shared 44 m cells. Their compact vertex payload is 2,370,260 bytes before runtime indices and resident GPU copies. The collision contribution is 10,939 triangles. These payload counts exclude the JS heap, GPU driver overhead, post-processing, physics structures and other game systems. They are not process memory figures.

Run node --test tools/frontage-test.mjs. Two tests check clockwise winding, clearance from the full line, finite geometry, local pavement height for each doorway, detail tiers and collision and mesh budgets. The analytic grade test checks sill placement within 5 cm of its own location. A separate inspection checked zero intersections with the City Hall, Opera, Parliament, station and park building rectangles. Rerun geometry checks and rebuild the survey nav cache after changing WGS84 input, solid footprint selection or tree placement.

## Skyline regression

The original height grid was above eye level on parts of the route. In the survey layout only, e19deee lowers every background grid cell touching the road corridor and seats the distant buildings on the resulting rendered terrain. Collision and road grade stay unchanged. Some steep slopes still expose tall foundations and retaining walls.

Run node --test tools/survey-skyline-test.mjs for a 2 m sweep of both roads and shoulders. Run node tools/gpu.mjs tools/shot-survey-landmarks.mjs --skyline for nine staged views including the two reported player poses. The post-fix Electron sheet in shots/milestones/survey-skyline.jpg showed continuous terrain under the Vera, Betlemi, lower station and Sololaki blocks with no game errors.

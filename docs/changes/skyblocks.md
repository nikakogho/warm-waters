# Survey rooftops

The skyline follows the city survey in Royal Bath metres. A 600 m square centred on Freedom Square tests the denser building layer. The default expands it along the main and side streets to a 400 m setback. The renderer keeps all shapes in the backdrop, where the terrain occludes them. A building can be visible without changing navigation, objectives, sight tests, collision or shadows.

| Query switch | Footprints | Batches before culling | Triangles | Attribute and index bytes | Proxy centres flagged |
| --- | ---: | ---: | ---: | ---: | ---: |
| skyblocks=0 | 0 | 0 | 0 | 0 | 0 |
| skyblocks=pilot | 259 | 5 | 4,769 | 356,136 | 172 |
| default | 2,065 | 28 | 37,522 | 2,796,348 | 713 |

These are gross costs of this layer at build time. Coarse Overture boxes intersecting the shells are suppressed by centre key. Some were already culled around the survey, so the proxy count is an upper bound on boxes replaced. The meshes share the far-city material, reflections and facade shader. Each batch spans a 400 m grid cell by first corner. The renderer culls them with normal frustum tests. No streaming, texture allocation or update callback is needed for the shells.

The source is the local OSM cache used by atlas.py, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Existing Overture centres come from src/cine/far-data.js. No assets were extracted from a reference game. Closed ways supply footprint outlines, with surveyed storeys or measured heights preferred where tagged. Untagged heights, colours, facade families and roofs are estimates. Convex low-rise quadrilaterals receive hip roofs. Other outlines get flat roofs, including concave wings. On steep blocks the uphill wall clears the sampled terrain by at least 1.8 m. The downhill side can expose extra foundation. The mesh relies on backdrop creation to blend elevation along the perimeter before bind() constructs the geometry.

## Reproduction

- Populate shots/atlas/osm.json through tools/geo/atlas.py. With Shapely 2 installed, run `python tools/geo/skyblocks.py --check` or omit the flag to regenerate. This writes a roughly 151 kB JavaScript data file.
- Run `node --no-warnings --test tools/skyblocks-test.mjs` for winding, street and landmark reserves, trial flags, bindings, slopes and cost limits.
- Use `node tools/test-skyline.mjs control`, then pilot and after for matched views. Control disables the new relief too. Compare pilot to after outside Freedom Square to isolate the expanded building coverage.

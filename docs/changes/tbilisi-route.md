# Royal Bath street spine

Future map construction data only. The campaign does not load this file. The current compressed extension remains a different coordinate space. See src/world/tbilisi-route.json and tools/geo/route.py.

## Source and regeneration

Road geometries and tags © OpenStreetMap contributors, Open Database Licence 1.0. See [copyright and attribution](https://www.openstreetmap.org/copyright) and [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Retain attribution when displaying the route. The derived street dataset is offered under ODbL. The source timestamp and SHA-256 of the original Overpass response are in the JSON. An updated query can produce a different digest or a changed network.

1. Run node --test tools/tbilisi-route-test.mjs offline from the root. It checks scale, anchor offsets, rotations, travel direction flags and joins on the committed route.
2. For an exact rebuild, supply the same shots/atlas/osm.json that tools/geo/atlas.py cached. The generator accepts a separate cache path as its first argument. Run python tools/geo/route.py --check to compare without writing.
3. To refresh after changing the source data, run python tools/geo/route.py and review the diff, especially any moved road access nodes. The extractor uses the Python standard library. The atlas downloader has separate dependencies.

## Coordinate contract

Use the Royal Bath projection in tools/geo/prep.py. At 41.68815 N and 44.81085 E, x increases east by 83,131.07652 metres per longitude degree and z increases south by 110,950 metres per latitude degree. Slopes, elevations and road widths are separate authoring work. Use the actual chapter origins from the negated elsewhere vectors. The original standalone tower survey used 83,100 and 111,070 metres per degree, a 1.18 m difference from the common frame.

Each step contains OSM node ID, x, z, cumulative metres, bearing clockwise from north in degrees, Three.js yaw in radians for a model facing local negative Z, OSM way ID, and a flag for traversal against a one-way. All direction fields refer to the **outgoing** edge and are null on the last row. Read way IDs as string keys in ways. All paths preserve source nodes. Chain legs by dropping the repeated joint. A positive-Z model needs an additional half turn.

| Leg | Survey m | Drive out m | Drive back m |
| --- | ---: | ---: | ---: |
| Betlemi to Liberty | 743.38 | 926.82 | 946.95 |
| Liberty to Rustaveli | 1,410.40 | 1,512.59 | 1,725.95 |
| Rustaveli to Vera | 771.32 | 1,160.95 | 2,164.45 |
| Liberty to lower funicular access | — | 1,229.46 | 1,151.73 |

Survey records trace a compact undirected centerline. They include wrong-way segments. Drive records respect recorded one-way directions and reject turns sharper than 130 degrees. The network excludes private or prohibited motor access. In particular, a private service lane inside Vera Park was excluded. The Vera access node lies 89 m from the standalone origin and inside its playable bounds. These are route candidates for level design. Turn restrictions from relations, conditional access, barriers, traffic lights, lane widths, vehicle turning radii and slopes still need review. The data is unsuitable for real navigation.

## First construction pass

Bridge the 5.01 m seam from WEST_APPROACH at (-405,-180) to the first Betlemi node. Preserve the existing 1 m local scale of shopfronts, doors, vehicles and stairs. Build a new road ribbon following the samples, with corner smoothing and junction widening. Attach rigid local blocks only after surveying the approaches. The alternative of affine warping the compressed plaza, tower and park triangle would stretch it by about 12 and 4.5 along its two principal axes. Prefer separate navigation tiles or bounded districts to one rectangular grid at full-city scale. The lower funicular approach stops on Daniel Chonkadze Street. Its final pedestrian link and railway are separate from the road data.

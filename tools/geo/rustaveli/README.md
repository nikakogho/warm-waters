# Rustaveli Avenue • Last Dispatch

Open the game with ?mission=rustaveli or choose Last Dispatch. The story follows Lamp Nine. The new lines are subtitles. The two copies and the radio can be collected in any order. Return to the Metro plaza. Catch the train by the M when it is safe to save. The station vestibule, camps, stalls, grading, trees, signs and road paint are art direction.

## Map

Coordinates are metres east and south from 41.70315 N, 44.79155 E. The Metro M is at (-152.6, -114.2). The playable area spans 352 × 255 m. The surrounding scenery extends farther. Metro changes districts with a load. Static mesh batches provide local LOD. This district has no seamless tile streaming yet.

The checked-in game data comes from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL via Overpass (local 2026-12-28T09:34:54Z, skyline 2026-12-26T07:04:32Z), with terrain from Mapzen/AWS Terrarium. The compiler keeps OSM way IDs, clips building footprints, combines overlapping map sources, smooths terrain, clears the station frontage and grades the road beneath the convoy. The mission map adds pads and surface markings. The scenery uses the existing generated city kit. There is no new GI volume yet.

## Rebuild

The compiled src/world/rustaveli-geo.json ships with the game. To refresh from live data install Python, requests, Shapely and Pillow. Run python fetch.py in tools/geo/vera first if skyline.json is absent. In tools/geo/rustaveli run python fetch.py and then python build.py. Raw downloads are ignored. Rebuilding against live data may change geometry and needs another playtest.

## QA

From the repository root run node tools/geo/rustaveli/check.mjs. This holds the GPU directory lock, uses an isolated Electron profile, writes shots/rust-*.jpg and prints navigation paths, objective interactions, the convoy trajectory and errors. The mission check uses teleportation and invulnerability but the actual E prompts, holds, mission director and exit. It tests integration. It cannot establish stealth viability or player difficulty.

The two patrol trucks start at random offsets on one shared circuit. The separate parked car is at (73, 50). The road points in maps/rustaveli.js and the corridor in build.py must move together. Check the ends of the circuit after any geometry changes. Treat waypoint markers as guidance to the nearest remaining item. The radio can already be picked up before the second list.

# Tbilisi reference sheet

The atlas shows **geographic** Tbilisi. Distances on the campaign street map and this sheet are not interchangeable. The atlas deliberately omits the player, live missions and walkability claims. North points up. The bar covers 500 metres. Red traces Shota Rustaveli Avenue. Brown dots with pale rings mark landmarks. “Funicular” means the lower station. New work on real city blocks can reuse the local metre frame below.

## Source material

- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License 1.0. The 2026-12-28 bake uses 22,834 ways returned by Overpass at 13:16:58 UTC for the box 41.682, 44.773 to 41.714, 44.823. It includes roads, building footprints, natural features, waterways, land use and parks. It does not resolve complex multipolygons, map indoor details or certify access. The map is a rendered image. No third-party tile artwork or imagery is embedded.
- [Mapzen terrain tiles on AWS](https://registry.opendata.aws/terrain-tiles/) in Terrarium format at zoom 13. The renderer smooths these heights before estimating shaded relief and 25 m contours. Building height and survey errors affect this layer. Do not use these contours as collision geometry.
- Point locations combine OSM feature centres, the Royal Bath game origin, [Kartlis Deda](https://mapcarta.com/36248556), [TV tower](https://mapcarta.com/W437940450), [Vera Park](https://mapcarta.com/W58071509), [Opera](https://mapcarta.com/W59151604), [Parliament](https://en.wikipedia.org/wiki/Georgian_Parliament_Building_%28Tbilisi%29), [lower station](https://ge.near-place.com/funicular-lower-station-vilnius-square-dzveli-tbilisi), [Rustaveli Metro](https://en.wikipedia.org/wiki/Rustaveli_%28Tbilisi_Metro%29) and [Freedom Monument](https://en.wikipedia.org/wiki/Freedom_Monument_%28Tbilisi%29).

## Rebuild and extend

From the repository root run `python tools/geo/atlas.py` with requests, scipy, numpy and Pillow. Raw downloads cache under `shots/atlas`. Keep that directory if a repeatable re-bake is needed. The 19 MB raw OSM file also serves as a starting point for richer in-game streets. The checked-in output is `src/ui/tbilisi-atlas.png` at 1950 × 1700. The shipped renderer loads only this local file.

`atlasPoint(lat, lon)` uses the same origin as `tools/geo/prep.py` at 41.68815, 44.81085 and returns unclipped sheet coordinates in metres. Subtract [3000, 2800] to obtain geographic [x, z] in the original bath frame. East increases x. South increases z. The sheet covers x from −3000 to 900 and z from −2800 to 600. Do not apply this projection directly to the authored northern campaign grid.

The 800 × 700 canvas was reviewed in a local Edge software renderer. Check the first render after opening and the smallest supported game window whenever wiring or label fonts change.

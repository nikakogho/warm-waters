# Tbilisi bicycle reference · 2026-12-29

## What we found

[TechCrush's video](https://www.youtube.com/watch?v=1auHme2mBXg) compares two versions of Batumi. Its description identifies the Tbilisi project separately and links [თბილისის ველოთავგადასავალი, the Tbilisi cycling adventure](https://claude.ai/artifact/8KgQLTJaRuAGRCcRNjLjpv). TechCrush is associated with presenter Avtandil Mghebrishvili. The [earlier interview](https://www.youtube.com/watch?v=bBz0nzBS9Lw) concerns Beso Gotsiridze's distinct Assetto Corsa project. Keep those authors and assets separate.

I read the publisher's YouTube metadata, opened the cycling game and checked the artifact controls. I did not watch the full video. The integrator independently checked the aerial view and Freedom Square at ground level. The strongest differences were the continuous built-up valley and distant hills, facade arches and trim, and walls flanking the underground entrance. The game advertises the whole city. We did not measure completeness or accuracy street by street.

The public artifact showed Duplicate and a disabled Export entry. No reusable project archive, explicit redistribution license for project-specific work, or permission covering third-party content was established. No asset was imported and nobody was contacted. A future authorized import would need the creator's export, source and license inventory, and permission to modify and distribute the relevant pieces. Prefer georeferenced building outlines, elevation inputs and hand-built landmark source files. A rendered city alone lacks the guard routes, cover, physical entrances and stable save IDs needed here.

## What is usable now

The [Georgia project](https://sakartvelo-3d.higgsfield.app/) publishes a [build prompt generator](https://sakartvelo-3d.higgsfield.app/prompt.js) that explicitly identifies the Tbilisi game as its reference. It recommends offline Overture and OSM layers, Terrarium relief, Sentinel colour, local architecture families, detailed nearby landmarks, batched 200 m cells and a 500 m terrain apron. The 6 ms tile-building allowance, 450 draws and 2.2 million triangle target are template suggestions. They are not measured results for the artifact or budgets to impose on our shooter.

We can independently process [Overture building data](https://docs.overturemaps.org/attribution/), [OpenStreetMap features](https://www.openstreetmap.org/copyright) and [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) under the applicable layer and source terms. Pin releases and record source, attribution and derivative-data obligations per layer. Use fresh data and our own geometry. Keep video, Street View and other people's game art out of shipped textures.

## First experiment

1. Use Freedom Square and its approach from Rustaveli as a repeatable comparison. Match camera position, direction, FOV and daylight. Compare the hill outline, gaps between roofs, facade depth and the descent into the underpass. Include one view from street height and one from an elevated approach.
2. Reuse the coordinate conventions in tools/geo/route.py and tools/geo/frontage.py. The existing tools/geo/fetch.py and prep.py already process geographic data. Clip a 3 by 3 group of 200 m cells around the square, plus a coarser skyline outside. Carry stable feature IDs across cuts. Fit to the existing road surface and mask authored frontage, mission interiors and fort footprints.
3. Add a visual-only distant tier behind src/city/frontage.js using merged roof and facade shells. Put detailed openings, stone courses, cornices and retaining walls in frontage-trim.js and survey-landmarks.js near the camera. Keep the existing collision and navigation until the visuals prove useful. Never advertise a decorative tunnel as an accessible route.
4. Compare matched frames and run the packaged survey budget, district clearance and fort routes. Track p95 frame time during approach, draw calls, triangles, working set, VRAM and package delta. Only extend coverage if the valley reads better at pedestrian height and the change preserves sight lines, clearance, map alignment and frame pacing. Extend traversable streets separately with real game geometry.

The primary gain is the impression of a city continuing behind the first row of buildings. One audited patch will tell us more about that than porting the bicycle game's entire scene.

## Local data audit

Run python tools/geo/skyline_audit.py with the atlas.py cache. The current generator keeps 548 frontage parts. For the area north of the old-town seam, I filtered valid closed OSM ways of at least 24 square metres, beyond the 64 m main and 38 m side-street proximity thresholds in frontage.py. The 600 × 600 m square around (-780, -583) contains 259 additional candidates by centroid. Of those, 187 have a height or floor-count tag. A 250 m buffer around the surveyed roads has 1,397 candidates and a 500 m buffer has 2,566. These are overlapping alternatives.

For the square, extruding simplified exterior rings with no bottom gives an estimate of 4,183 triangles. This excludes terrain, roof detail, interiors, landmarks, materials and streaming costs. It precedes duplicate checks against existing backdrop meshes, line-of-sight checks and exclusion of mission sites. These are candidate counts, not new playable buildings. No reference assets were imported.

# Full-scale Mtatsminda line

At the lower funicular's call box, hold E while on foot and clear of pursuit. In the survey city the cabin now takes 27 seconds each way. Look around freely. Space skips after departure. A scenic visit lets you return with E. When One More Turn is the active chapter, E at the top starts the tower operation and R rides back without starting it.

The closed arcade separates the street booth from the boarding platform. A short fade covers that gap. The lift runs inside the city scene, but the summit is a carriage viewpoint only. There is no middle stop, walkable summit or separate park simulation. The mast operation still uses its existing mission load. City saves stay at the street booth to protect continuity on return. Compact city keeps its existing walkable line.

The line uses the local terrain and tower backdrop as a guide. Its alignment, structures, slope and timetable are artistic approximations. Context for the route and upper stop came from [Georgia 24](https://georgia24.ge/en/detail/tbilisi-funicular-mtatsminda) and [Starring Georgia](https://starringgeorgia.ge/en/tsitsinatela/miniature-park/mtatsminda_upper_funicular_station). No external assets added.

The track, scenery and two cabins build on first use. They reuse city materials and hide as a group on return. The CPU fixture counts 21 meshes with 1,623,264 bytes of unique geometry buffers, excluding driver memory and shared textures. This is not a GPU frame measurement.

- Run `node --test tools/funicular-test.mjs tools/summit-test.mjs tools/doorsteps-test.mjs` for the physical compact line, ride profile, locked state, reuse, save position and chapter boundaries.
- Run `node tools/gpu.mjs tools/test-summit.mjs` for the survey circuit and real chapter load. Frames go to `shots/milestones/summit-*.jpg`.
- Run `node tools/gpu.mjs tools/test-funicular.mjs` for the compact circuit.

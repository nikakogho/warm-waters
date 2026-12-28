# Full-scale Mtatsminda line

At the lower funicular's call box, hold E while on foot and clear of pursuit. In the survey city the cabin now takes 27 seconds each way. Look around freely. Space skips after departure. The player steps onto a 36 × 38 m observation terrace. E at the station boards the return car. When One More Turn is active, walk about 30 metres straight ahead to the lodge marked TV Tower and press E at the striped gate to enter the operation.

The closed arcade separates the street booth from the boarding platform. A short fade covers that gap and another covers stepping out of the upper carriage. The terrace has a walkable floor, perimeter rails, four raised gardens, benches and a service gate. A containment wall above each railing prevents vaulting into the backdrop. No middle stop or pedestrian connection back to town. The city save remains at the street booth while the excursion is active. Compact city keeps its original walkable line.

The line uses the local terrain and tower backdrop as a guide. Its alignment, structures, slope and timetable are artistic approximations. Context for the route and upper stop came from [Georgia 24](https://georgia24.ge/en/detail/tbilisi-funicular-mtatsminda) and [Starring Georgia](https://starringgeorgia.ge/en/tsitsinatela/miniature-park/mtatsminda_upper_funicular_station). No external assets added.

The world registers static terrace colliders on map creation. The survey player recovery bounds include the upper terrace, while the disconnected plateau is outside city AI navigation. Recheck the navigation cache if its collider registration changes.

The track, scenery, gardens, gate sign and two cabins build once on first use. They hide together on return. The CPU fixture counts 22 meshes with 2,709,900 bytes of geometry across the entire excursion, excluding driver memory and shared materials. Electron adds one 768 × 128 canvas sign (~0.5 MiB RGBA including mipmaps) and one quad. The measurements do not establish frame time.

- Run `node --test tools/funicular-test.mjs tools/summit-test.mjs tools/doorsteps-test.mjs` for the physical compact line, ride profile, locked state, reuse, save position and chapter boundaries.
- Run `node tools/gpu.mjs tools/test-summit.mjs` for the survey circuit and real chapter load. Frames go to `shots/milestones/summit-*.jpg`.
- Run `node tools/gpu.mjs tools/test-funicular.mjs` for the compact circuit.

The 28 December follow-up (32ee229 and cde3f11) passed 13 focused offline tests. The staged Electron trial rode up and back with no rescue, skipped a second ascent, walked by forward input to the striped gate, and entered the active mast child with the correct away receipt and zero runtime errors. It staged the lower booth position and prior story receipts. The trial stops at the mast intro. Reviewed summit-park.jpg and summit-outlook.jpg under shots/milestones. Distant conifer cards still look flat and repeated at the garden edge.

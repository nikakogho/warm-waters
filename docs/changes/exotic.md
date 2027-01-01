# Compact supercar

The shell comes from [Supercar by Mint](https://mint.gg/free-3d-models/supercar), CC0 1.0. The source is a closed mesh of 18,666 triangles in a 1,817,236-byte GLB. No V12 Goblin geometry is included.

The cabin, instruments and wheels adapt the tracked coupé derived from [Generic Sport Coupé Car by MMC Works (Márcio Meireles)](https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [the source audit](coupe-source.md). Keep both credits and the modification notice with redistributed models.

The converter preserves shell proportions at uniform scale 2.28, separates four curved panes, opens the wheel wells, adds dark inner liners and rear lamps, extends the windscreen into the roof and adds metallic mirror faces and repacks the paint mask. It fits a two-seat cabin and a separate steering wheel. Axes are +Z forward with driver eye (0.36, 0.918, −0.178) metres. The 2.41 m wheelbase differs from the coupé.

Run `node tools/exotic.mjs --fetch` once for the pinned Mint source in ignored scratch. Run `node tools/exotic.mjs` offline thereafter. Add `--install` to write the tracked model instead.

The output is 1,428,700 bytes. Full geometry totals 41,717 triangles including the 12,349 shell, 11,856 cabin, 2,568 steering wheel, four 3,300 wheels and 1,761 panes. The distant shell and four distant wheels total 6,056 before separate glass. Color is 2048 × 1024, paint and material channels 1024 × 512. Together they use 10 MiB at RGBA8 before mipmaps. Actual draw count depends on runtime merging and instancing.

Run `node --test tools/exotic-test.mjs tools/replay-screens-test.mjs`. The model tests decode the tracked quantized geometry, check 16-bit indices, geometry bounds, centered wheels, pane order and twelve forward sight lines. CPU previews in shots/asset-trials/exotic show the open body and driver view without glass shading. Native driving, AI occupants, shattering and reflections require the runtime integration.

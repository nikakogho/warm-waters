# City hatch

The City hatch uses [1990s Compact Hatchback](https://mint.gg/free-3d-models/1990s-compact-hatchback) by Mint under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). We adapted the interior and steering wheel from [Generic Sport Coupé Car](https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882) by MMC Works (Márcio Meireles), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Preserve the cabin credit and licence on redistribution.

We scaled the source uniformly to a length of 3.86 m, separated a reusable original wheel and cut the front, rear and both pairs of side windows out of the tinted shell. Each side pair shares a damage state while the original centre pillar stays intact. The rear lamps follow the source curvature. A mask keeps the bumpers grey and the lamps red across the four body colours. We refitted the donor seats and dashboard, retained the navigation screen and cleared the instrument faces for the live gauges.

To rebuild, run `node tools/estate.mjs --fetch` from the repository root. This checks the SHA-256 of the 1,803,740-byte source and the game's existing coupé before building `shots/asset-trials/estate/estate.glb`. Add `--install` to write `assets/vehicles/estate.glb`. The source stays outside the game.

The packaged model is 1,376,896 bytes. The 2048 × 1024 colour and 1024 × 512 material textures use 10 MiB at RGBA8 before mipmaps. With four wheels and all glazing the near model has 36,525 triangles and the distant model has 6,556. The original had 19,734 triangles with an opaque cabin.

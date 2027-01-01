# V12 Goblin

The exterior, wheels and glazing use [Fictional supercar - V12 Goblin](https://sketchfab.com/3d-models/fictional-supercar-v12-goblin-0a20e49ad5774d778567cb5c3f345786) by [ollitei](https://sketchfab.com/ollitei), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The interior and steering wheel adapt [Generic Sport Coupé Car](https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882) by MMC Works (Márcio Meireles), also [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Preserve the artist, source, changes and licence notices on redistribution.

We scaled the shell uniformly, converted the specular material into a paint mask and metal and roughness maps, simplified the meshes, split the windscreen canopy along the roof surface, added a rear cabin partition beneath the solid engine cover, centred a reusable wheel and fitted the cabin, helm and instruments to the lower roofline. The game uses four independently breakable panes. The original body proportions are unchanged.

Run `node tools/goblin.mjs <path-to-original-glTF-zip>` with Python on PATH and the game's `assets/vehicles/coupe.glb` in place. The tool checks the archive SHA-256 against `843582b6cf99245f4eb36981c8aaac718a851508a6fd34ef6828c2f5064f3d59` before extraction. Its output is `shots/asset-trials/exotic/goblin.glb`. Only the converted GLB goes in `assets/vehicles/`.

The 1,670,576-byte model uses a 2048 × 1024 colour atlas and 1024 × 512 mask. At RGBA8 that is 10 MiB before mipmaps. The close model has 72,898 triangles including four wheels, the cabin, steering wheel and glass. The distant version has 6,060 before glass or 6,535 with it.

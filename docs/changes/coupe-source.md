# Generic Sport Coupé Car

## Credit for an adapted model

“Generic Sport Coupé Car” by [MMC Works](https://sketchfab.com/mmcworks) (credited in the GLB as [Márcio Meireles](https://sketchfab.com/marciomeireles)), [Sketchfab](https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted for Warm Water.

## Source check

The [listing metadata](https://api.sketchfab.com/v3/models/820a13c4831c41959ce75e6c2014e882) and the downloaded file’s asset.extras agree on the title, source URL and licence. The listing and GLB give different author names, so retain both. CC BY 4.0 allows commercial use, adaptation and redistribution. Keep the credit, source and licence links with the derivative, indicate modifications, avoid implying endorsement and impose no further restrictions on the licensed material. The licence does not by itself clear third-party marks. Inspect bodywork, badges, plates and interior textures before distribution.

The official Sketchfab 4K GLB download, generic_sport_coupe_car.glb, is 39,589,716 bytes. SHA-256 is a5edc284d09f27e9a8eb5d9f137cccc798f903bc19b91a461833c339df20277c. The original remains outside the repository. Read-only inspection confirmed the GLB 2 header, JSON and binary chunk lengths, Sketchfab-16.7.0 generator, embedded images and no external URI dependencies.

## Baseline before conversion

- The catalogue reports 114,070 faces. The downloaded GLB has 113,622 triangles by summing index counts over 92 triangle primitives and dividing by three. Use the file figure for comparisons.
- 279 nodes, 92 mesh instances, 19 materials, 86,072 position entries and 6,747,280 bytes of unique geometry accessor data. One draw per primitive would mean 92 submissions in a single pass before material-specific handling or culling.
- 17 embedded images occupy 32,675,493 compressed bytes. Three are 4096², nine 2048², four 1024² and one 512 × 256. Expanding each once to RGBA8 would take 369,623,040 bytes before mipmaps. Actual residency depends on conversion and the renderer.
- The file includes a dashboard, steering wheel, seats, door panels, exterior glass and mechanical parts. No animation clips. Preserve KHR_texture_transform when sampling source materials.

## Adaptation for Warm Water

The premium conversion simplifies the body, glass and wheel geometry, fits the shell and canopy to the civilian chassis and reuses a wheel at all four corners. It retains the refitted dashboard, steering wheel, seats, door panels and trim. It also adapts the original interior, grille, wheel and tyre textures. The instruments, front and rear lights, double stripes and unbranded chevron badge are new. The in-game credit in src/ui/screens.js names both the current listing author and the author recorded in the GLB.

The counts above describe the original download. Performance and release checks belong to the vehicle integration.

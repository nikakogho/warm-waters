# Vehicle art trials on main

The initial comparison used isolated assets. The subsequent integration below changes only distant parked saloons. The shots and generated models stay under ignored `shots/asset-trials/vehicles/`. The trial fits replacement geometry to the existing parked-car instancing path. It restores the original scan before rendering, leaves moving and driven bodies alone, and adds no new interactions or colliders.

## Integrated distant shell

The tracked `assets/vehicles/lada-distant.glb` is byte-identical to the isolated 63,908 B shell. The normal boot loader picks it up alongside the saloon. Only `ladaStreet().far.paint` uses it. Missing companion files leave the old 3,927-triangle row intact. Missing base models still use the procedural car. Moving traffic, close viewing, FOV and range rules, collision and theft code remain unchanged.

Rebuild offline with `node tools/vehicles/build-lada-distant.mjs` from the tracked Lada. The standard `build-lada.mjs` also rebuilds the companion when writing the default output. As with the other tracked vehicles, no extra network fetch or downloads from Sketchfab are needed for normal setup. The package archives tracked assets and its prop filter retains this file.

Targeted CPU run `node --test tools/lada-test.mjs tools/parked-cars-test.mjs tools/package-props-test.mjs` passed 14/14. This covers byte-for-byte regeneration, the release prop filter, fallback, exact triangle counts and unchanged close and traffic buffers. One parked car at 58 m switches back to the original close mesh when the FOV narrows from 75� to 20�. Removal and restoration also passed. No new packaged game run since wiring the reviewed prototype into the loader.

## Reproduce the isolated trials

From the game root run `node tools/asset-vehicles.mjs --fetch` for the two Poly Haven 1K glTF downloads, provider checksum checks and CPU builds. Run without flags for an offline rebuild after the first download. Requires the project dependencies and sharp (installed locally as a transitive dependency). Trials used the packaged candidate 025d86ad with WW_PACKAGED and WW_CANDIDATE set to 1. Use `node tools/gpu.mjs tools/asset-vehicles.mjs --native` for the near pair, add `--far` for the distance mesh at all positions. This probe runs a staged city session with fixed player placements and midday lighting. It only swaps instance geometry while holding the simulation still. The separate CPU suite `node --test tools/parked-cars-test.mjs` passed all four placement, collider and clearance checks.

## Existing saloon

[Old Car – VAZ 2107](https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb) by Arkady Gribachev (prephonat), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The game credits already document repainting, mesh simplification, badge and plate removal and cabin and taxi additions. This trial further simplifies the already packed Lada using meshoptimizer. Keep those credits and describe parked LOD changes if shipped. No new Sketchfab download.

| Parked row mesh | Triangles per car | Vertices per car | Bytes of geometry per shared pair |
| --- | ---: | ---: | ---: |
| Current near | 7,043 | 7,927 | 391,046 |
| Trial near | 6,450 | 7,862 | 384,628 |
| Current far | 3,927 | 4,975 | 242,462 |
| Trial far | 2,250 | 3,570 | 170,580 |

Bytes count decoded position, UV, normal, colour and index arrays once per geometry. All four cases draw in two instanced calls per occupied distance band for the whole row, one paint and one trim. Only near paint casts a shadow. No new textures. The shared 1,248,380-byte original has a 2048² colour JPEG (543,621 B) and 1024² normal and ORM JPEGs (207,003 and 170,757 B). Trial `parked.glb` holds three geometry alternatives in 206,652 B including rejected parts. Do not ship that entire test file. The costs measure submitted geometry, not frame time.

**Reject near.** Reviewed street and door before/after JPEG pairs. The larger body mesh improves the rear pillar vent and front indicator but the 385-triangle wheels visibly buckle at the rim. Keep current wheel and shell. On parked-0l489 both versions gave a 3.1000257468 m side ray, same nearby ID and [E] Steal Saloon by the door. No reported game errors. Interaction state was sampled at a frozen tick. No theft, firing, driving or save/load trial here.

**Accept for distant review only.** All four forced-far pairs passed the same ID, prompt and ray comparison in candidate 025d86ad. Reviewed front, rear, door and 60 m street views. The saloon silhouette and lamps hold up across the street, and I could see no material difference in the distant row. Other cars partly hide the selected red car at 60 m, and a tree and building occlude part of the rear test. At door range the simplified roof trim and pillar visibly break up. Keep this strictly behind the existing FOV-adjusted 55 m threshold, never use it for the close car, moving fleet or theft. Retain the current discs and glass. A dedicated `distant.glb` is 63,908 bytes including credit and has no images. Use only its `distant` part as the far paint shell, keeping the original scan material and transforms. This saves 1,677 triangles for each submitted far car (42.7%) and 71,882 B of shared draw buffers, before accounting for any extra resident source mesh. No measured FPS or transition test.

## Other catalogues

All downloaded sources are public [CC0](https://creativecommons.org/publicdomain/zero/1.0/) models by MP on Poly Haven. Attribution is optional. The derived GLBs credit MP, share one diffuse atlas per model and omit normal and ARM maps. A local CPU raster inspection checked texture placement and silhouette only.

| Model | Source tris / vertices / primitives | Simplified tris / vertices / primitives | GLB bytes | Diffuse JPEG |
| --- | ---: | ---: | ---: | ---: |
| [Covered Car](https://polyhaven.com/a/covered_car) | 12,592 / 10,722 / 5 | 3,735 / 4,214 / 1 | 245,528 | 1024², 154,072 B |
| [Old Tyre](https://polyhaven.com/a/old_tyre) | 2,880 / 2,090 / 1 | 550 / 497 / 1 | 26,800 | 256², 13,964 B |

The original packs each have three 1024² JPEGs. One primitive here is one opaque colour pass draw before shadows. Covered Car retains folds and exposed wheels. Reserve for a static garage scene, where the cover signals disuse. Reject as a kerb swap because it hides the door and would change abruptly when stolen. Old Tyre has no rim. Reserve for repair-yard clutter, reject for working wheels and close inspection due to the coarse tread. Both would add texture storage compared with reusing the saloon.

[Car Kit](https://kenney-assets.itch.io/car-kit) by Kenney, CC0, optional attribution. Rejected at catalogue stage because generic stylized vehicles lose the model-specific cabin, lamps and damage fit. [LADA 2107 Low Poly](https://sketchfab.com/3d-models/lada-2107-low-poly-5959908e4e304234b22f3436291cb588) by Name's_Been_Classified, CC Attribution, would require attribution and licence confirmation. Reject its listed 207.1k triangles and 23 main-body materials. [Vaz 2101 Low Poly](https://sketchfab.com/3d-models/vaz-2101-low-poly-6a9bfb535ffc4647bb2140cc5f90cde7) by Mr.Matthew, CC Attribution, would require attribution and licence confirmation. Reject its untextured 5.2k-triangle body for the existing painted fleet. No download or measured runtime costs for catalogue-only rejects.

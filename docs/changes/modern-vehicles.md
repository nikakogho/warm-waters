# Modern street cars and Iveria parking

Integrated on main. In the survey city the existing moving saloon slot has an SUV body. Taxi, hatchback, campaign garage cars, army and Compact traffic keep their earlier appearance and routes. Existing street IDs select an executive saloon (five hash buckets), SUV (two) or classic saloon (three). These are design proportions. [Geostat registration coverage](https://bm.ge/en/news/toyota-prius-remains-georgias-most-popular-car-model-in-2025-updated-top-10-ranking) supports a mix of ages, including many older cars. The registry describes Georgia as a whole.

Iveria bays 0 and 3 now have a pearl executive and dark SUV. The middle two are free. Both face the hotel (+Z art at site yaw plus π), with the existing theft, visibility and collider toggle logic. These two colliders require a new navigation bake. All other parking coordinates and traffic slots are unchanged. The SUV retains the common civilian chassis and the same static parked collider height as other saloons. Its roof rails sit above this simplified collider.

## Geometry sources and changes

[Silver Sedan Car](https://mint.gg/free-3d-models/silver-sedan-car) and [Black SUV](https://mint.gg/free-3d-models/black-suv) from Mint are explicitly published as [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), including redistribution and commercial modification, without required credit. Original files live in ignored scratch storage only. The packed models record the source and modifications. Neither depends on a paid car pack. The original sealed bodies supplied the real 3D shape. I opened windows and fitted them to the existing cabin and controls. The package omits all source texture maps and wheels. New unbranded grille, lamp, panel, window and wheel projections use the game's paint mask. The front profile of the SUV is lowered to clear the common eye. The driver identity passes through the same occupant and ejection system as the earlier car.

Alternate [Quaternius SUV](https://poly.pizza/m/xsMtZhBkxL) and [car](https://poly.pizza/m/unqqkULtRU), both CC0 with optional credit, were set aside for more realistic body shapes. [Crashed Abandoned Car](https://sketchfab.com/3d-models/crashed-abandoned-car-game-ready-66ef51a84c9843dda53bf0b4b9020011) by Rashad Ibrahimli on Sketchfab, CC Attribution, is visibly damaged and unsuitable for an intact working fleet. Kenney and the earlier Soviet cars are covered in [the earlier trial](asset-vehicles.md).

Rebuild from the repository root with `node tools/modern-vehicles.mjs --fetch --install`. It verifies SHA-256 pins in the script. Without `--install` the output stays under `shots/asset-trials/vehicles/modern/`. The committed assets are retained by the release filter. A missing modern file falls back to the existing saloon.

| Per vehicle | Executive | SUV |
| --- | ---: | ---: |
| Original triangles | 19,736 | 19,974 |
| Original GLB bytes | 2,008,392 | 1,918,232 |
| Packed GLB bytes | 419,672 | 448,588 |
| 1024² RGB JPEG bytes | 56,628 | 57,684 |
| 512² paint and surface JPEG bytes | 25,539 | 25,788 |
| Parked near (includes 4 wheels) | 5,640 | 5,874 |
| Parked far (includes 4 discs) | 1,570 | 1,572 |
| Open body alone | 5,600 | 5,598 |
| Traffic glass triangles | 1,027 | 2,161 |
| Driven body with interior and dials | 6,506 | 6,504 |

Each modern style uses one instanced colour pass draw per occupied distance band, one shadow call for near. Together with the classic pairs this means up to eight parked colour draws in place of four, plus two extra shadow draws when both styles are nearby. The classic car uses 7,043/2,250 triangles. New textures would total 13,981,008 bytes as RGBA8 with all mip levels. No frame-rate claim. Moving traffic uses its existing one closed mesh, or four near meshes including the head, cabin and panes, plus active lamps. Drivable bodies use four separate 560-triangle wheels, steering wheel, glass and existing lamp paths.

## Verification

72 targeted CPU tests passed across modern cars, Lada, parked row, occupants, hijacking, hatchback, passengers, sedan, lights, seats, convoy and cabin. Five new checks cover independent loading and fallback, original hit surfaces as the visible driver changes, both front seats' forward sight lines, lamps, panes, zoom, removal, restoring the two cars and saved broken glass. CPU rasters informed shape, texture and badge review. The staged native check is `node tools/gpu.mjs tools/test-modern-vehicles.mjs`. It uses teleports, god mode, removed enemies, a stopped traffic slot and a spawned passenger. The integrated development run passed in 26 s, with the Git head advancing from d180b111 to fa62bc3d during the run. No in-game errors. The live row counted 130 executive, 49 SUV and 66 classic cars. The outer Iveria doors showed Steal Saloon and Steal SUV. Each entered via E, boarded a passenger, moved 6.41 m and held the passenger in the seat. The check broke each windscreen, saved and reloaded the theft subsystem and verified exactly one matching car with broken glass and no duplicate parked instance. Holding E beside the stopped traffic SUV produced a running driver with matching variant 2, retained the SUV body and the internal street-saloon ID. This checks mechanics with staging, not an unstaged approach or a full disk reload.

Reviewed all seven captures under shots/asset-trials/vehicles/modern, including executive-forecourt.jpg, suv-forecourt.jpg, both -seat and -passenger views and traffic.jpg. The two cars read distinctly, with clear forward views, visible passenger and usable dials. The traffic driver looks stylized beside the full passenger model. Mirrors are painted and the SUV side window has a broad opening. Existing local side road cars clone every third saloon slot and also inherit its SUV appearance. Traffic numbers remain unchanged.

## Asset footprint

Byte counts come from each GLB header and image bufferViews, JPEG dimensions from decoding the embedded files. The source files from Mint are linked above. No original images are shipped. See [asset accounting](asset-costs.md) for the per-model report.

| Cost in bytes | Executive | SUV |
| --- | ---: | ---: |
| Source diffuse JPEG, 2048² | 386,015 | 339,236 |
| Source ORM JPEG, 2048² | 409,762 | 498,717 |
| Source normal JPEG, 2048² | 424,894 | 276,663 |
| Original textures as RGBA8 incl. all mips | 67,108,860 | 67,108,860 |
| Converted texture allocation, RGBA8 incl. all mips | 6,990,504 | 6,990,504 |
| Packed GLB, compressed independently with zlib level 9 | 247,288 | 268,719 |
| CPU geometry after readScan, excluding object overhead | 593,006 | 640,062 |
| Parked GPU attributes and indices, near | 335,724 | 338,712 |
| Parked GPU attributes and indices, far | 96,320 | 96,728 |
| Driven GPU buffers, unique within that car | 881,156 | 862,004 |

The two GLBs increase the uncompressed release asset payload by 868,260 bytes before source code. Independent Node zlib compression with tools/model-cost.mjs totals 516,007 B on the build host and is only a comparison point. It does not measure an entire distribution archive. The two new parked styles allocate 867,484 B of shared GPU geometry when both distances have drawn, plus two instance sets per style at 76 B per car per distance. Derived by summing runtime BufferAttribute array lengths and indices. The two texture pairs together add an estimated 13,981,008 B with full mip chains. These are resource estimates, excluding allocator padding, driver overhead and program compilation.

The moving SUV uses 338,712 B of geometry for its 5,874-triangle closed view. The near view with driver variant 2 draws 13,076 triangles across four meshes (936,596 B of attributes and indices), excluding lamps and shadows. Both views can remain allocated. The driven executive and SUV submit 11,406 and 11,404 triangles in seven draws each, excluding lamps and shadows. Wheel geometry is shared four ways and counted once for bytes, four times for submitted triangles. The steering wheel also shares storage across bodies. No other cars are added to traffic.

## Mission road cars

For the Key mission, `src/city/key-models.js` exposes an ivory executive with satin red side strips, front splitter, raised rear spoiler and rolling wheels, a dark olive SUV with a seated rifleman, and an unmarked dark staff saloon. The seated rifleman uses the existing military seat rig. The mission owns his dismount and the officer. Glass is decorative and excluded from ray tests on these mission meshes. The stolen `key-sport` retains its trim through the standard drivable civilian setup. The sport version is an adapted executive pending any separately approved coupé, uses no additional downloaded model or textures and adds 216 triangles (18 boxes merged into the shell). CPU tests verify the ownership, window, wheel, wreck and adoption paths. A separate CPU check against the in-progress Key hit resolver issued 20 side rays through the escort window against the seated military fallback geometry. All 20 hit the driver before dismount and none hit him afterwards. The close animated rig and the mission still need native review by the mission contributor.

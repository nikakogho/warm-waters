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

71 targeted CPU tests passed across modern cars, Lada, parked row, occupants, hijacking, hatchback, passengers, sedan, lights, seats, convoy and cabin. Five new checks cover independent loading and fallback, original hit surfaces as the visible driver changes, both front seats' forward sight lines, lamps, panes, zoom, removal, restoring the two cars and saved broken glass. CPU rasters informed shape, texture and badge review. The staged native check is `node tools/gpu.mjs tools/test-modern-vehicles.mjs`. It uses teleports, god mode, removed enemies, a stopped traffic slot and a spawned passenger. Native result pending.

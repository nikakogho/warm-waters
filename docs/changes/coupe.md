# The Second Key coupé

The wedding car uses [Generic Sport Coupé Car by MMC Works (Márcio Meireles)](https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [source verification](coupe-source.md) for the listing, attribution, image costs and input checksum. The original 39,589,716-byte 4K GLB remains outside the repository.

Rebuild from the repository root with `node tools/coupe.mjs "<path-to-generic_sport_coupe_car.glb>" --install`. Omit `--install` to keep the output in `shots/asset-trials/vehicles`. Conversion checks the SHA-256 of the input before processing.

## Adaptation

The original body panels, grille, windows, seats, wheels, brake calipers, dashboard, console, steering wheel and door trim were rescaled, simplified and repacked. The front buckets were adapted for the back row. The cabin roof was raised and the quarter windows extended to accommodate the mission cast. The new materials combine original interior, metal, grille and tyre details with pearl paint, double red stripes, a two-bar crest and projector and tail-light graphics. The source media screen and third-party app icons were omitted. The replacement screen shows a decorative route. The speed and hull gauges retain the live vehicle instrument system.

The vehicle uses existing civilian physics, saved mission ID and driving controls. Contact and shattering use the usual four flat hit planes. Rendering uses the original curved windows until broken. The mission view switches to lighter body and wheel meshes beyond 48 metres unless the field of view is below 45 degrees. Adoption retains the detailed cabin with articulated steering and four spinning wheels. The previous modified executive is the fallback when the coupé is unavailable. The escort SUV, staff saloon, street population and navigation are unchanged.

## Cost and selection

| Metric | Light trial | Mid trial | Selected premium |
|---|---:|---:|---:|
| GLB including images (B) | 148,152 | 496,236 | 1,527,840 |
| Deflate level 9, GLB only (B) | 93,331 | 358,259 | 1,081,157 |
| Colour PNG (B) | 605 | 137,522 | 346,589 |
| Mask PNG (B) | 643 | 8,302 | 26,638 |
| RGBA8 texture bytes with full mips | 174,760 | 5,941,928 | 13,981,016 |
| Decoded CPU vertex and index arrays (B) | 238,690 | 585,068 | 1,923,442 |
| Mission near triangles / draws | 11,055 / 6 | 20,879 / 6 | 64,444 / 6 |
| Driven triangles / draws | 13,736 / 7 | 20,879 / 7 | 64,444 / 7 |
| Mission near geometry buffers (B) | 387,674 | 761,900 | 2,183,902 |
| Driven geometry buffers (B) | 782,388 | 768,060 | 2,187,310 |

The premium body is 34,199 triangles, cabin 14,899, wheel 2,949 per corner, steering wheel 2,568 and windows 982. The distant mission view submits 8,502 triangles in six draws, including four 382-triangle wheels and a 5,992-triangle shell. Its buffers total 339,408 bytes including shared glass. The 2048 × 1024 colour and 1024 × 512 surface maps are shared. The premium payload adds 1,527,840 uncompressed bytes to assets. Independent Deflate is an estimate for comparison. Full package overhead and archive compression can differ.

Counts use ready mesh indices and unique BufferAttribute arrays within each view, with four wheel submissions and one wheel allocation. These are base colour passes before separate instrument, lamp, shadow, character and damage effects. The CPU and GPU byte counts omit object overhead, driver padding and shader programs. No frame-rate claim.

## Staged native review

Run `node tools/gpu.mjs tools/test-coupe.mjs` in a development tree. The comparison used isolated temporary builds with the same city, weather, Iveria middle bay, on-foot positions, driver settings, steering and throttle. The probe teleports, suppresses enemies, spawns a mission car and calls the normal adoption and enter methods directly. It does not complete the mission or demonstrate an unstaged theft.

All three runs matched camera positions and quaternions exactly at eleven views. Each entered as key-sport, drove 3.966 m with steering input and broke the windscreen without game errors. The premium version showed cleaner panel edges, distinct light lenses and red brake calipers at arm’s length. Both larger versions gave a substantial cockpit improvement over the light trial. Their driving views were similar. The distant view was forced at the same front camera to inspect the switch. The captures exposed an untextured steering rim after a vehicle reset. A subsequent correction retains the scanned steering material and is covered by a CPU test. The original comparison predates this correction.

The package includes the premium GLB alone. The local comparison folder `shots/asset-trials/vehicles/coupe` contains matched front, rear, door, wheel, grille, far-check, adopted, seat, dials, passenger and drive captures, along with per-camera transforms.

## Integrated verification

After the steering material correction, the main development probe repeated all eleven camera transforms with zero measured change, retained the wheel material, drove 3.966 m and broke the windscreen without game errors. The final comparison is `shots/asset-trials/vehicles/coupe/compare-final.jpg`, from light through mid to premium. The separate `premium.jpg` shows the final run alone. Both files are local review sheets.

All 164 targeted CPU checks passed. The mission handoff test uses the actual survey route, door and adoption logic with a test vehicle service. The saved damaged coupé returns at its saved position with one broken side window, with the mission copy hidden. Its body fits the existing 0.93 × 2.17 metre half-extents. A second conversion using the original download produced byte-identical output (SHA-256 `117c0b20a96e217f8492f781fde4c67dbc1a91bd4e67b9b894d66de3a438ff4d`).

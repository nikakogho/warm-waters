# The Second Key coupé

The wedding car uses [Generic Sport Coupé Car by MMC Works (Márcio Meireles)](https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [source verification](coupe-source.md) for the listing, attribution, image costs and input checksum. The original 39,589,716-byte 4K GLB remains outside the repository.

Rebuild from the repository root with `node tools/coupe.mjs "<path-to-generic_sport_coupe_car.glb>" --install`. Omit `--install` to keep the output in `shots/asset-trials/vehicles`. Conversion checks the SHA-256 of the input before processing.

## Adaptation

The original body panels, grille, windows, seats, wheels, brake calipers, dashboard, console, steering wheel and door trim were rescaled, simplified and repacked. The front buckets were adapted for the back row. The cabin, steering and eye positions were lowered for the original roofline. The new materials combine original interior, metal, grille and tyre details with a tintable paint mask, double red stripes, a two-bar crest and projector and tail-light graphics. The source media screen and third-party app icons were omitted. The replacement screen shows a decorative route. The speed and hull gauges retain the live vehicle instrument system.

The vehicle uses a dedicated civilian driving profile, saved mission ID and driving controls. Contact and shattering use the usual four flat hit planes. Rendering uses the original curved windows until broken. The mission view switches to lighter body and wheel meshes beyond 48 metres unless the field of view is below 45 degrees. Adoption retains the detailed cabin with articulated steering and four spinning wheels. The previous modified executive is the fallback when the coupé is unavailable. The escort SUV and staff saloon remain independent of the street fleet.

## Finding the cars

In the 9945f40a test package, the mission car and one Vera street car reproduce the source dark red (`#891414`) using [material input `#580c0c`](../../src/vehicles/mmc-paint.js). The adapted finish reflects more diffuse light, so entering the source value directly made the paint too bright. See the local comparison `shots/benchmark/mmc-paint-final.jpg`. Approach a parked car and press E to take it. For a moving civilian car, wait until it slows and hold E at the driver’s door. Watch the reputation prompt. Street thefts do not fulfill the wedding objective.

|Where to look|Finish|World X, Z (rounded)|Street ID|
|---|---|---|---|
|Rustaveli, road 0 right kerb near 943 m|Ivory MMC|−865, −768|parked-0r943|
|Rustaveli, road 0 left kerb near 1436 m|Green MMC|−1097, −1197|parked-0l1436|
|Vera, road 0 right kerb near 2239 m|Red MMC|−1677, −1717|parked-0r2239|
|Vera, road 0 left kerb near 2889 m|Copper MMC|−1845, −2179|parked-0l2889|
|Stairs, road 0 left kerb near 285 m|Blue 4×4|−616, −280|parked-0l285|
|Liberty, road 0 right kerb near 613 m|White delivery van|−728, −512|parked-0r613|
|Rustaveli, road 0 left kerb near 1020 m|Orange supercar|−906, −833|parked-0l1020|

The blue MMC travels on Kostava. A blue 4×4 travels on Kirile Ukleba. The military showroom and wedding use separate persistent IDs. Each ordinary car’s body and paint are recovered from its saved style and fixed slot. Older unmarked civilian adoptions remain classic saloons.

## Survey distribution

Measured with the original 245-row parking survey and updated assignments. There are at most two consecutive identical bodies along the same kerb. The two hotel cars retain their original styles.

|District|Classic|Executive|SUV|4×4|Van|MMC|Supercar|
|---|---:|---:|---:|---:|---:|---:|---:|
|Stairs|9|5|1|1|2|0|0|
|Liberty|17|16|5|2|3|0|0|
|Rustaveli|15|43|12|11|0|2|2|
|Vera|16|23|4|3|0|2|1|
|Mast|25|17|7|1|0|0|0|
|Total|82|104|29|18|5|4|3|

### Parked rendering and collision

|Model|GLB bytes|Near triangles|Distant triangles|
|---|---:|---:|---:|
|MMC|1,778,300|81,349|8,500|
|[Mint lifted SUV](https://mint.gg/free-3d-models/lifted-suv)|1,366,316|30,896|7,152|
|[Mint van](https://mint.gg/free-3d-models/white-delivery-van)|1,000,440|25,784|7,384|
|[Mint supercar](https://mint.gg/free-3d-models/supercar)|1,428,700|41,734|7,817|

Each of these styles costs two instanced draws near (painted model and transparent glass) and one distant draw with sealed glass, per visible level of detail before shadows. Vertex masks keep instance tint off the wheels, glass proxy and cabin. The 55 m transition adjusts for zoom. The Mint models are CC0. The supercar also uses the adapted CC BY MMC cabin and wheels.

The four styles use profile dimensions for 30 of the existing 245 two-box parked colliders. Headless bake derives the same assignment without loading GLBs. The 1887 m supercar clears the nearer showroom exit shoulder by over 7.5 m along the avenue. An adopted car disables both its parked boxes before sampling ground height. The van’s side-window hit regions stop before the solid cargo panel.

Run `node --test tools/modern-vehicles-test.mjs` to exercise all four parked MMC colors, the other three detailed models, theft, broken glass, restore, first-person clearance and instance masks. Local development evidence for driver and passenger views is in `shots/benchmark/profile-views`. The initial captures predate the revised van instrument housing, live gauge offsets and supercar mirror updates.

## Source silhouette correction

The initial fit added up to 395 mm of height and shifted the roof up to 320 mm forward while retaining the original normals. A further 9.5% vertical stretch applied when driving. This distorted the roofline and gave the hood a dented appearance.

The corrected model multiplies (x, y, z + 0.3145) by 0.864 for the complete exterior. Source and converted height-to-length ratios are 0.28650 and 0.28647. Windshield angles are 24.618 and 24.615 degrees, previously about 52 degrees. Average face-to-vertex normal disagreement on the windscreen is 0.6 degrees, previously 31.3 degrees. The side mirrors extend 53 mm past the existing collider.

See the local matched front and side captures in shots/benchmark/bodyB. The follow-up conversion removed 88 triangles from the upper opaque seal, keeping original glass and roof shape. A ray angled up at slope 0.28 now clears the strip. The final GLB regenerated byte-identically from the original download, SHA-256 c0d3834e6af2e613ea981cd50834ed05c7dbe16512cf593f8afec5ce3034b1de.

## Cost and selection

| Metric | Light trial | Mid trial | Selected premium |
|---|---:|---:|---:|
| GLB including images (B) | 148,152 | 496,236 | 1,778,300 |
| Deflate level 9, GLB only (B) | 93,331 | 358,259 | 1,224,903 |
| Colour PNG (B) | 605 | 137,522 | 346,589 |
| Mask PNG (B) | 643 | 8,302 | 26,638 |
| RGBA8 texture bytes with full mips | 174,760 | 5,941,928 | 13,981,016 |
| Decoded CPU vertex and index arrays (B) | 238,690 | 585,068 | 2,329,322 |
| Mission near triangles / draws | 11,055 / 6 | 20,879 / 6 | 81,349 / 6 |
| Driven triangles / draws | 13,736 / 7 | 20,879 / 7 | 81,349 / 7 |
| Mission near geometry buffers (B) | 387,674 | 761,900 | 2,696,862 |
| Driven geometry buffers (B) | 782,388 | 768,060 | 2,700,286 |

The premium body is 49,700 triangles, cabin 14,899, wheel 3,300 per corner, steering wheel 2,568 and windows 982. The distant mission view submits 8,500 triangles in six draws, including four 384-triangle wheels and a 5,982-triangle shell. Its buffers total 348,844 bytes including shared glass. The 2048 × 1024 colour and 1024 × 512 surface maps are shared. The premium payload adds 1,778,300 uncompressed bytes to assets. Independent Deflate is an estimate for comparison. Full package overhead and archive compression can differ.

Counts use ready mesh indices and unique BufferAttribute arrays within each view, with four wheel submissions and one wheel allocation. These are base colour passes before separate instrument, lamp, shadow, character and damage effects. The CPU and GPU byte counts omit object overhead, driver padding and shader programs. No frame-rate claim.

## Staged native review before the silhouette correction

Run `node tools/gpu.mjs tools/test-coupe.mjs` in a development tree. The comparison used isolated temporary builds with the same city, weather, Iveria middle bay, on-foot positions, driver settings, steering and throttle. The probe teleports, suppresses enemies, spawns a mission car and calls the normal adoption and enter methods directly. It does not complete the mission or demonstrate an unstaged theft.

All three runs matched camera positions and quaternions exactly at eleven views. Each entered as key-sport, drove 3.966 m with steering input and broke the windscreen without game errors. The premium version showed cleaner panel edges, distinct light lenses and red brake calipers at arm’s length. Both larger versions gave a substantial cockpit improvement over the light trial. Their driving views were similar. The distant view was forced at the same front camera to inspect the switch. The captures exposed an untextured steering rim after a vehicle reset. A subsequent correction retains the scanned steering material and is covered by a CPU test. The original comparison predates this correction.

The package includes the premium GLB alone. The local comparison folder `shots/asset-trials/vehicles/coupe` contains matched front, rear, door, wheel, grille, far-check, adopted, seat, dials, passenger and drive captures, along with per-camera transforms.

## Integrated verification

After the steering material correction, the main development probe repeated all eleven camera transforms with zero measured change, retained the wheel material, drove 3.966 m and broke the windscreen without game errors. The final comparison is `shots/asset-trials/vehicles/coupe/compare-final.jpg`, from light through mid to premium. The separate `premium.jpg` shows the final run alone. Both files are local review sheets.

All 164 targeted CPU checks passed. The mission handoff test uses the actual survey route, door and adoption logic with a test vehicle service. The saved damaged coupé returns at its saved position with one broken side window, with the mission copy hidden. The previous body fit the existing 0.93 × 2.17 metre half-extents. A second conversion using the original download produced byte-identical output (SHA-256 `117c0b20a96e217f8492f781fde4c67dbc1a91bd4e67b9b894d66de3a438ff4d`).

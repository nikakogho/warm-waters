# Model and package accounting

Use `node tools/model-cost.mjs assets/vehicles/executive.glb assets/vehicles/suv.glb "dist/Warm Water"`. Supply a completed source GLB from local scratch to compare. The reader only inspects local binary glTF with embedded images. It checks the declared file length and BIN chunk, measures compressed image bytes and reports pixels, triangle lists and mesh primitives. It never follows a URI. Package totals use actual file lengths and exclude adjacent candidates and rollback folders.

Report the source URL, author, licence and derivative rights, source bytes, compressed images, converted file bytes, old files replaced and actual installed delta. Keep raw catalog downloads, variant exports and comparisons outside assets in ignored scratch. Verify the release contents. The package copies supported runtime assets, including untracked ones, so merely ignoring a file does not exclude it. The release filter omits raw model directories, unused photo inputs and inactive bake variants. Review the remaining props separately. No claim that every shipped legacy asset is indispensable.

For a street car, start around 500,000 installed bytes, 6,000 parked near triangles and 1,600 far, with one instanced colour draw per active style and band. Prefer a shared 1024² colour map plus 512² material map. Check zoom, occupants, driving, broken glass and theft before accepting lower detail. Treat these as targets. A one-off hero car may justify more detail if it is visible at ordinary distances and unloaded when absent. Evaluate a 37.8 MB transfer like any other source. The transfer size alone cannot tell which pieces are textures, geometry or unused variants.

For memory, add each mip level at four bytes per texel assuming RGBA8. For example a single 4096² texture costs about 85.3 MiB with mips even if its JPEG takes only a few MB. This is an estimate, independent of the compressed disk size. Count distinct geometry attributes and indices once per shared allocation, then show per-instance bytes and per-view calls separately. Count repeated wheels again for submitted triangles. The tool reports stored meshes including alternative levels and hidden parts. Do not sum these as a scene. Compare paired cameras before making any performance claim.

## Measured examples

* Windows c6be067d totals 991,669,627 bytes, 945.73 MiB. Runtime 357.61 MiB, game code 14.25, materials 276.03, baked maps 124.72, props 114.56, other assets 58.55 including vehicles 3.46 and people 19.25.
* [Two modern cars](modern-vehicles.md) add 868,260 bytes of binary assets. The original Mint files total 3,926,624 bytes and are excluded. Mipped texture estimates fall from about 128 MiB to 13.33 MiB for both styles together. They share buffers within each style. The maps, cabin and other models still consume memory.
* [Workshop windows and valves, clothing, foliage, parked cars and weapons](asset-review.md) include matched comparisons and rejected candidates. Avoid paying repeatedly for a new texture on every instance.

## Iveria and Wedding hire

The 3469d1a3 Windows candidate measured 992,765,389 bytes (946.77 MiB), up 1,095,762 bytes from c6be067d. The two new GLBs account for 868,260 bytes. The remainder includes code and navigation. There are 1,644 files including the runtime. All 981 packaged desktop, library, source and package files matched the archive after exclusions. The nine navigation filenames matched the current bake index. No Sketchfab sports coupé is included in this measurement. The wedding car here uses a modified executive saloon.

## Premium wedding car and steering

The 5c4e2f55 Windows build measured 994,322,326 bytes. Its increase over 86895b29 was 1,532,837 bytes, split between a 1,527,840-byte GLB including both images and 4,997 bytes of code, credits and steering changes. Only the premium model ships. See [coupé accounting](coupe.md) for buffer, texture and comparison figures.

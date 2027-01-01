# M1 platform fittings

Adapted from [FREE // Subway Station & R46 Subway](https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b) by [Alex Murias (Xlay3D)](https://sketchfab.com/Xlay3D), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Modified geometry, layout, scale, light response and textures. This credit covers the wooden benches, bins and fire extinguisher with wall cabinet on both platforms. The architecture, local wayfinding and art remain separate. See the coach conversion below for the train.

The owner-supplied USDZ is 35,102,488 bytes. Blender 5.2 reports 1,988 meshes and 1,113,196 triangles. Only one bench and bin pattern and the cabinet assembly were retained. The clear cabinet face is omitted to keep the hose visible. The conversion places three benches, two bins and one cabinet, atlases the four base colors, and quantizes positions to 14 bits, normals to 8 and UVs to 12.

The result is 180,244 bytes on disk, 3,963 indexed vertices and 3,980 triangles in one draw per near platform, replacing 360 batched triangles. A single 768×512 RGBA8 texture including mipmaps needs about 2 MiB. Loading starts when a trip begins. Both halls share the same geometry, material and texture during a trip. Distant halls cull the furnishings beyond 39 metres. Leaving releases all three resources. Late loads during cancellation dispose their own resources. A later trip loads the fittings again while retaining the baseline station layout. If model loading fails the old benches remain.

## Rebuild

Use Blender 5.2 from the repository root. Keep the source file outside the repo. The extractor checks the original SHA-256 before importing.

```powershell
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/extract-platform.py -- "$HOME/Downloads/FREE__Subway_Station__R46_Subway.usdz"
node tools/metro-fittings.mjs --install
node --test tools/metro-fittings-test.mjs
```

The railway inspection harness waits for both platforms and adds waiting-area and fire-box views. CPU checks validate occupied bounds, attribution, atlas size and mesh budget.

## Under the Line

The same [Alex Murias source](https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b) and [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/) cover the service line’s adapted paired loudspeakers, wall control cabinet, conduit runs, tunnel signal posts and suspension frames. The new layout joins the conduits to the local steel carriers. No NYC route text, advertisements, portraits, train livery or city-specific signs were imported. Equipment is scenic. Moving wheelsets, rail warnings, player access and collisions use the existing authored systems.

These additions reuse one wall assembly and one signal across both throats. Their 157,764-byte GLB carries 14-bit positions, 8-bit normals, 12-bit UVs and one shared 512² JPEG atlas (about 1.33 MiB with RGBA8 mipmaps). One wall assembly draws 3,464 triangles. A signal draws 1,966. A CPU walk sweeping all 145 integer positions along the track enables at most four draws, 13,856 triangles before camera culling. The initial layout has zero of those equipment draws. The scene starts loading near the lower level. A 31-metre lateral gate hides distant copies. Leaving the vicinity or resetting releases both meshes, material and texture. A cancelled load cannot reattach the equipment.

The train adds a reduced 876-triangle frame, 506 vertices per bogie sourced from 1,696 triangles. It reuses a single geometry buffer for six instances (one draw, 5,256 triangles). The underframe retains the local train's wheel spacing and appearance by baking the original material into linear vertex colors. The generated JavaScript module is 22,052 bytes. Geometry is allocated only when needed and released with the train. The browser may retain the imported module. Including the earlier 180,244-byte passenger platform batch, R46 geometry and textures total 360,060 shipped bytes. This count excludes loading code and credits.

The full tunnel shell and track bundles were considered. Their dimensions differ from the traversable line and duplicating the rails would conflict with live crossings. The original cab, coach bodies and upholstery would replace existing local art and obstruct the sliding-door cutouts. The overhead light banks compete with the city light rows and hanging supports, so these were excluded too.

Rebuild the additional parts with the original USDZ outside the repo.

```powershell
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/extract-platform.py -- "$HOME/Downloads/FREE__Subway_Station__R46_Subway.usdz" --line
node tools/line-bogie.mjs
node tools/line-fittings.mjs --install
node --test tools/line-fittings-test.mjs tools/line-train-test.mjs tools/subsurface-line-test.mjs
```


## Coach conversion

The same Alex Murias CC BY 4.0 source linked above supplies the R46 shell, cab and instrument bay, handrails, lights, window trim, seating, roof and motor cabinets. These are fictional local service variants with compressed wheelbase, a cream and teal finish on the weathered metal, and no original decal, advertisement or number meshes. The four pairs of doors on the platform side move with their seals and glazing as eight articulated units. The work service combines those leaves with the closed side at load time.

Run Blender 5.2 in background mode with `--factory-startup -t 2 --python-exit-code 1 -P tools/extract-r46.py -- "path/to/FREE__Subway_Station__R46_Subway.usdz"`, then `node tools/r46.mjs`. The tools verify the original digest, select one car, remap materials to a 2048×2048 atlas, mask baked numbers and instructions, reduce with meshoptimizer and quantize. Source and intermediates remain outside the build.

The shipped `assets/street/r46.glb` is 1,997,924 bytes including the 1,095,227-byte JPEG. It has 32,806 triangles per complete coach and one shared color map (about 21.3 MiB RGBA8 with mipmaps per load). Five meshes for the closed train, 21 before passenger-side batching for the sliding variant. The loader exposes explicit disposal of geometry, materials and the decoded bitmap. The CPU proof `node --test tools/r46-test.mjs` checks the shipped GLB, leaf travel and clear sight through all four open portals, and disposal in both variants.

## Both services

The first released service tunnel in 668a20d2 used a simple box-shaped blue train with R46 running gear. The model here replaces that visible shell on both the public service and the running line. The track schedule, warning logic, crossing physics and boarding inputs stay independent of loading. A lightweight train remains available if the asset is late or unavailable.

The four derived files use 2,357,984 bytes together. This includes the coach above, 180,244 bytes of platform fittings, 157,764 bytes of service equipment and 22,052 bytes of running gear. The source station and conversion intermediates stay out of the package.

The 41e5af2e Windows comparison loaded both versions and checked the same approach position, direction and warning instant with the train nose at 23.97 m along the track. The model then travelled 3.377 m in the sampled interval. At release, renderer resource counts fell by 12 geometries and one texture on the works line and 15 geometries and two textures on the passenger service. These are resource counts. They cannot establish sustained frame rate or exact resident memory. The local comparison `shots/benchmark/train-hero-pair.png` uses the unobstructed original approach. Other early work train detail views had a weapon overlay and are unsuitable for comparison.

## Final comparison

Packaged 2f68861d repeated all 23 camera frames, including the same approach at 23.97 m and motion of 3.377 m. The cabin sign cleared both languages and the operator appeared through the front window. See local captures `shots/benchmark/train-final/`, `shots/benchmark/final-passenger.jpg` and `shots/benchmark/operator-proof.png`. The operator uses existing seated occupant geometry, adds a single draw within 32 m of the leading cab and switches ends with direction. The nearby work consist totals 112,945 triangles in 11 draws. Geometry and texture counts now fall by 13 and one for the track and 15 and two for passenger service at release. The roof joint fix affects the work train. The public train joint was not visible from the platform.

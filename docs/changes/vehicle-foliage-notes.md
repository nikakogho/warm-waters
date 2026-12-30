# Vehicle and foliage rendering notes

Source and local GLBs checked at `9ac40bc`. These are geometry counts and texture estimates. They do not measure FPS, system memory or graphics-driver allocation. Distances below use the normal lens unless marked otherwise.

## Vehicles

`src/main.js` calls `loadScans()` before constructing cars. `src/vehicles/scans.js` lists three files, also present in the local Windows build. A separate UAZ file in the source asset directory was absent from both lists during this check. The three loaded GLBs total 3,565,240 bytes. Their embedded images would occupy about 90.7 MiB together as RGBA8 with mipmaps if all uploaded. Texture upload can occur later than the GLB read. Different paint colours share the maps using a mask in the roughness texture. The loader expands packed geometry into float attributes.

| Model | Close geometry | Distant geometry | Texture dimensions |
| --- | --- | --- | --- |
| BTR | 13,059 hull + 2,300 turret + 2,945 gun + eight 819-triangle wheels = 24,856 | 1,960 | One 2048² and two 1024² |
| Ural | 5,404 body + 400 canvas + six 448-triangle wheels = 8,492 | 1,798 | One 2048² and one 1024² |
| Parked Lada | 3,599 shell + 168 glass + four 819-triangle wheels = 7,043 | Same shell and glass plus four ten-sided cylinders = 3,927 | One 2048² and two 1024² |

- `src/vehicles/army.js` adds hatches, bench and moving parts in code beyond the table. The convoy BTR keeps a separate rotating turret even at distance. Its detail helper switches inward at 45 m and outward at 48 m in lens-adjusted space. Bullet queries use the near mesh with a cached bounding volume hierarchy. Static military scans reuse the near geometry for both first and second detail levels.
- `src/vehicles/lada.js` and `src/city/parked-cars.js` reuse the cheaper shell for both parked levels. The painted bodies and trim are drawn as separate instance groups. Wheel detail switches at 55 m adjusted for lens, and cars drop at 230 m. The full 6,400-triangle body belongs to the open version. Cabin, lamps and taxi signs are separate concerns.
- For crowded streets, profile parked wheels and shell counts before increasing body detail. The four close wheels alone cost 3,276 triangles per parked Lada. A lighter wheel could keep the tyre outline and use a textured inset for spokes. Compare oblique street views, binoculars and wheel transitions before changing collision or driving art.

## Foliage

| GLB family | Near / middle / far triangles | Embedded images | Estimated mipmapped RGBA8 |
| --- | --- | --- | --- |
| Linden | 8,585 / 2,906 / 196 | Two 512² and one 1024² | 8 MiB |
| Jacaranda | 51,549 / 33,647 / 27,832 | Nine 1024² | 48 MiB |
| Searsia shrub | 39,499 / 11,356 / 2,762 | Three 1024² | 16 MiB |
| Grass medium 02, all five variants combined | 7,842 / 2,351 / 547 | Three 1024² | 16 MiB |

- `tools/vehicles/build-linden.mjs` simplifies a licensed tree into clipped leaf cards with vertex shading. Four baked clumps around a trunk form the distant crown. `src/city/street-dressing.js` sets a 260 m base range for these street trees. Its 60 m grass uses selected variants without shadows. Each tuft uses one piece rather than the full grass row.
- `src/world/nature.js` uses Jacaranda scans at eligible positions among the first seven street trees with a 400 m base range. `src/world/cups.js` places another in a courtyard. The far Jacaranda still costs 54% of the near geometry. Seven at far would total 194,824 triangles before shadow passes if all drawn. Test a clump-based far crown here first. Preserve the close silhouette, tree collider and line of sight. Inspect transitions in motion and partial cover through a scope.
- `src/world/scans.js` groups instances by part, material and detail level. It accounts for radius, scale, camera FOV and quality. Grass fades out of the population through staggered range cutoffs. Instancing reduces submissions but keeps triangle and alpha-test work per visible copy. Individual foliage cards can overdraw each other, so triangle reductions alone may not predict GPU savings.
- `src/world/foliage-tex.js` paints leaves and blades in code. `src/world/textures.js` can read their baked bytes or generate them. Ten 1024² RGBA layers occupy 40 MiB before mipmaps, about 53.3 MiB with mipmaps. `src/world/nature.js` combines these cards with scanned shrubs and grass. `src/city/orchard.js` shapes clumps from existing layers. Reusing a layer for a new planting adds geometry without a new image upload.

## How to repeat the asset count

Read each GLB JSON chunk and sum the index accessor counts divided by three across the primitives of each mesh. Count wheel copies explicitly and keep alternate detail levels separate. For props use the adjoining `.lod1.glb` and `.lod2.glb`; the linden stores all three levels in one file. Read each embedded image header for width and height. The estimate sums width × height × 4 bytes × 4/3 per image. It excludes CPU copies, geometry, auxiliary buffers, driver overhead and render targets. A matched native capture should check actual visibility, texture residency, shadow costs and frame time before treating any of these estimates as savings.

## Jacaranda follow-up

After the audit, the far model dropped to **8,400 triangles**, comprising 4,172 branch triangles, 2,488 trunk triangles and all 1,740 original leaf triangles. The new far GLB is 423,308 bytes, saving 776,664 bytes. The nearest two GLBs have the same SHA-256 digests as before. The migration checks the far leaf indices and every leaf vertex attribute after serialization. Image costs are unchanged.

In the native full-scale Baths opening, all seven trees used the far level. The scene counter fell from 5,653,618 to 5,109,522 submitted triangles with 1,422 calls in both views. The difference includes repeated passes. At the exit, no tree used the far model. With the camera zoomed in, all seven used the near level and both counters reported 7,400,198 triangles. A 16-position rooftop sweep crossed the detail boundaries. Temporal jitter and moving effects also change the image between original frames. These samples support the geometry saving, with no frame-time claim.

- For an existing pre-change asset cache run `node tools/build-models.mjs --jacaranda-only`. Fresh model generation includes this step automatically.
- Check geometry with `node tools/test-jacaranda.mjs --cpu`. To repeat the native comparison after migration, keep the original 1,199,972-byte LOD2 and run `node tools/gpu.mjs tools/test-jacaranda.mjs --baseline=path/to/original.lod2.glb`. Local results are under `shots/milestones/jacaranda-preview.jpg`, `jacaranda-sweep/` and `jacaranda-trial.json`.

# Workshop windows for the requisitioned buildings

The exterior slots are solid masonry. The additions read as sealed industrial windows. They cast no shadows and change neither collision nor guard visibility. Inside faces are unchanged. The motor yards have two facing the service walk and prison annexes have one. The slots leave every door free.

## Sources and selection

| Candidate | Terms and decision |
| --- | --- |
| [Modular Factory Facade](https://polyhaven.com/a/modular_factory_facade) by James Ray Cock | [Poly Haven asset license](https://polyhaven.com/license), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Selected the module `window_centered_large_02`. The complete 1K glTF would cost 17,626,179 bytes, 192 meshes and 175,014 triangles. Its 947-triangle window has two primitives, including blended glass. |
| [Industrial Set · Steel & Glass](https://sketchfab.com/3d-models/industrial-set-steel-glass-23a712e968f94acaba470490f67f1438) by Feivelyn | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), [metadata](https://api.sketchfab.com/v3/models/23a712e968f94acaba470490f67f1438). 25,058 faces. Rejected because it prohibits commercial use and the author cites educational software restrictions. No asset download. |
| [Modular European House](https://assetstore.unity.com/packages/3d/environments/urban/modular-european-house-294289) by Evgenia | Free, 58.6 MB, Standard Unity Asset Store EULA, Extension Asset. The [store FAQ](https://assetstore.unity.com/browse/eula-faq) covers embedding in a product. We need rights to distribute the reusable source asset publicly. Rejected without download. |

Three further [CC0 1.0](https://polyhaven.com/license) candidates were screened using Poly Haven's published polycounts and complete 1K glTF manifests. No model files were needed for these comparisons.

| Candidate | Source cost | Decision |
| --- | --- | --- |
| [Modular Urban Apartments Facade](https://polyhaven.com/a/modular_urban_apartments_facade) by James Ray Cock | [118,215 polygons](https://api.polyhaven.com/info/modular_urban_apartments_facade), [16,488,693 bytes](https://api.polyhaven.com/files/modular_urban_apartments_facade) | Reserve for residential walkups. A full facade could conceal climbable openings and introduce false doors. |
| [Exterior Aircon Unit](https://polyhaven.com/a/exterior_aircon_unit) by Monsta3D | [18,986 polygons](https://api.polyhaven.com/info/exterior_aircon_unit), [7,667,928 bytes](https://api.polyhaven.com/files/exterior_aircon_unit) | Twelve source maps for a small wall fixture. Consider baking a single grille for reuse instead. |
| [Rollershutter Window 01](https://polyhaven.com/a/rollershutter_window_01) by MP | [1,104 polygons](https://api.polyhaven.com/info/rollershutter_window_01), [2,236,225 bytes](https://api.polyhaven.com/files/rollershutter_window_01) | Its 5.1 m width would cover the gap between the door and the split roof. It would also suggest another vehicle entrance. |

## Cost and scope

The existing blank surfaces cost zero incremental draws and triangles. An existing barred prison window in `prison-hall.js` uses glass, a sill and seven bars from the shared atlas batch. The replacement approach here keeps the opaque worn panes, arched silhouette, raised transom and real sill depth in **64 triangles** per new slot. A shared instanced material takes one main color draw when in view, no shadow pass, no draw beyond 65 m after the next 250 ms visibility check. Six bases plus six prisons would total 1,152 triangles if all 18 were visible. The loader starts asynchronously within 115 m. It retains the shared texture after leaving.

The GLB is 25,620 bytes on disk including one 19,724-byte 512 × 384 WebP. Decoded RGBA8 with mipmaps costs approximately 1 MiB on GPU, plus 4,480 bytes of vertex/index data and 1,152 bytes of instance transforms. These are storage estimates, not measured VRAM. Packing into an existing atlas could avoid the draw and separate texture if a suitable free slot exists. The independent model keeps its resolution and avoids rebaking the city atlas.

## Reproduction

`node tools/trial-building-window.mjs --fetch` fetches only the required CC0 glTF, geometry, diffuse and ARM files. It verifies the checksums from the [source manifest](https://api.polyhaven.com/files/modular_factory_facade), renders a local orthographic projection on CPU, darkens the glass, clips the arch and builds a shallow relief using EXT_texture_webp. The GLB embeds credit, license and source. Outputs go under `shots/asset-trials/buildings`. Only the optimized `assets/architecture/workshop-window.glb` goes into the game.

`node --test tools/workshop-window-test.mjs` checks the output and rotated placement. `node tools/gpu.mjs tools/test-workshop-window.mjs` stages matched before and after views at the Rustaveli base and Sololaki prison. AI is paused for that visual comparison.

The native development run on 1 January 2027 drew the two base windows together in one call and one prison window in one call. The arched frames and sill remain clear of the door trim. The base view included an active scope. Compare `base-before.jpg` and `base-after.jpg` in the trial directory, or `prison-before.jpg` and `prison-after.jpg` for the unobstructed view. The test also recorded 18 interior views in the 12 annexes. It does not measure frame rate or prove an infiltration route.

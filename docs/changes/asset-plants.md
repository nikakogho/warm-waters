# Plant mesh trials

The test outputs live under ignored `shots/asset-trials/plants/`. They do not change shipped assets or gameplay. Do not swap every shrub for a scan. The ordinary Old Town shrub uses only 34 two-triangle sprays. Survey street trees share two material batches and the current CPU regression test limits a tree to 210 triangles. The candidates below target occasional close props.

## Catalog and rights

Poly Haven releases the **assets** under [CC0](https://polyhaven.com/license). Generated geometry and maps can be included in a public game repository. The site previews, text and logo are outside this license. The trial uses the download API, checks the file digests and packages only model data, diffuse colour and cutout information.

- [Searsia lucida](https://polyhaven.com/a/searsia_lucida), James Ray Cock (model) and Jenelle van Heerden (photography). The 1K diffuse matches the existing game GLB byte-for-byte. We tested the original alpha PNG on the existing three levels of geometry, reducing woody stems more aggressively than leaves. The source diffuse is shared by wood and leaves.
- [Fern 02](https://polyhaven.com/a/fern_02), Rob Tuytel (scan) and Rico Cilliers (model). Trial uses the actual A mesh, roughly 61 cm wide and 29 cm tall, with the reference-sheet offset removed. A possible courtyard pot or moist garden accent. It cannot stand in for a hedge.
- [Shrub Sorrel 01](https://polyhaven.com/a/shrub_sorrel_01), Rico Cilliers. Downloaded and inspected 11 variations, 63 to 990 triangles each, only 2 to 6 cm tall. Reject as bush replacement. A good scale for isolated flowers on an accessible windowsill.
- [Wild Rooibos Bush](https://polyhaven.com/a/wild_rooibos_bush), James Ray Cock and Jenelle van Heerden. Downloaded and measured five variations, 1,193 to 13,151 triangles each. The tallest is 54 cm, too small for the existing Searsia group. Poor fit for mass street plantings.
- [Compact Mediterranean Shrub on Sketchfab](https://sketchfab.com/3d-models/compact-mediterranean-shrub-0be2f8a77d5c4c119e3c0384c4d3ee55), Stuffin3D.com. The listing describes a CC0 asset at 29,627 triangles with up to 2K textures. No files imported. The current target for a whole close clump is under 17k triangles.
- [Kenney Nature Kit catalog on GitHub](https://github.com/TMHSDigital/Free-Game-Dev-Assets/blob/main/catalog/3d/kenney-nature-kit.md) identifies a CC0 pack suited to low-poly scenes. Its flat colouring would work for blocking out a route but is a poor match for the near foliage here. No download or reliance on third-party redistribution rights.

## Measured cost

Counts come from the index buffers and embedded image metadata of the GLBs, including all three LODs. Calls are per visible instanced group per active LOD, excluding shadows. A shared texture or material does not add a call per bush. The texture column is the approximate RGBA8 budget with full mipmaps, counting unique embedded images once. Browser staging, keyed copies and driver allocations may raise actual use.

| Asset | Near / mid / far triangles | Bytes on disk | Texture budget | Calls |
| --- | --- | ---: | --- | ---: |
| Existing Searsia | 39,499 / 11,356 / 2,762 | 4,777,996 | 3 × 1024², 16 MiB | 2 |
| Searsia trial | 16,930 / 6,020 / 1,756 | 2,158,048 | 1 × 1024², 5.33 MiB | 2 |
| Fern A trial | 784 / 297 / 94 | 96,412 | 1 × 512², 1.33 MiB | 1 |
| Existing linden | 8,585 / 2,906 / 196 | 1,311,564 | 1024² and 2 × 512², 8 MiB | 2 |
| Existing jacaranda | 51,549 / 33,647 / 8,400 | 12,334,684 | 9 × 1024², 48 MiB | 3 |

Searsia would save 2,619,948 bytes and 57% of near triangles, but no draw calls. The existing jacaranda is a more expensive scan than the linden, especially at distance. Verify actual placement counts and silhouette before funding another tree pass.

## Native comparison

Run from the repository root with network access for the first command. The second command requires an idle GPU and an approved local build. The trial GLBs are never loaded into a save.

```powershell
node tools/plant-trial.mjs --fetch
$env:WW_PACKAGED='1'
node tools/gpu.mjs tools/test-plant-trial.mjs
```

The renderer draws an isolated 640 × 360 target with a 54° vertical field of view. Each row of `sheet.jpg` uses 2, 9, 13 or 29 m. Columns show the packaged Searsia, trial Searsia and fern. `coverage.json` counts pixels with alpha above 127. The same camera, light and plant transform are used for both Searsias. This measures silhouette coverage from one angle, not whole-scene performance, artistic fit or frame time.

The first pass in 03f021be rejected the plain Lambert cutout. Its 9 m and 13 m coverage fell to 838 and 193 pixels versus 1,620 and 422. The first fern trial also exposed an incorrect 16-bit mask conversion. The tool now normalizes the grayscale mask before combining it with the JPEG and checks that opaque leaves contain colour. The revised material retains the shipped leaf wind and opacity compensation for smaller mip levels.

### Revised pass on 025d86ad

| Range | Current Searsia pixels | Trial Searsia pixels | Retained | Fern A pixels |
| --- | ---: | ---: | ---: | ---: |
| 2 m | 40,822 | 33,245 | 81% | 1,293 |
| 9 m | 1,620 | 1,358 | 84% | 76 |
| 13 m | 422 | 344 | 82% | 33 |
| 29 m | 39 | 28 | 72% | 7 |

**Keep the existing bush for now.** The revised trial restored much of the volume and lightened the foliage. It still lost roughly one in six silhouette pixels at street distances. The source packs several different plants as a reference group, which is especially apparent when seen at two metres. Scaling it around a single origin spreads the small stems well beyond the biggest plant. The next authoring pass should first isolate one whole plant with its origin on its own roots, then place it inside a bed and measure actual cross-pavement clipping.

**Accept Fern A for a future close placement trial.** The 3D fronds remain readable up close. Beyond nine metres its screen contribution is tiny. Use the existing instancing path in one tended garden or entrance, fading out at the garden's normal culling distance. Preserve the shipped leaf material behaviour explicitly. A plain single-file load would use a different lighting and alpha path. This experiment added no production mesh, runtime import or new draw call.

The body of the trial uses the same instancing, tint-neutral material and mip compensation at each distance. The camera is a test camera with no binocular zoom. The three distances beyond 2 m force successively smaller projected footprints. Fern A has its own test radius of 45 cm. No matching stock fern was assumed. The native proof tests a single pose with no gameplay obstruction or baked scene lighting. Both tools were rerun successfully, including source fetch, and the four existing plant model and street-tree CPU checks passed.

## Park Nursery deployment

Vera’s damp exterior wall by the amber hatch uses seven instanced Fern A specimens. Native development A/B in tools/test-nursery-fern.mjs (walk, hatch and wall) measured +1 call, +2079 triangles on approach and +5488 at the hatch. Beyond 10 m, 658 triangles until culled at 16 m. 96,412 bytes on disk, 512² texture with mips (~1.33 MiB). The growth softens the sharp wall seam without masking the ladder or changing collision. Rebuild with the trial above and copy shots/asset-trials/plants/fern.glb to assets/nature/nursery-fern.glb.

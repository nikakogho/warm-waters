# Hotel reading corners

Both glTF sources are [CC0](https://polyhaven.com/license). Kuutti Siitonen created [Mid Century Lounge Chair](https://polyhaven.com/a/mid_century_lounge_chair), and Kirill Sannikov created [Sofa 02](https://polyhaven.com/a/sofa_02). Source positions and normals are compacted. Diffuse texture samples supply per-face tints, with black upholstery lifted to deep teal to read in shade.

To regenerate, place each Poly Haven 1k glTF file and corresponding .bin in shots/asset-trials/lounge/. Put their original diffuse images in the textures/ subdirectory, keeping filenames intact. Run node tools/lobby-seats.mjs. Source downloads stay out of the shipped game.

The chair goes from 6148 to 420 triangles and the sofa from 2728 to 282. Two of each, lamps, bronze tables, foliage and rugs together submit 3892 triangles including degenerate halves of batch quads, only at the mid-detail distance. All reuse the opaque city atlas. No new textures or update callbacks. Test placement and budget with node --test tools/hotel-lounge-test.mjs. The budget counts submitted geometry, not GPU time.

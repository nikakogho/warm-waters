# M1 platform fittings

Adapted from [FREE // Subway Station & R46 Subway](https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b) by [Alex Murias (Xlay3D)](https://sketchfab.com/Xlay3D), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Modified geometry, layout, scale, light response and textures. This credit covers the wooden benches, bins and fire extinguisher with wall cabinet on both platforms. The train, platform architecture, local wayfinding and art remain separate.

The owner-supplied USDZ is 35,102,488 bytes. Blender 5.2 reports 1,988 meshes and 1,113,196 triangles. Only one bench and bin pattern and the cabinet assembly were retained. The clear cabinet face is omitted to keep the hose visible. The conversion places three benches, two bins and one cabinet, atlases the four base colors, and quantizes positions to 14 bits, normals to 8 and UVs to 12.

The result is 180,244 bytes on disk, 3,963 indexed vertices and 3,980 triangles in one draw per near platform, replacing 360 batched triangles. A single 768×512 RGBA8 texture including mipmaps needs about 2 MiB. Loading starts on first metro entry. Both halls share the same immutable geometry, material and texture for the lifetime of the reusable railway. Distant halls cull the furnishings beyond 39 metres. Outside metro travel the railway is not rendered. The small cached mesh stays resident after leaving. No input hooks, extra frame callbacks, or per-trip uploads are added. If model loading fails the old benches remain.

## Rebuild

Use Blender 5.2 from the repository root. Keep the source file outside the repo. The extractor checks the original SHA-256 before importing.

```powershell
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/extract-platform.py -- "$HOME/Downloads/FREE__Subway_Station__R46_Subway.usdz"
node tools/metro-fittings.mjs --install
node --test tools/metro-fittings-test.mjs
```

The railway inspection harness waits for both platforms and adds waiting-area and fire-box views. CPU checks validate occupied bounds, attribution, atlas size and mesh budget.

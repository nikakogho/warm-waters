# Rustaveli station utility cabinet

The open breaker panel is adapted from [Power Box 01](https://polyhaven.com/a/power_box_01) by Rico Cilliers (modeling and textures) and Yann Kervran (rigging), released by Poly Haven under [CC0](https://polyhaven.com/license). The panel uses its original atlas. The door folds further back to give passing travellers space. The prop is decorative.

The source totals 21,272 triangles across the door and case. A 978-triangle trial smeared the warning labels across the face. Preserving UV seams retained the color-coded switches in 3,951 triangles. The packed file is 176,300 bytes. One 512² color texture takes about 1.33 MiB including mipmaps. One draw within 15 metres, none beyond. This is draw culling only, the texture remains resident once loaded.

Run `node tools/metro-breaker.mjs --fetch --install` to retrieve the pinned 1k glTF, reduce the assembly and write the runtime model to assets/street. Check its bounds and LOD with `node --test tools/metro-breaker-test.mjs`.

## Other sources considered

[FREE // Subway Station & R46 Subway](https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b) by Alex Murias (Xlay3D) is listed as Creative Commons Attribution. Sketchfab lists 1.1 million triangles, 602,300 vertices and 33 MB for the USDZ option. Only individual fittings could be a good fit for this scene. Its NYC trains, route indicators and signage would conflict with the setting. No geometry, texture or other content from that model is used here.

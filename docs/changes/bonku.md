# Environment candidates from bonku

Reviewed 1 January 2027. The [enviroments collection](https://sketchfab.com/bonku/collections/enviroments-6356df7a6de54491bf61fb8f2c3000f9) is a set of bookmarks by bonku. Each model has its own author and licence. The paginated [collection listing](https://api.sketchfab.com/v3/collections/6356df7a6de54491bf61fb8f2c3000f9/models) returned 845 distinct IDs, including 263 marked downloadable under CC BY. The summary count was 842 at the time of the query. Use individual listing IDs for reproducibility. The official download API returned HTTP 401 without authentication for the first three city candidates, both stations and the Toronto car.

## City

The official signed-in GLB download of Misiyuk's panel house succeeded. Its metadata confirms the creator, source and licence below. The 31,885,088-byte original has SHA-256 46b8fc40ce424478aa7aeda80944b2a805df71fcc0b6fae1c0b49ee2c9d4121d.

The conversion extracts three enclosed balcony designs, bakes the original colours into vertices and fits them to two existing residential walls visible from Griboedov and Griboedov South. It keeps the surveyed shells, heights, footprints and ground-floor openings. It shares the backdrop's existing plain trim shader and tile draw calls. The additional geometry costs at most 4,763 triangles and 373,712 bytes in vertex and index buffers. Steep slopes can omit low modules. No new texture, collision, pathfinding or update loop is involved.

Rebuild with `node tools/panel-bays.mjs path/to/russian_panel_house_asset.glb --install`. Run `node --test tools/skyblocks-test.mjs` to verify clearance and budgets. The native comparison command is `node tools/gpu.mjs tools/test-panel-bays.mjs`.

[Russian panel house (asset)](https://sketchfab.com/3d-models/russian-panel-house-asset-d537595db4bf4a60b955b31cde198432) by [Yury Misiyuk](https://sketchfab.com/Tim0), [34,569 faces](https://api.sketchfab.com/v3/models/d537595db4bf4a60b955b31cde198432). Varied enclosed balconies, stains and window repairs. The author describes 1024-pixel textures and work in 3ds Max and Substance Painter.

[Soviet Building Entrance with a Roof](https://sketchfab.com/3d-models/soviet-building-entrance-with-a-roof-09823ece112247408295241a6d0aa4b1) by [Abandoned Scans](https://sketchfab.com/realMrAnderson), [74,999 faces](https://api.sketchfab.com/v3/models/09823ece112247408295241a6d0aa4b1). Weathered canopy and steps suit a closed industrial doorway. Check baked shadow, graffiti and crop edges. Keep clear of the walkable 2.2 m door in sadarbazo.js.

[LOW POLY - SOVIET  APARTMENT BUILDING 8K](https://sketchfab.com/3d-models/low-poly-soviet-apartment-building-8k-05229ac1d1f94e6c8cacaad91110c602) by [Colin.Greenall](https://sketchfab.com/Colin.Greenall), [10,392 faces](https://api.sketchfab.com/v3/models/05229ac1d1f94e6c8cacaad91110c602). More uniform window rows. The author cites textures.com. Verify the source terms before adaptation. An 8K texture is excessive for a backdrop.

[Pile of Old Tires and Abandoned Storage Shed](https://sketchfab.com/3d-models/pile-of-old-tires-and-abandoned-storage-shed-2a28b29867b24980b19aa6b97defc3b2) by [Abandoned Scans](https://sketchfab.com/realMrAnderson), [35,000 faces](https://api.sketchfab.com/v3/models/2a28b29867b24980b19aa6b97defc3b2). Possible garage clutter. Compare with the tyre assets already in the project.

## Metro

Keep the current station kit. None of these models identifies a Tbilisi station or carriage.

[Metro/Subway Station Interior](https://sketchfab.com/3d-models/metrosubway-station-interior-14f5a6534607450d82583e0aa0ed345b) by [shhiiii](https://sketchfab.com/yulaflibiskuvi), [56,667 faces](https://api.sketchfab.com/v3/models/14f5a6534607450d82583e0aa0ed345b). NYC-inspired tiled corridor. Lighting reference only. Posters need a separate rights check.

[FREE // Subway Station & R46 Subway](https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b) by [Alex Murias](https://sketchfab.com/Xlay3D), [1,113,198 faces](https://api.sketchfab.com/v3/models/ae5aadde1c6f48a19b32b309417a669b). The R46 and platform are recognizably New York. Consider a utility fixture only if one is missing.

[Subway Car](https://sketchfab.com/3d-models/subway-car-abc21eee368448a4884376ef1fc444fa) by [james_phan](https://sketchfab.com/james_phan), [180,324 faces](https://api.sketchfab.com/v3/models/abc21eee368448a4884376ef1fc444fa). Toronto car. Skip.

[Subway train interior](https://sketchfab.com/3d-models/subway-train-interior-f90d26d89ad44da4af508648f870a816) by [Lukas Hahn 3D](https://sketchfab.com/specter), [1,302,800 faces](https://api.sketchfab.com/v3/models/f90d26d89ad44da4af508648f870a816). High-cost interior. Retain the local seating and door arrangement.

## Distribution

All eight models above list [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain creator and source links, licence, supplied notices and a record of modifications in distributed credits. Check underlying rights in signs, photos, brands and third-party source material. Exclude game rips even if marked CC BY. For example, the [Police Station listing](https://sketchfab.com/3d-models/police-station-140562b82b194a3a8b6774380dd4cf2a) explicitly describes assets extracted from The Evil Within.

# Metro and street props from gutemnasc’s Enviroment Sets

The [collection](https://sketchfab.com/gutemnasc/collections/enviroment-sets-7b189993ebf8489ba5c92424a0a8a78d) is curated by gutemnasc. Credit the artists of individual models. Public [collection metadata](https://api.sketchfab.com/v3/collections/7b189993ebf8489ba5c92424a0a8a78d) reported 301 models while paging the public model list yielded 302 distinct IDs. Treat the list as a changing catalog.

## Included asset

[Soda Machine USSR Second](https://sketchfab.com/3d-models/soda-machine-ussr-second-e35773c8665c4675b262fbeb13542297) by [Milionna](https://sketchfab.com/milionna), [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). The worn red cabinet gives the Metro concourse a recognizable landmark. It is set dressing. The original lettering and scuffs remain.

The official Sketchfab 1K GLB is the only downloaded model used from this survey. Its embedded credit is preserved. The game version flattens the scene, moves the pivot to the floor, scales the cabinet to 1.85 m tall, converts the maps to JPEG (768 px base color and 256 px packed metallic/roughness and normals), sets an opaque finish and adds a small emissive lift in the loader. One 372-triangle primitive, 232,192 bytes. Local +Z is the front, so rotate −π/2 about Y to face west. Reserve 0.92 m width and 0.67 m depth before rotation.

Run `node tools/build-soda-machine.mjs <path-to-original.glb>` to rebuild `assets/street/soda-machine.glb`. The tool checks the 3,856,392-byte input by SHA-256 (`617a33c3026b6aff8d6d6d1877ce007094d73432bf33bf102a84ed5862a879e9`). The shipped asset is self-contained. Use `node --test tools/soda-machine-test.mjs` for credit, dimensions, texture metadata, loading and orientation. Front and back were also checked by CPU projection of the packed triangles and base color.

## Further candidates

These are unimported leads from public model metadata. All rows marked CC BY use [version 4.0](https://creativecommons.org/licenses/by/4.0/). Check the actual files, rights to depicted designs and signage, and attribution before use. Anonymous requests to the official download endpoints for the soda machine, Berlin station, two-floor station, station interior, tube, laundry and tanks all returned 401. A downloadable flag alone does not provide anonymous file access.

| Model and artist | License | Faces | Potential use and limits |
| --- | --- | ---: | --- |
| [2-Floor Dirty New York Subway Station](https://sketchfab.com/3d-models/2-floor-dirty-new-york-subway-station-e72b88b8177f47769b37b2787bd97300) · Qifan Zhang | CC BY | 217,165 | First choice for a turnstile, bench or wet-floor sign. The artist explicitly suggests using individual pieces. Keep the authored station layout. |
| [Lowpoly Berlin U-bahn Station](https://sketchfab.com/3d-models/lowpoly-berlin-u-bahn-station-2a02d3f2eccf4cd29bbaa1348787395e) · n-malmberg | CC BY | 21,104 | Check the painted surfaces and platform furniture for a single reusable piece. Replace Berlin-specific signs. |
| [Terminal](https://sketchfab.com/3d-models/terminal-83b700c5d28b4f51a279506a5dcda97d) · Alt | CC BY | 3,530 | Compact PBR ticket terminal. Review the Oscar Cafaro concept credit before adapting. |
| [metro tube](https://sketchfab.com/3d-models/metro-tube-46b6647a48c74a05a793875a3baf045a) · nofaced3d | CC BY | 38,276 | Check one tunnel section against train clearance and the existing curved track. |
| [Metro/Subway Station Interior](https://sketchfab.com/3d-models/metrosubway-station-interior-14f5a6534607450d82583e0aa0ed345b) · shhiiii | CC BY | 56,667 | Inspect for small interior fittings. Keep local signage and player sightlines. |
| [Small Metro Scene](https://sketchfab.com/3d-models/small-metro-scene-c591ce1f2112425db59c1f882c9b9fa8) · trashbinkr | Free Standard | 5,943 | Reference for a littered corner. Different terms and one-sided floor and wall planes make it a poor drop-in. |
| [FREE // Subway Station & R46 Subway](https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b) · Alex Murias | CC BY | 1,113,198 | Defer the full train set due to geometry cost and the New York identity. |
| [Laundry Props](https://sketchfab.com/3d-models/laundry-props-fd3ab2d26dfc48da80a98afa159d84b2) · Elbolillo | CC BY | 8,545 | Look for a basket or laundry equipment for occupied courtyards. |
| [Large Industrial Storage Tanks](https://sketchfab.com/3d-models/large-industrial-storage-tanks-bd3ac97071104b64bc388a155b64f79e) · Duane's Mind | CC BY | 9,811 | The author lists separate pipes, stairs and tanks. Try a single set against an industrial yard wall. |
| [Abandoned store for FREE](https://sketchfab.com/3d-models/abandoned-store-for-free-686d2839d77a4d4a95d433919c34c289) · dasy444 | CC BY | 5,745 | Inspect debris for a closed storefront with a clear pedestrian route. |
| [Basement Entrance](https://sketchfab.com/3d-models/basement-entrance-a760a81ec6aa48e4aeaf976d3b56cb59) · CrazyScans | CC BY | 12,639 | Possible basement threshold for a hillside facade. Check for scan edges and false doors. |

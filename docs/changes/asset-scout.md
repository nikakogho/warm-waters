# Asset shortlist for the city

The pilot used four CC0 Poly Haven downloads in temporary storage. The native tests changed textures or shaders in memory, leaving the running game sources and release assets untouched. Sizes below are proposed budgets except where identified as measurements. Public source distribution and commercial desktop use both matter.

## First trial — hillside apartments

Use [Modular Urban Apartments Facade](https://polyhaven.com/a/modular_urban_apartments_facade) for a small selection of window bays, shutters and trim. Render an orthographic sheet from the model offline, without direct sunlight, then crop three different storey patterns. Retain the current footprints, silhouette, floor counts and hill foundations in `src/city/skyblocks.js`. The shells share their material with the backdrop, so test the new sheet through the shared backdrop shader on a small subset of modern residential blocks. Keep it off the older carved balconies and landmark facades.

Compare from the Vera gate and both ends of the hill bypass. The goal is varied frames and believable scale across a street. Reject a change that gives away a repeated texture, bakes in the wrong sun direction or adds a separate draw per building. A single 512² RGBA sheet costs about 1.33 MiB with mipmaps. [Facade 006](https://ambientcg.com/view?id=Facade006) is a secondary choice for reflective office glass only. [Facade 012](https://ambientcg.com/view?id=Facade012) depicts night windows, so daylight use would need an independent emissive mask.

## Foliage at eye level

* Start with [Fern 02](https://polyhaven.com/a/fern_02) for shaded stairs and [Shrub 02](https://polyhaven.com/a/shrub_02) for clumps below the railings. Existing local metadata lists four variants per set. Together their highest detail levels contain 33,486 triangles. The converted meshes specify alpha masking but use JPEG images. Neither ID receives the brightness reconstruction in `src/core/props.js`. Verify transparency before using them. Naming both in runtime source also brings roughly 3.4 MiB back into the package through `tools/lib/package-props.mjs`.
* The best new accent is [Shrub Sorrel 01](https://polyhaven.com/a/shrub_sorrel_01), with small pink flowers and scalloped leaves. Bake clusters into a spare portion of a plant sheet using the original cutout data. Test the alpha edges, movement and mip levels at 2, 10 and 35 metres. Compare with the existing painted cards in `src/world/foliage-tex.js`. Keep the current collision and avoid adding a full 1024² layer for one flower. Rebuild the tile cache if its input changes.

## Characters and close-up hands

* Try one older civilian head with [MakeHuman core morph targets](https://www.makehumancommunity.org/mpfb/docs/assets/concept_targets.html). The existing `src/actors/test/bake/mh.py` reads the base and targets. Reuse the game's body rig, clothing and texture layout where possible. Check neck seams and eye placement before expanding the pilot. [MPFB's licensing FAQ](https://static.makehumancommunity.org/mpfb/faq/can_i_sell_models.html) covers core meshes, targets and skins under CC0. Check each optional third-party hairstyle or garment separately.
* The installed leather slot already comes from [Brown Leather](https://polyhaven.com/a/brown_leather). Use its 40 cm repeat and existing normal and roughness channels to judge glove grain. Fix thumb shape and contact first. More texture cannot hide a floating grip.
* [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters) advertises CC0 and a free subset. Consider the regular humanoid for pose reference only until the free archive contents and rig conversion cost are known. A second runtime skeleton would increase the work of every animation change.

## Release decision

[Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/) explicitly allow redistribution and commercial use of their CC0 assets. The [CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/) cover publication of the assets and derivatives, including in a public source repository. Use actual asset downloads, excluding website previews, branding and unrelated content. Keep a provenance record with URL, author, license, original filename, checksum and conversion steps. Retain only the files needed to rebuild or ship. No account is needed for the local trials above.

Sources to hold back:

* [Big Poplar Tree FREE](https://assetstore.unity.com/packages/3d/vegetation/big-poplar-tree-free-301037) lists the standard Unity Asset Store EULA. The [Unity FAQ](https://assetstore.unity.com/browse/eula-faq) covers incorporated commercial game assets. It does not grant the public raw file sharing required here. Exclude unless the author separately grants suitable terms.
* [Old Soviet Apartment Building by dimmeyster](https://sketchfab.com/3d-models/old-soviet-apartment-building-a546c0af8c184b1da4de1b547097f7a3) carries a CC Attribution badge but also prohibits redistribution and commercial use in its description. Skip it because the terms conflict.
* [Rezo Gabriadze Theatre Tower by zhenkoest](https://sketchfab.com/3d-models/tbilisi-center-rezo-gabriadze-theater-tower-ad1bc9dd33cf4a908a01f94787cac987) is a local photogrammetry candidate, roughly 935,200 triangles. The listing says CC Attribution. Confirm the license version and rights to the modern artwork before distributing any mesh or bake. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.en), if confirmed, permits commercial reuse and redistribution with creator credit, license link and modification disclosure. Include attribution in the repository and game credits. The [Sketchfab download API](https://sketchfab.com/developers/download-api/guidelines) requires user authentication. No sign-in was attempted. A landmark with unresolved rights and substantial conversion work is a lower priority than the apartment and planting trials.

Two more Sketchfab listings advertise CC Attribution with no conflicting restrictions apparent in the listings. Check the exact version on download and preserve credit as described above. Neither was downloaded.

* [Tbilisi, Yard with house on cliff by zhenkoest](https://sketchfab.com/3d-models/tbilisi-yard-with-house-on-cliff-bde521f129dc4eaa82979e8d597e14e7) shows a local courtyard captured from 138 photos. Its 1.6 million triangles suit offline study of balcony depth, drainage and stone foundations. Prefer a small authored courtyard over retaining a whole scan.
* [Ivy for walls by arca_done](https://sketchfab.com/3d-models/ivy-for-walls-b5e66f95a4de4cc19e68596f489eeaac) could supply broken edge silhouettes for a retaining wall. Bake a cropped trim sheet rather than shipping 766,800 triangles. Compare against the existing ivy layer before investing in integration.

## Native pilot evidence

The following [Poly Haven CC0](https://polyhaven.com/license) source packages came directly from the asset CDN. Each source link identifies a glTF descriptor, with its SHA-256 digest below. Mesh buffers came from the same directory and JPEG maps from the corresponding `Models/jpg/1k/<asset>/` path. The foliage renders use the separate alpha maps from that directory. These checksums identify the descriptors alone.

| Original file | Credited creator | SHA-256 |
| --- | --- | --- |
| [modular_urban_apartments_facade_1k.gltf](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/modular_urban_apartments_facade/modular_urban_apartments_facade_1k.gltf) | James Ray Cock | `1A5A17DFFD27FB9E1236DEA7E51C4E0393A9D88ED0885A0621E67A37F80B27EB` |
| [fern_02_1k.gltf](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/fern_02/fern_02_1k.gltf) | Rob Tuytel and Rico Cilliers | `33974295EE19670AF4877705FC7D91F33F42D6302F0D44A625E072271223031F` |
| [shrub_02_1k.gltf](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/shrub_02/shrub_02_1k.gltf) | Rico Cilliers | `99DE0A70FE88AD414615CC8D8E020617C8512E2ABFE08B911B153A6FCC40D93E` |
| [shrub_sorrel_01_1k.gltf](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/shrub_sorrel_01/shrub_sorrel_01_1k.gltf) | Rico Cilliers | `97E2C9B564610A1077DE9E15DE07ACBF19F2E66619016AEEBB7987E191AD3CE1` |

**Apartments — reject.** Blender 5.2 Cycles rendered `window_centered_large_02` orthographically with a separate blue glass mask. A temporary backdrop shader sampled this 58,307-byte 256² PNG on modern upper storeys. Local `shots/milestones/apt-preview.jpg` shows the existing renderer on the left and the experiment on the right across three staged positions. Draw calls and triangle counts matched per view. The larger dark bays looked flatter than the game's shaded recesses. Exposed hillsides and abrupt building foundations were more conspicuous than window detail.

**Orchard — reject both replacements.** The local comparison `shots/milestones/plant-preview.jpg` shows the Lermontovi courtyard from roughly 2, 9, 13 and 29 metres. Left to right, the columns show current art, shrub with sorrel, and fern with sorrel. Blender Cycles rendered grouped plants into three 512² transparent cards. A temporary probe swapped the shrub and flower textures in memory. The new shrub thins almost to nothing at street distance. The fern retains more volume but looks dark and the pink flowers lose contrast. All three versions show plants coming through paving. Check the garden bed boundaries before another texture pass. These are staged stills. Scene counters differed between the first and later runs, so the comparison cannot establish a performance gain.

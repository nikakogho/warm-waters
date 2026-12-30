# Asset shortlist for the city

This is a source review. No assets were downloaded or imported. Sizes below are proposed budgets except where identified as measurements of existing files. Public source distribution and commercial desktop use both matter.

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

Two sources to hold back:

* [Big Poplar Tree FREE](https://assetstore.unity.com/packages/3d/vegetation/big-poplar-tree-free-301037) lists the standard Unity Asset Store EULA. The [Unity FAQ](https://assetstore.unity.com/browse/eula-faq) covers incorporated commercial game assets. It does not grant the public raw file sharing required here. Exclude unless the author separately grants suitable terms.
* [Rezo Gabriadze Theatre Tower by zhenkoest](https://sketchfab.com/3d-models/tbilisi-center-rezo-gabriadze-theater-tower-ad1bc9dd33cf4a908a01f94787cac987) is a local photogrammetry candidate, roughly 935,200 triangles. The listing says CC Attribution. Confirm the license version and rights to the modern artwork before distributing any mesh or bake. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.en), if confirmed, permits commercial reuse and redistribution with creator credit, license link and modification disclosure. Include attribution in the repository and game credits. The [Sketchfab download API](https://sketchfab.com/developers/download-api/guidelines) requires user authentication. No sign-in was attempted. A landmark with unresolved rights and substantial conversion work is a lower priority than the apartment and planting trials.

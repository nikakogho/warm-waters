# Prison gate public-address horn

[Megaphone 01 by Ethan Simon-Law](https://polyhaven.com/a/Megaphone_01) from Poly Haven is available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [publisher’s license](https://polyhaven.com/license) permits modification and public redistribution. Only the derived model ships. There are no catalogue pages, previews, or unmodified downloads in the repository.

The build keeps the bell and driver, discards the cord, handle and controls, adds a wall bracket and angles the horn downward. Three levels of detail share a single material and three 256 px maps. The 107,264-byte asset has 1,340, 530 and 350 triangles per instance. The near and far shapes both meet the lintel without entering the gate opening. The mount is decorative and adds no collider, light or surveillance mechanic.

Run `node tools/build-prison-props.mjs` to rebuild from five source files. It verifies their pinned SHA-256 hashes before conversion. Run `node --test tools/prison-pa-test.mjs` to check decoded bounds, gate placement, triangle costs and embedded credits.

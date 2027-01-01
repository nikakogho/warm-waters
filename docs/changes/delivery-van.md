# Delivery van

The [White Delivery Van by Mint](https://mint.gg/free-3d-models/white-delivery-van) is offered under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Original catalogue geometry has 19,724 triangles. It had no cabin and one wheel was fused to the body. The [compact cargo van](https://mint.gg/free-3d-models/compact-cargo-van) and [Kenney van](https://www.getcarve.app/assets/car-van) also allow CC0 redistribution. The taller panel body and steel wheels best distinguish this van from the SUV and saloons.

Run `node tools/van.mjs --fetch --install` to rebuild. The converter checks the source SHA-256, opens four window groups, replaces the fused wheel with an independently rotating mate, reuses the front tyre mesh and adjusts the art to the 3.12 m wheelbase. The cabin is newly authored. It includes a lined cargo bay, two seats, dashboard with heater panel, wheel, shifter and a rear sight port. A new atlas strip colors the trim independently of the exterior paint mask. Source downloads stay in ignored scratch space.

The packed asset weighs 1,000,440 bytes. Color at 1024² and masks at 512² need about 6.67 MiB with RGBA8 mipmaps. Downscaling the original color image saves 16 MiB compared with 2048². The body, cabin, steering wheel, four wheels and glazing submit 25,784 triangles together. The distant body including the cabin and four reduced wheels uses 5,840 before glazing. These numbers exclude occupants and runtime effects.

`node --test tools/van-test.mjs` checks the packed model, driver sight through openings, pane order, steering pivot, wheel contact and distant geometry. It does not verify driving, driver animation or bullet behavior. Those depend on runtime integration.

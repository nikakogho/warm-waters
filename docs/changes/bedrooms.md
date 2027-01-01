# Furnishing the street bedrooms

## Source decision

Checked the [PSX Furniture preview by postdev](https://sketchfab.com/3d-models/psx-furniture-feb052e8632340c8abc1c493195d84ca). The [Sketchfab record](https://api.sketchfab.com/v3/models/feb052e8632340c8abc1c493195d84ca) marks it unavailable for download and points to the [creator’s paid itch.io pack](https://postdev.itch.io/psx-furniture). No purchase or extraction. [Mint’s white two-door wardrobe](https://mint.gg/free-3d-models/bedroom-wardrobe) is CC0, but its 19,492 triangles, dedicated textures and light finish are a poor fit for these older timber rooms.

The game uses original geometry, with existing wood, cloth and metal atlas layers. No third-party furniture, new image assets or credit requirements. Six woven bed palettes and four wardrobe stains vary deterministically by address. The player and AI still collide with the same boxes. No new sight blockers, loot, path links or interactions.

## Cost and coverage

The street kit places six beds and three cupboards in the Baths, five beds and three cupboards in Sololaki, and four beds and five cupboards in Rustaveli and Vera. The boarding house and dormitory keep the same narrow aisles. Military cots and the interactive archive bed keep their specialist models.

A bed uses 1,246 triangles and a cupboard 568. Removing hidden faces and simplifying the turned feet saved 196 triangles per cupboard. On the world batch’s 31-byte vertex measure the detail costs 72,788 bytes per bed and 31,496 per cupboard above their old six- and five-box shapes. All 26 pieces combined add 1,438,276 CPU vertex bytes before streaming. This excludes indices, allocation overhead and visibility-dependent GPU buffers. The city streams the detail with nearby rooms. Both models reuse their room batch and add no material or draw pass. Instancing would need another transform path for the world shader and would split the shared room draws.

The north homes measure 1,060,820 near bytes combined and 200,508 always-resident bytes. Their test retains the 640,000 near limit on original content, limits each furnished pair to 105,000 additional bytes and caps the combined result. Structural solids remain at 1,588 triangles.

Run node --test tools/furniture-test.mjs tools/houses-north-test.mjs tools/bed-model-test.mjs to check cover, dimensions, storage, movement, navigation and pursuit. Running node tools/gpu.mjs tools/test-furniture.mjs starts a held campaign, places the player for repeatable comparisons and writes to shots/furniture. These are staged views.

## Room comparisons

The packaged run used 12 identical placements on 668a20d2 and 41e5af2e. The Baths boarding house and cupboard show the change most clearly in the local sheet `shots/benchmark/city-furniture-paired.jpg`. The full sets in `shots/furniture/before.jpg` and `after.jpg` include the five beds in the Sololaki dormitory, the four northern apartments and two views of the Iveria rooms. Some northern corners are still bare. This was a camera comparison. Player routes and guard cover were checked separately on CPU.

## Personal prints

Four framed illustrations identify the trades around the north bedrooms. The marionette maker has a handbill for The Moon Thief, the teacher a keyboard, the photographer a family portrait, and the confectioner a walnut and grape label. One 512 × 512 sheet supplies all of them. The four near rooms together occupy 1,072,724 CPU vertex bytes, below the existing 1,092,000 limit. The new prints add 11,904 bytes to the previous room total. This excludes the disposable Iveria show cards and GPU texture storage.

The repeated room test caught the portrait overlapping its title. Clipping the artwork to the film frame fixed it. Local comparison and close-ups are in `shots/furniture/prints.jpg`. After the [Two Hares performance](two-hares.md), use the workshop map lead to find the puppet maker’s carving bench.

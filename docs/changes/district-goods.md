# Close-up counter stock

5eaea97 and 51ec27a on main. The counter top stays at 1.045 m. Props keep the centre 1.20 m clear, including Nanuli’s ledger and bakery receipt. Shop shells, collision and nav geometry are unchanged.

## Models

- [Georgia About](https://georgiaabout.com/2012/06/07/about-food-georgian-bread-part-1/) describes the tone oven and pointed loaf. [CloveGarden](https://clovegarden.com/ingred/bk_ancauc.html) gives a measured example with the centre vent. [Tbilisi Foodie](https://tbilisifoodie.ge/shotis-puri) describes the asymmetric profile. The meshes are original parametric approximations using those written references. No photographs, third-party models or textures are included.
- A closed ring of cross sections around the vent forms the two tapering ends, flat underside, raised shoulders and dimpled top. Crust uses one seeded generated texture plus baked vertex colour. A cloth mesh shades the two bottom loaves. Shelf sacks and woven tray trim use the same batch.
- Other counters have enamel tea service and books, medicine bottles and kits, a wheel with an alloy rim, oil cans, sockets and workshop stock. All use the same miniature prop builder.
- For a new prop, use goodsBatch with local metre coordinates. Shapes must be indexed with position, normal and UV attributes. Untextured props select the white swatch in the shared atlas. The upper half holds the crust and the lower half holds seven small labels. Finish a single merged geometry for each tier.

## Budget

| Survey shop | Near triangles | Far triangles |
| --- | ---: | ---: |
| Bakery | 22,864 | 9,480 |
| Workshop | 9,588 | 3,312 |
| Pharmacy | 15,452 | 5,316 |
| Garage | 13,180 | 4,092 |
| Safehouse | 19,130 | 5,844 |

Each visible shop adds one stock mesh and one shadow caster only when close. All five share one Standard material and a single generated 512 × 512 atlas (about 1.33 MiB with mipmaps in RGBA8). Both geometry tiers live in memory and use 4,105,572 typed array bytes in total, excluding driver copies and object overhead. This does not include the existing shell or counter signs. The high tier enters at 8 m and stays until 10 m to avoid rapid swapping. Stock disappears beyond 36 m. No assets downloaded at launch.

## Validation

    node --test tools/goods-test.mjs tools/room-clock-test.mjs tools/*shop*test.mjs
    node tools/gpu.mjs tools/shot-goods.mjs

19 offline tests passed. The stage probe checks the five surveyed shops at two distances after stowing the pistol, with positions staged at the counter. Inspect shots/milestones/goods.jpg and shoti.jpg. The first pass found the old compact awning support intersecting shelf loaves and UV streaks along their sides. The second commit removed the indoor supports and adjusted contact shadows and crust. Compact kiosks retain their awning, use the same counter goods and omit interior shelves.
The second development capture confirmed clear shelf tips, seated trays, legible bottle labels and the expected interaction prompt in all ten positions. No game errors. Small UV stretching remains on some crust edges. The probe uses the surveyed layout. Compact stalls are covered by CPU geometry tests.

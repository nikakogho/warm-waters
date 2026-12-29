# Shopfronts in the survey

The 190 retail faces yield 236 frontage sections after steep streets split into terraces. Each section has one decorative trade (café, cellar, bakery, books, flowers, tailoring). The trade, signage and stock are artistic choices. The shop addresses do not identify verified businesses. These windows do not add enterable rooms or purchase interactions.

- The frontage builder emits `uptown.frontage.shops` with trade, seed, wall-centre x/z, and outward unit vector nx/nz. A pedestrian stop should be offset away from the wall and checked against pavement and other obstacles.
- The survey makes one 1024² canvas texture (roughly 5.33 MiB including GPU mipmaps) independently of world texture bakes. Its 148 cells stream with other 44 m street detail. Stock and striped canvas now use atlas quads. The combined frontage vertex buffers in the fixture total 6,990,128 bytes, previously 7,995,768. The frontage keeps its original 13,810 collision triangles.
- `node --no-warnings --test tools/frontage-test.mjs` checks the walk strip, winding, door heights, six trades, anchor normals, finite atlas coordinates and shared buffer budget. QA captured paired street views at shots/milestones/street-art-after-pairs.jpg. The first set preceded a pass to distinguish thread spools from books and vary stock along long frontages.

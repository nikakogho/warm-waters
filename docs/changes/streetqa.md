# Street frontage and courtyard checks

The street probe holds six shopfront views, then both approaches to the Besiki and Lermontovi passages. Additional cameras start one third of the way down each current courtyard in both directions, including Kiacheli. All use an eye height of 1.65 metres.

Run `node tools/gpu.mjs tools/test-street-art.mjs before` with `$env:WW_PACKAGED='1'` for an installed reference build. Preserve the JPEG and JSON under `shots/milestones/street-art-before`. Clear `WW_PACKAGED` and run `node tools/gpu.mjs tools/test-street-art.mjs after` to compare a development tree.

- `street-art-after-pairs.jpg` puts the older build on the left for fixed views only. The probe requires matching camera positions, targets and FOV.
- `street-art-after.jpg` includes the courtyard interiors. The script also checks for horizontal player displacement of 50 cm or more after teleporting to each point. Walking the complete route is a separate test.
- JSON captures the scene pass calls and triangles, renderer resource counts and median of 15 held frames after 12 warmups. High at 1600 × 900, 14:00, one pixel read back per frame for GPU completion. NPC positions, concurrent game changes and desktop workload can affect these comparisons.

## December 29

Compared installed 8b8b7e9 to development 8e3923a with the revised shop and courtyard artwork. All ten fixed views matched. New bilingual shop signs and goods read well. A tree partly covers the Liberty sign. The two long passages have clear sight lines under both arches. Laundry, stonework and planters read best under the arch. From the opposite pavement the buildings still look isolated in the lawn, and plants cross some Lermontovi cobbles. All sixteen camera sites had zero measured horizontal displacement.

The initial development pass at 986c196 showed an outlier of 17.5 ms at the first west shop versus 7.3 ms in the reference. After further artwork changes the fresh launch measured 7.1 ms and revisiting the west shop last measured 7.0 ms. All ten matched medians were within 0.5 ms of the reference on that second run. Scene calls increased by 7 to 23 per view, triangles changed by −7,740 to +36,768. The six extra courtyard views measured 5.5 to 8.4 ms. The test cannot isolate the cost of the artwork from simultaneous gameplay changes.

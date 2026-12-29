# Street frontage and courtyard checks

The street probe holds six shopfront views, then both approaches to the Besiki and Lermontovi passages. Additional cameras start one third of the way down each current courtyard in both directions, including Kiacheli. All use an eye height of 1.65 metres.

Run `node tools/gpu.mjs tools/test-street-art.mjs before` with `$env:WW_PACKAGED='1'` for an installed reference build. Preserve the JPEG and JSON under `shots/milestones/street-art-before`. Clear `WW_PACKAGED` and run `node tools/gpu.mjs tools/test-street-art.mjs after` to compare a development tree.

- `street-art-after-pairs.jpg` puts the older build on the left for fixed views only. The probe requires matching camera positions, targets and FOV.
- `street-art-after.jpg` includes the courtyard interiors. The script also checks for horizontal player displacement of 50 cm or more after teleporting to each point. Walking the complete route is a separate test.
- JSON captures the scene pass calls and triangles, renderer resource counts and median of 15 held frames after 12 warmups. High at 1600 × 900, 14:00, one pixel read back per frame for GPU completion. NPC positions, concurrent game changes and desktop workload can affect these comparisons.

## December 29

Compared installed 8b8b7e9 to development 8e3923a with the revised shop and courtyard artwork. All ten fixed views matched. New bilingual shop signs and goods read well. A tree partly covers the Liberty sign. The two long passages have clear sight lines under both arches. Laundry, stonework and planters read best under the arch. From the opposite pavement the buildings still look isolated in the lawn, and plants cross some Lermontovi cobbles. All sixteen camera sites had zero measured horizontal displacement.

The initial development pass at 986c196 showed an outlier of 17.5 ms at the first west shop versus 7.3 ms in the reference. After further artwork changes the fresh launch measured 7.1 ms and revisiting the west shop last measured 7.0 ms. All ten matched medians were within 0.5 ms of the reference on that second run. Scene calls increased by 7 to 23 per view, triangles changed by −7,740 to +36,768. The six extra courtyard views measured 5.5 to 8.4 ms. The test cannot isolate the cost of the artwork from simultaneous gameplay changes.

## Packaged follow-up

The 6311ef1 sweep includes planted edges and a Lermontovi flower exclusion along the footpath. The cobbles were clear in the release gallery, camera 12. All 16 cameras passed. Local comparison files are shots/milestones/street-art-release.jpg and street-art-release-pairs.jpg.

High, RTX 5060 Laptop, fixed camera survey on 528717a before the flower exclusion and local news hooks. Four utilisation samples each, one session. Measured working set and dedicated GPU memory in MiB. Compare to docs/LOG.md for the previous baseline. FPS here is for held render views, not driving or combat.

| View | RAM | VRAM | CPU cores | GPU 3D % | GPU ms | p95 ms | FPS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baths 720p | 4167 | 2328 | 2.19 | 41 | 8.34 | 11.3 | 98.9 |
| Baths 1080p | 3916 | 2702 | 2.11 | 71 | 6.92 | 11.1 | 100.9 |
| Baths 1440p | 3610 | 2735 | 2.70 | 100 | 11.76 | 14.0 | 89.1 |
| Baths 2160p | 3580 | 3379 | 2.38 | 100 | 21.76 | 38.3 | 49.6 |
| Freedom 1080p | 3638 | 2627 | 2.18 | 47 | 7.23 | 10.6 | 105.9 |

GPU utilisation rounded to whole percentages. The 1440p counter reported 100.15%. The 4K p95 rose from 28.0 ms to 38.3 ms even though mean FPS was similar. Recheck frame pacing with sustained driving and combat before spending more GPU time.

## Lighting and canopy follow-up

Use labels `light-before` and `light-after` for builds with matching courtyard routes. This compares all 16 original sites including the interiors, four upper-storey inspections at 7 m and two tree views. The west shop is timed again at the end. Failed Three.js programs and shader console errors fail the probe.

Local `street-art-814b4d2-pairs.jpg` compares the first 16 views of the 814b4d2 package and the development tree at 9eea547. Scene passes added 0–4 calls and 10,096–41,256 triangles. The change in per-view median times ranged from −0.3 to +0.6 ms and averaged +0.16 ms. The initial sheet clipped the last six images, so a second packaged capture at 9eea547 supplies all 22 in `street-art-light-after-pairs.jpg`. In that comparison all medians were within 0.5 ms. The west shop measured 7.3 ms and 7.1 ms on its revisit. No shader errors surfaced. The run launched just before a final tweak behind the courtyard fences and may omit seven extra trees.

The courtyard plantings connect both approaches to the pavement. The arches retain clear sight lines under darker lighting. Projecting sills and gutters give the upper floors stronger depth. The avenue trees have branching silhouettes, though grouped courtyard crowns still repeat. These held views cannot check flicker during traversal.

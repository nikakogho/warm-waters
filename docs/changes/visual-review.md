# Visual benchmark · 29 December

## How to run

Use the same desktop power mode and stop competing work. Capture a clean commit, change one visual feature, then capture again. Use distinct labels. Files stay under shots/visual and outside the Windows package.

```powershell
node tools/gpu.mjs tools/test-visual-baseline.mjs beforeA
node tools/gpu.mjs tools/test-visual-baseline.mjs afterA
node tools/compare-views.mjs beforeA afterA
Start-Process .\shots\visual\compare.html
```

Drag the divider across each scene. Use the original PNGs for small details. The comparison checks camera position, orientation, field of view, HUD setting, resolution, scale, preset and adapter. Live poses and crowd state can still vary. Reject mismatched scenes. During development a checkpoint movement of 0.66 m added 90 draws and would have distorted the result.

## What we are aiming at

Visual references are sampled from [Full Playthroughs' Far Cry 4 PC run](https://www.youtube.com/watch?v=lM8JauJbXhE). Look at contact shadow and equipment silhouettes around 12m50, the layered door hardware and truck cabin at [15m35](https://www.youtube.com/watch?v=lM8JauJbXhE&t=935s), the hazy terrain around 58m11, the weapon crossing from a dark room into bright grass at [1h56m27](https://www.youtube.com/watch?v=lM8JauJbXhE&t=6987s), and the quiet HUD around 4h51. These compressed samples are qualitative. They provide no polygon counts or performance data.

Review each dimension independently. Score 0 for missing or broken, 1 for a placeholder silhouette, 2 for a legible model with simplified surfaces, 3 for convincing detail at gameplay distance, 4 for convincing close inspection and movement. Reject obvious clipping, inconsistent light or less legible combat information. A color change cannot raise the geometry score. A still image alone cannot earn 4.

| Dimension | Earlier → later | Evidence and next issue |
|---|---|---|
| Cars | 1 → 2 | Taxi roof, windscreen, bonnet, wheel holes, grille, lights and wipers improved. Body sides still need rounded sections and door gaps. |
| Guns and hands | 2 → 3 | More fingers visible, shaped receiver ribs, subtler metal wear. A hot seam caught the light and was toned down in pass two. Verify every weapon while moving. |
| People | 2 → 2 | Otar gained raised braces, buckles and cheek shading. His expression and stiff hand pose still limit the result. |
| Nature | 1 → 2 | Branch clusters and irregular grass break up the courtyard. The first canopy revision was too spiky. Reoriented foliage on the next pass. Leaf cards remain visible. |
| Buildings | 2 → 2 | Near old-town joinery gained actual trim. The blue courtyard wall still has blind windows. Check recessed interiors and doorway depth up close. |
| HUD | 2 → 2 | Quieter when holstered. Armed view still has competing panels around the upper edge. |
| Distance | 2 → 2 | Recognizable river and skyline. Repetition, flat rooftops and disconnected far terrain need separate work. |

These are editorial judgments from the checked views. Keep the camera set fixed and re-evaluate alongside a short moving traversal before expanding any near-detail technique across districts.

## Cost of the first pass

Replayed 47e3f0d alongside 4a7e32c, high preset at 1280 × 720 on the RTX 5060 Laptop GPU. Labels replay and matched. Each measurement uses a frozen game scene with a 24-frame render batch. CPU submission excludes simulation. GPU time is an elapsed query over the batch divided by frame count. Timing moved considerably even with identical code. Do not convert these to gameplay FPS. Repeat a regression on the same power profile before attributing it to an edit.

| View | Calls | Extra triangles | CPU submit median ms | GPU batch ms/frame |
|---|---:|---:|---:|---:|
| Patrol | 737 → 737 | 1,528 | 9.7 → 8.9 | 10.24 → 8.91 |
| Otar | 717 → 717 | 5,604 | 7.0 → 7.3 | 6.55 → 5.82 |
| Garden | 765 → 765 | 2,472 | 10.5 → 7.8 | 10.35 → 4.83 |
| Taxi | 394 → 394 | 2,520 | 5.5 → 4.9 | 2.06 → 2.27 |
| Vista | 664 → 671 | 900 | 9.8 → 9.5 | 9.99 → 9.45 |

Peak sampled dedicated GPU memory was 2,172 MiB both times. Peak process commit was 4,959 → 4,994 MiB. Commit is allocated virtual memory and can exceed resident RAM. Both are observations at the sample points, not hardware requirements. The package went from 965.87 MiB at 47e3f0d to 965.90 MiB at b8f540e including gameplay changes. These views do not include the tank encounter.

For the next iteration, flag any view with over 2% new calls or triangles, any new texture allocation larger than 8 MiB, or a repeatable 10% frame cost increase for review. Start with doorways and face movement. Compare the same taxi in motion with a visible driver and check close to distant transitions before adding more geometry citywide.

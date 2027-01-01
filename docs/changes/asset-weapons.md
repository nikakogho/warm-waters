# Held pistol trial

Isolated experiment on codex/asset-weapons from cab68ed7. No runtime edits. Keep the original after native review. The candidate gains worn metal, wood grain and a continuous frame on the side, but loses the original high-contrast dots and rear ridges. Hands hide most of the grip during play. The lower draw count alone cannot establish a frame-time gain.

## Candidates

- [Service Pistol](https://polyhaven.com/a/service_pistol) by Mateusz Sadek, Poly Haven, CC0. Attribution optional. Downloaded the [1k glTF](https://api.polyhaven.com/files/service_pistol) and dependencies into ignored scratch. Kept the wood variant, combined fixed parts, fitted the empty magazine, rescaled length, simplified with UV preservation and reused the game's wrapped suppressor and charm. A first permissive reduction smeared blue tape across the wood, so discard it. Trial only.
- [Low-poly AK-74M](https://sketchfab.com/3d-models/low-poly-ak-74m-5aec5caf2e7f4f29a476081c9fbbcd0e) by D_U, Sketchfab, CC Attribution. Credit and licence link required if used. Catalog reports 20.1k triangles. Reject for repeated NPCs. No import.
- [Blaster Kit](https://kenney-assets.itch.io/blaster-kit) by Kenney, CC0, attribution optional. Reject sci-fi silhouettes for Tbilisi.
- [Ultimate Guns Pack](https://quaternius.com/packs/ultimategun.html) by Quaternius, CC0, attribution optional. Reject the simplified surfaces for the close view. Already have low-detail actor models.

## CPU measurement

Single visible pistol, one pass, no arms, shadows, environment or flashes. Draws count single-material meshes. Bytes sum attribute and index arrays, excluding driver overhead. The source glTF reuses some index accessors, so the full row counts expanded per-mesh buffers. No view-model LOD.

| Model | Draws | Triangles | Vertices | Bytes |
| --- | ---: | ---: | ---: | ---: |
| Current complete | 13 | 7400 | 22200 | 976800 |
| Current reindexed at 1e-7 | 13 | 7400 | 10108 | 489152 |
| Whole glTF, both variants plus loose pieces | 11 | 27548 | 28177 | 1066952 |
| One assembled variant before accessories | 3 | 9450 | 10800 | 402300 |
| Reduced before accessories | 3 | 4432 | 6288 | 227808 |
| Trial complete | 8 | 6988 | 8971 | 361196 |

The current shared weapon pool has three 512² and three 256² RGBA8 maps, 5,242,872 bytes including full mips. Reindexing adds no textures and is a separate lower-risk option. The trial still uses shared materials and adds three 512² RGBA8 maps (base, normal, packed channels), 4,194,300 bytes with mips. That outweighs the 615,604 geometry bytes saved. Source files on disk total 3,297,684 bytes including three 1024² JPEGs. These stay outside the release.

## Reproduce

Run `node tools/trial-weapons.mjs --download` for the initial verified fetch and CPU comparison. Subsequent runs work offline with `node tools/trial-weapons.mjs`. The current checkout supplies meshoptimizer 1.3.0 and sharp 0.35.6 via the installed dependencies. Review current.png, trial.png and their -rear variants in shots/asset-trials/weapons. These are diffuse-only software previews with simplified lighting.

Use `node tools/gpu.mjs tools/trial-weapons.mjs --native` for same-pose hip and aim JPEGs. It swaps only mesh visibility and the charm offset under the active view model in a disposable session. Gameplay, arms, grip poses and sight coordinates remain unchanged. Inspect actual front and rear sight placement, finger contact, muzzle clearance and reload travel before any replacement.

## Native verdict

Packaged 03f021be, survey mode at Baths, GPU queue, no candidate, passed with no reported game errors. Inspected hip-current.jpg vs hip-trial.jpg and aim-current.jpg vs aim-trial.jpg. The prototype gives the hammer and receiver a more rounded profile, but specular glare makes the slide look smooth. Most wood detailing disappears behind the hands. In aim the three dim red marks crowd the centre and the notch is much harder to read than the stock white dots. Reject for default use. Reload, recoil, hit alignment and timing remain untested.

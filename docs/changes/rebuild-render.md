# Rendering memory and scan quality

The changes in 913ee8b and a113634 cover material selection, temporary texture residency and post-processing resource lifetime. No source art was removed or recompressed.

## Measurements

The development Electron renderer loaded a fresh held city campaign at the Baths overlook. The probe rendered five short steps at each quality and read level zero from every layer of both packed scan arrays. Scans were installed and the compact city was selected.

| Quality sequence | Before · width | After · width | Before · Three textures | After · Three textures |
| --- | ---: | ---: | ---: | ---: |
| High | 1024 | 1024 | 353 | 258 |
| Medium | 1024 | 512 | 363 | 257 |
| High | 1024 | 1024 | 375 | 258 |

Previously the scan packer left 100 original GPU texture handles allocated alongside its two 25-layer arrays. Two remained in this view after the change. The originals' estimated raw footprint went from 2,135 MiB to 43 MiB. That estimate uses image dimensions, four bytes per texel and the 4/3 mip factor. Driver allocation, shared clones, decoding and residency differ. See [the Windows measurements](rebuild-budget.md) for whole-game counters.

Both High runs before the change and both after gave the same fingerprints for all base-level albedo and detail texels, 54e5da47 and 13cbf889. The new Medium run yielded acc81bd9 and 2641a73d. There were no GL or game errors. The final High captures looked alike on inspection and had a mean absolute difference of 0.616 per channel on a 0–255 scale after JPEG encoding. The scene can vary between launches. This does not measure every material, menu or combat encounter.

## Why the changes help

- The loader and packager share a list of twelve art variants unused by the world, characters, breakable props and vehicles. They account for 48 JPEGs and 90,352,160 bytes in the installed source library. Adding a new slot includes it automatically. Remove a variant from the exclusion list before adopting it. The tests check both the current manifest and source references.
- After each material is copied, Three can release its temporary GPU uploads. Any shared material clones retain their own references. The source images are available for later quality changes. Each complete array generates its mip chain after the final layer instead of after each layer.
- Switching down to Medium or Low now rebuilds the arrays at the intended 512 resolution. Low and Medium share a size. High and Ultra keep their respective 1024 and 2048 sizes.
- Bloom is manually rendered outside the composer. Dispose its eleven render targets and materials on a quality change, disable their unused depth buffers, and release temporal history when leaving Ultra.

## Repeat

Run the following from the repository root with the full scan library installed. Use the GPU queue. The image goes to the current user's temporary directory as ww-scan-after.jpg.

    node --test tools/runtime-materials-test.mjs
    node tools/gpu.mjs tools/test-render-residency.mjs

For comparison against an older executable, set WW_PACKAGED=1 and pass --baseline to the second command. The flag only changes assertions and capture naming. It does not change the selected build.

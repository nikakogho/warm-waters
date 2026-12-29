# Measuring the surveyed skyline

Run `node tools/gpu.mjs tools/test-skyline.mjs <label>` from the repo root. Every label writes a six-view JPEG and JSON counters under `shots/milestones/skyline-<label>`. These files stay local. Scripts use a temporary profile.

- `before` captures the reference. Run once with `$env:WW_PACKAGED='1'` while the prior release is installed. For the December 29 measurements that release was 68867fd. Preserve those files until comparison is complete.
- Clear `WW_PACKAGED` for development runs. `control` disables both new layers in that working tree.
- `pilot` enables the relief with the limited footprint set. `after` uses the current defaults. When a reference exists, the tool verifies the same camera positions, targets and FOV, and produces `-pairs.jpg` sheets with the packaged reference at left.

We use High at 1600 × 900 and 14:00 with a 75° field of view. Rows in the paired sheets show Freedom Square on foot, the square from above, the lower funicular looking downhill, Sololaki toward the mast, Rustaveli on foot and a view across the river from Vera. Four cameras are elevated inspection points. The weather and street activity can vary.

The static timings are medians over 15 held renders after 12 warmup frames per view. A second pass moves one metre per sample toward Freedom Square for 144 samples after 16 warmup frames. It includes a simulation step and streamed detail. Both tests read back one pixel to wait for GPU completion. The accelerated movement, GPU synchronization and concurrent development limit comparisons with live play. Calls and triangles are scene pass counters.

## December 29 observations

The new relief initially rendered almost white between buildings. The paired views caught it. The retest with darker soil and woodland shows a textured slope under the tower and a clearer riverbank at Vera. The two street views barely change. The area below the square camera still has a blurred, stepped transition at the edge of the grass. Background buildings do not fill every gap.

| Working tree | Approach median / p95 ms | Median calls | Median triangles |
| --- | ---: | ---: | ---: |
| 91ec90b, both layers off | 8.5 / 9.5 | 994 | 2,052,372 |
| 37398c8, 259 shells and original relief | 8.5 / 9.3 | 1,004 | 2,174,751 |
| 97c306b, full set and original relief | 8.5 / 9.5 | 1,009 | 2,165,086 |
| 8b8b7e9, full set and woodland | 8.5 / 9.3 | 1,011 | 2,189,086 |

The full set replaces 713 proxies with 2,065 shells. Its 28 geometry tiles use 2,796,348 bytes for attributes and indices. Compared with the control, the woodland run adds 17 median calls and 136,714 median triangles on approach. Held views add 16 to 56 calls, the highest increase above Sololaki. No slowdown stood out in this short test. Other commits landed during the measurements and timings are single runs. Repeat control and after on the same release before drawing wider performance conclusions.

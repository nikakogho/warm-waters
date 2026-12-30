# Visual iteration in Warm Water

Run the commands at the repository root with Python 3.10+, Pillow 10+ and NumPy. Use `python -m pip install "Pillow>=10" numpy` if necessary. Comparing saved pictures is CPU only. `--capture` launches the existing native probes through the shared GPU queue. Run this wrapper directly, outside `tools/gpu.mjs`.

## Make a change and judge it

1. Choose the cheapest probe that sees the problem. Use **fixed** for buildings, foliage, faces, weapons and vehicles. Use **walk** for route continuity, clutter, distant detail and cost spikes on the path from the baths to Freedom Square.
2. Capture a reference once. Use short unique labels and keep the same graphics settings, computer and power mode.
3. Make one change. Capture against the reference and read the generated `report.md`. Review flagged pairs first, then open the full original shots to check the area that changed most. A large change is not automatically good or bad.
4. Keep the better version. Promote its label to the next reference. If the cost is close to a threshold, repeat the candidate and check whether the change survives run-to-run variation.

```powershell
python tools/visual_loop.py fixed streetA --capture --details
# After editing, capture all seven views three times
python tools/visual_loop.py fixed streetA streetB --capture --runs 3
# Optional interactive wipe for existing full-size PNGs
node tools/compare-views.mjs streetA streetB --out=compare-street

python tools/visual_loop.py walk routeA --capture --step 36 --hour 13
# After editing, replay the saved positions
python tools/visual_loop.py walk routeA routeB --capture
```

The fixed candidate inherits the reference's detail mode. The walk candidate passes the reference as the probe's `like` argument. The wrapper records and reuses spacing and hour for new walk captures. For legacy walks pass the original `--step` and `--hour` when recapturing. Legacy files cannot verify time of day or graphics settings. Walk poses are rounded and the original probe reconstructs a look direction from recorded yaw and vertical offset. Treat subtle horizon or edge shifts cautiously.

## Time selected walking views

Choose zero-based view numbers from an earlier route. The timing option is only needed on a new baseline. Use the same build type for both runs.

```powershell
python tools/visual_loop.py walk squareA --capture --time=27,31-35
# After the change, replay the same views and time three separate launches
python tools/visual_loop.py walk squareA squareB --capture --runs 3
```

For direct use, append `--time=27,31-35` to `node tools/gpu.mjs tools/walk-city.mjs squareA 36 13`. An optional previous label goes before the flag. Omit the flag for the original walk. Use a fresh output label. The six IDs above refer to a particular 36 m route. Check locations after route changes. A missing target aborts the timed run.

Timed walks use Ultra at 1280 × 720 with scale 1. The probe finishes the normal contact sheets first. It then revisits each selected position using the rounded coordinates, yaw and slope stored by the walker, hides the viewmodel, warms for 16 frames and submits 24 render calls with simulation held. The JSON records adapter, resolution, preset, render scale, FOV, sample count and selected IDs under `timing`. Timed rows add `submitMs` (median and p95) and `gpuBatchMsPerFrame`. Calls and triangles remain the original walk's single-frame counters. They come from a different pass than the timings.

One WebGL timer query brackets each batch. Its elapsed time can include idle gaps waiting for CPU work. CPU submission can include driver stalls. Neither measures gameplay FPS, traversal loading or frame pacing. The selected replay can have different streaming history from the first walk. Keep the order and machine fixed. Missing timer support, invalid samples, disjoint or timed-out queries, game errors and renderer setup changes invalidate the run before writing its report. The comparison rejects different adapters, view selections and mixed timed/untimed sets. Two historical untimed walks still work as before.

CPU checks use `node --test tools/walk-timing-test.mjs` and `python -B tools/test_visual_loop.py`. They use fake renderer and launch data. Run the native pair to verify a particular GPU.

## Reuse captures without launching the game

```powershell
python tools/visual_loop.py fixed depth0 depth1
python tools/visual_loop.py walk after four --shots-root ../warm-waters-claude
python -B tools/test_visual_loop.py
```

The labels above are local examples. Choose available pairs from `shots/visual/<label>/stats.json` or `shots/walk/<label>.json`. The optional root is a read-only checkout path for both sets. The report always lands in this checkout at `shots/review/<kind>-<reference>-to-<candidate>/`.

- `pairs-01.jpg` and later sheets group up to six matched views, reference on the left. The route label strip is excluded. Extra garden pages and street HUD captures lack independent pose records and stay outside the comparison.
- `report.md` shows before and after counters. Focus is the centre of the most changed cell on a 16 by 9 grid, measured from the upper left of the preview. For walks, view numbers start at zero, with twelve views per original sheet.
- `report.json` contains the scene keys, poses, flags and numeric pairs. Use `--strict` for exit 1 on any review flag. Invalid captures and mismatches return 2. A valid comparison otherwise returns 0.

## Checks and limits

The tool rejects invalid draw counters, recorded game errors, missing images and incompatible frame sets. Fixed shots require matching resolution, render scale, sample count, quality, camera, FOV, HUD and adapter. Walks require matching position, yaw and vertical offset. If the route length changes enough to truncate a replay, recapture a complete reference. A partial comparison can hide regressions.

The following thresholds are review prompts chosen for iteration. A performance increase must exceed **both** limits. Investigate extra calls in mesh batching and streaming, extra triangles in geometry or LOD, and timing or allocation changes in a repeated run on an idle machine.

| Counter | Absolute increase | Relative increase |
|---|---:|---:|
| Draw calls | 20 | 5% |
| Triangles | 20,000 | 5% |
| GPU batch ms per frame | 1 | 25% |
| CPU submission median ms | 1 | 30% |
| Dedicated process GPU memory MiB | 128 | 8% |

These are frozen-scene samples. CPU submission excludes gameplay. GPU batches and process memory samples cannot establish live FPS or a VRAM requirement. Untimed walks only provide calls and triangles. Do not compare counters between the two probes.

Pixel checks downsample to 384 by 216 and count pixels changing by over 20 in any RGB channel. Review triggers include a near-flat image, mean luminance shifting by over 16, edge strength dropping over 28%, or more than 8% changed pixels between repeats. Inspect lighting, actors, missing materials and texture streaming before acting on them.

## Storage

The wrapper refuses to capture over existing labels. It keeps the reference, first candidate and compact report. Up to five candidate runs are supported. Extra captures use unique temporary labels and are deleted after comparison, including on normal exception paths. Counters use their median. The sheet compares the first candidate to the reference. Existing reports regenerate in place for the same pair. Nothing in `shots/` ships with the game.

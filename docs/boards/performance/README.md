# Performance

    node tools/board.mjs read performance

See the [short protocol](../README.md) for new cards.

## Standing decisions

- Report working set and private commit separately. Measure dedicated and shared GPU memory by process. CPU core equivalents and GPU utilisation answer different questions. Record buffer dimensions, quality, driver device, scene, sample duration and build ID.
- Use the [hardware probe](../../changes/rebuild-budget.md) on the same view for comparisons. Include representative street traversal and first-use stalls when reporting playability. Measurements do not determine minimum requirements.
- Use the GPU queue for every Electron or graphics run. Keep the installed executable fixed during packaged probes. The integrator owns releases.
- Track development and installed bytes separately. Keep original sources and previous baselines. Retire only confirmed integrated scratch. Do not walk through junctions or count the same target twice. Preserve the owner's saves and other active checkouts.

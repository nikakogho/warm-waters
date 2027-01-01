# Lifted SUV

The original [Lifted SUV from Mint](https://mint.gg/free-3d-models/lifted-suv) is distributed under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The public [original GLB](https://mint.gg/free-3d-models/download/lifted-suv) has SHA-256 09e9be1f25543e549da3a7a6c91b8bd3953a4f4e2ff543b9803d2e254a408977. It is one joined shell with 19,484 triangles. The project includes only the adaptation.

Rebuild with `node tools/offroader.mjs path/to/lifted-suv.glb --install`. Omit the install switch to write to the ignored trial directory. The converter verifies the original hash, forward sightlines, vertex count and asset size. Run `node --test tools/offroader-test.mjs` to check the shipped file independently of the download.

The adaptation separates four groups of breakable glazing and one reusable tyre from the source, adds a paint mask, rear lamps, two rows of seats, dashboard, instrument dials and rotating steering wheel, and builds a lower-detail body and wheel for distance. The driver eye, hips, steering pivot and light positions are stored in ground-relative metres with the vehicle facing +Z. Mesh totals with four tyres are 30,896 triangles including glass and interior up close, or 6,077 for the distant body and wheels alone. The GLB is 1,366,316 bytes.

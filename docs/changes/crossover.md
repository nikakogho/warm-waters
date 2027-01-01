# City crossover

Source [Black Crossover SUV by Mint](https://mint.gg/free-3d-models/black-crossover-suv),
released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
The [original GLB](https://mint.gg/free-3d-models/download/black-crossover-suv)
was 1,714,920 bytes. The converter checks its SHA-256 before processing.

    node tools/crossover.mjs path/to/black-crossover-suv.glb --install
    node --test tools/crossover-test.mjs tools/profile-seats-test.mjs tools/steering-grip-test.mjs

Use the repository tool dependencies. Only the converted GLB ships.
One uniform scale of 2.36 preserves the original body shape and wheelbase.
The converter opens four groups of windows, cuts out the lamps and trim
from the paint mask, and builds a two-row interior and independent steering
wheel. Body colours use a single shared atlas. The front tyre is reused
at all four wheels. The nearby version totals 29,859 triangles including
the four wheels, cabin and steering. The distant body and four distant
tyres total 6,077. Neither count includes runtime lighting or gauges.
The packaged GLB occupies 899,468 bytes.

# Street and Metro field notes · 4e06869e

## How to play

In Full-scale free roam after The Stairs, open **M → Story & jobs → Delivery 38**. On Rustaveli Avenue, press E at the sales desk and use W/S then Enter to buy either car. The blue coupé is in the adjacent bay. The [V12 Goblin](asset-goblin.md) is delivered outside to the left, past the fleet shutter. Keep its kerb clear. See the [mission register](../MISSIONS.md) for the separate military theft, alarm, family handover and [native drive tests](showroom-handoff.md).

For the playable underground shelter open **M → Shortcuts → Last Departure**. Descend at Rustaveli, turn left at the foot, follow the right bend and take the first green spur to the right before Relay No. 6. [Underground layout](liberty-shelter.md). The [passenger railway](../../src/metro/index.js) runs separately. Hold E at the regular Metro entrance when travel is available and approach the lighted doors to board with E. The shelter is fictional. [Historical sources](metro-references.md) do not verify a 50,000-person capacity.

## What the package uses

| Source | Integrated work |
|---|---|
| [Alex Murias · CC BY 4.0](metro-fittings.md) | Three benches, two bins and a cabinet per visible platform, one shared 180,244-byte file extracted from a 35,102,488-byte station. The near draw adds 3,980 triangles in place of a 360-triangle fallback. The atlas takes about 2 MiB. Exiting releases the fittings. The custom train and station shell remain cached. |
| [Milionna · CC BY 4.0](gutemnasc.md) | Red Soviet soda machine, 232,192 bytes in the shelter. |
| [Rico Cilliers and Yann Kervran · CC0](metro-breaker.md) | Electrical cabinet, 176,300 bytes. |
| [Yury Misiyuk · CC BY 4.0](bonku.md) | Enclosed balconies from the panel house on two existing residential blocks. Fits the existing draw batch. These distant additions read best from the two cross streets. |
| [ollitei · CC BY 4.0](asset-goblin.md) | V12 with new cabin, authentic exterior proportions, breakable windows and moving wheels, 1,670,576 bytes. |

The [Masterclip shortlist](masterclip.md) includes an alternate carriage and station. Generic branding and duplicate station parts offered little beside the custom Tbilisi architecture. No complete New York station, city layout or rolling stock was transplanted.

## Packaged visual check

Run `node tools/gpu.mjs tools/test-panel-bays.mjs --railway` with WW_PACKAGED=1. The balcony pass toggles the additional mesh triangles at identical observer positions. The travel pass creates the station model on the actual renderer, loads the shared kit, releases it and loads a fresh one. These are fixed cameras, not a timed trip or a frame rate benchmark.

| Frame | Old calls / triangles | New calls / triangles |
|---|---:|---:|
| Liberty arrival | 9 / 12,864 | 11 / 19,390 |
| Rustaveli boarding | 98 / 20,096 | 38 / 40,254 |
| Coach seats | 83 / 15,804 | 34 / 34,476 |

Local captures are under shots/benchmark. See metro-release.jpg for paired frames, metro-fittings.jpg for the final cabinet and signs, bay-detail.jpg for balcony crops and shelter-arrival.jpg for the side passage and machines. The linked asset reviews cover other candidates and their limitations. Source downloads remain outside the package.

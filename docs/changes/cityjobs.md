# Roll call

Branch cityjobs. After The Stairs the stolen radios come back in the campaign. At Liberty Square (-280,-278) hold E at the orange equipment box. Repair the Rustaveli (-288,-424) and Vera (-316,-515) repeaters in either order. Starting either repair transmits a test tone to the convoy via city:transmission. Finish on the hill (-447,-290) to open the cache of supplies and fit a large magazine where compatible. Lines use radio FX and subtitles only.

The integrator calls installJobs(g) once, stores snapshot() and restores it via restore(state). Only run update(dt) and show target() after the Stairs roaming transition. An unavailable quiet save retries after four seconds. Stage progress persists, partial holds do not.

node --test tools/city-jobs-test.mjs passed all three local tests. They exercise a real Three scene with stubbed controls, collision and inventory. Check the final joined map for ground heights, access, prompt placement and convoy balance. The freestanding radio props are visual rather than solid.

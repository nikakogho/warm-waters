# Walking the first gallery

`node --no-warnings tools/gpu.mjs tools/test-tunnel-walk.mjs [--sim]`, not run yet: the gallery is not in the build and the graphics queue is Codex's. Needs `g.world.uptown.subsurface.mouths` and `g.city.tunnels` (what `tunnelLocks` returns). Pictures go to `shots/tunnel/`.

One start on the Sololaki pavement, then keys only. Down; the pass door refuses, the bolt refuses from its wrong side, leaning on either does not get through. After that the Freedom Square base's first pass is granted: card door, a crouched turn halfway, up at the Square, down again, bolt from its own side, round to Sololaki. Saves 30 m short of the stairs there, loads the page, expects the same place below ground and both doors open, walks the whole loop and climbs out.

Fails on any rescue by the engine, a wrong height, a missing prompt, a forgotten door, an unquiet save, or a sighting or wound while below ground.

## Checked on the CPU
The same walk with Codex's working copy of `subsurface.js`, the real colliders, player motor, prompt code and `tunnel-locks.js`: both refusals, both openings, both directions, floor under him all the way (heights 13.1, 10.0, 20.4). A throwaway script, no soldiers, no reload.

## Changed in the locks
The refusal named "this district's base". Standing under Sololaki that points at the wrong base, so it now reads "Needs clearance 1 from the Freedom Square base".

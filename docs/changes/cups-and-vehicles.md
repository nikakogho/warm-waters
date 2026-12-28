# Two Cups and Tbilisi vehicles

Codex integration batch on main, 28 December 2026. The main integrator commits and publishes. The three specialist work areas are deliberately independent.

| Area | Owner | Source boundary | Acceptance |
| --- | --- | --- | --- |
| Cellar | cellar | World geometry, doors and the cellar traversal check | Walk through the exterior opening in both directions with ordinary movement |
| Table | scene | Story sequencing, character poses and Two Cups regression checks | Tako crosses the threshold before dialogue and remains in the room, with a natural knife grip for Nanuli |
| Fleet | fleet | Vehicle visuals, world kit and departure cinematic | Inspect parked, moving and cinematic vehicles while retaining existing gameplay footprints |

## Integration notes

The initial release used separate cabin, armoured-car and truck representations. Compare the parked vehicle by the flag, the convoy in the final sequence and the patrol on Rustaveli. Two Cups is a separate authored map. Verify collision and navigation after changing the cellar. Rebuild its nav cache if the geometry changed. Retain the existing mission rules for the street and roof exits.

## Two Cups diagnosis

The kitchen footprint extended above the actual room. Crossing its roof could start the table script and later bring Tako directly inside. The scene now waits until the player stands inside and the kitchen door can shut safely. The camera follows her step back before the fight. The knife follows Nanuli's hand in bone space. The tests check the handle location, the direction of the lunge and the largest change in position from one tick to the next. Recorded dialogue, knife damage and mission balance are unchanged.

The ceiling over the cellar stairs trapped a standing player under the kitchen lip. The hatch and stair opening now give the player more headroom. A stone threshold joins the cellar and courtyard through a wider door. `src/world/cupsprops.js` defines the hatch bounds for geometry and interaction together. The door leads into the guarded courtyard, with the normal street and rooftop escape conditions.

- Run `node tools/check.mjs --only cups,cellar` in a free GPU slot. The cellar check starts at the open hatch in an isolated house, then uses movement, looking and E. It requires real damage settings and no recovery teleports. It verifies a path through the door and the return climb. The separate story check includes scripted state changes and assisted combat.
- When changing collision, regenerate the relevant cache with `node tools/bake-start.mjs cups --nav-only --verify`. An older nav cache misses automatically.

## Vehicle ownership

`src/vehicles/fleet.js` generates the unmarked carrier, six-wheel truck and patrol equipment. Static placement and collision stay in the world kit. Rustaveli's green patrol scouts retain the same seats, wheel placements and damage model. The full-sized trucks and carriers are scenery and cinematic vehicles. The bridge shot loads `src/cine/convoy.js` separately because importing the world geometry pipeline in setdress would create an early circular dependency through Vera's mission script.

- `node --test tools/fleet-test.mjs` checks geometry, near and far versions, collision, the scout and mission boot order without a GPU.
- `node tools/test-fleet.mjs` takes the shared GPU lock itself and uses a muted hidden game to render parked vehicles, patrol equipment and the bridge convoy.

## Verified on 28 December

- 672a1e4 passed all 42 Two Cups checks. At 60 Hz the largest observed movement during the table transition was 3.67 cm per step. The free hand hangs down, the wrist turns through the pickup and lunge, and the blade points forward at impact. The shared finger rig still leaves a slight little-finger extension at macro scale.
- 028c7f8 passed all 15 cellar checks. The cache bake reproduced 2,772 navigation nodes and the exact adjacency and height digest on reload. The shell wrapper reported a missing lock directory on final cleanup after the bake printed its successful verification.
- Three offline fleet tests passed, including the mission import order, collision dimensions and steering transforms. In the first vehicle captures the bridge lights obscured most of the cabs. The revised lights leave the grille, windscreen and silhouettes visible.
- 7fe5dab plus the axle-fit follow-up moves the parked carrier and canvas truck onto their local street plane. The driver-view check places a test camera at eye level to look for sightline obstructions. It does not exercise live vehicle entry. A first pass found a light front tire on the truck and clipping next to the canal. Replaying the final pose calculation against all 14 sampled ground raycasts found nominal tire contact depths of 17–61 mm. The revised scene uses painted metal on the carrier.

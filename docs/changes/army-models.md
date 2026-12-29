# Three army vehicle models, packed and not yet in the game

| file in `assets/vehicles/` | source, all CC BY 4.0 | near / far triangles | size |
|---|---|---|---|
| `uaz.glb` | "UAZ 001" by hawol, https://sketchfab.com/3d-models/uaz-001-09016f12adde42e996c29209635e2b92 | 9,940 / 1,790 | 1,016 kB |
| `btr.glb` | "Abandoned Soviet BTR - 80" by Coozy (GameDevNick), https://sketchfab.com/3d-models/abandoned-soviet-btr-80-32145d6303e5487e9d92097b9845ef02 | 24,856 / 1,960 | 1343 kB |
| `ural.glb` | "Ural 4320" by Brout (davidbroutian), https://sketchfab.com/3d-models/ural-4320-f953c51a5dbc4a15949f4dcc0905c4e8 | 8,492 / 1,798 | 973 kB |

Text for Credits: "UAZ 001" by hawol, "Abandoned Soviet BTR - 80" by Coozy (GameDevNick) and "Ural 4320" by Brout (davidbroutian), from Sketchfab, CC BY 4.0, changed. The same line is in each file.

Built by `tools/vehicles/build-uaz.mjs`, `build-btr.mjs`, `build-ural.mjs` from the downloads, which are not in the repo. Checked by `node --no-warnings --test tools/army-models-test.mjs`. Pictures: `shots/army/` (original, near, far).

## Nodes

+Z is forward, y 0 the road, metres, one material. Each node sits at its own pivot and carries a scale, so nest them through an empty object or bake the scale first. A wheel turns about x and has its outside at +x; `extras.wheels` lists every hub, and at x below 0 it is turned half round y. `far` is the whole vehicle, wheels included.

| | nodes | wheels: x, y, z |
|---|---|---|
| uaz | body, wheel_front, wheel_rear, far | front ±0.747, 0.353, 1.228; rear ±0.734, 0.353, -1.099 |
| btr | body, turret, gun, wheel, far | ±1.135, 0.593, 2.091 / 0.697 / -0.982 / -2.452 |
| ural | body, canvas, wheel, far | ±1.142, 0.573, 2.202 / -1.197 / -2.530 |

BTR turret pivot 0, 1.898, 0.912. Gun pivot -0.004, 2.192, 1.279 in the vehicle, or `extras.inTurret` from the turret. Muzzle `extras.muzzle` from the gun. Negative x rotation raises the gun.

## Size against fleet.js and the collision

| | new, width x height x length | present model and collision |
|---|---|---|
| uaz | 1.74 (1.91 with mirrors) x 1.86 x 3.80, wheelbase 2.33 | car 1.72 x 3.76, wheelbase 2.32, open top |
| btr | 2.98 (3.05 with mirrors) x 2.4, aerial 4.05, x 7.64 | apc about 2.97 x 2.7 x 6.5, box 2.9 x 6.3 |
| ural | 2.92 (2.94) x 3.14 x 7.27 | truck about 2.45 (2.84 with mirrors) x 3.0 x 6.8, box 2.4 x 6.6 |

- UAZ is scaled by 0.985, Ural by 0.96.
- BTR is scaled by 0.846. The download is 9.03 m long, the real vehicle 7.65 m, so this is its true size. It is still about 1.1 m longer than the present carrier.

## Changed

- UAZ: maker's badge covered, gloss and metal taken down, canvas and paint to army green.
- BTR: rust and dirt repainted, turret and gun turned straight ahead, window shutters shut, wheels built anew from the model's own section and texture.
- Ural: canvas darker, roughness worked out from the colour picture.
- `save()` in `lib.mjs` leaves each node at the middle of its mesh instead of at `at`. These three scripts put the pivots back after saving.

## Not there

- UAZ windows are painted on the body, opaque, with nothing behind them. They share triangles with the doors, so there is no glass node, no cabin and no open top for the mounted gun.
- Ural has no window glass and no normal map.
- BTR close up is soft in places, and its far model has some smeared hatches and no aerial.

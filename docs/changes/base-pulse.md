# Field pulse for the large bases

`src/city/base-pulse.js`, not hooked up to anything yet. A fictional prototype found in a base's research bay: one charge blinds the cameras and turrets within 24 m for 12 s, inside that base only.

## For the base code
- Expects `g.city.bases.sites = [{id, inside(x,z), y, lab:{x,y,z}, captured}]`, read anew each time, so the order of installation does not matter.
- `unlock(id)` when the player takes it in the bay: true the first time for each bay. The first bay also gives the charge; later ones only add a place to recharge.
- `activate(pos)`, default the player's position: false outside a base, without a charge, during a pulse or dead. A refused try costs nothing.
- `jammed(pos)`: cameras and turrets ask this and skip detection and fire while it is true. Nothing else should ask.
- `update(dt)`, `snapshot()`, `restore(s)` as usual; also `unlocked`, `charge`, `left` for the HUD.
- Events: `city:basePulse {id,pos,radius,seconds}`, `city:basePulseEnd {id}`, `city:basePulseReady {id}`.

## Rules
- Never more than one charge. It returns only when he has been over 18 m from every known bay and then comes within 3.5 m of one whose base is captured.
- No alarm, heat, noise, damage or save request of its own; soldiers, vehicles, city and missions are untouched.
- Saving during a pulse keeps the time left, so loading never refills it.

## Checked
`tools/base-pulse-test.mjs`, 8 of 8. With made-up bases only: no key, picture, sound or real camera has been tried, and the game was not run. Radius and distances are my choice (12 s and one charge were given) and should be tried against the real camera spacing.

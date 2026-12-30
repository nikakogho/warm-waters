# Locks for the underground routes

`src/city/tunnel-locks.js`, used by the gallery system in Full-scale free roam: `tunnelLocks(g,doors)` with `{id,pos,normal,district,tier,method,setOpen,width?}`.

- `pos` is the middle of the doorway at floor level, `normal` points level across it, `width` is 2 m unless given. Bad data and double ids throw at start.
- `card`: hold E, 0.7 s, from either face. Needs `cards[tier]` of the base in `district`, or that base captured. Otherwise the prompt says which clearance is missing.
- `blast`: only explosions whose `by` is `'player'` (mines, grenades, rockets, tank shells, drums he set off). Within 3 m or half the blast radius, whichever is less, same floor, clear line to the door's face, either side. A charge stuck to the door always counts. Enemy blasts never open it.
- `oneway`: hold E, 1.1 s, only on the side `normal` points to. Afterwards it is open both ways.
- Opened doors stay open and ask for a save. `setOpen` is called only from `update()`, on a change and once at the start. The blast event arrives before the game works out who is hurt, so a blown door opens one update later and still shields whoever is behind it.
- After loading an older save a door does not shut on the player or a soldier in the doorway; it waits until it is clear.
- Works in free roam after The Stairs, not inside chapters or the metro. In a replay the doors are shut without prompts. With no doors (Compact map) or in a replay the saved state is handed back unchanged. Unknown ids in a save are kept.
- Event: `city:tunnelOpen {id,method,district,pos}`. Sounds are existing ones.

## For the geometry
- Two routes must never leave a player shut in: a one-way or card door needs another way out on its far side.
- Bake navigation with the doors open, as with the bases, and check that soldiers do not plan paths through a shut one.

## Checked
`tools/tunnel-locks-test.mjs`, 13 of 13, with the real prompt code but a made-up corridor and hand-sent blast events. No real tunnel, collider, explosion, sound or picture yet; the game was not run.

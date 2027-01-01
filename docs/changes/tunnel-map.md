# A map of the galleries

2026-12-30, branch claude/lead. Below the street both maps used to show the roads overhead.

- In a passage, a landing or Relay No. 6 the small map and the folded-out map (M) show the service galleries: passages with their wall colour, flights of stairs, the exchange, exits, and each door with what it needs (Pass, Bolt, Charge). An open door turns green. The streets stay as thin lines.
- The plate over the clock says "Service gallery"; compounds on the pavement above no longer warn a player underneath them.
- Only tagged men who are in the galleries appear there. The pinned goal keeps its star on the rim. The street index and district list are hidden below, as in the Vera bunker, so pin before going down.
- The top steps still count as street: the sheet changes about 1.8 m below the pavement.

`buildSubsurface` writes down every passage it builds (`legs`) and `covers(x,y,z)` answers "is this below, inside the network". `src/ui/tunnel-map.js` draws from those, so a new branch appears without map work; its exits need a name in `NAMES`. No collision, texture, nav or save change, no bake needed.

Checks: `tools/tunnel-map-test.mjs` (every half metre of every passage, and the street above it), live `tools/test-tunnel-map.mjs` (one place above, five below; staged by teleport, soldiers frozen). A walk down the stairs with the map open was not played.

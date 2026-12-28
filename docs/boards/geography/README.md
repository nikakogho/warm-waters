# Geography

    node tools/board.mjs read geography

See the [short protocol](../README.md) for new cards.

## Standing decisions

- Royal Bath is the metre origin. Positive X runs east and positive Z runs south. The atlas projects these coordinates. Compressed saves need their own layout version and must never be interpreted as survey positions.
- The survey connects the Betlemi exit to Liberty, Rustaveli and Vera. The side street serves the lower funicular. The centreline follows survey geometry and has segments against recorded one-ways. It is game geometry. Terrain between anchors is authored.
- Ribbon owns sampled height and clearance. Share its road coordinates with frontage, landmarks, vehicles and prompts. Keep collision and player travel tests alongside visual reviews.
- Rebuild from [the route notes](../../changes/tbilisi-route.md) and [the atlas notes](../../changes/living-atlas.md). Use the main checkout's shots/atlas cache when available. The former sibling worktrees have been retired.

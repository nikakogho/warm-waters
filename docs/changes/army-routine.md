# The garrison's working day

The owner: occupied districts should have soldiers who check people at random without a checkpoint, squads on the march, soldiers in
shops, soldiers going about their day; and more of it on higher difficulty.

**Scenes** (twelve kinds, never the same one twice in a row, only in occupied districts and free roaming)
- `check`: two men on the pavement stop a real walker. Papers, then: go on, open the bag (sometimes they keep something), a kind
  word, or a wait at the wall. A noise or an alarm lets him slip away or run.
- `squad`: an officer and five riflemen in two files and in step. Walkers make room; the files bend round the player and stop
  before cars and other scenes.
- `shop`: two men come, one goes in (a shop with a room, or a painted door), comes out with bread, a bottle, flowers or a bag. He pays
  or does not, the owner looks after him.
- `smoke`, `eat`, `board` (backgammon), `phone`, `sleep`, `watch`, `relief`, `truck`, `boxes`: standing about, by hour and rain.

They are ordinary soldiers with a duty: seeing, hearing, takedown, surrender as everywhere. Whoever notices something drops what he
holds. A scene that loses a man, or could not place one, ends and gives everything back. A shot ends the scene for good. For fifteen minutes nothing begins near a place where they lost a man.
Scenes come and go only out of the player's sight. A save keeps the losses, not the scenes.

**Difficulty** (`presence` in `core/difficulty.js`, read through `armyDay.often`): pauses are divided by it, checks and marches weigh
more and idle scenes less as it rises. Scenes at once 2, 3, 4; their men at most 4, 6, 9 (a lone squad has 6 on every level), so that a
raid finds room; about every two and a half minutes there is a pause of 35 seconds with nothing new. No health, damage, accuracy or detection number changed.

| File | What |
| --- | --- |
| `src/city/army-routine.js` | which scene when; limits, losses |
| `src/city/routine-scenes.js` | the scenes as short scripts, and their lines |
| `src/city/routine-men.js` | how a soldier walks to a place, stands, sits, marches |
| `src/city/routine-kit.js` | poses and pooled props |
| `src/city/routine-places.js` | flat walls and clear stretches of paving, measured a little per frame |
| `src/city/pedestrians.js` | `crowdOf(g)`: hold a walker, let him go, make way for a squad |

Checks: `tools/army-routine-test.mjs` (in `npm test`); live `node tools/gpu.mjs tools/test-army-routine.mjs [kinds | break | walk] [story|rebel|partisan]`,
pictures in `shots/routine/`.

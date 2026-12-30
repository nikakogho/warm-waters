# The Second Winter, played to its end

Practice mode, Rebel, real inputs, vulnerable, from the game's own checkpoints. Nothing was staged. `node tools/gpu.mjs tools/test-district-play.mjs practice winter`, then `practice resume winter`.

## Result at the authored number of men (14 at the start, 1.0x)

| Section | Result |
| --- | --- |
| Yard, skis, lift | done, 0 damage |
| Top, firing key | done; the reinforcements killed him once after the key, then done from the checkpoint |
| Piste to the gas house, feed, vent | done on that second life, about 70 s left on the 300 s clock |
| Gela picked up on skis | done, checkpoint beside him saved |
| Descent ahead of the slide | done, 36 s to the bottom, no fall, no damage |
| Gela set down, carbine from the cab | done |
| Lyutov shot during the order | done, one carbine shot at 37 m |
| Order left to run out, then the fight | done in a separate run: 13 s, 10 damage, the plough at 9 percent |
| Digging, ending, results screen | done twice, rank B |

The way was played in two runs joined by the "gallery" checkpoint. In between he lost the finale seven times, always by shooting on at the four men who had laid their rifles down (the bot's fault, the game was right), and once ran out of pistol rounds.

At 1.4x (20 men) he reached the piste, then ran out of pistol rounds three times at the first patrol (s about 325), twice dying there. A bot limit: he hardly gathers ammunition. The part below it was not played at 1.4x.

No error in the log, no step over 250 ms, no living man more than 0.45 m above or below his ground at the end of any section, all prompts present and right.

## Faults of the game

1. The ending ignores dead diggers. After the fight all four men of the row lay dead in the snow, and the ending still showed four soldiers digging at the door. `finale.allDead` exists in `src/winter/finale.js` and nothing reads it; the shot is `light` in `src/winter/shots.js`.
2. Losing without dying says "You fell". Seen at 100 health after shooting a digging man ("He had a shovel in his hands."). `src/ui/screens.js`, `dead`: only the reason `civilian` gives "Mission failed", so time, door, slide and Gela read the same way by the code (not seen).
3. Small: "Stop Colonel Lyutov" has no marker, and from the checkpoint he starts behind the plough truck, which hides the Colonel, with about 18 s until the order runs out.

## Fixed after this run
- The ending counts the living (`src/winter/ending.js`): only men who are still alive dig and only one of them holds out a hand. With nobody left Tako digs, and the picture of the held-out hand is left out.
- "Mission failed" instead of "You fell" whenever she is not dead: too late, the door, Gela, a man who had given up (`missed` in `src/ui/fatal-hit.js`). The slide still says "You fell".
- `node tools/gpu.mjs tools/test-winter-ending.mjs` checks both; pictures of four, one and no men left in `shots/winter-ending/`.
- The Colonel: no marker. On a second try from the checkpoint Tako mutters "White coat. Side of the plough." (subtitle, no recording). His order still comes 3 s in.

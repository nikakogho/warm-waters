# The Stairs, played into free roam

City page, Rebel, authored number of men (14), real inputs, vulnerable, from the start of the chapter. Nothing was staged, no death, one unbroken run of 505 s game time. `node tools/gpu.mjs tools/test-district-play.mjs fresh stairs`.

| Section | Result |
| --- | --- |
| Long roof | played: two men shot on the way, ladder up, 83 s |
| Look the post over | played: three men tagged with the binoculars from the roof, 16 s |
| Generator | played: down the vine, lights off, 94 s |
| Radios | played: school, kitchen, exchange. The alarm went off after the first one; five reinforcements came, 52 damage, one dressing, 254 s |
| Getting out | played: cable, landing roof, ladder, foot of the stairs, 54 s |
| Free roam | began by itself: "The lines are open", next target The Second Winter at the Gudauri bus |
| City save | written with `roaming` true; after a page reload he stands in the same place, free to roam, same target, 100 health, three guns |

Every objective completed and every prompt was there and right. No error, no step over 250 ms, no living man within 200 m more than 0.45 m off his ground at the end of any section.

The chapter was opened directly. The Baths and the meeting in Betlemi that hand over to it were not played.

## Faults of the game, both small

1. Cutting the generator makes Nanuli say "Oh. Oh, look at that. Stars." In the city the chapter runs on the city clock. It opened at 06:51 and the lights went out at 08:26 under a cloudy day sky. `src/story/stairs.js`, `powerCut`. Alone on its own map the chapter is at night.
2. The bell of the alarm that rang is red in the top bar until the save is loaded, then all three are white. The save remembers that the alarm was raised (`raised` in `src/story/checkpoint.js`); the bar learns it only from the event `alarm:triggered` (`ringing` in `src/ui/hud.js`).

## Limits of the bot

Four "soldier not reached" lines are its own 60 s limit during the fight at the radios; it dealt with all four men afterwards. It did not look for the papers or cut alarm boxes, so those two optional orders were not tried.

## Fixed after this run
- By day (`weather.daylight` over .2 in the city) cutting the generator plays `powerCutDay`: the transformer has stopped, no stars. Subtitle only, no recording.
- The box that rang is kept: `ai.alarmRang`, saved as `rang` by the checkpoint. After a load its bell is red again and reinforcements choose their way in by the same place. Saves without `rang` load as before.
- `node tools/gpu.mjs tools/test-stairs-faults.mjs` checks both, with a real page reload.

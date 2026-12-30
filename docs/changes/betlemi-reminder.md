# The way to Betlemi, said once
After the flag in The Baths the walk to the meeting had an arrow and a distance, but no text and no reminder (docs/changes/baths-play.md).
- Nanuli, subtitle only, no recording: "Betlemi, Tako. West of the baths, near the bell tower. Someone is waiting there for you."
- `src/story/betlemi-reminder.js`: after 60 s of calm WITHOUT coming 12 m closer, more than 80 m away. Not simply 60 s of walking: the direct walk takes about 93 s, so everyone on the right way would have heard it.
- Silent in a fight, search or order, with a pin set, while a prisoner is still locked up, over an open map or guide card, and while somebody speaks. Once per mission; the save keeps it (`once` in the dialogue).
- Hook: `story.update` calls an optional `script.roam(dt,cue)` while the player roams. Only The Baths has one. To defer: remove `roam` in `src/missions/baths.js`.
- Tests: `tools/betlemi-reminder-test.mjs`, and through the real story code in `tools/city-story-test.mjs`. Packaged Windows 0d141bd also emitted the line once in a staged test with all prisoners rescued, the AI held and the dialogue clock advanced in place. No reminder arrived during the first 55 s. This was a check of the event, not a human navigation trial.

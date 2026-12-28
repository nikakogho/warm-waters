# Living city integration and save regression

Use main for the assembled game. Keep work isolated with `tools/claim.mjs` and separate Git worktrees. One integration owner cherry-picks, updates `docs/LOG.md` and builds. Run renderer probes through `node tools/gpu.mjs tools/test-living-save.mjs` in that checkout. Check `node tools/gpu.mjs list` before requeuing a slow launch. A queued process picks up the files on disk when its turn starts.

## Interfaces worth preserving

- The player, traffic and city systems live together in the campaign. `src/city/systems.js` restores progression before chapters can consume a return receipt. A quiet campaign save in `ww.city.v1` contains the checkpoint and system snapshots together. Keep new fields optional on older saves.
- Keep the replay, campaign and field-operation checkpoint prefixes separate. Five operations depart from the streets after The Stairs. Each uses its own scene, loadout and checkpoint. See [chapter handoff](living-chapters.md). Roll Call and Homecoming remain local. Check Nanuli’s courtyard for overlapping prompts when moving the departure or investigation.
- Traffic uses the vehicle raycast and resolves the winning projectile impact. Keep stable convoy IDs and player attribution for one-time rewards. The speed camera state is shared between street traffic and occupation. A disconnected camera must stay disconnected after migration.
- Use the ledger for rewards, purchases and unlocks. Save review should cover the actual amount received after bonuses, duplicate claims after reload and whether partial jobs were accidentally credited.

## Directed checks

The first joint pass ran 55 CPU tests across activities, chapters, city geometry, jobs, story, city life, convoy, funicular, garage, growth, migration, occupation, residents, shops and weather. All passed. Separate integrated Electron checks reached five grounded departure prompts and used E to enter Winter. Scripted death, restart and completion exercised the return button, location restore and ₾210 payout. Resident checks staged the player beside the encounters. These checks do not measure the difficulty of a complete playthrough.

`tools/fixtures/city-a215adc.json` came from the preserved a215adc executable in a disposable profile. To regenerate it with that build present, append `--capture` to the renderer probe command. The capture advances story stages in code, stages four completed relays and a partial Homecoming, and uses the old game's own serializer. The regression additionally sets the old speed camera flag before loading the fixture. It checks two city reloads, a cash transaction, a skill purchase, one-time objective credit and the isolation of a standalone replay sentinel.

The integrated source regression passed both loads at (-352, 10, -222), with two pistol rounds, 244 vehicle HP, relay mask 15, Homecoming phase 2, both speed camera flags off, Soft soles learned, 2,390 XP and ₾918. The ledger includes a test-only 200 XP and ₾30 grant, a ₾7 purchase and a reputation milestone. The old fixture had 79 player HP on initial restore. Normal regeneration can change it after stepping. These runs used a disposable profile, leaving the owner's saves alone.

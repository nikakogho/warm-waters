# Neighbourhood reports and chapter returns

`src/city/conduct.js` listens to the surrender and friendly-fire systems. A campaign departure records up to 96 distinct actions in an immutable array in the chapter checkpoint. Only a successful return delivers those facts to the departure district via `city:fieldReport`. The city handles its own actions immediately. Replays have no campaign effect.

`src/city/consequences.js` gives each named resident a chance to discuss nearby events during an ordinary conversation, after any pending story interaction. The city remembers up to 24 unread reports and keeps one copy of each kind per district. A release after questioning has different dialogue. No conversation awards XP. This uses the existing subtitle and NPC systems without new assets or per-frame polling.

* A release gives 1 reputation and 2 district influence before skill modifiers. Questioning alone pays nothing. Ordinary reinforcement waves cannot supply release rewards.
* Witnessed attacks on prisoners cost 4 reputation for a wound or 6 for a killing. A killing after a witnessed wound costs only the difference. Unseen attacks suppress the earlier anecdote without a public penalty.
* Wounding a protected ally costs up to 2 reputation. First aid returns only what was lost. One claim per actor and action in a mission prevents farming. Street posts share their actor key across missions. Progression tracks the highest reputation grant already paid.
* On the measured city layout three named residents remain in Old Town and five use surveyed pavements. The existing Old Town walking routes stay in use. Survey crowds handle uptown foot traffic.

## Checks

Run `node --test tools/consequences-test.mjs tools/growth-test.mjs tools/chapters-test.mjs tools/residents-test.mjs tools/migration-test.mjs tools/residents-survey-test.mjs` for 20 passing tests, including pavement clearance, save/restore, event escalation and rewards.

Run `node tools/gpu.mjs tools/test-chapters.mjs` and repeat with `--survey`. The Electron probe stages the player at the five chapter prompts, takes the Winter departure, stages death, restarts, injects the four conduct events and forces victory. It exercises actual saves and the menu return. It does not establish mission difficulty or completion by ordinary play.

Both layouts passed the staged Winter return with cash 335 → 545, reputation 6 → 13, an aid and a confidence report, no unresolved wound and the original replay checkpoint intact. The measured route restored all eight named neighbours and the exact departure position.

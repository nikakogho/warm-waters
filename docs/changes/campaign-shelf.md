# The earlier campaign is kept, and fort flags work from every side

**Campaign** (`src/city/campaign-shelf.js`). "New campaign" used to erase the old one, and opening the city at another chapter's address let the next autosave replace it (fault 2 in `baths-play.md`). Now the campaign is put aside first. The main menu shows "Earlier campaign"; it swaps the two, so nothing is lost either way. A further campaign on the shelf is never replaced by an earlier one. The campaign's own save format is unchanged. A browser with full storage goes on without a copy.

**Fort flags.** A careful bot emptied the detention yard unseen and then got no "Raise the flag": the solid pole hid its own prompt, the fault fixed at the street posts on 2026-12-30. The five forts now have the same allowance.

Checks: `tools/campaign-shelf-test.mjs`, `tools/test-fort-flag.mjs` (in the game).

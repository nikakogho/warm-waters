# Milestones while Claude leads

Started 2026-12-30 from main 393a7e4, branch `claude/lead`, worktree `warm-waters-claude`. Codex is paused and integrates later. Main, the live build 0acbfa9 and the rollback 50f2b95 are not touched. Scope comes from Codex's handover and [PLAN.md](PLAN.md); this page holds the order and the state.

Rules for each: separate commits, a page in `changes/`, CPU tests, then a live look. No difficulty change without the owner. "Proved" means played by normal movement, not a path test.

| # | Milestone | Done when | State |
| --- | --- | --- | --- |
| 0 | Straight bolt, back-way keeper | both seen live | done, 58cbcea |
| 1 | Map of the galleries | right sheet at every depth | done, [tunnel-map](changes/tunnel-map.md) |
| 2 | Quiet way into the 14 street posts | every post tried by the bot, table of what it managed | done, [quiet-ways](changes/quiet-ways.md): 5 of 14 emptied; flag prompt fixed; the other nine need the post ideas or a person |
| 3 | The owner's 15 notes | each marked done, partly or open, checked against the game; open ones fixed | checked, [owner-notes-check](changes/owner-notes-check.md): 9 done, 5 partly; bunker dark in the city and more takedowns under way |
| 4 | Posts stop sharing 4 plans | three pilots (Kostava, Lermontov, Betlemi), the owner looks, then the rest: [post-ideas](changes/post-ideas.md) | all 14 built and seen live, [post-features](changes/post-features.md); not yet hand-played |
| 5 | West Clinic, Vera (old hospital) | gallery from Rustaveli, records card or charge, surface exit, no dead end without charges | merged, [west-clinic](changes/west-clinic.md); seen live, not yet hand-played |
| 6 | Soldiers who check roofs by themselves | a patrol goes up, looks and comes down; how often is the owner's decision | merged, [roof-check](changes/roof-check.md); 25, 15 or 9 minutes per rooftop (owner) |
| 7 | Quiet way into 5 forts, 6 prisons, 6 bases | same table. Played so far: Sololaki base and prison | later |
| 8 | Betlemi Pump House; ridge defences | survey first; the ridge's terrain is the risk | Pump House built and run live, [pump-house](changes/pump-house.md); ridge dropped unless the owner wants it |
| 9 | Shared lift; the 37 tall blocks still shut | a block opens when a post or mission needs it | last |

5, 8, 9 and the Abkhazi ledge change collision, so they need a nav bake and a fresh look at missions nearby.

## Left out on purpose

- Whether a prison or base alarm brings patrols from outside: with the owner.
- Upper Lermontov and Lermontov posts stay 82 m apart (owner).

# Can each street post be taken quietly?

A bot (`tools/lib/quiet-bot.mjs`) attacks a post at Rebel level at 01:30 with crossbow and knife. It hides when noticed and has six lives per post. Fallen soldiers stay down between lives, as in the game.
`node --no-warnings tools/gpu.mjs tools/test-war-outposts.mjs quiet "" rebel 1.5 6`

## Result of 2026-12-30, 14 posts
- Emptied: liberty-outpost-1 (full garrison of five, unseen, 276 s), rustaveli-outpost-1, vera-outpost-2, vera-outpost-3, mast-outpost-1 (these four over several lives; the last life was unseen except at mast-outpost-1, where it was noticed once).
- Not emptied: the other nine. The bot is usually seen within seconds of its first shot or on the way to its second place.
- This proves a quiet way at one post, plus mast-outpost-1 in an earlier single run. It does NOT prove that the nine others have none: the bot has no distractions (stones, telephone, alarm box) and chooses its places by geometry only. They need a person, or the post ideas in `post-ideas.md`.
- No difficulty value was changed.

## Found and fixed: the flag that could not be changed
The prompt needs a clear line from the eye to the pole's middle, but the pole is solid and stopped that line itself. `test-war-outposts.mjs flag` stands at up to eight sides of each emptied post, upright and crouched:

| | before | after |
|---|---|---|
| posts where no side worked | 5 of 14 | 0 |
| posts where every side worked | 0 | 9 |

Broken from every side: liberty-outpost-3, rustaveli-outpost-3, vera-outpost-3, mast-outpost-1, mast-outpost-2.
A replay of the five emptied posts took liberty-outpost-1 from first bolt to raised flag. At rustaveli-outpost-1 and vera-outpost-2 the bot emptied the post but went to the pole on the outer side of the sheet fence, where there is rightly no prompt; it now stands on the inner side (not replayed yet). vera-outpost-3 and mast-outpost-1 were not emptied this time, so luck plays a part.

The line now ends at the near face of the pole (`girth` in `src/player/interact.js`). The sides that still fail have something else in the way; the cause was not looked into for each.

# Bases, prisons and forts, 2026-12-31

Rebel, real keys, damage on, guards awake, development build cc01377 (before the shout-first rule, which only makes discovery slower). Every start is placed outside the site; nothing is staged after that.

| Site | Result |
|---|---|
| Base: Stairs, Baths, Liberty, Vera | whole quiet way: three passes stolen, prize taken, out unseen, saved and reloaded |
| Base: Rustaveli | seen by the works guard after the first gate, once |
| Base: Mtatsminda | three passes stolen, seen in the laboratory, once |
| Prison: Baths, Mtatsminda | whole quiet way street to street: keys, one takedown, alarm fuse, one prisoner led out, saved and reloaded |
| Prison: Stairs | everything up to the escort, then seen on the way out, once |
| Prison: Liberty, Rustaveli, Vera | not judged: the bot waited for the Baths prison's guard round. Never noticed |
| Fort: depot, signals station | emptied and flag raised unseen |
| Fort: detention yard | emptied unseen, then no flag prompt (fault fixed, `campaign-shelf.md`) |
| Fort: barracks, fuel yard | bot seen and shot in each of three tries |

"Once" means one attempt: neither a fault nor a proof. The bot reads guards' positions, so a pass proves a way exists, not that it is easy to find.

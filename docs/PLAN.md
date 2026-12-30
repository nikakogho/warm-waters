# Warm Water · One excellent hour in Tbilisi

## Resume here

**06:31 release hold** — Claude reproduced an 8.3 s CPU stall on both passes near Freedom Square (-747,-511) to (-748,-535), sprint from road 0 s=560 towards Rustaveli. Dev a54fb75, Rebel, invulnerable. No packaged reproduction yet. Claude owns profiling and correction in the sibling. Codex reviews the fix, checks regressions and validates the route on Windows. Keep 9ebeadc installed pending resolution. Prioritise this over art, fresh rescue samples and new features. Native 720p map (%TEMP%/ww-test-district-map.log), phone retreat and all 14 entries (%TEMP%/ww-night-enter.log) already queued, do not duplicate.

**Overnight cycle · 2026-12-30 · owner requested ongoing work.** Stop the overnight loop when the owner returns. No difficulty changes. Recheck team notes before touching a shared module.

1. **Opening and integration** — Integrated Claude through 25c4571. Verified and shipped updated survey navigation in 9ebeadc. Claude through a54fb75 including the performance and lockup studies. Claude's 88 attempts include same-page restarts. No proven stealth regression. Codex keeps the strict check and adds independent fresh starts with uncertainty, first sighting, objective and survival reporting.
2. **First hour** — manager coordinates the map lead, picket phone QA and garden visuals. Verify the map-to-operation transition, backup diversion and persistence, and review matched garden shots. Claude owns raids, lockups, district performance and the live district bot in the sibling tree.
3. **Feedback pass** — let Maia recover off screen. Reflect cut lines, completed calls and known posts that dispatched help on Operations, using existing campaign data only. No live positions, enemy counts or undiscovered donors. Verify phone and map states before and after restore.
4. **Critique and repeat** — use the evidence from the previous builds below. Do not mistake one exposed run for a balance issue. Keep docs/LOG.md current and check outstanding native QA before adding work.

- Main owns releases. Claude's worktree has additional uncommitted playtest tools. Only merge explicitly ready commits. Check `node tools/team.mjs inbox`, `node tools/gpu.mjs list` and `recent` before launching anything. At 06:20 build 9ebeadc is stable. The map probe is queued (packaged, %TEMP%/ww-test-district-map.log). Phone trial confirmed the dispatch but the attempted checkpoint was still wanted. Armviews owns a new retreat test. Check results before repeating.
- **Next iteration** — resolve any map clipping at 720p and verify both pins, recheck the telephone save with real alert decay, then run packaged `tools/test-war-outposts.mjs enter` for all 14 posts and a direct/stone pair of fresh starts as in [the playtest notes](changes/city-check.md). No repackage while packaged probes run. Current performance baseline command `python tools/visual_loop.py walk squareA --capture --time=27,31-35`. Do not sacrifice garden shadows based on the old triangle counts. Claude is checking the first Rustaveli arrival hitch. No full first-hour claim until played.
- Delivered physical access checks, district save and reinforcement corrections, chapter and binocular warnings, two courtyard stories, architecture and soldier shading, a licensed prop and regression tools. Read [the district scenarios](changes/vision-hour.md), [native automation](changes/city-check.md) and [visual workflow](visual-loop.md).
- **Prior observation** — packaged rescue on 8f23550 was exposed at 28.67 s by north1 just after the lane. Compare approach timing, detection sightlines and changes in guard placement. Try waiting behind cover and using a distraction. Keep the quiet check strict and preserve combat difficulty. See the last log entry.
- **Next milestone** — play the opening hour as a newcomer. Walk to Freedom Square without teleporting, record a five-soldier courtyard fight and take an optional detour. Judge whether the player understands why the chapter force changed. Verify one diversion using a picket phone, return after a save, then compare a quiet second approach. Do not count staged district tests as a full campaign run.
- Revisit the six high-cost views in the existing 36-view walk comparison. Separate performance issues from intentional art changes with repeated captures and rendered frame timing. The new hedges still look angular at arm's length.
- Prioritise any outstanding failures in the latest log first. Keep civilian starts outside enemy perimeters and preserve required infiltration, escape, rescue and mission access.

## The experience we want

Set out on a mission, spot an opportunity, attract a patrol, escape through a courtyard, intercept a convoy and return to find the original situation changed. The player should be able to understand what caused the change. Aim for one continuous, rewarding hour, including time spent wandering without an objective.

## Ranked priorities

1. **Geography and urban density.** Make Abanotubani to Freedom Square enjoyable on foot. Use real street photos, maps and walkthroughs. Fill empty strips with recognisable blocks and connect courtyards, alleys, stairs, rooftops and interiors. Check slopes, collision, district identity and the view from both ends of every shortcut.
2. **People and animation.** Investigate reusable, appropriately licensed skeletal animations and motion capture. Prioritise starts, stops, turns, foot placement on slopes, weapon grips and transitions into cover. Add civilian conversations and routines, gestures, injury, surrender and death reactions. Inspect motion from both sides in gameplay.
3. **A living occupation.** Connect the existing base, convoy, patrol, rescue and resistance systems. Start with one interrupted resupply and follow its consequences through departure, return and save/reload. Keep distant simulation cheap. Candidate relationships are below.
4. **Combat feel.** Iterate on the same courtyard encounter using stealth, a firefight and a retreat. Review recoil, weapon weight, reloading, impact debris, penetration, directional echoes, enemy callouts, injury, flanking, suppression, retreat and discovery or movement of bodies. Compare actual play footage with commercial shooter references. Preserve challenge and leave difficulty presets alone.
5. **The military base.** Make preparation matter. Evaluate stolen transport or uniforms, underground entry, a recruited informant, disrupted power and communications, a rebel diversion, a night wingsuit landing and a dangerous tank assault. Let the outcome change nearby occupation. These are options to test, not promises to implement every route.
6. **Campaign identity.** Give Tako more personal stakes through Georgian speech, neighbourhood gossip, family, food, humour, religious life, Soviet infrastructure and tensions inside the resistance. Develop a recurring antagonist who responds to the player's actions. Give rescued neighbours reasons to reappear.
7. **Visual quality.** Prioritise people and building geometry, then terrain, vegetation, light, atmosphere and shadows, then guns, vehicles and props, then UI. Build toward 40 repeatable views and short sequences. Compare matching shots, inspect them and record frame pacing, CPU, RAM, VRAM, package size and development scratch space. Keep 720p, 1080p and 1440p comparable. Investigate 1440p stalls with presented frames before changing defaults.
8. **Autonomous playtesting.** Start early alongside the first milestone. Extend the short scripted sessions toward 15–30 minute runs for a newcomer, stealth specialist, aggressive player, explorer and someone trying to break the game. Capture decisions, navigation failures, missed prompts, deaths and video or screenshots. Distinguish fair difficulty from bugs. Record any setup shortcuts and avoid claiming a staged check proves a complete playthrough.

### Occupation ideas to test

| Action | Possible visible consequence |
| --- | --- |
| Destroy a supply convoy | Nearby posts use up ammunition and wait for a physical replacement delivery |
| Disable communications | Slower, less coordinated reinforcement |
| Steal a military vehicle | A new way past a guarded entrance |
| Free prisoners | Some later join resistance cells |
| Harm civilians | Fewer witnesses offer useful information |
| Repeatedly ambush one road | Rerouted convoys or a new checkpoint |
| Secure neighbouring posts | Rebels patrol openly and streets become safer |

Audit what already exists before building. Prefer a few connected behaviours that players can notice, exploit and interrupt.

### Suggested effort for the next cycle

| Area | Share |
| --- | ---: |
| Geography, architecture and street detail | 25% |
| Character animation and behaviour | 20% |
| Occupation and emergence | 20% |
| Combat and the base | 15% |
| Testing and optimisation | 12% |
| Narrative and cultural identity | 8% |

These are planning estimates. Coordinate Claude's assets, vehicles and physical interactions through HQ before allocating work. Defer distant districts, mass weapon additions, unrelated quest batches, multiplayer, engine migration and expensive effects that mask weak scenes.

## Keeping the plan current

The lead maintains this file. Use the [shared log](LOG.md) for shipped results and [HQ](hq/README.md) for live ownership. Earlier NEXT and HANDOFF lists are background where they differ from this plan. The owner's latest instructions take precedence.

- At startup or after compaction, read **Resume here**, the latest log entry and team status/inbox. Reconcile them with the actual build and branch. Preserve any pause.
- Before a milestone, record its intended player outcome, owner, test and next action in **Resume here**. Afterward record the build, evidence, limitations and remaining work in LOG.md, then move the resume point forward.
- When a request arrives mid-run, add a dated line below with its priority, owner and status. Say whether it interrupts, runs alongside or follows the current milestone. Preserve the exact return point for interrupted work. Apply explicit changes of direction and retire superseded items.
- Before handing off or pausing, update outstanding decisions, unmerged submissions and the next action. Keep the checkpoint short. Move completed detail to the log.

### Changes and interruptions

- 2026-12-29 · Owner paused development to conserve usage. Roadmap recorded. The subsequent alarm integration request is complete. No new assignment sent.

- 2026-12-30 · Owner resumed work with aggressive parallel teams. Integrated the street and district changes, access safeguards and follow-up work above. No separate assignment is pending for Claude.

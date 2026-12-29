# Warm Water · One excellent hour in Tbilisi

## Resume here

**Paused at the owner's request, 2026-12-29.** No roadmap work has started. Wait for the owner to resume. A usage reset alone does not restart development.

- Last playable build at pause is `b2c9a6d`, 971.20 MiB, 1,059 CPU tests passed. See [LOG.md](LOG.md) for playthroughs and performance measurements. Verify Git, `dist/Warm Water/version.txt` and team status before relying on this snapshot.
- Claude submitted ART-036 at `c42b8c9`. It is awaiting review and is absent from this build. It includes the working, dark and wrecked alarms, knife and gun interactions and save changes. Claude reports tests passed on that branch. Frame time is unmeasured.
- **First action when resumed** — check the team inbox for newer instructions, review ART-036 against main, then integrate if sound. Check the alarm states, reloads, north-box rescue route and performance in the packaged game. Keep the separate Vera issue out of this merge. Claude reports a comment in `vera.js` disables reinforcements, two alarms and cover. Restoring them would affect difficulty. Check for the owner's decision first.
- **First development milestone after integration** — record a baseline walk from Abanotubani to Freedom Square, a five-soldier courtyard fight and an exploratory detour. Pick the worst breaks in continuity and believability. Fix those, repeat the routes and compare before expanding the scope.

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

- 2026-12-29 · Owner paused development to conserve usage. Roadmap recorded. ART-036 review is first on return. No new assignment sent.

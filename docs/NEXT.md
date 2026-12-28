> See [LOG.md](LOG.md) first for current release status, ownership and tests. This file preserves the earlier plan and findings.

# Next work, ranked (agreed with the owner 2026-12-28; starts when weekly usage resets)
Details and code findings: FEEDBACK-2026-12-28.md. This list wins over older plans.
1. **Commit and push the waiting tool changes** (tools/live.mjs, tools/lib/open.mjs, the tools using them, the `--page` switch in desktop/main.cjs, the fixed snow check, docs).
2. **Quick fixes.** Ladders: one hand always on a rung, wherever you look. T throws rocks, G grenades. Ski lift: fairer arrival at the top, prompts to sit still while riding and V to take skis off. Enemy sight: a vertical limit, calm men rarely look up. "Next mission" button at mission end. Ferris wheel onto Mtatsminda's ground.
3. **Gameplay recording (proposed, NOT confirmed: ask first).** A key and a pause menu button; window picture with HUD plus the game's own sound only; stops a few seconds after winning or dying; saves to Videos\Warm Water while playing, says where, "Open folder". Measure the frame cost in Vera Park.
4. **Real darkness.** Sololaki looks like night and shadows hide you; parts of the bunker unlit, so the torch and cutting the power matter.
5. **Tutorial cards.** First time a mechanic appears: three pictures side by side and the key; reread in the pause menu. Binoculars, tagging, throwing, grenades, mines and more.
6. **Stealth in the baths.** Quiet routes to cages and alarms, alarm boxes that can be shot (noise draws men), jump takedowns, better falls, heavies with breakable armour and weak head and back, a hint that heavies can be taken from behind.
7. **Play log.** Deaths, detections, time per section, kept locally; perhaps "Was this a serious run?". Difficulty changes ONLY with the owner's yes.
8. **Enterable houses.** 4-6 per map, breakable doors, windows, furniture. Today: one in the baths, none in Sololaki.
9. **Speed and loading.** Prepared textures and sounds; simpler distant trees (flat pictures farthest), thinner far grass. Vera Park and the baths cost the same at their starts (19.9 and 19.0 ms at 2880x1620 ultra); the park's 63-66 fps spots are not found yet.
10. **Rustaveli.** Next mission and first open-world district, joined to Sololaki and the baths; loads in pieces; city generated once from map data, soldiers and convoys random.
11. **A city that remembers.** Who was freed or spared, whether he was seen; the open world reads it.
12. **Mtatsminda.** The following district; climbing the TV mast ("andza") is its main mission.

Waiting: 187 winter voice lines, once the ElevenLabs allowance renews.
Smaller ideas not in the order: fight music (an unused track exists in src/audio/score.js; silence was the owner's choice for now), freed captives who help, Gela's legs while carried, new heavy and sniper bodies.

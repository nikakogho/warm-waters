# Field radio

Main, 3698b76 and follow-up. Registered as g.city.fieldRadio after resistance. The game shows brief written intercepts in the notification corner during city roaming. Lela is the resistance operator. Granit traffic uses the fictional Major Belsky from docs/LORE.md. There are no new recordings or generated audio.

Only existing events can trigger a report. Sabotage, flags, a change of watch, withdrawing guards, lorry orders, passenger losses and courier messages each have a source. Capturing the garrison with an inactive depot gets different advice. The status of the last load is checked when Lela transmits. Exact routes and live markers still depend on the intelligence systems.

There is no autonomous chatter clock. Four pending reports at most, one card and a thirteen-second interval for normal traffic. False orders and jamming can interrupt routine traffic and expire from the pending list after one second to keep timed messages accurate. Dialogue, map reading and scripted scenes can suppress a report. The map and campaign simulation remain authoritative. Map opening and menu changes never award points or create intel. No state is added to the save.

## Verification

- Run node --test tools/field-radio-test.mjs for event coalescing, voice and menu suppression, tactical priority, stale orders, combined outpost effects and restore cleanup.
- Run node tools/gpu.mjs tools/test-field-radio.mjs to stage roaming and a false order in an isolated city profile. The test captures shots/milestones/field-radio.jpg. It exercises the written display. For the actual courier simulation and truck logic use the resistance tests.

# Occupation · living campaign

Branch codex/living-occupation. The integrator installs installOccupation(g) through the campaign extension registry. src/ai/index.js has one new entry point, respondToReport(), and the original standalone garrisons and difficulty presets are unchanged.

## Rules

A confirmed sighting, alarm, attack reported by an escort, or a witnessed vehicle incident raises the five-step meter. Unobserved movement or takedowns do not disclose the player's position. The response uses the last report. Hide, crouch still or get more than 80 m away to lose heat. Leaving an identified vehicle accelerates decay. The active Rustaveli traffic camera can recognise a reported vehicle for two minutes of play, unless it was disconnected. The Vanish skill multiplies hidden decay by 1.2. Local influence reduces the effect and duration of reports. Repeated incidents in the same district modestly increase heat.

During a story assault, sightings can pull nearby posted riflemen into an investigation. Existing soldiers retain their mission. After The Stairs, a pursuit may send a pair of soldiers from a concealed approach. At lockdown, a second pair can include a heavy. There are three such reserve pairs in the save. The actual shooting and searching use the regular AI. The speed trap dispatches its own first team independently and enforces a short delay on any second report. Disabling an escort or leaving a district never deletes an investigating party.

The desk and guard alert states are separate. Until both are calm, normal campaign saves and Metro use stay blocked. The quiet save carries plate, pressure and reserve data. Current heat is transient. The player may avoid detection and pass a checkpoint quietly. There is no drone or police helicopter, no full traffic pursuit fleet and no magical knowledge of an unseen player.

## Checks

Run node --test tools/occupation-test.mjs for seven offline checks. The last one exercises the actual AI's reserve limits with mocked geometry and actors. Run node tools/gpu.mjs tools/test-occupation.mjs in the integrated checkout for the street attack. The latter skips story objectives, stages an attacker and an escape location and suppresses player damage. It exercises real firearm input, sight, reserve movement, cooldown and saving. It writes a HUD capture to the system temporary directory as ww-occupation.jpg.

The integrated source probe wrecked the carrier after 52 rifle shots. Level 5 blocked saves and travel, and both responders advanced about 19 m in five seconds. After the staged escape and 75 seconds of simulated time, heat was zero, guards were calm, saving worked and the error list was empty. The original probe skipped weapon warmup, which required two rendered frames. The capture also showed toast overlap, so the meter moved above the toast stack.

# Occupation · living campaign

Branch codex/living-occupation. The integrator installs installOccupation(g) through the campaign extension registry. src/ai/index.js has one new entry point, respondToReport(), and the original standalone garrisons and difficulty presets are unchanged.

## Rules

A confirmed sighting, alarm, attack reported by an escort, or a witnessed vehicle incident raises the five-step meter. Unobserved movement or takedowns do not disclose the player's position. The response uses the last report. Hide, crouch still or get more than 80 m away to lose heat. Leaving an identified vehicle accelerates decay. The active Rustaveli traffic camera can recognise a reported vehicle for two minutes of play, unless it was disconnected. The Vanish skill multiplies hidden decay by 1.2. Local influence reduces the effect and duration of reports. Repeated incidents in the same district modestly increase heat.

During a story assault, sightings can pull nearby posted riflemen into an investigation. Existing soldiers retain their mission. After The Stairs, a pursuit may send a pair of soldiers from a concealed approach. At lockdown, a second pair can include a heavy. There are three such reserve pairs in the save. The actual shooting and searching use the regular AI. The speed trap dispatches its own first team independently and enforces a short delay on any second report. Disabling an escort or leaving a district never deletes an investigating party.

The desk and guard alert states are separate. Until both are calm, normal campaign saves and Metro use stay blocked. The quiet save carries plate, pressure and reserve data. Current heat is transient. The player may avoid detection and pass a checkpoint quietly. There is no drone or police helicopter, no full traffic pursuit fleet and no magical knowledge of an unseen player.

## Checks

Run node --test tools/occupation-test.mjs for seven offline checks. The last one exercises the actual AI's reserve limits with mocked geometry and actors. Run node tools/gpu.mjs tools/test-occupation.mjs in the integrated checkout for the street attack. The latter skips story objectives, stages an attacker and an escape location and suppresses player damage. It exercises real firearm input, sight, reserve movement, cooldown and saving. It writes a HUD capture to the system temporary directory as ww-occupation.jpg.

The integrated source probe wrecked the carrier after 52 rifle shots. Level 5 blocked saves and travel, and both responders advanced about 19 m in five seconds. After the staged escape and 75 seconds of simulated time, heat was zero, guards were calm, saving worked and the error list was empty. The original probe skipped weapon warmup, which required two rendered frames. The capture also showed toast overlap, so the meter moved above the toast stack.

## Open carry

Street posts and both military vehicles check for a drawn weapon every quarter second. A chest-height ray must be clear, and range scales with player visibility. In full light, posts see up to 32 m, the carrier up to 42 m and the transport up to 28 m. Facing and elevation constrain the check. Civilians, vehicle occupants, concealed players, binocular users and holstered weapons do not start a challenge. Normal mission garrisons still use their own rules.

The warning gives two seconds to press 0 or leave sight. Ignoring it sends a search report. Aiming through the sights in view sends a pursuit report immediately. city:brandish includes a copy of the observed position, observer ID and aimed flag for posts and convoy reactions. Active reports can refresh every three seconds. Dropping the weapon after a report does not erase the pursuit.

The suite now has ten tests, including three covering these rules with staged visibility, actors, drive state and weapon state.

## Street controller check

Run node tools/gpu.mjs tools/test-open-carry.mjs to test real controls in a throwaway campaign. The player is staged at (-304, 10, -390) alongside a stationary Rustaveli convoy, with damage disabled. The probe uses actual holster, aim, binoculars and seat entry controls. It teleports to the scout door for the last step. It writes ww-carry.jpg to the system temporary directory.

The first integrated run showed the warning at 1.35 s, no alert following a prompt holster and no early report 1.65 s after drawing again. Ignoring the challenge reached level 2 by 2.65 s. Aiming raised heat to 5 and the APC radio was active. Binoculars and entering the scout did not clear heat. The initial DOM assertion found the map panel although the warning was visible in the capture. The meter now has its own city-watch ID, covered by an eleventh offline test.

Integrated rerun on the corrected selector passed. The Parliament post saw the weapon first on this run. The APC was the witness in the earlier run. Both produced the same warning and escalation. The corrected probe recorded zero renderer errors.

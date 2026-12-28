# Homecoming

Branch codex-cityhome. This campaign-only encounter follows Roll Call. Nanuli talks to the first-person player in a walk-in kitchen. Read the baker’s ledger, go down the kitchen ramp for the duplicate receipt, look at a specific ledger page to match both numbers and tell Nanuli. No scene mode, camera lock, time skip, audio generation or modification of Two Cups. The new lines use subtitles. Nanuli is registered with the existing civilian protection and actor reset logic.

The script relies on the table, floor and crate locations in src/city/uptown.js. If these change, update src/city/home.js and the route in tools/test-home.mjs. The campaign saves home.phase and the number of pending dialogue lines. Keep calling home.update after phase 5 so that the farewell finishes.

## Verification on 199bbb6

Run node tools/gpu.mjs tools/test-home.mjs. An identical test using the main checkout’s open.mjs passed. The test stages The Stairs, Roll Call and a single starting position outside the kitchen. It then uses only forward motion, mouse look and E, with damage enabled. It checked no conversation outside, all five phases, a wrong answer followed by the right answer, nine dialogue lines, a return through the cellar street ramp at 100 HP, a quiet save and full reload with phase 5, free roam and exactly one live Nanuli actor. The test found no runtime errors. The end point was (-358, 10, -227.036). In TEMP, ww-home-kitchen.jpg, ww-home-cellar.jpg and ww-home-ledger.jpg are live 3D captures without the DOM HUD. Inspecting them confirmed the actor, receipt and legible ledger.

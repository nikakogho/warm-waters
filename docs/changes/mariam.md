# A favour on Besiki

After The Stairs in Full-scale, find Mariam with a roll of papers beside the blue rug. Holster and hold E to ask about the press. Either reopening the newsstand on Griboedov South or finishing Second edition earns a favour, including existing saves. The two routes share one favour.

When the nearby checkpoint guard is on duty, ask her to draw him away. She walks six metres to the kerb and demands her delivery permit back. Stay close and keep your weapon away until she calls. A shot, an occupied guard or a blocked view can interrupt her approach. The favour is spent when the guard hears and investigates, even if you fail to take advantage of the opening. Reloading restores the receipt, never a moving actor or delayed sound.

The permit dispute can cover a witnessed battery courier check on the inbound lane during the night watch. The driver still has to get clear undamaged. The same distraction is available during Last Dispatch. Other street operations and active requests keep their interaction priority. No new guard, inventory item, traffic spawn or difficulty adjustment.

## Verification

- `node --test tools/printer-test.mjs tools/printer-walk-test.mjs tools/activities-test.mjs tools/free-press-test.mjs tools/road-inspections-test.mjs` covers the receipt, interrupt paths, actual survey pavement, guard hearing and traffic checks.
- `node tools/gpu.mjs tools/test-printer.mjs` stages Stairs, a saved delivery, the evening shift and a returning saloon. Actual E input, hearing, intervention, courier departure and return to duty follow. No reward before departure.
- `node tools/gpu.mjs tools/test-news-walk.mjs` starts on the Rustaveli sidewalk after staging Stairs. Follow normal walking controls from there to the desk, select the foot bonus with M then R, cross the courtyard and pin each delivery. Both drops, ₾125, no auto-rescue and the return to the Gudauri lead are checked. This verifies a continuous route with normal AI. It does not verify that first-time players will notice the board on their own.

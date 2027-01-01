# Hold Still on the street

The collector entrance on Freedom Square is at (−723, −516). The existing overhead sign still points to Sololaki. Two paper route notices inside the street arch identify the live track and Relay 6. Walk down, turn right at the first junction and follow the Live Track signs. The south approach arrives on the workroom side. To reach the public platform on foot use a marked crossing when the signal is green.

Before a restoration, a three-car rail print sits above each route strip. Once Tako has a usable impression, the posted image follows the face the player kept on the wall. It shows either Freedom Square or the three tile setters, Maia, Lali and Givi. The direction strips and old enamel plates stay put. These are prints, so the original fragments remain at the station. The saved mosaic state determines the image without another claim, prompt or save field.

Six return notices mark the underground turns. The square staircase leaves the existing collector at (−723, −498). The south link reaches the street by (−784, −498) and (−741, −498). The north link runs via (−864, −553) and (−789, −553) to (−789, −573). From that junction the eastern passage leads back to the square. Continue north for Relay 6. The two live-line links stay on the public side of both Relay locks. The Freedom Square card, breach and Rustaveli foot routes still work independently.

## Proof

Run `node --test tools/line-prints-test.mjs tools/line-mosaic-test.mjs tools/subsurface-test.mjs tools/subsurface-line-test.mjs`. Tests cover mounted corners, standing clearance, both saved impressions, invalid saves, resource release, all three crossings and the two gates.

Run `node tools/gpu.mjs tools/test-line-prints.mjs` for the native view and walk. The probe stages Stairs free roam, a street start and saved impressions for comparison. It checks movement through both approach tunnels and back to the street. It does not repeat the [workshop assignment](line-jobs.md) or cross a moving train. See `shots/benchmark/gallery-prints-dev/` for the views and `walk.json`.

The staged package c793139a completed the walk. Its street pictures revealed that the painted stair rail crossed the bottom of the print. Revision 70fc9f50 lifts the print clear and tests the sloped clearance. A development run starting on 54d142b3 showed all eight mounted notices and reached the pavement at (−723, −518) alive, without movement rescues or game errors. The night and signatures views show the corrected placement. The first frame in before.jpg retained the weapon mask at the edges. The probe now renders warmup frames before that picture. This harness adjustment has only been syntax checked.

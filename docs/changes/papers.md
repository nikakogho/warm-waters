# Lela’s forged manifest

A clean Night Register earns **one** forged carrier manifest in Full-scale streets. A compromised hand-in keeps the ordinary reward. Lela can recognise a prior clean hand-in on the first check after loading an older save. There is no reissue after spending the sheet.

- **Driver**. A staffed roadblock can flag the east transport or a known plate. When ordered to stop, either stop for the ordinary free check or roll forward at 2–15 km/h and hold Y for 0.4 seconds before the stop line. During daylight the guard retains the manifest. Stop 5-10 metres before the line for the guard to check the cab and salute. The two-minute paperwork receipt applies to this vehicle at this post. Each crossing still needs a separate stop. Military vehicles need the daily answer. The watch desk still knows the plate.
- **Courier**. Listen to a stopped driver or watch through binoculars. If the car is carrying radio batteries, holster with 0, walk within five metres of the inspecting guard in clear sight and hold Y. The guard releases the car immediately. The delivery still depends on the car getting away intact. A radio jam can protect a parcel without spending the paper, as can a well-placed distraction.

Neither option dismisses a search. Combat, aiming, a nearby bound prisoner on foot, or being at a mounted gun prevents presenting the sheet. Y must be released before the offer can accept input. No new controls, traffic, AI workers, meshes, continuous raycasts or campaign systems. Only an active courier stop with a nearby eligible player needs a visibility check at the existing inspection cadence.

The manifest belongs to the occupation snapshot. Guestbook restores later in campaign order. Legacy migration waits until a check, and a receipt preserves the spent state across layout changes. See tools/papers-test.mjs for the driver and courier scenarios and tools/test-papers.mjs for a staged live vehicle approach at Vera Park.

The previous Vera Park proof allowed instant clearance at 3.69 m/s. The updated proof requires a retained sheet while rolling, then a real stop, clearance from a visiting guard and a spent receipt on restore.

Development build 86895b29 passed the revised native Vera Park probe. The truck was still under an order at 3.695 m/s and cleared at 0 m/s. Reload kept the manifest spent and retained a 119.9-second paperwork receipt.

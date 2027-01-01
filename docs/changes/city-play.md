# Occupied streets and rooftop exits

## Getting around

At the Narikala start in Baths, turn left and walk behind the cable posts. Cobblestones now bridge only the blind shaft at the wall elbow. The outside edge is still a drop. Saves lodged underneath the new surface should resume above it.

During an actual fall, wait for the prompt and press **Space** again for the parachute. Keep your hands free. The game checks for ground beneath your feet, descent faster than 3 m/s and clearance of at least 8 m, increasing with speed. With 30 m of air and 21 m clear on a descending ray ahead, **E** first starts a wingsuit glide. Open the parachute before landing. Use **A/D** to steer, **W** to glide and **S** to brake under canopy. No purchase is required. The marked tower launch still requires its relay. Saving is disabled in flight.

## Watch and take a convoy

Tap **B** to watch or hold it and release to put the binoculars away. Use the wheel for 2.5×, 4× or 7×. Hold the reticle on a visible occupant for 0.65 s or left-click. Look through side glass, above a hatch or into an open rear. A miss near the reticle now gets a second ray toward one candidate seat. It still needs an actual hit on the person. The allowance varies with zoom and distance, capped at 60 cm. A covered body, empty position or obstructing curtain cannot grant a person tag. Angled windows can reveal a second occupant behind the first.

In Full-scale free roam, block a truck's path and use cover to isolate its crew. Aim with a loaded weapon nearby and press **Y** to demand surrender. Hold **E** to secure surrendered crew. A co-driver or gunner can move into the driver's seat. Once the vehicle is stopped and completely empty, hold **E** for 0.8 s at either cab door. The hull needs at least 30% health and must be safe from fire. The captured carrier gun stays locked. Troop deliveries with cargo, active raids and trucks required for custody keep their own rules.

The standing supply pair can become permanent vehicles. The prompt identifies temporary patrol rides, which last until reload. Only one temporary ride can be active. A replacement is possible when the old one is unoccupied, safe, out of sight and over 60 m away. A search no longer locks out an empty patrol cab. Witnesses can still fight, report you and prevent a quiet save.

## Disrupt supplies without a firefight

At an uncleared depot, stow your weapon with **0**. Crouch with **C** inside the hut and hold **E** at the inspection stamp on the right of the desk for 1.05 s. Standing at the desk instead selects the charge. Approach the tan dispatch slip under the net on the rear face at Lermontov or Kostava, or the street face at Griboedov or Ukleba. Hold **E** for 1.55 s and withdraw 24 m on foot with your weapon stowed. The crossed stamp marks the affected crate. A rock can draw attention away. Being identified, fighting or drawing a weapon during the attempt forfeits the stamp. A partial forgery is never completed by loading.

## What the measurements cover

- The Partisan supply comparison samples live guards within 150 m for 24 s after a staged noon arrival. That radius includes Griboedov's neighbouring post and hotel. It counts hidden soldiers too. Convoy response uses a controlled hull hit and a stationary player. It tests which witnesses respond, without measuring how difficult a real getaway will be.
- The Full-scale renderer compares the separate skyline and street depth buffers in metres. It reserves the nearest 80 m for street geometry and allows a small bias where two hill models meet. Compact keeps its existing renderer. The High preset needs a separate half-float channel, about 4 MiB at 1080p. Other presets reuse a composition target.
- Across 18 paired cameras, sampled reversals over 5 m fell from 5,675 to 49. Thirty-nine remaining proxy samples were over 8 m nearer than the actual background pixel. The largest measured discrepancy against a real source pixel was 6.5 m at 1,349 m. A facade projected to 20.12 pixels on both cameras and 50.29 under 2.5× binoculars. No independent magnification error was reproduced there.
- A 480-frame synchronized High trial at 1280 × 720 with 4× MSAA measured 6.47 versus 6.41 ms with simulation frozen. This does not predict sustained gameplay frame rate. See local shots/benchmark/depthB/comparison.jpg and shots/benchmark/depthB/zooms.jpg.

## Getting past the inspection

Each base adds a relief patrol and a pass inspector. Ordinary strength rises to 13, with one more at high pressure. Keep the weapon holstered, wait behind a calm officer and hold **E** to lift that tier of clearance. Use its reader. There are still three tiers. Even with a pass, an inspector facing you within 3.6 m warns you and can challenge you after 1.75 s of continuous sight. Step back, cut across cover or use smoke to interrupt the check. A breach draws a response. Taking the equipment and leaving does not itself capture a base.

| District | Covered base route | Prison screen arrangement |
| --- | --- | --- |
| Baths | West of the lab approach | Boiler return on the west lane |
| Sololaki | West edge of the works | East loading-door gaps |
| Liberty | South of the first yard | Opposing registry stacks |
| Rustaveli | Just inside the technical fence | Dogleg near the east boundary |
| Vera | East side of the lab | Greenhouse windbreaks in the west yard |
| Mast | East side of the hangar approach | Maintenance lane at the staff gate |

These are changes to cover and guard rounds within shared building footprints. Each bay breaks sight on an approach, leaving the last steps exposed. The prison roster stays intact. Timing a rescue also requires an exit window for the escort. Route checks read internal positions and guard state and set the initial public approach. They demonstrate feasibility under live opposition where observed.

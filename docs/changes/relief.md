# Replacement transport

The post-Stairs campaign can send a relief detail to a depleted street checkpoint. This is separate from [pursuit](pursuit.md). The two systems share one physical military transport. The truck cannot deploy its ordinary combat response while carrying replacements.

## Supply rules

- Parliament has one armoured heavy and one patrolling rifleman. Other checkpoints have two riflemen. The fixed roster stores hp, armour and tags, plus the return position of troops still walking in the same layout.
- A vacant position qualifies after 40 accumulated seconds of quiet free roam more than 125 m away. Dispatch waits until the truck is at least 85 m from the player. Coming back during a quiet interval resets the timer. A captive or a body being carried still occupies a slot. Removing an old casualty from the simulation requires distance and, within 420 m, cover.
- Eight replacement soldiers are available per campaign. Up to two join a single assignment from the existing circulating transport. The depot and driver are implicit. A trip reuses the current truck position, hull and traffic AI. Unreachable posts stay depleted. The full-scale circuit reaches Parliament and Camera. Compact covers those and can reach Square and Park. Neither route reaches Hill. A wrecked military truck cuts off further supply.
- Ready replacements leave the tailgate one at a time, initially separated by 1.2 seconds. They join the running AI with their own normal roles and return to their assigned posts. Traffic or a blocked tailgate can delay dismount. If blocked for 12 seconds, the transport tries again on a subsequent circuit. Destroying a laden truck kills everyone still aboard. Dismounted soldiers remain ordinary world actors.
- Saving keeps the transport order inside the normal traffic snapshot. The post save owns the reserve count, dispatch serial, missing positions, timers and losses. Liberation cancels pending deliveries and credits unused seats. Standalone missions retain their independent rosters.

## Last Dispatch

While Last Dispatch runs in Full-scale streets, its depleted teams also draw on the eight-person pool. A truck can take up to two of the missing personnel, including the operation’s officer or heavy. Each team shares a stop near its first assigned rifleman. At the northern end of the avenue the longest approach from the truck is about 80 m. The mission keeps ownership of its casualty state. Collecting documents and disconnecting the radio stay completed. Ending the operation recalls a pending load. A 30 second turnaround after delivery or recall prevents an instant new order at the same stop.

Two offline tests cover a mixed casualty group too large for one truck, an already saved vacancy, replacement identity, recall and refund. Calculated all three mission roadheads against the survey traffic route. The live Parliament trial below tests the shared AI dismount. It does not cover all nine individual mission assignments.

## Verification

    node --test tools/posts-test.mjs tools/occupation-test.mjs tools/inspection-test.mjs tools/territories-test.mjs tools/convoy-test.mjs
    node tools/gpu.mjs tools/test-relief.mjs --survey

The Electron probe stages campaign progression and Parliament casualties. It advances the vacancy timer, saves and restores the traffic state and moves the truck to the calculated stopping point. It checks an actual running AI dismount and return. This does not simulate an entire route or a full mission.

The staged survey trial landed both soldiers, left six reserves, cleared the manifest and reported no game errors. The heavy stood 2.13 m from the assignment in post state. The rifleman reached patrol state 18.18 m from the assignment on his 18 m beat. A first assertion required the heavy within two metres. Replay of this result passed the revised checks for both role states and a three-metre post radius. A separate full rerun of the survey probe then passed with distances of 0.08 m and 17.88 m. Separate convoy tests drove to both survey stations under traffic simulation without a truck placement. The full city firefight and every possible block at each stop remain untested.

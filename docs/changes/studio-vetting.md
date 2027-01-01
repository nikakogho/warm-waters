# Studio decision | The Second Key

Design review against 78eef3f3 and the working tree. Read [the revised pitches](studio-proposals.md) and [the dissent and revisions](studio-critique.md). I have not walked the proposed sites or run the game. All new behaviour below is proposed.

## Build the wedding appointment first

Choose the revised **Second Key** with the personal certification rule from **Father's Signature**. Preserve the owner's adult son at the wheel of a luxury sports car, his armed escort, the live kidnapping that forces his warlord father's hand and the later assassination opportunity. The father runs district transport as his own fief within the fictional Russian Granit command. His son serves as a requisitions officer. Establish both roles through the order, his face and rank and a subordinate addressing him before offering custody. Follow [the civilian and location rules](../../CLAUDE.md). Keep Belsky and the existing campaign intact.

The inspection pitch supplies the predictable appointment. The wedding supplies the evidence. While the officer poses for another picture, the hired driver is turned away from his own ribboned car. At the desk the player can match the driver's copy to the son's signed exception. Show the other outstanding claims and the couple's departure deadline here. Let the photographer ask for one picture of the couple in Georgian. Give Tako a reason to recognise the driver's problem through her experience of the baths being taken for private use.

My scores reflect expected play and engineering cost, with higher numbers for lower risk. I count the two revised officer pitches together. The owner’s arc breaks any close ranking.

| Scene | Place /3 | Agency /4 | Lore /3 | Choice /4 | Risk /2 | Controls /2 | Test /2 | Total /20 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Second Key | 3 | 4 | 3 | 4 | 0 | 1 | 2 | 17 |
| Fifth Slide | 2 | 3 | 2 | 4 | 1 | 2 | 2 | 16 |
| Last Valid Pass | 2 | 3 | 3 | 3 | 0 | 2 | 2 | 15 |
| Two Seats for Sunday | 3 | 2 | 3 | 2 | 1 | 2 | 1 | 14 |
| Third Bell | 2 | 3 | 2 | 3 | 0 | 1 | 1 | 12 |

Fifth Slide is the strongest spare experiment. Use a private preview before the audience sees the image. The pass story needs two convincing coach departures and a reason to check permits after liberation. Sunday pays off the wheel operator but leaves much of the decision to the friend. Third Bell needs a legible autonomous bout. None tests the hardest part of the requested story, keeping one recognisable person present through a change of custody.

## First playable scene

1. Survey a secular hire hall on the Vera side of Rustaveli in Full-scale free roam after One More Turn. Walk from the public pavement to the desk, around the parked cars and through a separate courtyard exit to a waiting contact. Check mission pins, doors, civilian escape and sight lines. Change frontage if the only approach crosses the wedding party. Start with a stationary coupé and escort for this test.
2. Let the officer leave if ignored. Post the next appointment. At the desk let Tako read the dispute and use the paired dispatch radio to request his attendance. Explain any radio prerequisite before travel. A player without it can still publish the signed exception. The officer expects a formal review. Make the commitment explicit to the player before he follows. This scripted recall must work even with random surrender disabled.
3. Use **0** to stow, **B** for optional scouting and **E** at separate physical targets for reading, recalling, accepting custody and handing over. Require a fresh press after each action. Keep the desk outside vehicle boarding range and make a single prompt own each press. The officer must walk to the contact with Tako. If separated, show where he waits or how he escaped. Never complete the exchange by distance to the contact alone.
4. Let the player inspect both offers before committing at the contact. One signed order can be issued before the couple leave. **Return the keys now** puts the couple in their hired car. If it was stolen or wrecked, show **Send the commander's staff car now** instead and keep the original damage or ownership. **Open the claims hearing** sends the couple home on foot while other drivers arrive carrying keys. A hearing promises review alone. Make the departure occur as part of the decision so a slow reader cannot lose the first option. Show the agreement, then the son leaving alive. Save one result.
5. **Publish the exception** at the desk is the alternative to kidnapping. Suspend the privilege and show the surviving officer queuing on return. A dead officer stays dead and the notice acknowledges his absence. If the player walks away with no decision, no agreement has been signed. Keep prison rosters, captured districts and unrelated patrols untouched.

## Delivery gates

The parked test proves only the walk and choice. Before calling the owner's encounter playable, prove a moving circuit with the son visibly driving, a separate armed escort, an on-foot appointment and a viable street interception outside the crowd. Preserve the live route after a lost escort, an alarm or loss of the car while the officer is safely outside. Escort kills earn nothing. Civilian harm fails the mission. Respect a yielded soldier.

Use a dedicated visit record in [city systems](../../src/city/systems.js). [Patrol custody](../../src/city/patrol-custody.js) reserves one ordinary patrol, which the player may already own. Give the officer one identity and one physical representation at a time. Save visit, seat or foot position, custody, vehicle condition, signed outcome and review eligibility separately from local clearance. Check [yielded before interpreting alive=false](../CONTRACT.md). Preserve the record across Compact visits and chapter trips. Old saves start with no agreement.

For **In Person**, print the personal certification rule on the first order. Remaining disputed claims force the father's appearance to retain his authority even after the couple get their car back. Publication forces him to defend his endorsement. After the first story resolves, offer a separate assassination contract against the serving commander at a surveyed military annex. His deputy inherits signed obligations. Resolve surrender through custody. Allow a public challenge using the ledger or walking away. Never respawn cleared defenders.

Compare no intervention, publication and both agreements from one starting save. Check departure, return and reload at every seat change, handover and agreement, plus death, missed visit, blocked road, existing stolen patrol, liberated district and surrender settings 0/1/2. Require no duplicate officer or reward. Ask an unbriefed player whose car it was, who signed, what the father gave up and who left on foot. Record a native walk from street height. A state test alone cannot establish that the player understood the choice.

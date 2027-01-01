# Studio proposals | Independent first pass

Fictional full-scale free-roam stories. These are pitches, with English scratch dialogue. Locations need a walk in the current build. No new canon, recorded lines or changes to difficulty assumed.

## 1. The Second Key | First choice for a two-part story

**Owner premise.** A local warlord's spoiled adult son drives a luxury sports car with an armed escort. Kidnap him alive to force his father's hand. The father becomes the target of a later assassination mission.

**My take.** At a fictional wedding hall on the Vera side of Rustaveli, a bride is waiting for her wedding car. The warlord's son, 27, has bought it out from under her for the afternoon. Every time his pearl coupé comes round, the photographer has to take the same picture of him getting out. One rear wheel is still trailing a white ribbon. His escort has grown thoroughly sick of the occasion.

> Photographer, in Georgian — “I've got thirty of you. Could I have one of the couple?”
>
> Son — “One with the roof up. Then you're free.”

**Play.** Recognise the car and its military escort in ordinary moving traffic or find the photo session from the wedding crowd. Let the player engage with a vehicle encounter on the street or play the whole encounter on foot when the son gets out. His surrender is distinct from the crew's. Give him an actual visible state, from showing off through frightened to hands up. The objective changes to “Bring him in alive” when the player takes custody. Keep the car optional. A wreck with the son standing beside it is still a playable mission. Give him a physical passenger place or have him walk with the player to a nearby resistance contact. No cut on surrender, no clearing the street, no reward for killing the escort.

**The choice.** He claims his father will do anything for him. At handover, ask for one named prisoner now, or a public hearing for all the waiting families. Show whose release is on offer and make clear that a hearing promises nobody's freedom. The first changes one prison roster and sends a person home, leaving the garrison intact. The second puts family witnesses in the next chapter who can identify disputed names, and puts civilians at risk if fighting breaks out. Offer only outstanding cases. If all are home, ask for the confiscated family effects instead.

**The father’s chapter, “In Person.”** He has spent years sending deputies. The son insists on seeing his father before he will believe the settlement. The father finally appears as guarantor. Complete the exchange and let the son leave. Later, a separate contract opens against the father at the fictional municipal claims hall, where he has stayed to deal with the consequences. The player can take the assassination job, let the hearing finish first, or leave the contract open. Who was heard and who is home should outlast him. Keep him a local collaborator with his own interests, separate from Belsky.

> Son, on hearing his father's voice — “Papa? They said you were coming.”
>
> Father — “I am. Give the lady her key.”

**First proof.** Make one short drivable circuit with a credible stop and return. The son must actually be the driver, leave the seat once and remain the same person through surrender, a lost escort, a wreck, streaming and reload. An escape allows another appearance. A death fails the live objective with an explicit mission retry, never a substitute corpse receipt. Test both approaches, loss of the player's car and departure mid-escort. The one persistent ordinary patrol in `src/city/patrol-custody.js` is a constraint. A second linked vehicle, civilian custody and its saves need new work. Do not commandeer another captured crew. If that proof fails, hold the pitch until the two vehicles work together.

## 2. The Fifth Slide | Best small prototype

At the Besiki Red Kite screening a projectionist has a photograph of missing residents on a Sunday outing. One man came home under another name. His sister wants the picture shown to find others. He wants his part of the picture covered.

> Brother — “That's my good suit. They'll know me even without the face.”

Let the player handle a cardboard mask at the projector and see its actual shadow on the screen. Three people in the photograph overlap. Cover the coat as well as the face and lose the neighbour's identifying detail. Let the player step away to check the wall and hear the audience debate the image before committing. Show the whole photograph, mask it or return it privately. An exposed detail brings a witness to the bakery the next morning. An exposed brother stops coming to the cinema. Returning it keeps him there and gives the family the only copy. No universal best result.

Reuse the repaired dusk screening and slide canvas in `src/city/picture-show.js`. Make the fifth slide opt-in after the ordinary film. If alarms, dawn or leaving the courtyard interrupt it, keep the decision open until an audience actually sees the chosen frame. Never replace the original replay. Prototype with three fixed mask positions and readable silhouettes. Cut it if the right answer is just an obvious rectangle.

## 3. Third Bell | Best physical dilemma

At Club Chala by the baths, two adult fighters are staging the last round for a collection. A formerly detained fighter has promised his mother he will lose so the crowd goes home early. His opponent has quietly asked you, the stand-in referee, to give him one honest round.

> Mother — “He's got a bus at nine. I bought the ticket myself.”
>
> Fighter — “She bought two.”

Teach the referee's bell in a warm-up. The player can ring early, let the existing boxing exchanges run to a decision, or call a break and offer to take the returning fighter's place using the normal boxing controls. Ring early and see both tickets used, with the club's collection unfinished. Let the round finish and the club keeps its prize fund, but the fighter spends another night in the district. Substitute and risk losing the purse yourself. Make the bus deadline and purse visible before the decision. Show the outcome at the next visit through the occupied bench or a freshly mended ring.

The cost is a convincing autonomous bout with readable exhaustion and control returning safely on interruption. The existing player boxing session alone cannot establish that. Test whether spectators can tell when to ring without instructions. Rank third because the player may spend too long watching, and the result stays local.

## Selection

The Second Key changes who is physically present in a later mission and makes a live target matter after surrender. It has the largest engineering risk. The Fifth Slide tests whether the city can make a consequential choice legible entirely on a wall. Third Bell earns a slot only if refereeing is interesting before the dialogue is added.

---

## After discussion with the independent critic

This section supersedes the first pass for development. See [the critic's independent list](studio-critique.md). Agreement is on the shape of the story. All physical feasibility remains untested.

### The Second Key, revised

Keep the owner's adult son at the wheel of an extravagant sports car with an escort, the live kidnapping that forces his father's hand, and the later assassination mission. Keep the photographer and the ribbon. **Withdraw the civilian framing.** Under [the project rules](../../CLAUDE.md) civilians can never be targets. The father is an invented serving Granit commander who runs military transport in the district as his private fief. His spoiled son is a serving requisitions officer on duty. His own signed order takes the wedding car for “official transport”. Place his rank, face and signature beside the owner's copy, let the escort address him by rank in Russian and establish the abuse before offering a target. The photographer speaks Georgian. Show the driver being refused his own keys. Hurting a civilian fails the mission. Use a secular hired hall away from religious sites. Keep Belsky's story and all existing chapters intact.

The critic's inspection stop gives a predictable quiet interaction, but the wedding immediately tells a passer-by who paid for this privilege. Combine them. The officer must acknowledge a disputed order at the wedding car desk. He arrives and leaves on schedule whether Tako intervenes or watches. Miss him and the desk posts the next visit. For a quiet capture, present his recall via the paired dispatch radio. He expects a ride to the review office and follows Tako until he discovers where the resistance has brought him. Give the player the explicit choice “Take the officer into custody” before starting the walk. Show a real transfer to a waiting contact. No luck check. This scripted appointment is separate from combat surrender, including when surrender is disabled. A street encounter can still lead to custody if he yields or is taken alive through a nonlethal interaction. The escort can react independently. Never demand a kill after surrender.

**One concession, visible in the street.** Drop the prison offer. It tangled unrelated rescues with a new story. Trade the son's safe return for the immediate return of this couple's car, or a binding public hearing for every driver whose vehicle was taken. In the first case, watch the couple leave together before the venue closes. In the second, they walk home while other drivers start arriving with their keys. The hearing guarantees a review, not restitution. The player sees the approaching departure and the number of other claims before choosing. Show the son leaving alive after the agreement. If Tako refuses the kidnapping, publish his signed exception at the desk instead. His father suspends the son's privilege pending review. Show the son waiting in line on a later visit if alive. Death closes the live branch. Preserve the records route and acknowledge a dead or absent son separately. Never manufacture a replacement officer.

**In Person.** Print a rule on the first disputed order. To retain authority to requisition vehicles the commanding officer must personally certify disputed claims at the upcoming district review. A deputy cannot do it. A kidnapping forces a concession before that review. Publication alone forces him to defend his son's exception. Even in the immediate-return branch there are other claims left. Offer the later assassination contract separately at a military administration annex in Liberty, subject to survey. No restoration of cleared garrisons. An active commander's death puts the deputy in charge and leaves existing agreements intact. If he yields, take him into custody. For a quiet alternative, let his public denial play over the radio against his own countersigned ledger. That contradiction gets outstanding claims paid. The first publication proved only the son's misuse. A player who walks away keeps the earlier concession.

**Greenlight test.** Start with the stationary arrival, visible passenger transfer on foot and one disputed claim. Then prove a moving coupé and separate escort alongside a player-owned patrol. The stationary scene alone does not fulfil the pitch. Track the named officer independently of traffic recycling and area clearance. In [the surrender contract](../CONTRACT.md), a yielded actor can have `alive=false`. Exercise reloads on both sides of each seat change, custody, exchange, death, chapter travel and review. Test every surrender setting, a blocked loop, liberated districts and a lost escort. Never award both branches. Ask blind players whose car it was, what the son signed, what the father owed and who drove away. If the answers depend on reading the debrief, change the scene.

### Challenges to the other pitches

- **The Last Valid Pass.** An office can look powerless after liberation. We agreed on a private coach driver still responsible for a manifest beyond this district. Show the stranded family's last through coach leaving and the later local coach filling under a restored register. Otherwise the public choice looks better in every respect. I favour the wedding prototype first because a queue will not expose the risk of losing a named officer between his car and the pavement.
- **Two Seats for Sunday.** The strongest link to [the wheel operator's ending](../../src/story/mast.js). Let Tako ask who paid for the tickets to hear the friend's doubts before vouching. If she declines, show both tickets back at the lower station. Keep it a short interlude. No implied playable mountain trip.
- **The Fifth Slide.** Our preferred independent small experiment. Try three masks on a still first. Require a player to explain which neighbour each position identifies and what remains private. If the same mask protects everyone while revealing every clue, redesign the picture.
- **Third Bell.** Hold until a silent round proves that a spectator can tell when to intervene. The dialogue cannot supply the whole game.

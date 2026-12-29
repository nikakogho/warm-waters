// Owned by the AI & Difficulty team. Every tunable that depends on difficulty lives here. Rationale + measurements: docs/DIFFICULTY.md
// detection   awareness fill-rate multiplier          comms     s a spotter needs to shout before the others know
// enemyDamage damage multiplier (AI applies it)       reaction  s between seeing the player and the first shot
// ramp        s of unbroken sight until full accuracy tokens    enemies allowed to aim to hit at the same time
// flankers / grenades / grenadeCooldown / searchTime  self-explanatory (grenades = total carried by the garrison)
// reinforcements men per alarm wave   reinforceDelay s   sniperCharge s of visible glint before the shot   runnerDelay s before someone runs for the alarm
// playerRegen health regeneration multiplier (player team applies it)
// presence    how often the occupation is met in the street: raids, checks, squads, roof snipers, patrols and convoys (city/army-day.js).
//             Owner's decision 2026-12-29: more of it on the higher levels. How a soldier sees, hits or falls is not touched by it.
export const DIFFICULTY={
 story:{label:'Story',blurb:'For the walk and the view. Guards are slow to notice and shoot wide.',
  detection:.55,comms:2,enemyDamage:.5,enemyAccuracy:.7,enemyHealth:.85,reaction:1.1,ramp:3,tokens:2,flankers:1,grenades:1,grenadeCooldown:30,searchTime:22,
  reinforcements:3,reinforceDelay:30,sniperCharge:3,runnerDelay:10,playerRegen:1.6,presence:.65},
 rebel:{label:'Rebel',blurb:'As intended. Cover matters, mistakes can be survived once.',
  detection:1,comms:1.1,enemyDamage:1,enemyAccuracy:1,enemyHealth:1,reaction:.7,ramp:1.7,tokens:3,flankers:2,grenades:3,grenadeCooldown:18,searchTime:32,
  reinforcements:5,reinforceDelay:22,sniperCharge:2.2,runnerDelay:6,playerRegen:1,presence:1},
 partisan:{label:'Partisan',blurb:'They are awake, they talk to each other, and they aim.',
  detection:1.45,comms:.6,enemyDamage:1.2,enemyAccuracy:1.05,enemyHealth:1.1,reaction:.45,ramp:1.4,tokens:4,flankers:3,grenades:6,grenadeCooldown:11,searchTime:45,
  reinforcements:6,reinforceDelay:16,sniperCharge:1.6,runnerDelay:3,playerRegen:.6,presence:1.6}};

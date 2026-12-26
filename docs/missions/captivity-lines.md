# Captivity: tone, and lines to change
2026-12-26. Asked for by the owner: soldiers are mostly not evil, but they do not dare speak up, and some who are evil act on it. The present texts show guards and captives as friends. Keys below refer to `src/story/data.js`, `src/story/lines.js` (mission 1) and `src/story/stairs.js` (mission 2, on another branch and still changing). Nothing was edited there.

## What public reports say
Background only. No person's story is retold in the game.
- UN monitors interviewed 203 Ukrainian prisoners of war for a [March 2023 report](https://ukraine.un.org/sites/default/files/2023-03/23-03-24-Ukraine-thematic-report-POWs-ENG.pdf). 173 described torture or ill-treatment in Russian captivity. Beatings on arrival were the most common form. 171 lost much weight, many up to a quarter of it. 123 told of humiliations such as being made to sing or shout slogans, with beatings for mistakes. Few could contact their families. Some were tortured into signing statements they had not made.
- In [March 2024](https://ukraine.un.org/en/node/264368) nearly all of 60 newly released prisoners described torture; most had too little food and no contact with home.
- In [September 2025](https://www.unognewsroom.org/story/en/2838/un-report-civilian-detainees-subjected-to-troubling-patterns-of-torture-and-ill-treatment-since-russia-s-full-scale-attack-on-ukraine/8508) the UN reported that 92 % of released civilian detainees it interviewed spoke of torture or ill-treatment, and that families often cannot learn where a relative is.
- The same reports also record abuses by Ukrainian forces, on a different scale and pattern. For us that supports one rule: cruelty belongs to people, orders and fear, not to a nation.

## Rules
1. **Show traces, not acts.** A splint, a missing tooth, a coat two sizes too big, a list, a stain scrubbed by someone. No torture scene, no gore, nothing sexual.
2. **What they do not say weighs most.** A freed person answers a different question.
3. **The neighbours may joke; nobody jokes about what was done to a prisoner.** A freed person may be dry about himself. A soldier may not be charming about him.
4. **Kindness by a soldier is secret, small, frightened, and not enough.** It never buys forgiveness.
5. **Silence is visible.** Conversations stop. Men look at plates, boots, the sky.
6. **Cruelty has a name and a signature:** Lyutov, his Section, Belsky's ink. Never "they are like that".
7. **Recurring sound:** a tuning fork. Heard before Lyutov is ever seen.

## Mission 1, The Baths
| Key | Now | Replace with |
|---|---|---|
| `cast.otar.bio` | "...Says it was an accident both times." | "Mekise at the baths for forty years. Arrested for washing Major Belsky with cold water. He will tell you about the water. He will not tell you about the week." |
| `cast.luka.bio` | "...until somebody asked him to play." | "Conservatory student, second-year bassoon. Carried messages in the case until a checkpoint opened it. Has signed something. Will not say what." |
| `cast.belsky` role, bio | "Outpost commander ... Polite, tired, and signs..." | Role: "Supply and residents". Bio: "A tidy man who was given a neighbourhood. Signs every detention order in his own good ink, and has never asked what happens next." |
| `intro.cage` shot and lines | Otar "back straight, sleeves still rolled up"; "He used cold water. Twice." | Shot: "Otar on an upturned bucket in the cage, back straight. One eye is swollen shut. The guard beside him studies the sky." Lines: "My father scrubbed backs here for forty years. Last week they gave him the Major's." / "He used cold water. He has been in there for six days." |
| `notes.otar` body, remark | Joke about the pipe and the Major; asks for his mitt daily | "Occupation: bath attendant. Offence: cold water, second occasion.\n\nDay 1: refused to sing. No bread. Day 2: refused. Handed to the Order Section. Day 3: sang. Lt. Col. Lyutov notes that he was flat.\n\nProperty taken: one scrubbing mitt." Remark: "He never sang in his life. Not even at weddings." |
| `notes.letter` (Private Lomov) | An old man teaches him backgammon through the bars; eleven cigarettes | "Mama, it is warm here and I am well.\n\nThere is a cage on the square and I stand by it at night. On Tuesday I put half my bread on the ground next to it and looked the other way. In the morning it was gone. Now I am afraid somebody counted the bread. That is all I did. Please don't tell Papa it was only half." Remark: "Half a loaf, and he's shaking. That's how they keep everyone else quiet." |
| `notes.bassoon` | The sad and nice recital at the checkpoint | Title "Confession, for signature". "I, the student, regret my ingratitude and my wrong opinons. The long case held a signal instrument. I was not hit.\n\nBelow, in a different hand, a signature that slides off the line." Remark: "It's a bassoon. And he can spell 'opinions'." |
| `RADIO.otarFree` | "You're thin." ... "They took my mitt." | O "You're thin." T "Papa. Your hands." O "They're only hands. Is the water on?" |
| `RADIO.lukaFree` | "Is my bassoon..." | L "I signed it. Tell them I signed it, I'm sorry, I signed..." T "Luka. It's me. Go. Stay low." L "Is he here? The one with the fork?" |
| `RADIO.zairaFree` | "Is that my tablecloth in your bag?" "The good one?" | Z "They took my bread every morning. We could smell it." T "Can you walk?" Z "Is that my good tablecloth?" T "It's a flag now." Z "Then walk faster." |
| `RADIO.captivesAll` | "...It's nothing, I have something in my eye." | "Three out. There were eleven names on that cage since New Year. I wrote them all down. Come on. Come on, the kettle's on." |
| `TALK.backgammon` | Guard owes the old man eleven cigarettes | id `bread`: "Did you give him something?" / "No." / "There were crumbs." / "Birds." / "The Section counts, you know." / "I said birds." |
| `TALK.bath` | "...trying to get arrested by him ever since." | id `fork`: "Is he coming today?" / "Who?" / "You know who." / "Don't say it out here." / "I heard the fork last night. From the cellar." / "You heard a pipe." / "Yes. A pipe." |
| `TALK.phone` | "A woman here charges us triple. No, she's right to." | "No, Mama, it's warm." / "Yes, we have bread. A lot of bread." / "No, I don't know who bakes it. I can't talk about that." / "Soon. They said soon." |
| `TALK.supra` | Ends in happy tears at a neighbour's table | Keep up to "They don't know my mother." Then: 1 "Don't put that in the log." 0 "They took the son in autumn. The same house. I held the door." 1 "Really don't put that in the log." |
| `PA[5]` | "Backgammon with detainees is not permitted. Losing to them..." | "Choir practice for detainees is at six. Residents are asked not to stand at their windows during choir practice." |
| `PA[3]` | The cat has been informed | Keep. Belsky may be absurd about cats, not about captives |
| `barks.manDown` "Petya? Petya!" | Private Pyotr Lomov must live to the winter mission | "Senya? Senya!" (Petya in `suspicious` can stay: he is only talked about) |
| `deathLines` "Otar moves one backgammon piece and waits." | | "Across the square a tuning fork rings, and nobody asks what for." |
| `loadingTips` "Free the captives whenever it is safe. They know when to keep their heads down." | | "Free the captives when it is safe. They have learned to keep still. Give them a moment." |
| `outro.supra` shot | Otar lifts a glass | Add: "He holds it with both hands. Everybody notices. Nobody says so." The toast joke stays: it is his and theirs |

**Belsky must survive the baths.** Today the officer on the square is Belsky, the mission needs every soldier defeated, and `Order No. 131` in "The Stairs" is signed by him afterwards. Smallest fix: the man on the square is his adjutant.
| Key | Replace with |
|---|---|
| `RADIO.tagOfficer` | N "That's the Major's adjutant. He works the loudspeaker for him." T "And the Major?" N "Behind his blinds. He doesn't like to watch." |
| `RADIO.officerDown` | N "The adjutant's down. The loudspeaker has gone quiet." T "And Belsky?" N "His car left by the river road. He took the ink." |
| `outro.bridge` | Same shot; one car door opens and Belsky looks across. Tako's line stays |
| `intro.loudspeaker` shot | Belsky at a window above the loudspeaker, not below it |

## Mission 2, The Stairs
| Key | Now | Replace with |
|---|---|---|
| `mission.brief` | Radios only | Add after the first sentence: "Two people who argued about it have not come home." |
| `intro.beams` second line | "He used to be a sound engineer. Now he listens to us." | "He used to be a sound engineer. He hears everything. He says he only writes it down." |
| `notes.letter` ending | "...The Captain saw. He said nothing. Then he said the ears were good." | "...The next evening the shutters there were closed. I asked the Captain. He said he had only reported the rabbit." Remark: "She's at her aunt's. He doesn't know that. Let him not sleep." |
| `notes.transcript` | Recipe | **Keep.** It becomes the message to Vakho. Change the remark to: "Her lobio. She reads it out every night at twenty to twelve. I never asked why." |
| `TALK.toaster` | Harmless | Keep; it is about paperwork |
| `TALK.listening` ending | "That we look thin." | 1 "They go through the names. Who's back. Who isn't." 0 "And what do you write?" 1 "Weather and bins." |
| `TALK` new, id `noise` | | 0 "What's on line four? You went white." 1 "Noise." 0 "What sort of noise?" 1 "Somebody reading a confession. Then a fork, and then he reads it again." 0 "Tell the Captain." 1 "The Captain taught me to write 'noise'." |
| `PA[2]` hand animals | "...thank you. That is enough for tonight." | "To the person making animals in the searchlight: please stop. It has to be reported. I would rather not report it." |
| `PA` new, with a tuning fork first | | Lyutov: "Good evening, Sololaki. Tonight, a confession. The author could not come to the microphone." |
| `RADIO.radiosAll` | "Is it. Well. Mind the dial, it sticks." | Add after it: "That one still has the road lines on it. And the ones they forgot." |

Sedov stays a quiet man, but no longer an innocent one: he hears line four and writes "noise".

## Vera Park and the bunker (proposals for that design, not edited)
- Captain Vetrov is the third tired, polite officer. Make him the man who **records** the confessions: jumpy since Lyutov died, burning tapes. The announcer's room with carpets on the walls is where people were made to read.
- "Gia keeps the exchange running, badly, on purpose" stays. Not a cheerful prisoner: he flinches at a dropped spoon, and explains the wiring so as not to explain anything else.
- The first-aid room as holding room: marks on the wall counted in fives, a spoon, a recipe scratched beside the door.
- The sleeping soldier who raises his hands stays. Add one who has left the bolt of the holding room open, and will not say so.

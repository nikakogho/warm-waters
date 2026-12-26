# Captivity: tone, and lines to change
Draft 2, 2026-12-26. Owner's decision: friendly guards are fine and **stay** in the baths. What is missing is the other half: guards who are openly hostile and abusive, whom nobody stops. So this file mostly **adds**. Keys refer to `src/story/data.js`, `src/story/lines.js` (mission 1) and `src/story/stairs.js` (mission 2, on another branch and still changing). Nothing was edited there.

## What public reports say
Background only. No person's story is retold in the game.
- UN monitors interviewed 203 Ukrainian prisoners of war for a [March 2023 report](https://ukraine.un.org/sites/default/files/2023-03/23-03-24-Ukraine-thematic-report-POWs-ENG.pdf). 173 described torture or ill-treatment in Russian captivity. Beatings on arrival were the most common form. 171 lost much weight, many up to a quarter of it. 123 told of humiliations such as being made to sing or shout slogans, with beatings for mistakes. Few could contact their families. Some were tortured into signing statements they had not made.
- In [March 2024](https://ukraine.un.org/en/node/264368) nearly all of 60 newly released prisoners described torture; most had too little food and no contact with home.
- In [September 2025](https://www.unognewsroom.org/story/en/2838/un-report-civilian-detainees-subjected-to-troubling-patterns-of-torture-and-ill-treatment-since-russia-s-full-scale-attack-on-ukraine/8508) the UN reported that 92 % of released civilian detainees it interviewed spoke of torture or ill-treatment, and that families often cannot learn where a relative is.
- The same reports also record abuses by Ukrainian forces, on a different scale and pattern. For us that supports one rule: cruelty belongs to people, orders and fear, not to a nation.

## Rules
1. **Both kinds, side by side.** The man who loses at backgammon and the man who kicks the bucket stand on the same square, and the first one stops talking when the second one arrives.
2. **Nobody intervenes.** Every abusive line has a witness who changes the subject. That is the point, not the abuse.
3. **Show traces, not acts.** Shouting and threats may be heard. No beating is seen or heard as a scene, no torture, no gore, nothing sexual.
4. **What freed people do not say weighs most.** They may be dry about themselves; nobody else jokes about it.
5. **Cruelty has a name and a signature:** Sergeant Kruchin, Colonel Lyutov, Belsky's ink. Never "they are like that".
6. **Recurring sound:** a tuning fork, heard before Lyutov is ever seen.

## Mission 1, The Baths
**New person: Sergeant Kruchin**, 38 (invented), Order Section, grey coat, in charge of the cage. Openly brutal and pleased with it. In play he is the existing soldier `cageGuard`; only his coat, barks and lines are new. Private Lomov ("P. Lomov") is the friendly one and must survive to the winter mission, so no named Petya may be found dead.

### Keep as they are
`cast.*`, `intro.cage` lines, `notes.towels`, `notes.alarm`, `notes.pipes`, `RADIO.zairaFree`, `PA` (all, backgammon and cat included), `TALK.candles`, `backgammon`, `twoweeks`, `supra`, `balcony`, `bath`, `phone`, `cat`, `report`, `deathLines`, `loadingTips`, `outro`.

### Add to `TALK`
```js
 {id:'standing',n:2,l:[[0,'Up. Did I say sit? Up!'],[1,'He\'s sixty-seven, Sergeant. He\'s been standing since midnight.'],[0,'Would you like to stand with him?'],[1,'No, Sergeant.'],[0,'Then what do you see over there?'],[1,'The river, Sergeant.']]},
 {id:'hush',n:2,l:[[0,'So the old man throws a double six, and he looks at me, and he says...'],[1,'Shh. Kruchin.'],[0,'Good evening, Sergeant.'],[1,'Good evening, Sergeant.'],[1,'He\'s gone. What did the old man say?'],[0,'Nothing. I forget.']]},
 {id:'reeds',n:2,l:[[0,'The student had little reeds for his pipe. In a box. I broke them.'],[1,'All of them?'],[0,'One by one. He counted. Out loud, I made him.'],[1,'Ah.'],[0,'You\'re not laughing.'],[1,'No, no. It\'s funny.']]},
 {id:'soup',n:2,l:[[0,'Where does their soup go?'],[1,'Down the drain. Kruchin reads them the menu first.'],[0,'Somebody should say something.'],[1,'Somebody should.'],[0,'Cold tonight.'],[1,'Very cold.']]},
 {id:'fork',n:2,l:[[0,'Is he coming today?'],[1,'Who?'],[0,'With the fork. The Colonel.'],[1,'Don\'t say it out here.'],[0,'The cage goes quiet when they hear it.'],[1,'So do we.']]},
 {id:'cage',n:1,l:[[0,'Quiet in there! Did I ask if you were thirsty? I asked for quiet.'],[0,'Who are you looking at? Nobody\'s coming. Look at them. They\'re all admiring the river.']]},
```
`TALK` picks its soldiers by who stands near. `standing`, `reeds` and `cage` should only be spoken by `cageGuard` as person 0, near the cage (a small new filter, for example `who:'cageGuard'`).

### Add to `barks` (new kinds)
```js
  cage:['Встать! (On your feet!)','Молчать! (Silence!)','Look at the floor. Not at me.','Ask for water again. Go on. Ask.','Stand up when I walk past!'], // cageGuard while calm
  lookAway:['I didn\'t see anything.','Not my post.','Давай отойдём. (Let\'s move along.)','Nice evening. Lovely river.'], // any soldier near the cage, just after a cage bark
```
Cheap way to show it: after a `cage` bark, soldiers within about 15 m turn their backs to the cage for 4 s and a running conversation stops.

### Add to `RADIO`
```js
 cageSeen:{p:3,once:1,ttl:10,v:[[[N,'The grey coat by the cage is Kruchin. He kicks the bucket out from under your father.'],[T,'And the others?'],[N,'They look at the river. They\'ve become very good at the river.']]]}, // when cageGuard is tagged or first seen
```
### Add to `PA`
```js
 'A resident has complained about shouting near the bath square. The resident has since withdrawn the complaint, and moved.',
```
### Extended, friendly part unchanged
```js
  // notes.otar: add before "Property taken"
  'Day 4: made to stand until morning, by order of Sgt. Kruchin. Four men on duty. No remarks entered.\n\n'
  // notes.letter: add before "When I come home"
  'When the Sergeant comes I put the board away and look at my boots. Yesterday he took the old man\'s supper because he had won. Nobody said anything. I didn\'t either.\n\n'
  // notes.bassoon: add at the end
  '\n\nAdded by Sgt. Kruchin: asked again, without the bassoon. The student has signed.'
```
New `remark` for `notes.letter`: "He should have gone home. Or opened his mouth." For `notes.bassoon`: "Signed what?"

### Replace (only where captivity as a whole looks harmless)
| Key | Now | New |
|---|---|---|
| `intro.cage` shot | "...back straight, sleeves still rolled up." | "Otar on an upturned bucket in the holding cage, back straight, sleeves still rolled up. One eye is swollen shut. A sergeant in a grey coat kicks the bars as he passes; two soldiers study the river." |
| `RADIO.otarFree` | "You're thin." / "Did you see my mitt?" | `[[[O,'You\'re thin.'],[T,'Papa. Your eye.'],[O,'I fell on a sergeant. Did you see my mitt? They took my mitt.']]]` |
| `RADIO.lukaFree` | "Is it over? ... Is my bassoon..." | `[[[L,'Is he gone? The one in grey?'],[T,'Go. Stay low.'],[L,'I signed something. Tell them I signed it. Is my bassoon...'],[T,'Later, Luka. Go.']]]` |
| `RADIO.captivesAll` | "All of them out. ... something in my eye." | `[[[N,'Three out. There were eleven names on that cage since New Year. I\'m going to put more water in the kettle.']]]` |
| `RADIO.officerDown`, `tagOfficer` | Belsky | See below, for the plot |
| `barks.manDown` | "Petya? Petya!" | "Senya? Senya!" (Petya is Lomov, who lives) |

**Belsky must survive the baths.** Today he is the officer on the square, every soldier there must be defeated, and `Order No. 131` in "The Stairs" is signed by him afterwards. Smallest fix: the man on the square is his adjutant.
```js
 tagOfficer:{p:3,once:1,ttl:8,v:[[[N,'That\'s the Major\'s adjutant. Look how he folds that towel.'],[T,'And the Major?'],[N,'Behind his blinds. He doesn\'t like to watch.']]]},
 officerDown:{p:4,ttl:10,v:[[[N,'The adjutant\'s down. The loudspeaker has gone quiet.'],[T,'And Belsky?'],[N,'His car left by the river road. He took the ink.']]]},
```
`intro.loudspeaker` shot: Belsky at a window above the loudspeaker. `outro.bridge` shot: a car door opens on the far bank and he looks across.

## Mission 2, The Stairs
**Keep:** the friendly material, including the rabbit in the searchlight, the recipe, the toaster and Sedov's announcements.
```js
 // TALK, add
 {id:'noise',n:2,l:[[0,'What\'s on line four? You went white.'],[1,'Noise.'],[0,'What sort of noise?'],[1,'Somebody reading a confession. Then a fork. Then he reads it again.'],[0,'Tell the Captain.'],[1,'The Captain taught me to write "noise".']]},
 {id:'door',n:2,l:[[0,'The heavy one put his boot through a radio last night. In front of the children.'],[1,'It was on the list. He was collecting it.'],[0,'He laughed.'],[1,'What did you do?'],[0,'I gave them a receipt.']]},
 // PA, add, after the sound of a tuning fork
 {by:'Colonel Lyutov',text:'Good evening, Sololaki. Tonight, a confession. The author could not come to the microphone.'},
 // RADIO.radiosAll, add after "Mind the dial, it sticks."
 [N,'That one still has the road lines on it. And the ones they forgot.'],
```
Only replacement: `mission.brief`, after the first sentence: "Two people who argued about it have not come home." Optional, for the thread of the missing son: `notes.transcript.remark` "Her lobio. She reads it out every night at twenty to twelve. I never asked why."

## Vera Park and the bunker (proposals, its file is not edited here)
- The announcer's room with carpets on the walls is where people were made to read confessions. Captain Vetrov records them. He could be less like Belsky, Sedov and Ostrovoy: jumpy since Lyutov died, burning tapes.
- Gia still keeps the exchange running badly on purpose, and flinches at a dropped spoon.
- Holding room: marks on the wall in fives, a recipe scratched beside the door.
- One hostile guard and one who has left a bolt open and will not say so.

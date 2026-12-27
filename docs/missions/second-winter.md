# The Second Winter (მეორე ზამთარი): story and design
Draft 3, 2026-12-26: villain, new date, and the silent ending after the owner's reviews. This is a design; the ski and snow prototype is separate. The plot of the whole game is in `../STORY-ARC.md`, the tone of captivity in `captivity-lines.md`. Files: `second-winter-text.js` (all words), `second-winter-map.svg` (top view), `second-winter-slope.json` (the slope as numbers). Numbers marked (e) are estimates or computed with a simple formula, never played.

## 1. Story
**In short.** April, five weeks after the baths. Winter comes back and buries the mountain road. On the old exchange set that Tako carried home from "The Stairs", Nanuli hears a line ringing: a prison bus is trapped in an avalanche gallery, eight prisoners and a commandeered driver. Their guards walked away. The brigade knows they are there. Colonel Lyutov will blast the slope down on them at 19:30, because nine buried people cannot tell anyone what his section does. Tako rides up, pulls the firing key, shuts the gas, outruns the last slide, and finds Lyutov at the door with a firing line. He gives the order. The soldiers hesitate. In that moment she can shoot him. Then the soldiers, without a word, look down and start digging.

**Why the brigade is there.** The road is its land link home, and whoever controls the slope controls the road. The resort gives beds, heat, a lift and a mast.

**The villain: Lieutenant Colonel Rodion Lyutov**, 52, head of the brigade's Order Section (all invented). White sheepskin, a medal he awarded himself, a tuning fork he taps before he speaks. He makes prisoners sing for their bread and calls them his choir. He is tone-deaf, and in three years nobody has dared to tell him. That is the joke, and it is also the subject: a dozen armed men who will not say "you are flat" will not say "there are people in there" either.
- *Comic:* the vanity, the fork, the "perfect pitch confirmed by everyone I have asked", the same spelling mistake in every confession he writes for others.
- *Not comic:* what he does. A soldier loses fingers singing without gloves. Vazha's face. Eight identical confessions. Nine names marked "transferred north", dated tomorrow. The music stops when he acts.
- *Planted here:* the terrace scene in the intro, Vazha's bruise, his voice stopping the lift, two loudspeaker lines, four papers. *Planted earlier:* the baths and "The Stairs" (`captivity-lines.md`).

**Everybody else knew.** Zimin wrote it down and stopped. Ostrovoy said "perhaps tomorrow?" and then "Yes, Colonel". Lomov looked at his plate. Belsky signed an order that carefully asks nothing. The ending does not forgive them and does not explain them: they say nothing, before or after. Maro says one sentence, "We knocked for three days", and nobody answers. What they knew stands in two papers the player may have read.

**Tako and Nanuli.** Eteri met a man in a cellar "under a park" who told a recipe through the wall: Nanuli's son Vakho, taken two years ago. Nanuli never told Tako. This is the first crack between them and the road to Vera Park.

### People and voices
| Who | Voice |
|---|---|
| **Tako**, 34 | Hunted now. "Nobody ever looks at the plumber." A cross-country racer on downhill skis |
| **Nanuli**, 71 | Exact, bossy about food, short when afraid. At the end, for once, no joke |
| **Lyutov** | Warm, musical, delighted with himself. Never shouts. Threats sound like praise |
| **Captain Ostrovoy**, 44 | Voice only. The perfect host of a hotel with no guests. Half-sentences that die |
| **Corporal Zimin**, 23 | Only in his log. The entries get shorter, then stop |
| **Private Lomov**, 20 | Only in his letters. In all three missions so far. Never speaks aloud here |
| **Vazha**, 61, lift mechanic | Lift bells. The only one who told Lyutov he was flat |
| **Maro**, 44, driver | Runs the gallery like a bus. No panic, no small talk with soldiers |
| **Eteri**, 66, geography teacher | Describes the cellar exactly, "does not describe the rest" |
| **Belsky** | Signature and one phone call |

### Facts checked, and how we bend them
- Gudauri is at about 2,200 m on a south-facing plateau, on the military road, about 120 km north of Tbilisi ([Wikipedia](https://en.wikipedia.org/wiki/Gudauri)).
- Lifts run from about 1,990 m; the Kudebi chair climbs 328 m over 1,230 m ([resort](https://gudauri.com/about/ski-lifts.html)). Ours climbs 181 m over 571 m.
- The Gudauri-Kobi road often closes in winter for avalanche danger ([Agenda.ge](https://agenda.ge/en/news/2019/123)), with traffic sometimes allowed only through [avalanche protection tunnels](https://1tv.ge/en/news/traffic-to-move-through-avalanche-protection-tunnels-at-gudauri-kobi-section/). OpenStreetMap shows such tunnels directly west of the ski area, so a gallery below the slope is true to the place. A new 9 km tunnel bypass [has been reported open](https://bm.ge/en/news/9-km-long-tunnel-connecting-kvesheti-kobi-opens); in our present it is not in use.
- Remote avalanche systems (24 units) were installed from 2019 ([maker's page](https://mnd.com/en/references/gudauri)). Our "gas cannons" are an invented type: no brand, and the hand-firing procedure is fiction.
- **April snow is real here:** the same road was closed to all traffic for avalanche danger on [10 April 2026](https://caliber.az/en/post/road-to-russian-georgian-border-closed-again), and the ski season is usually given as December to mid-April or April. The weather in the mission (a late storm, wind, about -8 °C) is our choice, not a record.
- **No forest.** The slopes are above the tree line. We have one planted belt of small pines low down, and otherwise rocks, poles, fences and drifts.
- **Gergeti church cannot be seen from here.** I checked sight lines with coarse (30 m) public height data from three high points: ridges rise 260 m or more above the line. Leave it out. Mount Kazbek does show from two of the three (Sadzele West and the Kobi pass lift top, not Kudebi): use it as the one landmark peak.
- **A real accident:** on 16 March 2018 a Gudauri chairlift ran backwards and injured about ten people ([Al Jazeera](https://www.aljazeera.com/news/2018/3/19/georgia-tries-damage-control-as-gudauri-accident-video-goes-viral)). Our lift only stops. It never runs back, nobody is thrown off, and lift, hotel and piste names are invented.
- Sun, computed for mid-April: about 15° high at 18:20, 7° at 19:05, sets about 19:40 in the west-north-west. Low warm light from the right on the way down.
- The prison bus, the order and the firing are fiction. No real place of detention or case is shown.

## 2. The mission
Length 18-23 minutes the first time (e). Skiing is required: the lift is dead after the key is pulled, she wears ski boots (1.1 m/s, no sprint), and the 465 m to the gas house would take 7 minutes on foot against a 5 minute limit.

| # | Beat | Time | What happens | Save |
|---|---|---|---|---|
| 0 | Intro | 0:57 | Road, telephone, gallery, Lyutov's choir | |
| 1 | Out of the boiler room | 2:30 | Coal hatch, hotel yard, 3 soldiers. Teaches footprints: cross fresh snow, or use the trodden path. Patrol hut: stove, flare gun | |
| 2 | Lower station | 0:40 | Vazha and his bruise, skis, the bell | yes |
| 3 | Lift ride | 3:15 | Section 3 | |
| 4 | Top station | 4:00 | 6 soldiers. Pull the key at the panel. Optional: radio in the mast hut, papers | on arrival, and with the key |
| 5 | First descent | 1:00-2:00 | Learn to ski, 5:00 clock. Two skiers follow if she was seen | |
| 6 | Gas house | 1:30 | 3 soldiers. Shut the feed, open the vent: a fitter's job, 4 s each | yes |
| 7 | The chase | 1:00-1:30 | One cannon was already full; Lyutov fires it at her. Slide behind, skiers and a snowmobile beside | |
| 8 | The door | 0:25, or up to 2:30 | The order and the hesitation, below | on arrival |
| 9 | Digging | 0:40 | Playable, no fight, no talk | when he falls |
| 10 | Outro | 1:07 | | |

### The last scene: "On my note"
**Place.** The run-out ends at the road beside the gallery's east door, packed with snow. A stuck plough 21 m from the door is cover. Lyutov stands on the step of the piste machine on the road, about 70 m from the plough. Four soldiers, Lomov among them, stand in a row beside him, and two men of his own Section, in grey coats, behind him. Coordinates: `arena` in the JSON. She arrives, steps out of the skis, and has full control throughout. A hunting carbine lies on the plough's step, so nobody stands here without a weapon that reaches.

**Trapped people are never shot at.** They are not in the scene until the door is dug: concrete and three metres of snow lie between them and every bullet. We hear knocking. The player shoots along the road, away from the door.

**The moment**
| Time | What happens |
|---|---|
| 0-12 s | "Good evening! One woman at the door, nine mistakes behind it. We shall correct all ten." "Rifles." The four raise them halfway. "On my note." |
| 12 s | *Ting.* He holds the fork up beside his ear, eyes closed, listening. The note rings and slowly fades |
| **12-20 s: the hesitation** | The rifles stay half raised. Nobody aims, nobody lowers. One looks at the next man, one at the snow, Lomov at the door. **The window is as long as the note:** 8 s on Rebel, 12 on Story, 6 on Partisan |
| The note dies | He opens his eyes. The window closes |

He can also be shot earlier, in mid-sentence. The result is the same.

**How it reads without a prompt.** Everything stops except him: the wind drops, the engine idles down, the music is gone, the knocking pauses. He is the only white figure, upright on the step, in the machine's lamp, standing still. The soldiers' eyes go to him and never to her. The fading note is the clock: one hears time running out. No marker, no slow motion, no "shoot" text; the objective, set on arrival, says only "Stop Colonel Lyutov". Nanuli says nothing.

**If the player shoots and hits:** he falls. Go to *Silence*. A body hit anywhere kills here; it is about the choice, not about aim.

**If the player waits, misses, or shoots someone else first**
- The four still do nothing. They let the rifles sink and step back against the snowbank, out of the line of fire, and stay there. They neither help her nor him.
- Lyutov ducks behind the machine's steel plate: "No? Must I do everything myself? Driver. Close that door." His two men open fire at Tako, and mean it. The machine drives at the door to bury it for good: 85 m in 90 s.
- So a missed moment becomes a real fight, with a second chance: shoot the driver through the slit in the plate, blind the cab with a flare (10 s), or pull Lyutov off the step in a gust. He leans out about every 10 s, and steps out whenever the machine stops. A stopped machine starts again after 15 s while one of his men lives. Now he has health 160 and a deadly pistol.
- If the machine reaches the door, it goes dark in there; we hear it on the telephone and see nothing. The mission fails and restarts at the order.

**His two men.** When he falls in the moment, they look along the row for someone to give the next order. Nobody does. They walk off up the road, then run. If they are already fighting, they drop their guns and run. Shooting at them as they go is possible and earns nothing.

**Silence**
1. The fork rings once more on the ice. Four seconds of nothing.
2. The radio on the machine: Ostrovoy, politely: "Colonel? The order stands, I assume?" A pause. "Hello?" Nobody picks it up. The silence that served Lyutov now works the other way.
3. Nobody looks at Tako. The soldiers look down. One lays his rifle in the snow, then the others. They take shovels from the plough and start digging. No word, no nod, no music.
4. The player digs too: hold [E], 5 s. Beside her only shovels and breath.

**If the player shoots soldiers of the row**
- *Before Lyutov falls:* possible, they are armed, but they never fire. It counts as "someone else first". Nanuli: "He hadn't raised it." "He might have." "Yes. He might." The goal *One man* is lost and there is one shovel fewer.
- *All four dead:* Tako digs alone, 15 s. Nobody says anything about it. The outro uses the same shots without them.
- *After they have looked down:* same rule as civilians, the mission fails ("He had a shovel in his hands.") and restarts after Lyutov's fall. The weapon lowers by itself and must be raised on purpose, so it cannot happen by reflex.

**Checkpoints.** One on arrival; from the second try the scene starts at "Rifles." One when he falls.

### Three routes where it matters
**At the top station:** (1) stay on to the ramp, fast and seen; (2) slip off 20 m early beyond pylon T8 into the drift and come round below the cornice; (3) the maintenance ladder and catwalk under the station into the wheel room.

**First descent, top to gas house (drop about 108 m):**
| Route | Length | Mean gradient | Character |
|---|---|---|---|
| A Piste 4 | 465 m | 23 % | Wide, easy to control, in view |
| B Back gully | 404 m | 27 % | Deep snow, about 30 % slower, nobody looks there |
| C Under the lift | 337 m | 32 % | Three drops of 2-3 m, pylons, passes the track patrol |

**Second descent, gas house to gallery (drop about 105 m):**
| Route | Length | Mean gradient | Character |
|---|---|---|---|
| A Step and gully | about 495 m | 21 % | Narrow, fast, the intended line |
| D Groomer road | 523 m | 20 % | Safe from the slide, but the snowmobile's ground |
| E Slide path | 401 m | 26 % | Shortest, open, and the slide runs down it |

## 3. The lift ride
- Chair arrives every 6 s (24 m apart at 4 m/s; 1 m/s inside the stations). [E] to sit, free look, binoculars and tagging allowed. Ride about 2:35 plus one stop.
- What you see, in order: hotel yard and the groomer (T1-T2), gas house and its guards (T3-T4), two men walking the track below (T5), the top post and mast (T6-T8). The view gives away all three later fights.
- **The stop,** between T5 and T6, feet about 6 m above the snow, 35 s. Lyutov halts the lift because he wants "to hear the mountain", and names the note. It is wrong and everyone agrees. The patrol passes underneath with a lamp. [C] lies flat along the seat: only the seat is visible. Movement, shooting or standing out fills their awareness. A gust at second 20 helps.
- If seen: the top post waits for her at the ramp, routes 2 and 3 still work. No instant failure.
- One bell go, two bells stop: a sound the player learns here and hears again.

## 4. The slope
![Top view](second-winter-map.svg)

Metres. x east, z south, y up; lower station (0, 40, 0), upper station (30, 221, -570). Lengths are horizontal. Total 995 m long, 220 m of drop, mean 22 %. Centreline every 10 m, arcs, pylons and side routes are in the JSON. The sketch and JSON are generated from the same numbers.

| Id | Section | Length | Width | Gradient | Drop | Turns (tightest radius) | Speed at end, tuck / upright (e) | Jumps, trees, posts |
|---|---|---|---|---|---|---|---|---|
| P0 | Top yard | 40 | 26 | 6 % | 2.4 | Straight | 2 / 2 m/s, push | Skis on. Station, mast hut, 5 soldiers |
| P1 | Ridge traverse | 95 | 16 | 14 % | 13.3 | One gentle left | 10 / 8 | Rope and poles on the left, drop on the right. 1 ski soldier. Tutorial section |
| P2 | The Bowl | 140 | 60 | 32 % | 44.8 | One long right, 57 m | 21 / 15 | Optional lip J1. Open, no cover, 6 rocks |
| P3 | Three bends | 190 | 28 | 25 % | 47.5 | Right, left, right, 41 m | 21 / 13 | Lift crosses at s 448, T5 near the edge. Snow fences as cover |
| P4 | Bench | 75 | 22 | 9 % | 6.8 | Nearly straight | 16 / 7 | Gas house, 3 soldiers, generator, stove |
| P5 | The Step | 60 | 40 | 44 % | 26.4 | Gentle left | 22 / 16 | Jump J2 at the top edge |
| P6 | Gully | 155 | 16 | 28 % | 43.4 | Left, right, left, 53 m | 22 / 14 | Banked walls 3-5 m, jump J3 |
| P7 | Pine belt | 130 | 45 | 20 % | 26.0 | Right, then left | 19 / 11 | About 60 pines, 2-4 m high, 3 lanes at least 6 m wide |
| P8 | Run-out | 80 | 50 | 10 % | 8.0 | Gentle right | 15 / 7 | The slide stops here. Road signs, half-buried fence |
| P9 | Gallery roof | 30 | 30 | 5 % | 1.5 | Straight | 13 / 5 | Hockey stop, 3 m bank down to the road and the door |

**Speeds** come from gravity, snow friction 0.06 and air drag 0.0043 (tuck) or 0.011 (upright), rolling start, no turning loss or falls. Whole run about 80 s tucked, 113 s upright. The prototype's tuning replaces them.

**Jumps** (flight distance = 2v²cos²α(tan α + slope)/g):
| Id | Where | Lip | Lands on | Flight |
|---|---|---|---|---|
| J1 | s 215, side of the Bowl | 0° | 32 % | 17 m at 16 m/s |
| J2 | s 540, top of the Step | 0° | 44 % | 3 m at 6 m/s, 13 m at 12 m/s |
| J3 | s 700, gully | 6° up | 28 % | 25 m at 18 m/s |

Keep 35 m straight and clear behind J1 and J3.

**Lift.** 571 m across, 181 m up, cable about 600 m, 50 chairs on the loop. Cable 11 m above ground at pylons; feet about 6 m up mid-span.
| Pylon | Along the line | x, z | Ground y |
|---|---|---|---|
| T1 | 25 | 1, -25 | 42.5 |
| T2 | 100 | 5, -100 | 65.1 |
| T3 | 175 | 9, -175 | 91.4 |
| T4 | 232 | 12, -232 | 111.4 |
| T5 | 310 | 16, -310 | 132.8 |
| T6 | 385 | 20, -384 | 158.9 |
| T7 | 460 | 24, -459 | 188.0 |
| T8 | 530 | 28, -529 | 213.8 |

**Why these numbers.** 25-45 % is red to black by [common European grading](https://en.wikipedia.org/wiki/Piste), so it feels steep without cliffs. Sections change every 4-10 s at speed, so there is always a decision. Nothing in the run is flatter than 9 % except the start and finish, so nobody gets stuck. Radii of 41 m or more keep a full-speed turn near 1 g. A real descent is several kilometres; one kilometre is as much as we can dress by hand. The area is about 560 x 760 m, larger than the baths but mostly open snow. T4 stands by the bench entry: pad it.

## 5. Snow as the main mechanic
Starting values, all to be tuned.
| Rule | Player | Soldiers | Numbers |
|---|---|---|---|
| Footprints | Fresh snow records every step. Trodden paths, piste and soldiers' own prints do not | A patrol that crosses a trail within 6 m (3 m without a lamp) follows it for up to 60 m, suspicious, not alarmed | Lasts 180 s, 40 s in wind |
| Groomer | Walk behind the piste machine: it erases tracks and hides you | Driver looks ahead only | 1.5 m/s loop on P3-P4, then parked |
| Whiteout | Move, cross open ground, lose pursuers | Sight x0.35, hearing x0.4; they stop and hold the rope | 20 s in every 90 s; wind rises 3 s before |
| Warmth | Below 30: more aim sway, slower reload. Refill at stoves, engines, the bus | They gather at stoves: predictable, and a target | 100 lasts about 5 min standing, 10 min moving; full in 10 s |
| Breath | Shows in the cold and in lamplight; the scarf hides it when still and crouched | Their breath gives them away behind a drift | Within 12 m |

Warmth never kills on Story and Rebel. Tools from other missions still work; mines and tripwires need a packed surface.

### Enemies
| Role | Gear | Behaviour | Count |
|---|---|---|---|
| Rifleman (exists) | Rifle, winter smock | As now, slower in deep snow | 6 |
| Tracker (new) | Lamp, rifle | Follows footprints first | 2 |
| Flare man (new) | Flare gun, radio | Replaces the alarm posts: one flare lights 40 m for 25 s and calls the skiers. Deal with him first | 2 |
| Mast sniper (exists) | Bolt-action rifle | Watches the lift's last third | 1 |
| Heavy (exists) | Machine gun | At the gas house stove | 1 |
| Lieutenant (officer, exists) | Pistol | Calls reinforcements if a flare man is alive | 1 |
| Ski soldier (new) | SMG, one hand | Follows the piste line, brakes to shoot, can fall and be left behind | 1 + 4 in the chase |
| Section man, grey coat (new look, existing rifleman) | Rifle | Loyal to Lyutov. Fires only if the moment passes; runs when he falls | 2 at the door |
| The row (new behaviour) | Rifle, then shovel | Hesitates, never fires, says nothing, digs after Lyutov | 4 at the door |
| Lyutov (new) | Pistol, tuning fork, loudspeaker | Only in the intro, by voice, and at the door | 1 |
| Snowmobile pair (new) | Driver and gunner | Groomed snow and road only; loud, one lamp; crashes, does not explode | 1 |

Fourteen at the start: 3 at the base, 2 on the track, 6 at the top, 3 at the gas house. The soldiers of the terrace choir are inside the hotel during play. In the chase at most 3 pursuers are close at once.

### Weapons that first appear here
- **Club rifle** (bolt-action, from the hotel's ski-club cabinet). Must differ from our scoped Hunting Carbine, which is already bolt-action: iron aperture sight, light, fast straight-pull bolt, 5 rounds, fires during a straight glide. It is close to what she raced with. Start: damage 70, 0.55 s cycle.
- **Flare gun** (patrol hut, 3 flares; more from flare men). Blinds, lights a whiteout, draws soldiers to where it lands, sets fuel alight.
- Loadout: suppressed pistol and rocks. A fitter would not arrive with an arsenal; the pistol comes from the hotel yard, or she carries it if we want less friction.

### Skiing and fighting
Pistol or flare gun one-handed at any speed, wide spread while carving. Rifle only when gliding straight or stopped. A knock-down takedown while passing within 1.5 m. A fall costs 2 s and all speed, not health, unless above 18 m/s.

### Failure and checkpoints
Fails: she dies; a civilian, or a soldier who has started digging, is hurt; the firing clock runs out; the slide catches her; the machine buries the door. The slide restarts from the gas house, never earlier. Saves: lower station, top arrival, key, valves, gallery, Lyutov's fall. A restart on the slope always gives 3 s standing still.

### Difficulty
| | Story | Rebel | Partisan |
|---|---|---|---|
| Time from key to valves | 6:00 | 5:00 | 4:00 |
| Slide speed (starts 70 m behind at s 600) | 14 m/s | 17 | 19 |
| Seconds of slack for that stretch, tuck / upright (e) | 12 / 3 | 7 / -1.5 | 5 / -4 |
| Ski pursuers | 2 | 4 | 5 |
| The hesitation lasts | 12 s | 8 s | 6 s |
| Machine reaches the door in, if it starts | 120 s | 90 s | 75 s |
| Footprints last | 90 s | 180 s | 240 s |
| Warmth | Slow | Normal | Fast, hurts at zero |
| Steering help | Strong | Light | Off |

So on Rebel you must tuck for part of the way. Whether that feels tense or unfair needs a player.

### Optional goals and replay
Optional: undetected until the key is out, the brigade's radio, six papers. Replay: *Fresh snow* (undetected to the gas house), *Dark sky* (no enemy flare), *One man* (nobody dead but the Colonel), *On both feet* (no falls), *Better than forty-first* (under 16 minutes), *The hard way* (Partisan).

## 6. Designs from Half Breath
**What I saw.** The site runs. I looked at the menu, settings, credits, the 12-second title clip of "Thin Air" and four title stills. I did not play (first start downloads about 294 MB). The owner knows the game, says it has no skiing, and wants no further study. Rows marked * rest on earlier notes in ROADMAP 3b or on its credits list only.

| Take | Seen | In our game |
|---|---|---|
| Low sun, two-colour snow | Warm cream where lit, deep blue in shade, almost no grey | The look for beats 4-8. Ours is an April evening, a little pinker, with lamps coming on |
| Your own shadow | The title shot is only the hero's shadow with a rifle on the slope | First seconds after leaving the lift, and long shadows that give away people behind drifts |
| One sharp peak | A single pyramid summit anchors every view | Kazbek, always up-valley, so the player knows which way is down |
| Crusty snow surface | Fine lumps and a few sparkles, not smooth white | Snow material: grain near, broad drifts far |
| Wind wisps | Faint blown snow at a ridge edge | Spindrift on the cornice; it also announces a gust |
| Mission card | Title, one sentence, three facts ("06:40", "Hard wind", "600 m range") | Our mission select: "18:20 / Gusts / 1 km descent" |
| Settings that explain themselves | One sentence under the list says what the choice does; camera movement as a percentage | Add a camera-movement slider for skiing and one-line explanations |
| Narrow route, rich detail * | Detail concentrated near the path | Dress a 30 m band along the centreline |
| Scenery painted over his own renders * | Credits | Our far peaks, from height data, with a painted layer |
| Real choughs, crunches, wind * | Credits | Sound list below |

**Not taken:** his mission, story, characters, text, sniper dialling, name or logo.

**Credit wording (owner's decision: the website, no personal name):** "Snow light, mission card and settings ideas after *Half Breath*, https://half-breath.kviskr.workers.dev/, used with permission." Below it, each source from its credits list that we really use, in its own licence wording. Sources we do not use are not listed.

### Third-party material on his list
His permission does not cover these. Each needs its own terms. Licences are as stated in his credits unless linked.
| Material | Licence | Needed from us |
|---|---|---|
| Snow crunch 01-03 (luminadii), choughs (dobroide x3), raven (KVV_Audio), avalanche (mystiscool), carabiners (Benboncan, Huggy13ear), Greenland wind (jeo); Freesound | CC BY 4.0 | Author, title, link, licence, "changed" |
| Free Firearm Sound Library | CC0 | Nothing; thank them |
| Sonniss GDC bundle | Own licence | I did not find the official text. Read it first; keep raw files out of the repository |
| Poly Haven, ambientCG snow, rock, leather | CC0 | Nothing |
| Microsoft Rocketbox | MIT | Licence text; we already use it |
| Vehicles and props (Sketchfab), e.g. KamAZ 5330 by Brout, PAZ-3205 by oldkestas, "Buchanka Snow Glider" by Mateusz Woliński, sandbags by capus.design | CC BY 4.0 | Author, title, link, licence, changes; remove plates and brands |
| swissALTI3D, SWISSIMAGE | Free with source credit ([terms](https://www.swisstopo.admin.ch/en/terms-and-conditions)) | Not needed: we use Georgian ground |
| Kimodo (motion) | Per model: [SOMA and G1](https://huggingface.co/nvidia/Kimodo-SOMA-SEED-v1.1) allow commercial use, [SMPL-X](https://huggingface.co/nvidia/Kimodo-SMPLX-RP-v1) is research only | Pick an allowed model. Possible source for ski poses |
| Pixal3D (MIT), DINOv3 (own licence), FLUX.2 klein 4B and Z-Image-Turbo (Apache 2.0) | As listed | Only if we use the tools ourselves |

## 7. Data to download later (nothing downloaded)
Sizes marked (e) are estimates.
| What | Source | Area | Size |
|---|---|---|---|
| Heights, 30 m | Copernicus GLO-30, tile `Copernicus_DSM_COG_10_N42_00_E044_00_DEM.tif` in the public bucket `copernicus-dem-30m`. The tile is there | One tile, 42-43° N, 44-45° E: covers play area, Kazbek and the skyline to about 37 km west and over 40 km east | 41.7 MB. A cut-out for the resort is under 1 MB (e) |
| Road, tunnels, lifts, pistes, buildings | OpenStreetMap or Overture, as tools/geo does now | 42.465-42.520° N, 44.455-44.525° E | under 5 MB (e) |
| Snow surfaces | Poly Haven `snow_02`, `snow_03`, `snow_field_aerial`, 2K | - | 10-30 MB each (e) |
| Sounds | The Freesound items above | - | under 100 MB (e) |

**Done 2026-12-27** (tools/geo/winter.py, src/winter/heights.js): the slope below was fitted onto the real ski area and its heights now follow the real ground (3 m rms along the piste, 9 m at most), so the heights and gradients in section 4 are the first draft, not the built slope. Kazbek is not visible from this place. 30 m heights are only good for the far view and the general lie of the land. The play slope comes from the table above, set into it. Credits: OpenStreetMap contributors (ODbL), and the Copernicus DEM notice; copy its exact wording from the licence at download time.

## 8. Work plan
Sizes as in ROADMAP (S under a day, M a few days, L a week or more; agent work, estimates).
| Piece | Folder | Size | Needs |
|---|---|---|---|
| A. Ski and snow prototype (running) | src/player, src/stubs | L | - |
| B. Slope map from the JSON, far peaks, road, gallery | src/world (new map module) | L | Per-map modules from "The Stairs"; data download |
| C. Lift: chairs, riding, stop, bells | src/world + player | M | - ; test in sandbox |
| D. Footprints, gusts, warmth | src/world, src/ai, src/player | M | A for the surface |
| E. Enemy roles: tracker, flare man | src/ai | M | D for tracks |
| F. Ski soldiers and snowmobile | src/ai, src/vehicles | L | A, and B or a test slope |
| G. Club rifle, flare gun | src/weapons | M | - |
| H. Dusk light and snow look | src/cine | M | - ; time of day must become a mission setting |
| I. Winter clothing, gloves, skis, poles, snowcat | src/actors, assets | M | - |
| J. Sounds | src/audio | S | - |
| K. Objective types `ride`, `use`, ski mode; clock; slide; cutscenes | src/story, src/missions, src/cine | M | B, C |
| L. The last fight: `boss` objective, the hesitation, machine and second chance, laying down arms, digging, alone version | src/ai, src/story, src/vehicles | M-L | Needs no snow: test on flat ground in the sandbox now |

Now, in parallel: A, C, G, H, I, J, and L on flat ground. Then B and D. Then E, F, K. Then playtest and tune.
**Gate:** do not build B in full until A is fun on a bare slope with no enemies.
If time is short, cut in this order: snowmobile, warmth, breath, route E. Keep skis, lift, footprints, slide and the last fight. If the machine is too much, Lyutov walks to the door with a charge on the same clock.

**Risks.** Players may not understand that they may shoot during the hesitation, or may shoot from habit without noticing it. Test it early with someone who has not read this: do they know afterwards what the soldiers did? Ski AI is new and could eat the schedule: pursuers on a fixed line with some freedom are enough. Fast travel over a map this size may show pop-in. The slide is mostly particles and sound: test its cost early.

**For a native check:** Georgian and Russian lines marked CHECK in the text file.

## Owner's feedback on the ski sandbox and new ideas (2026-12-26, not worked out yet)
- The skiing "feels good". The real mountain may go ahead.
- **Air tricks (wanted if cheap):** flips, spins, grabs. The jump, fall and landing-quality code is there (`src/player/ski.js`), so a first version is small: rotate the view and body in the air, land within a tolerance or fall. First a short look at what ski games usually offer (spins, flips, grabs, switch landing, butters, rails, a speed boost for a clean landing) and take only what costs little. No score in the story mission; a free-ski mode could have one. Must respect "Calm camera on skis".
- **Carrying an injured person down (owner's idea, recommended as the heart of the descent):** stop halfway, find someone with a broken leg, ski the rest with them on your back. Handling: no tuck, wider turns, longer stops, no gun or only with one hand, falls hurt them. The body-carrying code (`src/player/carry.js`) is a start. Proposal: the bus driver who climbed out to get help; he knows people are alive under the road. Check the five-minute clock and the chase against it.
- **Longer run (owner's idea):** decide the length once carrying is in; the second half would ski differently from the first.
- **Bear chase (owner brainstorming):** recommendation is to leave it out of the story, since the avalanche and the skiers already chase her. Possible as a surprise in free ski.
- Known fixes: one-handed pistol grip, left arm in a hard stop, ski spray, trees close up.

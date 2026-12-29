# Snipers on the roofs

Twelve roofs above the avenue where the army keeps watch, each with a way up the player can use.
Places: `src/city/roof-posts.js` (built with the survey city). Men: `src/city/army-roofs.js` (`g.city.armyRoofs`).

## The places

| Post | District | Way up | Watches |
| --- | --- | --- | --- |
| yard | stairs | ladder | avenue 160 m |
| bend | stairs | side route `stairs` | avenue 400 m |
| square | liberty | side route `roofs` | the square's checkpoint |
| hillfoot | liberty | ladder | lower mast road |
| camera | rustaveli | ladder | camera checkpoint |
| theatre | rustaveli | outside stair | theatre checkpoint |
| metro | rustaveli | ladder | avenue 2.1 km |
| park | vera | ladder | park checkpoint |
| garden | vera | ladder | avenue 2.76 km |
| climb | mast | ladder | checkpoint on the climb |
| hill | mast | ladder | hill checkpoint |
| station | mast | outside stair | mast road 1.13 km |

The foot of each way lies in the gap beside the house, where the man above cannot see it. A lamp and a striped rug mark it, red for a
ladder, blue for a stair. The low wall, sandbags, crate and flagpole stay for good. The net, stool, flask and ashtray are there only while
the army is; in a free district the flag is Georgian.

## The men

- The normal `sniper` type with its own numbers, placed as a street post, so the street below is treated as by any post there.
- Breaks: every few minutes he sits under the net, smokes and drinks. On about two shifts in five a rifleman keeps him company.
- Men come and go only out of sight or beyond 185 m, and nobody new comes during an alarm.
- A dead man is not replaced for 20 minutes (`day.wait`), also in a saved game.

| Level | Posts manned | Round | Snipers near the player |
| --- | --- | --- | --- |
| story | a third | 21.5 min | 2 |
| rebel | half | 14 min | 3 |
| partisan | three quarters | 9 min | 4 |

New rule, only on the roof itself: a man there who sees the player for about a second turns and warns him; after about four more seconds
(two with a weapon drawn) he raises the alarm. Two men who talk watch each other. Who comes crouched from behind is not noticed.

Known gap: enemy sight (`ai/perception.js`) tests solids only. Tree crowns and checkpoint banners can hide a man on a roof from the player
while he, once in a fight, still sees him. True for every soldier, but roofs are at the height of the crowns.

## For the build

Navigation and the texture tiles must be baked again: there are new solids and new walkable roofs.

## Checks

- `node --test tools/army-roofs-test.mjs`: ways up, clearances, navigation, levels, casualties, the roof rule.
- `node --no-warnings tools/gpu.mjs tools/test-army-roofs.mjs climb|fight|look|seen|rest|walk|drive [posts|""] [level] [off]`: the same in the game; `off` rests the
  soldiers' routine scenes, so that walk and drive compare the roofs alone.

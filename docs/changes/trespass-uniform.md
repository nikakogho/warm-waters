# Strangers on army ground, and the stolen uniform

Owner, 2026-12-31: soldiers do not open fire on an unarmed civilian at once. They shout, send him away, and draw guns "after enough seconds or if u get near enough"; a stolen uniform leads "into a dialogue in which by luck u give correct dialog options (by luck or by remembering things u questioned nearby tied soldiers about or extracted from papers or whatever)".

**Civilians** (`src/city/trespass.js`), at street posts, forts, bases, prisons and district depots:
- A guard who would have opened the fight shouts instead, stands and points. After 7 s, or within 5 m, or if you were creeping, everybody who sees you aims.
- 6 s later, or within 1.7 m, it is a fight as before. Walking away counts as listening. Outside the ground they let you go; back within 75 s they aim at once.
- A gun in the hand, violence, or a hand on anything military while they watch ends it at once. No alarm is called for a warning. The game does not save meanwhile.
- Bunkers (Relay, Clinic), the mast, hotel and press yard stay as they were.

**Uniform** (`src/city/uniform.js`): hold **K** over a soldier who is tied or was taken by hand; a shot man's coat is bloody. Heavies' armour does not fit. K again changes back. Changing in sight of a guard makes you fair game.
- Dressed, upright and not aiming, you pass patrols, ID checks and gates that ask for clearance, also with a rifle in hand. The sleeves change.
- Inside army ground the first guard within 5.5 m asks something, three answers on 1, 2, 3, ten seconds. An officer asks two. One mistake is forgiven; the second, silence, walking off or aiming means they know.
- Four subjects per district: password, officer of the watch, platoon, errand. A questioned prisoner tells one you do not know yet; so do the pocket of the uniform and a fort's desk. The right answer is never marked.
- Found out: the uniform is lost and every answer in that district changes.

Checks: `tools/uniform-test.mjs` (rules, saves), `tools/test-trespass.mjs` in the game (results below).
**Voices** (`src/story/voices/trespass.js`): 37 lines in Russian with English subtitles, for two soldiers' voices at the gate, a third for shouting and an officer. A guard keeps his voice, also through the questions; the wording he uses is one his voice has. The words never say whether the stranger is a man or a woman. The answers are read, not spoken. A question after a wrong answer is heard when he has finished the sentence before; the ten seconds run as before.

These lines are currently available as subtitles only.

Checks: `tools/trespass-voices-test.mjs` (every line, and a guard without recordings).

Open: the recordings (above); the body keeps its clothes; the player has not judged the seconds yet.

# Critic pass · Lamp Nine

Run `node tools/gpu.mjs tools/test-critic.mjs` on the integrated checkout. Set WW_PACKAGED=1 only while a packaged release is stable. The optional --observe mode prints outcomes without enforcing the new protections. The script writes one compressed pre-trigger view to the OS temp directory, ww-critic-vera.jpg. The paired visual comparison is local at shots/milestones/critic-before.jpg and critic-after.jpg.

## What went wrong

I staged a clear doorway view of Vetrov from (-16.5, 0, 67.5). At 6.98 m the original version presented a uniformed man standing still, hands down, with no friendly marker. The radio prompt was on screen. One trigger press using Vera's default crossbow emitted one shot and immediately ended the chapter with civilian failure. This is a reproducible case of the reported ambiguity. It cannot establish which person the player actually shot on their run. The original story logic waited until five metres to raise his hands.

## Verification

- After the changes, the same view shows raised hands, a barred reticle and “Hold fire · Vetrov”. The first pass put the text over his face. The revised label is above his head. The same trigger input emitted zero shots, with no mission failure.
- In the second scenario the player starts at (-16.5, 24.8, 24.5), 4.47 m from the guard called bar. The SMG trigger stays down for 14 ticks at 60 Hz. After a real first hit the test orders a surrender through the AI API. Exactly one shot was fired. The guard had 78 HP, and shotSurrendered stayed false. Walking toward the guard with ordinary movement input produced “Hold: tie his hands” at 1.58 m. Holding E for 1.8 seconds tied him despite the nearby dropped gun. No runtime errors.
- An early approach from behind the bar counter stopped at 2.57 m with the vault prompt. That was a physical barrier, outside the 2.1 m tie radius. The final test checks both sightline and walkability for the approach instead of extending reach through scenery.

Both encounters use a disposable profile, the live Electron game, Rebel difficulty, muted audio, placement via teleport, and normal player damage. Enemy thinking pauses during the civilian setup and resumes before the rifleman encounter. The radio state and dialogue are not staged to reproduce the complete narrative. The probe verifies trigger protection, visible feedback and restraint. It does not establish natural surrender frequency, full chapter pacing, or behaviour of every civilian.

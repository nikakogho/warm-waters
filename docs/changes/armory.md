# Vera arms counter

## The Six-shot Revolver

Level 5 unlocks ჭექა for ₾720. Otar's rescue receipt takes ₾90 off before the normal local discount. Cycle owned sidearms with 1. The revolver takes six cartridges, starts with twelve more and caps the reserve at 24. Resupply grants at most six. High per-shot damage and accuracy come with loud reports, considerable recoil and a chamber-by-chamber reload. Fire after a round is seated to close early. No automatic grant to existing saves or story loadouts.

Use the shared ONE_HAND list for sidearm rules. The visible cartridges are part of one reusable model. The clip advances only on the insertion event. No new disk audio is needed.

## A single smoke head

At level 6 in full city free roam, buy the ₾110 head, draw a loaded crossbow with 4 and press 9 to fit it. Press 9 again to remove it, or switch away or stow to keep it. Firing spends one head and one bolt, even if fired into the sky. Ammo crates and reserve pouches never refill the head. A normal bolt follows the next reload.

The first blunt collision creates a five-second sight screen and a short audible clang. Aim for the pavement where the sight lines cross. Shots still count for no-fire objectives. Smoke does not stop bullets. Only the stocked head travels between layouts. A live cloud is never archived.

## Verification

Run `node --no-warnings --test tools/revolver-test.mjs tools/shop-test.mjs tools/weapon-grips-test.mjs tools/skills-test.mjs`. The 33 checks passed at integration. The smoke fixture also checks a non-damaging collision, mode switching, ordinary ammunition and compact-layout storage.

Run `node tools/gpu.mjs tools/test-revolver.mjs` and `node tools/gpu.mjs tools/test-smoke-bolt.mjs`. Both use isolated profiles with staged progress, pose, invulnerability and paused enemy logic. These are handling and sight checks. They do not judge combat balance. Renderer captures under shots/milestones omit the DOM HUD.

The revolver checkout charged ₾630. Seven shots plus the interrupted reload and a refill left 6 loaded and 5 spare after cycling and restoring. One smoke shot charged ₾110 at purchase, struck within a centimetre of road level, blocked a crossing sight ray and cleared after five seconds.

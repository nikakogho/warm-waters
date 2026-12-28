# Gameplay

    node tools/board.mjs read gameplay

See the [short protocol](../README.md) for new cards.

## Standing decisions

- Keep recognisable friendly cues visible before the first shot. The deliberate trigger decision happens before consuming ammo, playing a muzzle flash or alerting AI. Separate a held burst from a fresh trigger press.
- Y can demand surrender from an engaged opponent at gunpoint. E secures a surrendered opponent. Y asks a tied prisoner for local information. Hold U to release. A stowed weapon is not a threat.
- Enemy count, prisoner state and street patrols have separate persistence rules. Protect authored mission counts and avoid paying for a guard twice.
- Personal conduct uses city reputation. A chapter communicates outcomes through its completion receipt. Replays stay separate. Reputation grants have a high-water mark.
- Flag when testing used staged positions, scripted surrender, AI suppression or invulnerability. Keep those checks distinct from unassisted difficulty trials. See [the story brief](../../changes/living-lore.md) and [city guide](../../CITY.md).

# Sound names (audio team)

`ctx.audio.play(name,{volume,pitch,delay})` for 2D, `ctx.audio.playAt(name,pos,{volume,pitch,delay})` for world sounds.
Both return a handle `{stop(fadeSeconds),move(pos)}` (loops run until stopped). Unknown names are silent no-ops; nothing throws if WebAudio is missing. `volume` 1 = already balanced level, `pitch` 1 = natural rate, `delay` seconds.
**You rarely need to call anything**: everything marked AUTO is triggered by the bus events in CONTRACT.md. Do not also call those by hand, or they will double.

## Weapons
| name | when |
|---|---|
| shot_ak, shot_pistol, shot_smg, shot_shotgun, shot_sniper, shot_lmg | AUTO on `shot` (weapon id is matched loosely: ak/rifle, pistol, smg, shotgun, sniper/svd/carbine, lmg/pkm/heavy) |
| shot_launcher, rocket_in | AUTO on `shot` / `weapon:reload` with a launcher id (no casing) |
| shot_crossbow, crossbow_draw | AUTO on `shot` / `weapon:reload` with a crossbow id |
| impact_bolt | `playAt` where a crossbow bolt sticks |
| molotov_smash, fire (loop) | AUTO on `noise` kind `fire` or `molotov`{pos,seconds}; or `const h=playAt('fire',pos)` then `h.stop()` |
| shot_*_sup | AUTO on `shot` with `suppressed:true` |
| shot_*_far | AUTO, blended by distance and delayed by the speed of sound |
| mag_out, mag_in, bolt, shell_in | AUTO sequence on `weapon:reload`; the shotgun plays shell_in per `weapon:shell`{id} |
| pump | AUTO on `weapon:pump`{id} |
| dry | AUTO on `weapon:empty` |
| weapon_switch | AUTO on `weapon:switch` |
| casing | AUTO after player shots |
| whiz | AUTO on `nearmiss`{pos,distance,from} |
| aim_in, aim_out, zoom | call: iris/aim cloth and binocular/scope clicks |
| grenade_pin, throw, grenade_bounce, rock_hit | call: throwables (`rock_hit` AUTO on `impact` with `by:'rock'`) |
| explosion, explosion_far | AUTO on `explosion` |

## Impacts and movement (surface = stone brick wood metal dirt grass water glass plaster)
| name | when |
|---|---|
| impact_{surface}, impact_flesh | AUTO on `impact`, `enemy:hit` |
| step_{surface} | AUTO on `player:step`; enemy steps are derived from `ai.enemies` movement |
| jump, land, cloth | AUTO on `player:jump`, `player:land` |
| melee_swing, melee_hit | call swing; hit is AUTO on `enemy:hit` with weapon `melee` |
| takedown | AUTO on `player:takedown` |
| body_fall | AUTO on `enemy:killed` |
| climb, zipline | call: per ladder rung / once per ride |

## Feedback and UI
| name | when |
|---|---|
| hit, hit_head, hit_kill | AUTO on `weapon:hit` |
| hurt, heartbeat, heal, ear_ring | AUTO from player health events and close explosions |
| ui_hover, ui_click, ui_confirm, ui_back, ui_page, toast | call: menus and notes |
| tag | AUTO on `enemy:tagged` |
| pickup, pickup_ammo, pickup_medkit, pickup_intel | AUTO on `pickup` |
| objective, objective_fail | AUTO on `objective` |
| sting_suspicious, sting_detect, sting_clear, sting_cleared, sting_death | AUTO on `alert`, `outpost:cleared`, `player:died` |

## World
| name | when |
|---|---|
| siren (loop per alarm), siren_down | AUTO on `alarm:triggered` / `alarm:disabled` |
| wire_cut, cage_open, flag_hoist | AUTO on `alarm:disabled`, `captive:freed`, `interact` kind `flag` |
| radio_on, radio_off, radio_bed | AUTO on `dialogue` with `channel` 'radio' (not Tako) or 'pa' |
| vox_notice, vox_alert, vox_pain, vox_death, vox_effort, vox_mumble, vox_relief | AUTO on enemy events: wordless male voices |
| flag_cloth, stream, waterfall, steam, wind, city, drip, bird, swift, dog, pigeons | AUTO ambience at real map positions |

## Music
`ctx.audio.music('menu'|'calm'|'tense'|'combat'|'victory'|'none')`: AUTO from `state` and `alert`. A manual call wins until the next state or alert event.

## Also available
`ctx.audio.duck(amount 0..1, seconds)` lowers music and ambience, e.g. under cutscene lines. `ctx.audio.stopAll()`.
Optional live settings: `settings.volume`, `settings.musicVolume`, `settings.sfxVolume`, `settings.voiceVolume` (each 0..1, default 1 if absent, except volume).

# ABANOTUBANI (working title): shared brief. Read fully before writing code.

## Vision
First-person stealth-action, one polished Far Cry 4-style OUTPOST mission: scout from high ground, tag enemies, sneak or go loud, cut alarms, free captives, liberate the outpost. Setting: alternate-reality Tbilisi under Russian military occupation; the player is a resistance fighter. Real place: Abanotubani, the sulfur-bath quarter, built from REAL map data. Player begins by St Nicholas Church in Narikala (~48 m up), descends to the baths (y 0-8).
Look: stylised realism, confident shapes, rich colour and light; dawn. Terracotta and brick, turquoise Persian tile (Chreli Abano), carved wood balconies, amber sky, blue haze over the Mtkvari. NOT muddy grey-brown.
Tone: grounded, human, dry Georgian humour. Enemies are Russian occupiers: a FICTIONAL mercenary unit (4th "Granit" Brigade) serving the Russian state. Russian signs, flag and speech are used openly; no real living people, real units, unit insignia or party names, no ethnic slurs or contempt for a people; soldiers are soldiers. Civilians are never targets (hurting one fails the mission). Treat mosque, churches, synagogue with respect: no objectives or explosives in them. No gore beyond a small dust/blood puff. Georgian text must be correct Mkhedruli, short and simple; use Noto Sans Georgian fallback stacks.

## Tech
Native ES modules, NO build step, no network at runtime, no external assets: all geometry, textures (canvas/DataTexture), audio (WebAudio) are procedural. three.js r180 at `three`, `three/addons/*` (examples/jsm; no loaders), `three-mesh-bvh`. Hosted page: no alert/confirm, no downloads, no query string there. Target 60 fps on a mid laptop: total < 350 draw calls and < 900k triangles in view, ONE shadow map, merge/instance everything, no per-frame allocation in hot paths, pool particles.
Coordinates: metres, +x east, +z SOUTH, y up; origin = Royal Bath area. yaw 0 looks toward -z (north); forward = (-sin yaw, 0, -cos yaw). `src/world/geo-data.json`: terrain heights (5 m grid ±560 m), buildings (real footprints, names), roads, water, green, points. Visual map: `tools/geo/map.png` (±300 m, 2.4 px/m, north up; Read it).

## Files and ownership: edit ONLY your own folder
src/core, src/main.js, src/stubs, index.html, tools/shot.mjs: lead (request changes via docs/BOARD.md, or tell the lead in your final report). difficulty.js: AI team.
Each system is `src/<name>/index.js` exporting `create(ctx)` (may be async) returning an object with optional `init()` (all systems exist), `reset()` (mission (re)start; must fully restore state), `update(dt, rawDt)` (dt = 0 when not simulating), `lateUpdate(dt, rawDt)`. Update order: audio, ui, story, world, actors, weapons, player, ai, cine. Split into several files under ~500 lines. Read src/main.js and src/stubs/* first: stubs show each interface at minimum. Always call other systems defensively (`ctx.audio.play?.()`).
Shared tree, others work at the same time. No git commands; the lead commits. Never leave your index.js in a broken state.

## ctx
THREE, renderer, scene, camera, bus, physics, nav, input, state, setState, mission (the current mission's data), startMission(diffId,{skipIntro,mission,from}), reset, time, dt, timeScale (cine/player set for slow-mo), difficulty, difficultyId, settings, stats, render (cine replaces). States: menu, intro, playing, paused, dead, outro, complete.
physics: raycast(o,d,max)->{point,normal,distance,surface}|null; lineOfSight(a,b); moveCapsule(pos,vel,r,h,dt); groundAt(x,z). Static world only.
nav: path(a,b)->Vector3[]|null; nearest(p); randomNear(p,r).
input: axis(), down(a), pressed(a), released(a), dx, dy, wheel; injection set(a,on), tap(a), look(dx,dy). Actions: forward back left right jump sprint crouch interact melee reload throwRock grenade heal binoculars slot1-4 nextWeapon map objectives skip pause fire aim. Input is disabled outside 'playing' (read input.edge directly for skip/menus).

## Interfaces (superset of the stubs)
world: colliders[], bounds, heightAt(x,z), sun, markers{playerSpawn{pos,yaw}, extraction{pos}, flag{pos}, enemySpawns[{id,pos,yaw,type,patrol:[Vector3]}], reinforcementSpawns[{pos,yaw}], alarms[{id,pos,yaw}], ammoCrates[Vector3], medkits[Vector3], explosives[{id,pos}], intel[{id,pos}], cover[{pos,normal}], hideZones[THREE.Box3] (tall grass/shrubs), cages[{id,pos,yaw}] (captives), climbs[{bottom,top,normal}] (ladders/vines), ziplines[{from,to}], cineAnchors{name:{pos,look}}}. removeExplosive(id), setAlarmDisabled(id), openCage(id), raiseFlag(t 0..1), reset() restores all. setMission(id) (main.js only) swaps the mission's part of markers in place; layoutOf(id) reads another mission's. World draws these props. All marker positions are on walkable, mutually connected nav.
actors: spawn(type, opts)->actor {root (feet, yaw; owner sets position), type, setMove(speed, strafe, crouch), play(name) name in aim lower fire reload hit alert point salute sit surrender takedown throw talk idle cheer, aimAt(vec3|null), muzzle(), head(), hitZones(), die({dir,part}), highlight(on|color) (seen through walls), setWeaponVisible(b), dispose()}. Types: rifleman heavy sniper officer civilian captive rebel hero, plus named story characters by opts.look.
weapons: current{id,name,mag,reserve,magSize}, slots[], aiming, spread, scope, give(id), addAmmo(n?), enemyFire(origin,dir,{damage,type,enemy}) (tracer, sound event, hits player/world), explode(pos,r,dmg), setHidden(b) (binoculars/cinematics), fx{impact,muzzle,dust,smoke,puff}. Player shots: use ai.raycast AND physics.raycast, nearest wins, then ai.damage.
player: pos (feet), vel, yaw, pitch, health, maxHealth, height, crouched, noise(0..1), visibility(0..1), hidden, alive, eye(), damage(amount,{from:Vector3,type}), heal(n), addRecoil(pitch,yaw), medkits, rocks, tagged. player.damage does NOT scale difficulty: AI scales before enemyFire.
ai: enemies[{id,type,pos,yaw,health,alive,state,awareness 0..1,tagged,actor}], alert 'calm'|'suspicious'|'combat', raycast(o,d,max)->{enemy,part,distance,point}, damage(enemy,{amount,part,point,dir,weapon,by}), kill(enemy,info), noise(pos,radius,kind), takedownTarget(pos,yaw)->enemy|null, takedown(enemy), explosion(pos,r,dmg), disableAlarm(id), alarmDisabled(id).
audio: play(name,{volume,pitch}), playAt(name,pos,{...}), music(mood) menu calm tense combat victory, stopAll(). Names: see src/audio/NAMES.md (audio team writes it first; unknown names must be silent no-ops). Prefer emitting bus events; audio listens to them.
ui: subtitle(speaker,text,seconds), toast(text,kind), prompt(text|null) (interaction prompt, player sets each frame), letterbox(on), fade(to 0..1, seconds, color)->Promise, setObjectives comes from story.objectives; loading, menu, pause, death, results screens, settings. Desktop only, no touch controls.
story: objectives[{id,text,state 'active'|'done'|'failed',optional,pos}], data{hero,cast,mission,intro[],outro[],barks{},notes[],deathLines[],loadingTips[]}, onInteract hooks via bus. Story directs mission progress: listens to events, updates objectives, triggers dialogue, decides win (setState('outro')) and fail.
cine: shake(amount,seconds), slowmo(scale,seconds), kick, focus; intro/outro cutscenes, menu backdrop camera, postprocessing, sky/lighting/fog/backdrop.

## Bus events (payload)
state{state,prev} reset ready resize; shot{by,pos,loudness (m),weapon,suppressed}; explosion{pos,radius}; impact{point,normal,surface}; noise{pos,radius,kind};
enemy:hit{enemy,part,amount,by} enemy:killed{enemy,part,weapon,by,stealth} enemy:alert{enemy,level} enemy:bark{enemy,kind} enemy:tagged{enemy}; alert{level,prev};
alarm:triggered{id,pos} alarm:disabled{id} reinforcements{count}; outpost:cleared (all alive enemies dead, incl. reinforcements);
player:damaged{amount,health,from} player:healed player:died player:step{surface,speed,crouched,pos} player:jump player:land{speed} player:takedown{enemy};
weapon:reload{id} weapon:empty weapon:switch{id} weapon:hit{part,killed} pickup{kind,id};
interact{kind:'alarm'|'cage'|'intel'|'ammo'|'medkit'|'flag'|'talk',id,pos} (player emits after hold/press; world/ai/story react); captive:freed{id} objective{id,state} dialogue{speaker,text}.

## Mission flow (story may refine text, not structure)
1 Overlook at Narikala: scout with binoculars, tag. 2 Descend by any of three routes (stairs by the fortress wall, lanes past Juma Mosque, Leghvtakhevi gorge). 3 Optional: cut both alarms; free captives; find intel; stay undetected. 4 Clear outpost. 5 Hoist the flag in the bath square. Undetected/no-alarm play earns rank.

## How to add a mission
A mission is one data file in `src/missions/`, listed in `missions` in `src/missions/index.js`. Copy `baths.js` (complete) or `test.js` (smallest, hidden). No system needs a change unless the mission needs a new kind of objective.
- **Identity:** `id` (never change it: saves and results are stored under it), `title`, `ka`, `map`, `hidden` (never offered to players). The mission list appears by itself once two missions are not hidden. `?mission=id` starts with another one during development.
- **Placements:** `spawn{at,look}`, `exit`, `enemies[{id,type,at,look,patrol}]`, `reinforcements{from,kinds,rally}`, `ammo`, `medkits`, `barrels[{id,at}]`, `papers[{id,at}]`. A place is `[x,z]` or a named spot of the map (tower, sniper, roofA, roofB, roofAmmo, roofIntel). `alarms:[ids]` and `captives:{cageId:who}` pick from what stands on the map; those, the flag pole, climbs, cover and camera anchors are in `fixed` in `src/world/level.js`. Unused posts and cages stay standing, dead and empty.
- **Objectives**, in order; the last one done wins: `{id,type,text,at,say,nag,save}`. Types: `tag` (count, leave), `reach` (at, r, optional drop and foe), `clear`, `flag`, and `alarms`, `captives`, `intel` (all of them; here the id must equal the type). `at` is a place, `'flag'` or `'exit'`. `say`: a radio line when it is done, or two, [went well, did not]. `nag`: line when nothing happens. `save`: checkpoint when it is done. `side{undetected,alarms,captives,intel}` are the optional ones, by text. Code: `src/story/index.js`.
- **Goals:** `goals[{id,name,text}]`, ids from TEST in `src/story/results.js` (`fast` also takes `under` seconds).
- **Loadout:** `weapons` (first one in hand), `throwables`, `medkits`, `rocks`, `mines`; anything left out keeps the game's default.
- **Words:** `text` (mission card, intro, outro, barks, notes, deathLines, civilianFail: story/data.js), `radio`, `places`, `talk`, `pa`, `ranks`, `won`. `notes` belong to `papers` in order. Without `intro` or `outro` that scene is skipped; a new shot id needs a camera in `src/cine/shots.js`.
- **Another map** is not possible yet: the world builds one at load (`MAP` in `src/world/index.js`), and startMission refuses a mission of another one. See ROADMAP section 3.
- The content rules above hold for every mission. Test: `node tools/check.mjs --only missions,mission,checkpoint`.

## Testing
`node tools/shot.mjs --q "real=NAME[,OTHER]&auto=1" --out shots/TEAM-x.png --js "..."`. JS runs with g=ctx, THREE; g.step(seconds) advances the sim; return JSON. ALWAYS look at your screenshots with Read, and iterate until genuinely good, not merely working. One run at a time per team (4 cores shared; software rendering is slow, so fps there is meaningless: check renderer.info and triangle counts). Finally test with every real system present (drop `real=`).
Cross-team requests: append one line to docs/BOARD.md (`FROM -> TO: request`), re-read it midway and at the end, and serve requests to you.
Finish with a report under 150 words: done, known gaps, requests to other teams.

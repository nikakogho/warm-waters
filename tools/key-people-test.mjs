import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFile} from 'node:fs/promises';
import {identify} from '../src/weapons/fire-guard.js';
import {Bus} from '../src/core/bus.js';

globalThis.location={search:'?city=1&survey=1&mission=stairs'};
const {keyPeople}=await import('../src/city/key-people.js');
const {SITE}=await import('../src/city/key-site.js');
const {keyState}=await import('../src/city/key-state.js');
const {keyBody,poseKeyCar}=await import('../src/city/key-road.js');

test('Sokolov changes seats, follows on foot, survives reload once, and keeps the driver distinct',async t=>{
 globalThis.document={createElement:()=>({getContext:()=>({})})};
 t.mock.method(globalThis,'fetch',async path=>new Response(await readFile(path)));
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture());
 const {bindScans}=await import('../src/actors/cloth.js');bindScans(null,8);
 const {create}=await import('../src/actors/index.js');
 const where=([x,z])=>new T.Vector3(x,0,z);
 const g={scene:new T.Scene(),THREE:T,world:{MAP:{city:true},groundAt:()=>0},
  nav:{path:(a,b)=>[a.clone(),b.clone()]},physics:{lineOfSight:()=>true,raycast:()=>null},
  player:{pos:where(SITE.desk),mode:'walk'},city:{},ui:{toast(){},subtitle(){}},bus:new Bus()};
 g.actors=await create(g);
 const sport=keyBody({mesh:new T.Group()},'key-sport');g.scene.add(sport.mesh);
 poseKeyCar(sport,SITE.road,0,g.world.groundAt);
 const s=keyState();s.fleet={sport};
 const p=keyPeople(g,SITE,s),tick=(n=1)=>{while(n--)p.update(.05)};
 const lines=[];
 g.ai={alert:'calm'};g.ui.subtitle=(who,line)=>lines.push({who,line});
 const seats=()=>sport.mesh.children.filter(q=>q.userData.keySeat);
 const sons=()=>[...g.actors.list].filter(q=>q.root.name==='Lt Sokolov');
 tick();assert.equal(seats().length,1);assert.equal(sons().length,1);
 const son=p.officer;
 const skull=son.actor.hitZones()[0].c.clone(),dir=new T.Vector3(1,0,0),o=skull.clone().addScaledVector(dir,-2);
 assert.ok(new T.Raycaster(o,dir,0,5).intersectObject(sport.mesh,true).length);
 assert.equal(p.officerRay(o,dir,5),null);
 const foot=sport.at(-1.46,0);s.foot=[foot.x,foot.z];s.phase='visit';tick();
 assert.equal(seats().length,0);assert.equal(p.officer,son);assert.equal(sons().length,1);
 assert.ok(p.officer.pos.distanceTo(where(s.foot))<.01);
 const head=son.actor.hitZones()[0].c.clone();o.copy(head).addScaledVector(dir,-2);
 assert.equal(p.officerRay(o,dir,5).enemy,son);
 assert.equal(lines.length,1);assert.equal(lines[0].who,'Hired driver');
 tick(112);assert.equal(lines[1].who,'Escort');
 tick(112);assert.equal(lines[2].who,'Lt Sokolov');assert.ok(s.people.portrait);
 tick(112);assert.equal(lines.filter(q=>q.who==='Lt Sokolov').length,1);
 son.keyDamage({amount:25,part:'body',dir});assert.equal(son.health,85);
 s.phase='yielded';tick();assert.equal(son.yielded,true);
 g.city.secondKey={people:p};g.ai={enemies:[],raycast:p.officerRay};
 assert.equal(identify(g,o,dir,5,true),'Hands up');
 assert.equal(identify(g,o,dir,5,false),null);
 s.phase='custody';
 for(const dest of SITE.walk){g.player.pos.copy(where(dest));tick(60);assert.ok(son.pos.distanceTo(g.player.pos)<1.5)}
 const saved=keyState(s);Object.assign(s,saved);p.restore();tick();
 assert.equal(sons().length,1);assert.equal(p.officer.health,85);
 assert.ok(p.officer.pos.distanceTo(where(s.foot))<.01);
 g.player.pos.copy(where(SITE.desk));const before=[...s.foot];tick(40);
 assert.deepEqual(s.foot,before,'no warp after leaving him');
 s.phase='resolved';s.outcome='keys';tick(360);
 assert.equal(sport.boarded,true);assert.equal(seats().length,3);assert.equal(sons().length,1);
 g.player.pos.copy(where(SITE.challenge));g.player.yaw=0;tick(2);assert.equal(sons().length,0);
 g.player.pos.copy(where(SITE.desk));
 s.cars.departed=true;p.restore();tick();assert.equal(seats().length,3);
 Object.assign(s,keyState({phase:'recalled',foot:[foot.x,foot.z]}));p.restore();tick();
 let hurt=0;g.bus.on('civilian:hurt',()=>hurt++);
 const bride=where(SITE.guests[0]);bride.y=1;const back=new T.Vector3(0,0,-1);
 const hit=p.civilianRay(bride.clone().add(new T.Vector3(0,0,1)),back,2);
 assert.equal(hit.civilian.who,'Bride');hit.civilian.keyHurt();assert.equal(hurt,1);
 p.officer.keyDamage({amount:100,part:'head',dir});
 assert.equal(s.phase,'dead');assert.equal(s.dead,true);
 p.restore();tick();assert.equal(sons().length,0);
 p.dispose();assert.equal(g.actors.list.size,0)
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {footCourts} from '../src/city/foot-courts.js';
import {ledger} from '../src/city/progression.js';
import {installPictureShow} from '../src/city/picture-show.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
u.ground=roadHeight;u.survey=true;
const C=new Colliders(),ph=new Physics();
footCourts(new Batch(),C,u);ph.build(C.build());
const court=u.courtyards.find(q=>q.id==='besiki');

// Record draw commands to distinguish slides and catch accidental per-tick
// repaints. The native integration probe checks the actual projected images.
function fixture(t,saved,hour=19){
 const ops=[],offers={},lines=[];
 const ctx={};
 for(const name of ['fillRect','beginPath','arc','fill','moveTo','lineTo','stroke','createLinearGradient','createRadialGradient']){
  ctx[name]=(...args)=>{assert.ok(args.every(Number.isFinite));ops.push([name,...args]);return {addColorStop(){}}}
 }
 const old=globalThis.document;
 globalThis.document={createElement(name){assert.equal(name,'canvas');return {getContext:()=>ctx}}};
 t.after(()=>{globalThis.document=old});
 const g={scene:new Scene(),bus:new Bus(),mission:{id:'stairs'},world:{uptown:u},story:{roaming:true},ai:{alert:'calm'},
  physics:ph,ui:{toast:s=>lines.push(s),subtitle:(_,s)=>lines.push(s)},player:{mode:'walk',eye(){return this.pos.clone().add(new Vector3(0,1.6,0))},pos:court.at(27,-1),grounded:true,alive:true,addInteractable:q=>offers[q.id]=q},
  city:{occupation:{},chapters:{},life:{},weather:{hour},territories:{liberated:id=>id==='rustaveli'&&g.free},progression:ledger()}};
 g.free=true;g.city.progression.restore(saved);
 const api=installPictureShow(g);g.bus.emit('reset');
 return {api,g,ops,lines,repair:offers['besiki-repair'],replay:offers['besiki-replay']}
}
test('Besiki leaves the path clear and only a calm, liberated courtyard can repair the projector',t=>{
 const {g,api,repair}=fixture(t);
 g.free=false;api.update(.2);assert.ok(!repair.enabled());assert.equal(g.scene.children.length,0);
 g.free=true;api.update(.2);assert.ok(repair.enabled());
 const eye=court.at(27,-1,1.6);
 assert.ok(ph.lineOfSight(eye,api.screen));assert.ok(ph.lineOfSight(eye,api.projector.clone().add(new Vector3(0,1,0))));
 assert.ok(api.projector.distanceTo(g.player.pos)<repair.radius);
 const sheet=g.scene.getObjectByName('Besiki · Red Kite');
 const face=new Vector3(0,0,1).applyQuaternion(sheet.quaternion);
 assert.ok(face.dot(eye.clone().sub(api.screen).normalize())>.97);
 assert.equal(g.scene.children.length,2);
 g.ai.alert='combat';assert.ok(!repair.enabled());repair.onUse();assert.equal(g.city.progression.xp,0);
 g.ai.alert='calm';g.city.chapters.running=true;assert.ok(!repair.enabled())
});
test('Repair by day, return after dusk, watch three different slides, replay without farming',t=>{
 const f=fixture(t,null,12);
 f.g.free=false;assert.deepEqual(f.api.locations,[]);
 f.g.free=true;assert.match(f.api.locations[0].label,/Repair/);
 f.api.update(.2);f.repair.onUse();
 assert.match(f.api.locations[0].label,/19:00/);
 assert.equal(f.g.city.progression.xp,40);assert.equal(f.ops.length,0);
 const {g,api,ops,repair,replay}=fixture(t,f.g.city.progression.snapshot());
 api.update(.1);assert.equal(api.frame,0);assert.ok(!repair.enabled());
 const prints=new Set();
 for(let i=0;i<3;i++){
  assert.equal(api.frame,i);
  const len=ops.length;assert.ok(len>50);api.update(4.8);assert.equal(ops.length,len);
  prints.add(JSON.stringify(ops.splice(0)));api.update(.21)
 }
 assert.equal(prints.size,3);assert.ok(!api.playing&&replay.enabled());
 replay.onUse();assert.equal(api.frame,0);assert.equal(g.city.progression.xp,40);
 g.player.pos.addScalar(100);api.update(1);assert.ok(!api.playing&&g.scene.children.every(m=>!m.visible))
});
test('Wet negatives adds a contact print, never another payout, and alarm ends the show',t=>{
 const {g,api,repair,replay}=fixture(t);
 g.city.progression.award('side.film');api.update(.2);repair.onUse();api.update(15.2);
 assert.equal(api.frame,3);api.update(5);assert.ok(!api.playing);
 replay.onUse();g.city.occupation.wanted=true;api.update(.2);assert.ok(!api.playing&&!replay.enabled());
 assert.equal(g.city.progression.xp,40)
});

test('A polite repair cue once, uninterrupted viewing with optics, fresh reel when the street calms',t=>{
 const {g,api,repair,lines}=fixture(t);
 g.player.pos.copy(court.at(25,0));g.player.promptText='Talk';
 api.update(.2);assert.ok(!lines.length);
 g.player.promptText='';api.update(.2);api.update(.2);assert.equal(lines.length,1);
 g.player.pos.copy(court.at(27,-1));repair.onUse();
 g.player.binoculars=true;g.player.handsBusy=true;api.update(5.1);assert.equal(api.frame,1);
 g.player.grounded=false;api.update(5);assert.equal(api.frame,2);
 g.ai.alert='combat';api.update(.2);assert.ok(!api.playing);
 g.ai.alert='calm';api.update(.2);assert.ok(!api.playing);
 g.player.grounded=true;g.player.binoculars=g.player.handsBusy=false;
 api.update(.2);assert.equal(api.frame,0)
});

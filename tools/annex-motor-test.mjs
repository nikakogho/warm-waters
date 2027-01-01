// CPU rehearsal with real interaction rays, motor, geometry, ladder inputs
// and timed controls. No guards or combat here. Only the native matrix
// proves the route with live opposition, release timing, rewards and reload.
import test from 'node:test';
import {baseInfiltration} from '../src/city/base-infiltration.js';
import {prisonInfiltration} from '../src/city/prison-infiltration.js';
import * as T from 'three';
import {createMovement} from '../src/player/movement.js';
import {createInteract} from '../src/player/interact.js';
import {Input} from '../src/core/input.js';
import {controls} from '../src/player/tests/ghost.js';
import {buildBaseYards} from '../src/city/base-yard.js';
import {buildPrisonYards} from '../src/city/prison-yard.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {baseAccess} from '../src/city/base-access.js';
import {prisonAccess} from '../src/city/prison-access.js';
import {baseSites,buildBaseSites} from '../src/city/base-sites.js';
import {prisonSites,buildPrisonSites} from '../src/city/prison-sites.js';
import {createPrisonPeople} from '../src/city/prison-people.js';
import {prepShutters} from '../src/city/prison-shutters.js';
import {annexWalk,westExit} from './lib/annex-walk.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));u.ground=roadHeight;
for(const [kind,sites] of [['base',baseSites(u)],['prison',prisonSites(u)]])for(const s of sites)test(kind+' '+s.id+' apron to workshop inputs',async()=>{
 const B=new Batch(),C=new Colliders(),physics=new Physics(),markers={climbs:[]};
 const base=kind==='base',pos=s.at(base?0:-23,base?60:37),v=(...args)=>new T.Vector3(...args);
 markers.playerSpawn={pos};
 if(base){
  buildBaseSites(B,C,{bases:[s]},markers);
  baseAccess([s],roadHeight).build(B,C);
  buildBaseYards(B,C,{bases:[s]},markers)
 }else{
  buildPrisonSites(B,C,{prisons:[s]},markers);
  prisonAccess([s]).build(B,C,roadHeight);
  buildPrisonYards(B,C,{prisons:[s]})
 }
 physics.build(C.build());
 if(!base)prepShutters(physics,s);
 const input=Object.assign(Object.create(Input.prototype),{enabled:true,held:new Set(),edge:new Set(),up:new Set(),move:{x:0,y:0},dx:0,dy:0});
 const g={settings:{},physics,input,THREE:T,state:'playing',story:{roaming:true},bus:{on(){},emit(){}},world:{markers,uptown:{survey:true},bounds:new T.Box3(v(-5000,-500,-5000),v(5000,500,5000))}};
 const p={alive:true,pos:pos.clone(),yaw:0,vel:v(),speed:0,stepOffset:0,healing:0,makeNoise(){},setHands(){},damage(n){throw Error(n)}};
 Object.assign(g,{player:p,weapons:{holstered:true},city:{steam:{annex(){}}},ai:{alert:'calm',enemies:[]}});
 const move=createMovement(g,p),ui=createInteract(g,p,move,{});
 p._={move,interact:ui};move.reset();
 Object.assign(s,{near:true,state:{open:[],cards:[]},officers:[1,2,3]});
 if(!base){
  Object.assign(s,{exit:s.at(0,30),covert:s.at(-23,30)});
  g.nav={path:()=>null};g.world.groundAt=()=>s.y;
  g.actors={spawn:()=>({root:new T.Group(),setWeaponVisible(){},setMove(){},play(){},dispose(){}})};
  p.addInteractable=()=>()=>{};
  s.people=createPrisonPeople(g,s)
 }
 const crew={challenge(){},man:()=>({enemy:{alive:true,state:'patrol',pos:s.at(0,0)}})};
 const api=base?baseInfiltration(g,crew,{muted:()=>false}):prisonInfiltration(g,crew);
 const key=k=>(base?'base-':'')+s.id+'-'+k;
 function offer(k,pos,text,hold,allowed,act,radius=2.3){
  ui.extra.push({id:key(k),kind,pos,text,hold,radius,once:false,onUse:act,
   enabled(){return p.mode==='walk'&&p.pos.distanceTo(pos)<radius&&allowed(this)}})
 }
 api.attach(s,base?offer:(k,...args)=>offer(k,s[k],...args));
 g.step=()=>{
  p.yaw-=.0022*input.dx;move.update(1/30);ui.update(1/30);input.endFrame();
  if(!base){api.update(s,1/30,true);s.people.update(1/30)}
 };
 const {wait,walk}=controls(g);
 function go(x,z,r=.27){const q=s.at(x,z);walk(q.x,q.z,r)}
 function aim(q,h=0){
  const d=q.clone().sub(p.pos);p.yaw=Math.atan2(-d.x,-d.z);
  p.pitch=Math.atan2(d.y+h-(p.crouched?1:1.6),Math.hypot(d.x,d.z))
 }
 function action(k){
  aim(s[k],base?0:1);wait(.17);
  assert.equal(ui.current?.id,key(k));assert.ok(!ui.current.deny);
  input.set('interact',true);wait(ui.current.hold+.3);input.clear();wait(.14);
  assert.equal(p.lastInteract?.id,key(k))
 }
 await annexWalk({g,s,kind,go,wait,check:assert.ok,log(){},aim,shot(){},action});
 if(!base){
  assert.equal(!!s.state.ventGate,s.id==='baths');
  go(-27.3,-12,.12);go(-22,-12);go(-18,-11.5,.08);
  go(-16.75,-8.65,.16);go(-17,-12);go(-13,-12);go(-13,-14.3);
  physics.setPart('metal#door-prison-'+s.id+'-0',false);
  assert.ok(s.people.follow(0));
  assert.ok(wait(3,()=>s.people.escort.pos.distanceTo(p.pos)<1.8));
  go(-13,-12);go(-22,-12);go(-22,-6);westExit(go);
  assert.ok(wait(6,()=>s.people.prisoners[0].state==='escaped'));
  if(s.id==='baths')assert.equal(s.state.ventGate,false)
 }
 assert.equal(move.rescues.length,0);
 assert.ok(p.grounded&&Math.abs(p.pos.y-s.y)<.3)
})

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createLamps,carLamps,ROLE} from '../src/vehicles/lamps.js';
import {variants} from '../src/vehicles/transport.js';
import {hatchLamps} from '../src/vehicles/hatch.js';
import {militaryLamps} from '../src/vehicles/military.js';
import {trafficLamps,MILITARY} from '../src/vehicles/traffic-lamps.js';
import {sedan} from '../src/vehicles/sedan.js';
import {lowBeam} from '../src/vehicles/coachwork.js';
import {LEFT,RIGHT,BOTH,sideOf,headsOf,working,unlit,lensHit,lensAt,breakHead,saveHeads,readHeads} from '../src/vehicles/headlights.js';
const own=k=>variants[k]?.military?militaryLamps(k):variants[k]?.hatch?hatchLamps():carLamps(k,variants[k]);
const V=(...a)=>new T.Vector3(...a);
test('every vehicle: a left and a right headlight, one in the middle on the motorcycle',()=>{
 for(const k of ['sand',...Object.keys(variants)]){
  const h=headsOf(own(k)),m=h.map(sideOf);
  if(variants[k]?.bike)assert.deepEqual(m,[BOTH],k);
  else{assert.ok(m.includes(LEFT)&&m.includes(RIGHT)&&!m.includes(BOTH),k);assert.ok(h.every(l=>(sideOf(l)===LEFT)===(l.x<0)),k+' the driver looks along -z')}
 }
 for(const s of [MILITARY.apc,MILITARY.shuttle,sedan(1,'taxi').userData.lamps])assert.ok(headsOf(s).every(l=>(sideOf(l)===LEFT)===(l.x>0)),'traffic looks along +z')
});
test('a bullet from in front breaks the lamp it meets, one beside it or from behind does not',()=>{
 for(const k of ['sand',...Object.keys(variants)]){
  const s=own(k);
  for(const l of headsOf(s)){
   assert.equal(lensHit(s,V(l.x,l.y,l.z-10),V(0,0,-l.dir),10),l,k);
   assert.equal(lensHit(s,V(l.x,l.y+.5,l.z-10),V(0,0,1),10),null,k+' bonnet');
   assert.equal(lensHit(s,V(l.x,l.y,l.z+10),V(0,0,-1),6),null,k+' from behind');
   assert.equal(lensHit(s,V(l.x,l.y,l.z-10),V(0,0,1),5),null,k+' something nearer stopped it')
  }
 }
 const g=sedan(1,'compact'),m=new T.Mesh(g),t=trafficLamps(m),h=headsOf(g.userData.lamps)[0];
 assert.equal(t.at(V(h.x,h.y,h.z-.03)),sideOf(h));assert.equal(t.at(V(h.x,h.y,-h.z)),0);assert.equal(t.at(V(0,h.y,h.z)),0);assert.equal(lensAt(g.userData.lamps,V(h.x,h.y+.4,h.z)),null)
});
test('the light follows: half with one lamp, none with both; the other lamp and the tail stay',()=>{
 const s=carLamps('sand'),root=new T.Group(),l=createLamps(s),at=r=>l.level[ROLE.indexOf(r)];root.add(l.mesh);
 const glow=side=>{const c=l.mesh.geometry.attributes.color,p=l.mesh.geometry.attributes.position;let v=0;for(let i=0;i<c.count;i++)if(p.getZ(i)<-1&&Math.sign(p.getX(i))===side)v=Math.max(v,c.getX(i));return v};
 l.set({head:1,rear:.28});assert.ok(glow(-1)>1&&glow(1)>1);assert.equal(root.children.length,1,'nothing extra on a sound car');
 l.set({head:1,rear:.28,blind:LEFT});assert.equal(glow(-1),0);assert.ok(glow(1)>1);assert.equal(at('pool'),.5);assert.equal(root.children.length,2);
 l.set({head:1,rear:.28,blind:BOTH});assert.equal(glow(1),0);assert.equal(at('pool'),0);assert.ok(at('rear')>.2);assert.equal(root.children.length,2);
 l.set({head:1,blind:0});assert.ok(glow(-1)>1);assert.equal(root.children[1].visible,false,'mended');
 const scene=new T.Scene(),beam=lowBeam(scene),lamp=scene.children[0],car={view:{root:new T.Group()},body:{},blind:0};
 beam(car,0);const full=lamp.intensity;assert.equal(lamp.position.x,0);car.blind=LEFT;beam(car,0);assert.equal(lamp.intensity,full/2);assert.ok(lamp.position.x>.3);
 car.blind=BOTH;beam(car,0);assert.equal(lamp.intensity,0)
});
test('broken once, saved small, read back safely; both out counts as no lights',()=>{
 const k={};assert.equal(saveHeads(k),undefined);assert.equal(unlit(k),false);
 assert.equal(breakHead(k,LEFT),LEFT);assert.equal(breakHead(k,LEFT),0);assert.equal(unlit(k),false);assert.equal(working(k.blind),.5);
 assert.equal(breakHead(k,BOTH),RIGHT);assert.equal(unlit(k),true);assert.equal(saveHeads(k),3);assert.equal(unlit({dark:true}),true);assert.equal(unlit(null),false);
 for(const v of [undefined,null,'3',4,-1,1.5])assert.equal(readHeads(v),0);assert.equal(readHeads(2),2)
});

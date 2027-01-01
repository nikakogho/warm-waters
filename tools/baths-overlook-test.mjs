// Exercise the real survey mesh and motor without loading textures or rendering.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Motor} from '../src/player/motor.js';
globalThis.location={search:'?mission=baths&city=1&survey=1&cityMast=0'};
const {buildGeo}=await import('../src/world/geo.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {terrain}=await import('../src/world/terrain.js');

const data=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(data),B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial(),scene=new Scene();
Object.assign(G,{geo:data,ground:G.heightAt,decks:[]});
const colliders=terrain(G,{terrain:m},scene,B,C,data.water.find(w=>w.area&&w.cls==='river').pts);
const {narikala}=await import('../src/world/narikala.js');
G.by=i=>data.buildings[i];narikala(G,B,C);
const ph=new Physics();ph.build([...colliders,...C.build()]);
const {default:{spawn}}=await import('../src/missions/baths.js');
function walk(start,yaw){
 const motor=new Motor(ph),p=start.clone(),v=new Vector3();
 motor.grounded=true;
 for(const direction of [1,-1]){
  for(let i=0;i<75;i++){
   v.set(-direction*4*Math.sin(yaw),v.y-18/60,-direction*4*Math.cos(yaw));
   motor.move(p,v,1.8,1/60);
   assert.ok(p.y>44.4,'fell into curtain pocket at '+p.toArray())
  }
  if(direction===1)assert.ok(p.z<17.8,'reached the corner')
 }
 assert.ok(p.z>20&&motor.grounded,'walked out without jumping')
}
test('Narikala left of Baths spawn remains walkable into and out of the curtain bend',()=>{
 const [x,z]=spawn.at;
 for(const yaw of [.18,.21,.24,.31])walk(new Vector3(x,G.heightAt(x,z),z),yaw);
 // The exposed slope outside the wall is still a drop.
 assert.ok(new Motor(ph).down(-118,46,16,10).point.y<40)
});
test('old checkpoint inside the elbow resumes on its paving only',()=>{
 const p=new Vector3(...G.resumeOverlook([-119.76,39.23,15.91])),motor=new Motor(ph);
 assert.ok(motor.fits(p,1.8));
 assert.ok(Math.abs(motor.down(p.x,46,p.z,2).point.y-p.y)<.001);
 for(const q of [[-119.76,46,15.91],[-118,39,16],[-115.2,38,20.1]])assert.equal(G.resumeOverlook(q),q)
});

// Lamp Nine's shelter in the city is as dark as on Vera Park's own map; guards see everywhere else exactly as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,Group,Object3D,PerspectiveCamera,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {cap,bodyCap} from '../src/ai/dark.js';
globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const {underground:at,inside}=await import('../src/city/shelter-geometry.js');
const {installShelter,watches}=await import('../src/city/shelter.js');

// The two rules as they stood before (6f50a02 for the city, 0d5935a for the shelter), written out here on purpose.
const street=(P,e,hot)=>P.lit>=.55?1e9:((P.crouched?9:P.speed>5?20:14)+48*P.lit)*(hot?1.7:1)*(e.type==='sniper'?1.6:1);
const closed=(P,hot)=>{const base=P.crouched?(P.speed<.3?2:3):P.speed>5?6:4,k=Math.min(1,P.lit/.55);return(base+34*Math.pow(k,1.4)+(k>=1?1e9:0))*(hot?1.7:1)};
const body=(l,floor)=>l<0?24:Math.min(24,floor+21*Math.min(1,l*1.6));

const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial(),fetch0=globalThis.fetch;let u;
try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey({heightAt:()=>8.52},B,C,{opaque:m,cutout:m,farWall:m},scene)}
finally{globalThis.fetch=fetch0}
const physics=new Physics();physics.build(C.build());
const player={pos:new Vector3(0,20,0),mode:'walk',grounded:true,addInteractable(){},teleport(p){this.pos.copy(p)}};
// a made-up light for the rest of the city: every value from daylight to fully lit occurs
const base=p=>{const n=Math.abs(Math.sin(p.x*.37+p.y*1.3+p.z*.61));return n<.08?-1:n};
const world={MAP:{city:true},uptown:u,lightAt:base,groundAt:u.ground};
const g={world,player,physics,scene,camera:new PerspectiveCamera(),renderer:{initTexture(){}},bus:{on(){},emit(){}},input:{},
 actors:{spawn:()=>({root:new Group(),hand:(l,v=new Vector3())=>v,world:(...a)=>a.at(-1)})},ai:{enemies:[],placePost:()=>null,alert:'calm'},
 audio:{play:()=>null},ui:{toast(){},note(){}},city:{requestSave(){},save:()=>true}};
const shelter=installShelter(g,()=>{});
const A={ctx:g&&{world},P:null},types=[{type:'rifleman'},{type:'sniper'}];
const stances=[[false,2],[false,6],[true,0],[true,1.5]];
const stand=p=>{player.pos.copy(p);g.camera.position.copy(p);g.camera.position.y+=1.65;g.camera.updateMatrixWorld(true);shelter.update(1/60);shelter.update(1/60)};
function compare(p,under){
 const lit=world.lightAt(p);let n=0;
 for(const [crouched,speed] of stances)for(const e of types)for(const hot of [false,true]){
  A.P={pos:p,lit,crouched,speed};n++;
  assert.equal(cap(A,e,hot),lit<0?1e9:under?closed(A.P,hot):street(A.P,e,hot),JSON.stringify([p.toArray(),lit,crouched,speed,e.type,hot]))
 }
 assert.equal(bodyCap(A,p),body(lit,under?3:9));return n
}
const floor=[];
for(const q of Object.values(u.shelter.data.rooms))for(let x=q[0]+.5;x<q[2];x+=1)for(let z=q[1]+.5;z<q[3];z+=1)floor.push(at(x,z,q[4]+.05));
const shares=()=>{const v=floor.map(p=>world.lightAt(p)).filter(l=>l>=0),k=f=>v.filter(f).length/v.length;return {cells:v.length,black:k(l=>l<.1),dim:k(l=>l>=.1&&l<.55),lit:k(l=>l>=.55)}};

test('the shelter keeps the dark ranges of its own map, power on and off',t=>{
 const covered=floor.filter(p=>p.y<0);
 for(const off of [false,true]){
  shelter.restore({running:false,bits:0,off});stand(at(2.2,19.2,.06));
  assert.equal(u.shelter.powered,!off);
  for(const p of covered)compare(p,true);
  const s=shares();t.diagnostic((off?'power off ':'power on ')+JSON.stringify(s));
  if(off)assert.ok(s.black>.95);else assert.ok(s.black>.41&&s.lit<.455)
 }
 for(const s of watches())assert.ok(world.closedDark(s.pos),s.id);
 A.P={pos:at(-50,19.1,.05),lit:0,crouched:false,speed:2};assert.equal(cap(A,types[0],false),4);
 A.P.crouched=true;assert.equal(cap(A,types[0],false),3)
});
test('every other place answers as before, power on and off',t=>{
 let n=0,down=0;
 for(const off of [false,true]){
  shelter.restore({running:false,bits:0,off});stand(at(2.2,19.2,.06));
  for(let x=-2520;x<=400;x+=29)for(let z=-2700;z<=500;z+=29){
   const y=u.ground(x,z);
   for(const h of [-25,-14,-6,-.1,0,...(Number.isFinite(y)?[y-15,y-6,y-2,y,y+.9,y+6,y+18]:[4,9,15,30])]){
    const p=new Vector3(x,h,z);if(h<0&&inside(x,z))continue;
    assert.equal(world.lightAt(p),base(p));n+=compare(p,false)
   }
  }
  // Tunnels, relay, clinic and depots by name, at floor and head height
  const named=[];
  for(const l of u.subsurface.legs)for(let s=0;s<=l.n;s+=1)named.push(new Vector3(l.x+l.dx*s,l.y+(l.end-l.y)*s/l.n,l.z+l.dz*s));
  for(const r of [u.subsurface.relay,u.subsurface.clinic]){let k=0;for(const l of u.subsurface.legs)for(let x=-40;x<=40;x+=2)for(let z=-40;z<=40;z+=2)if(r.inside(l.x+x,l.z+z)){named.push(new Vector3(l.x+x,r.y,l.z+z));k++}assert.ok(k>20)}
  assert.ok(u.depots.length>5);for(const s of u.depots)named.push(new Vector3(s.x,u.ground(s.x,s.z),s.z));
  for(const p of named)for(const h of [.05,1.6]){const q=p.clone();q.y+=h;assert.ok(!world.closedDark(q),q.toArray().join());n+=compare(q,false);down++}
 }
 t.diagnostic(n+' answers compared, '+down+' of the points in tunnels and depots')
});
test('the street above the shelter is never counted as below',()=>{
 let n=0;for(let x=-1950;x<=-1760;x+=2)for(let z=-2203;z<=-2090;z+=2){const y=u.ground(x,z);if(!Number.isFinite(y))continue;n++;assert.ok(y>1,x+','+z)}
 assert.ok(n>200)
});
test('a restored save or checkpoint brings the dark with it, and leaving takes it away',()=>{
 const spot=at(-50,19.1,.06);
 for(const off of [true,false]){
  shelter.restore({running:false,bits:3,off,read:0,health:{}});stand(spot);
  const saved=JSON.parse(JSON.stringify(shelter.snapshot()));assert.equal(saved.off,off);
  shelter.restore({running:false,bits:0,off:!off});stand(spot);shelter.restore(saved);stand(spot);
  assert.deepEqual(JSON.parse(JSON.stringify(shelter.snapshot())),saved);
  assert.equal(u.shelter.powered,!off);compare(spot,true);
  const up=new Vector3(spot.x,u.ground(spot.x,spot.z),spot.z);stand(up);compare(up,false)
 }
});

// Heavy, sniper and winter escort soldiers use Rocketbox bodies with distinct tactical gear and intact gameplay rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {create} from '../src/actors/index.js';
import {bindScans} from '../src/actors/cloth.js';
import {Kit} from '../src/actors/kit.js';
import {resolved,heavyChestPlate,heavyHelmet} from '../src/actors/types.js';
import {hasBody,withBody} from '../src/actors/people.js';
import {B} from '../src/actors/bones.js';
import {GUN} from '../src/actors/guns.js';
import {rot} from '../src/actors/vmath.js';

function radialClearance(type,opts){
 const {spec}=resolved(type,opts);
 const k=new Kit({lod:0});spec.extras(k);
 if(type==='heavy'){heavyChestPlate(k);heavyHelmet(k)}
 const kg=k.build(),kitN=kg.attributes.position.count;
 const g=withBody(kg,spec.body,0);
 const pos=g.attributes.position.array,si=g.attributes.skinIndex.array;
 const kit=[],body=[];
 for(let i=0;i<g.attributes.position.count;i++){
  const bn=si[i*4];if(bn===B.weapon||bn===B.mag)continue;
  (i<kitN?kit:body).push([pos[i*3],pos[i*3+1],pos[i*3+2],bn])
 }
 const maxR=(arr,y0,y1,fn)=>{const r=arr.filter(v=>v[1]>=y0&&v[1]<=y1&&fn(v)).map(v=>Math.hypot(v[0],v[2]));return r.length?Math.max(...r):0};
 return {kit,body,maxR,g}
}

test('heavy, sniper and winter escort build Rocketbox meshes across all LODs with clean 3D clearances and live rigs',async t=>{
 globalThis.location={search:''};
 globalThis.document={createElement:()=>({getContext:()=>({})})};
 t.mock.method(globalThis,'fetch',async path=>new Response(await fs.promises.readFile(path)));
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async path=>{const tx=new T.Texture();tx.name=path;return tx});
 bindScans(null,8);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1,.01,200),up=new T.Vector3(0,1,0);
 camera.position.set(0,1.6,4);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
 const physics={raycast:(o,d,max)=>d.y<0&&o.y>=0&&-o.y/d.y<=max?{point:o.clone().addScaledVector(d,-o.y/d.y),normal:up,distance:-o.y/d.y}:null,lineOfSight:()=>true};
 // Minimal mission people list (mast/rustaveli only load rifleman, officer, tako) + winter's man.
 const actors=await create({scene,camera,mission:{map:'winter'},physics});

 // 1. Heavy: Rocketbox body+face, scale 1.07, LMG, dark uniform tint, full armor clearance, preserved heavy hit zones.
 const hv=actors.spawn('heavy');
 assert.equal(hv.key,'heavy0');
 assert.equal(hasBody(hv.spec.body),true);
 assert.equal(hv.scale,1.07);
 assert.equal(hv.spec.gun,'mg');
 assert.equal(hv.spec.shX,.205);
 assert.ok(Array.isArray(hv.mesh.material)&&hv.mesh.material.length===3);
 assert.equal(hv.mesh.material[1].color.getHex(),0x767c72);
 assert.equal(hv.mesh.material[2].color.getHex(),0xffffff);
 assert.ok(hv.armorPieces?.chest?.intact&&hv.armorPieces?.helmet?.intact,'heavy mounts detachable chest plate and Altyn helmet');
 assert.ok(Math.abs(hv.zones[0].r-.145*1.07)<1e-6,'heavy head radius preserved');
 assert.ok(Math.abs(hv.zones[1].r-.20*1.07*1.3)<1e-6,'heavy torso radius preserved');
 for(const lod of [0,1,2]){
  const g=hv.geo(lod);
  assert.ok(g.groups.length===3&&g.index.count/3<19000,'heavy LOD'+lod+' tris='+g.index.count/3);
  assert.ok([...g.attributes.position.array].every(Number.isFinite));
 }
 const hc=radialClearance('heavy',{});
 const front=v=>v[2]<0&&Math.abs(v[0])<-v[2]*.9,back=v=>v[2]>0&&Math.abs(v[0])<v[2]*.9,side=v=>Math.abs(v[0])>=Math.abs(v[2])*.9;
 for(const [y0,y1] of [[1.72,1.79],[1.64,1.71],[1.55,1.63],[1.47,1.54],[1.30,1.42],[1.14,1.29],[1.00,1.13]]){
  for(const fn of [front,back,side])assert.ok(hc.maxR(hc.kit,y0,y1,fn)>hc.maxR(hc.body,y0,y1,fn)+.008,'heavy clearance at y='+y0)
 }

 // 2. Sniper: Rocketbox body (drab tint) + untinted face, long rifle, hood/mantle clearance, unobstructed eye window.
 const sn=actors.spawn('sniper');
 assert.equal(sn.key,'sniper0');
 assert.equal(hasBody(sn.spec.body),true);
 assert.equal(sn.scale,1);
 assert.equal(sn.spec.gun,'long');
 assert.ok(Array.isArray(sn.mesh.material)&&sn.mesh.material.length===3);
 assert.equal(sn.mesh.material[1].color.getHex(),0xadb69c);
 assert.equal(sn.mesh.material[2].color.getHex(),0xffffff);
 for(const lod of [0,1,2]){
  const g=sn.geo(lod);
  assert.ok(g.groups.length===3&&g.index.count/3<19000,'sniper LOD'+lod+' tris='+g.index.count/3);
  assert.ok([...g.attributes.position.array].every(Number.isFinite));
 }
 const sc=radialClearance('sniper',{});
 for(const [y0,y1] of [[1.72,1.79],[1.64,1.71],[1.55,1.63],[1.47,1.54],[1.30,1.42],[1.14,1.29],[1.00,1.13]]){
  for(const fn of [front,back,side])assert.ok(sc.maxR(sc.kit,y0,y1,fn)>sc.maxR(sc.body,y0,y1,fn)+.008,'sniper clearance at y='+y0)
 }
 const eyeBlock=sc.kit.filter(v=>v[1]>=1.64&&v[1]<=1.69&&Math.abs(v[0])<.06&&v[2]<-.068);
 assert.equal(eyeBlock.length,0,'sniper eyes unobstructed by hood or optic scarf');

 // 3. Winter escort (`named_section`): officer greatcoat + man head + rifle.
 const sec=actors.spawn('rifleman',{look:'section'});
 assert.equal(sec.key,'named_section');
 assert.equal(hasBody(sec.spec.body),true);
 assert.equal(sec.spec.gun,'rifle');
 for(const lod of [0,1,2]){
  const g=sec.geo(lod);
  assert.ok(g.groups.length===3&&g.index.count/3<19000);
  assert.ok([...g.attributes.position.array].every(Number.isFinite));
 }

 // 4. Live animation (aim, fire, reload), stock clearance on sniper aim, and ragdoll death on both.
 sn.aimAt(new T.Vector3(0,1.5,-25));sn.play('aim');
 hv.aimAt(new T.Vector3(0,1.5,-20));hv.play('aim');
 for(let i=0;i<45;i++)actors.update(1/30);
 const pt=(rig,b,x,y,z)=>{const q=[0,0,0];rot(q,0,rig.Q,b*4,x,y,z);return new T.Vector3(q[0]+rig.X[b*3],q[1]+rig.X[b*3+1],q[2]+rig.X[b*3+2])};
 const headC=pt(sn.rig,B.head,0,.095,-.01),butt=pt(sn.rig,B.weapon,...GUN.long.butt),scope=pt(sn.rig,B.weapon,0,.142,-.09);
 assert.ok(butt.distanceTo(headC)>.16&&scope.distanceTo(headC)>.20,'sniper stock and scope stay clear of head/hood in aim pose');
 for(const a of [hv,sn]){
  a.play('fire');actors.update(1/30);
  a.play('reload');for(let i=0;i<20;i++)actors.update(1/30);
  assert.ok(a.hitZones().length===11&&Number.isFinite(a.muzzle().x));
  a.die({dir:new T.Vector3(0,0,1),part:'body'});
  for(let i=0;i<90;i++)actors.update(1/30);
  assert.ok([...a.rag.p].every(Number.isFinite)&&a.head().y<.6);
  a.dispose();
 }
 sec.dispose();
});

// The three ways beside the avenue, headless: the real survey, the real body, every step walked in both directions.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {Physics} from '../src/core/physics.js';import {Nav} from '../src/core/nav.js';import {Motor} from '../src/player/motor.js';import {Batch,Colliders} from '../src/world/batch.js';
globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js');
const {sideRoutes}=await import('../src/city/side-routes.js');
const m=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),fetch=globalThis.fetch;
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene());globalThis.fetch=fetch;ph.build(C.build());
const R=u.sideRoutes,motor=new Motor(ph),V=(x,y,z)=>new T.Vector3(x,y,z);

// walks from point to point like a man holding W; answers where he got stuck, or null
export function walk(path,speed=4.4){
 const [x,z]=path[0],pos=V(x,u.ground(x,z)+.05,z),vel=V(0,0,0),dt=1/60;let high=pos.y,t=0;let last=pos.y;motor.grounded=false;motor.over=false;
 for(let i=1;i<path.length;i++){
  const [X,Z]=path[i];let left=400;
  while(Math.hypot(X-pos.x,Z-pos.z)>.22){
   if(!left--)return {stuck:i,from:path[i-1],to:path[i],at:pos.toArray().map(v=>+v.toFixed(2))};
   const d=Math.hypot(X-pos.x,Z-pos.z);vel.x=(X-pos.x)/d*speed;vel.z=(Z-pos.z)/d*speed;if(!motor.grounded)vel.y-=20*dt;
   motor.move(pos,vel,1.8,dt);t+=dt;high=Math.max(high,pos.y);
   if(motor.grounded)last=pos.y;else if(last-pos.y>.8)return {fell:i,at:pos.toArray()};
  }
 }
 return {end:pos,high,t}
}
const ALL=Object.entries(R.paths);
for(const [id,path] of ALL)test(id+': on foot from the street to the street, both ways',()=>{
 for(const p of [path,path.slice().reverse()]){const r=walk(p);console.log(id,JSON.stringify(r));assert.ok(r.end,JSON.stringify(r));
  const [x,z]=p.at(-1);assert.ok(Math.abs(r.end.y-u.ground(x,z))<.1,'ends on the pavement');if(id!=='yard')assert.ok(r.high-u.ground(x,z)>5,'goes over the roofs')}
 for(const [x,z] of [path[0],path.at(-1)])assert.ok(u.distance(x,z)<16,id+' starts and ends at a pavement')
});
test('the navigation follows each way from end to end, so soldiers can too',async()=>{
 for(const [id,path] of ALL){
  const xs=path.map(p=>p[0]),zs=path.map(p=>p[1]),b=new T.Box3(V(Math.floor(Math.min(...xs))-4,0,Math.floor(Math.min(...zs))-4),V(Math.ceil(Math.max(...xs))+4,60,Math.ceil(Math.max(...zs))+4));
  const nav=new Nav(ph);await nav.build(b,{where:(x,z)=>u.navWhere(x,z)&&path.some(([X,Z],i)=>{if(!i)return false;const [a,c]=path[i-1],l=(X-a)**2+(Z-c)**2,t=Math.max(0,Math.min(1,((x-a)*(X-a)+(z-c)*(Z-c))/l));return Math.hypot(x-a-t*(X-a),z-c-t*(Z-c))<2.6})});
  const at=([x,z])=>V(x,u.ground(x,z),z),way=nav.path(at(path[0]),at(path.at(-1)));
  let broken='';if(!way){const n0=nav.nearest(at(path[0])),seen=new Set([n0]),q=[n0];while(q.length)for(const [k] of q.pop().nb)if(!seen.has(k)){seen.add(k);q.push(k)}let far=n0,fi=0;for(const k of seen)for(let i=0;i<path.length;i++)if(i>fi&&Math.hypot(k.x-path[i][0],k.z-path[i][1])<1){fi=i;far=k}broken=JSON.stringify([fi,path[fi],far.y])}
  assert.ok(way,id+' is cut near '+broken);console.log(id,'nav nodes',nav.nodes.length)
 }
});
test('its own size',()=>{
 const B=new Batch(),before=u.navWhere;sideRoutes({},B,new Colliders(),u);u.navWhere=before;let total=0,always=0,bytes=0;
 for(const [key,v] of B.b){const g=B.geometry(v),n=g.index.count/3;assert.ok(g.attributes.position.array.every(Number.isFinite),'something stands outside the ground');total+=n;if(key.split('|')[1]==='0')always+=n;bytes+=g.index.array.byteLength+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)}
 console.log({total,always,bytes});assert.ok(total<60000&&always<16000&&bytes<4.5e6)
});

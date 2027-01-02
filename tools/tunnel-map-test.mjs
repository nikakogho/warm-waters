import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,MeshBasicMaterial} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {tunnelSheet} from '../src/ui/tunnel-map.js';

globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial(),save=globalThis.fetch;
let u;
try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey({heightAt:()=>8.52},B,C,{opaque:m,cutout:m,farWall:m},scene)}finally{globalThis.fetch=save}
const sub=u.subsurface,open=new Set();
const ctx={world:{uptown:u},city:{tunnels:{isOpen:id=>open.has(id)}}},sheet=tunnelSheet(ctx);
const floor=(l,k)=>({x:l.x+l.dx*k,y:l.y+(l.end-l.y)*k/l.n,z:l.z+l.dz*k});

test('the sheet is up along every passage, landing and room, and nowhere on the street above',()=>{
 assert.ok(sub.legs.length>=20);let steps=0;
 for(const l of sub.legs)for(let k=0;k<=l.n;k+=.5){
  const p=floor(l,k),deep=p.y<u.ground(p.x,p.z)-1.8;steps++;
  assert.equal(sheet.when(p),deep,JSON.stringify([l,k]));
  if(!l.stairs)assert.ok(deep,'a gallery comes too near the street at '+p.x+','+p.z);
  assert.ok(!sheet.when({...p,y:u.ground(p.x,p.z)}),'street at '+p.x+','+p.z);
 }
 for(const [x,z] of [[-17,-12],[17,12],[0,8]])assert.ok(sheet.when({x:sub.clinic.x+x,y:sub.clinic.y,z:sub.clinic.z+z})&&!sheet.when({x:sub.clinic.x+x,y:36,z:sub.clinic.z+z}));
 for(const [x,z] of [[-14,-11],[14,11],[0,8]])assert.ok(sheet.when({x:sub.relay.x+x,y:sub.relay.y,z:sub.relay.z+z}));
 for(const m of sub.mouths)assert.ok(!sheet.when(m.pos));
 assert.ok(!sheet.when({x:-770,y:10,z:-380}),'solid ground beside the gallery');
 assert.ok(steps>1000)
});
test('doors, stairs and labels all lie on the sheet',()=>{
 const ours=q=>q.id.startsWith('clinic-')||q.id.startsWith('vera-breach-'),below=q=>q.id.startsWith('pump-'),within=({x,z,w,h})=>(a,b)=>Math.abs(a-x)<w/2&&Math.abs(b-z)<h/2;
 for(const [part,mine] of [['town',q=>!ours(q)&&!below(q)],['clinic',ours],['pump',below]]){
  const {view,labels}=sheet.parts[part],inside=within(view),mouths=sub.mouths.filter(mine),doors=sub.doors.filter(mine);
  for(const q of [...mouths.map(m=>m.pos),...doors.map(d=>d.pos),part==='town'?sub.relay:sub[part]])assert.ok(inside(q.x,q.z),part);
  assert.equal(labels.length,mouths.length+doors.length+{town:4,clinic:2,pump:3}[part]);for(const [t,a,b] of labels)assert.ok(t&&inside(a,b),t)
 }
 assert.ok(sheet.parts.town.labels.some(([t])=>t==='Shelter'));
 assert.ok(sheet.when(sub.station.desk));
 const long=sheet.parts.line,all=within(long.view);
 for(const l of sub.legs)if(l.x<=-921)for(const k of [0,l.n]){const p=floor(l,k);assert.ok(all(p.x,p.z))}
 for(const [t,a,b] of long.labels)assert.ok(all(a,b),t);
 for(const d of sub.doors)assert.ok(sheet.when(d.pos),d.id+' off the passages');
 const fills=[];const g=new Proxy({},{get:(o,k)=>k in o?o[k]:()=>{},set(o,k,v){if(k==='fillStyle')fills.push(v);o[k]=v;return true}});
 const count=()=>{fills.length=0;sheet.marks(g,16,p=>[p.x,p.z]);return fills.filter(c=>c==='#96dfb9').length};
 assert.equal(count(),0);assert.equal(fills.length,sub.doors.length+sub.mouths.length);open.add(sub.doors[0].id);assert.equal(count(),1)
});
test('the folded-out map follows him through the network and its labels keep clear of each other',()=>{
 const at=(x,y,z)=>{ctx.player={pos:{x,y,z}};return sheet.part};
 assert.equal(at(-747,10,-400),'town');assert.equal(at(-909,16.5,-786),'town');assert.equal(at(-500,2.2,-213),'pump');assert.equal(at(-747,7,-346),'town');assert.equal(at(-1200,22.5,-1322),'line');assert.equal(at(-1683,26,-1741),'clinic');
 for(const d of [-1,1])assert.equal(at(...sub.line.at(70*d,-5).toArray()),'track');
 delete ctx.player;
 // drawBig at 720p and 1080p: u is the text unit, letters about 0.55 of the size wide
 for(const [W,H,u] of [[1280,720,12],[1920,1080,18]])for(const [id,{view,labels}] of Object.entries(sheet.parts)){
  const h=Math.min(H-13*u,48*u),w=Math.min(h*1.13,W*.6),k=Math.min(w/view.w,h/view.h),size=u*.79;
  const boxes=labels.map(([t,x,z])=>({t,x:(x-view.x)*k,y:(z-view.z)*k,w:t.length*size*.55+4}));
  for(const [i,a] of boxes.entries()){
   assert.ok(Math.abs(a.x)+a.w/2<w/2&&Math.abs(a.y)+size<h/2,id+' cuts off '+a.t);
   for(const b of boxes.slice(i+1))assert.ok(Math.abs(a.x-b.x)>(a.w+b.w)/2||Math.abs(a.y-b.y)>size,id+': '+a.t+' over '+b.t)
  }
 }
});
test('only men in the galleries are marked on it',()=>{
 const l=sub.legs.find(l=>!l.stairs),p=floor(l,5);
 assert.ok(sheet.sees({pos:p}));assert.ok(!sheet.sees({pos:{...p,y:u.ground(p.x,p.z)}}))
});

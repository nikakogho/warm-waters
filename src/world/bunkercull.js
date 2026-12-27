// What of the bunker has to be drawn. Its geometry is kept per room (RoomBatch); each frame the rooms that can be seen from the camera's room are found by going through
// open doorways, each narrowing the angle the next is seen under. Whole circle, not the view cone: turning round changes nothing, and the torches' shadows stay whole.
import * as THREE from 'three';
import {Batch,CELL} from './batch.js';
import {ROOMS,DOORS,STUCK,LINKS,roomAt} from './bunker.js';
void CELL;
// one mesh per room, kind and level of detail. `room` is a table id, or 'a+b' for what stands between two rooms and shows with either
export class RoomBatch extends Batch{constructor(){super({chunk:0,name:'bunker'});this.room='S'}
 buf(){const k=this.kind+'|'+this.lod+'|'+this.room;let b=this.b.get(k);if(!b){super.lk=null;const o=this.kind,l=this.lod;b=this.b.get(k)||null;if(!b){const t=new Batch({chunk:0});t.kind=o;t.lod=l;b=t.buf(0,0);this.b.set(k,b)}}return b}
 build(scene,mats){const out=[];for(const[k,b]of this.b){if(!b.v)continue;const[kind,l,room]=k.split('|'),cut=kind==='cutout',m=new THREE.Mesh(this.geometry(b),cut?mats.cutout:mats.opaque);if(cut)m.customDepthMaterial=mats.cutDepth;m.castShadow=l==='0';m.receiveShadow=true;m.name='b:'+k;m.userData.room=room;m.userData.fine=l!=='0';m.matrixAutoUpdate=false;scene?.add(m);out.push(m)}this.b.clear();return out}}
const FINE=26,TAU=Math.PI*2,wrap=a=>a-TAU*Math.round(a/TAU);
// doors: from doors.js, get(id) -> {open,t,gone}
export function createCull(ctx,data,doors){const[ox,,oz]=data.at,ways={},items=[];let last=null,first=true,shut=null;const seen=new Set(),path=new Set();
 const way=(id,a,b,x,z,w,h)=>{const A=ROOMS[a],Q=ROOMS[b],side=(A[2]<x&&Q[0]>x)||(Q[2]<x&&A[0]>x),p=side?[x,z-w/2,x,z+w/2]:[x-w/2,z,x+w/2,z],o={id,p,x,z,h};(ways[a]||=[]).push([b,o]);(ways[b]||=[]).push([a,o])};
 for(const[id,a,b,x,z,w,,start]of DOORS)way(start==='hole'||start==='missing'?null:id,a,b,x,z,w);for(const[,a,b,x,z,w]of STUCK)way(null,a,b,x,z,w);for(const[a,b,x,z,w]of LINKS)way(null,a,b,x,z,w);way(null,'R1','C1',-10.2,17.85,.5);
 const open=o=>{if(!o.id)return true;const d=doors.get(o.id);return !d||d.open||d.t>0||d.gone};
 // c, h: middle and half width of the angle still open
 const visit=(id,x,z,c,h,n)=>{seen.add(id);if(n>10)return;path.add(id);for(const[to,o]of ways[id]||[]){if(path.has(to)||!open(o))continue;const[a,b,d,e]=o.p;if(Math.hypot(o.x-x,o.z-z)<1.1){visit(to,x,z,c,Math.min(h+.6,Math.PI),n+1);continue}
   let p=wrap(Math.atan2(b-z,a-x)-c),q=wrap(Math.atan2(e-z,d-x)-c);if(Math.abs(p-q)>Math.PI){if(h>=Math.PI-.01){visit(to,x,z,wrap(c+Math.PI),Math.min(Math.PI,(TAU-Math.abs(p-q))/2+.03),n+1);continue}p<0?p+=TAU:q+=TAU}const lo=Math.max(-h,Math.min(p,q)-.02),hi=Math.min(h,Math.max(p,q)+.02);if(lo>=hi)continue;visit(to,x,z,wrap(c+(lo+hi)/2),(hi-lo)/2,n+1)}path.delete(id)};
 const show=(q,v)=>{if(q.v===v)return;q.v=v;q.set(v)};
 return{seen,items,
  // rooms: 'a' or 'a+b'; set(v) is called when it changes; box: things with fine detail also go when their room is further than FINE from the eye
  add(rooms,set,fine=false){const ids=String(rooms).split('+');items.push({ids,set,fine,v:undefined})},
  mesh(m){this.add(m.userData.room,v=>{m.visible=v},m.userData.fine)},
  get room(){return last},
  // below: is the camera under the ground at all; above it only the shaft is kept, for whoever looks in at the hatch
  update(below){const e=ctx.camera.matrixWorld.elements,x=e[12]-ox,y=e[13]-data.at[1],z=e[14]-oz;seen.clear();path.clear();if(!below)seen.add('S');else{const r=roomAt(x,Math.min(y,ROOMS.S[5]),z)||last||'S';last=r;visit(r,x,z,0,Math.PI,0)}
   for(const q of items){let v=false;for(const id of q.ids)if(seen.has(id)){if(q.fine){const r=ROOMS[id],dx=Math.max(r[0]-x,0,x-r[2]),dz=Math.max(r[1]-z,0,z-r[3]);if(dx*dx+dz*dz>FINE*FINE)continue}v=true;break}if(first)q.v=undefined;show(q,v)}first=false;void shut}}}

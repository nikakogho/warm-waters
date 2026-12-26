// Doors that open: wood, steel, padded and pressure doors with a wheel. A closed leaf is a physics part named '<surface>#door:<id>', so it stops bodies, shots and eyes.
// doors(ctx,G,C,list) with list items {id,x,y,z,w,h,kind,start:'open|closed|locked',wheel,alongX,side:-1|1 (which way it swings along its normal),out (side the bolt is on)}.
// Guards open what is in their way and it falls shut behind them. nav must be built with every leaf away: call prep() before, reset() after.
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch,shade} from './batch.js';
const LOOK={wood:{t:.05,s:'wood',noise:3,c:0xa89f72},padded:{t:.09,s:'wood',noise:1.6,c:0x4a322c},steel:{t:.07,s:'metal',noise:5,c:0xa89c84},pressure:{t:.14,s:'metal',noise:9,c:0xa89c84},mesh:{t:.04,s:'metal',noise:3,c:0x6a4a36}},SWING=1.75;
export function doors(ctx,G,C,list){const{physics,bus}=ctx,D=list.map(q=>({...q,part:LOOK[q.kind].s+'#door:'+q.id,open:false,locked:false,t:0,auto:0,pos:new THREE.Vector3(q.x,q.y,q.z)})),by=new Map(D.map(d=>[d.id,d]));
 for(const d of D){const K=LOOK[d.kind],T=K.t;C.box(d.part,d.x,d.y,d.z,d.alongX?d.w:T,d.h,d.alongX?T:d.w);
  const g=d.g=new THREE.Group(),b=d.b=new Batch({chunk:0,name:'door'}),w=d.w,h=d.h,m=L.metal;g.name='door:'+d.id;g.position.set(d.x-(d.alongX?w/2:0),d.y,d.z+(d.alongX?0:w/2));d.base=d.alongX?0:Math.PI/2;const bx=(x,y,z,a,q,c,l=m,k=K.c)=>b.box(x,y,z,a,q,c,l,k,{skip:''});
  if(d.kind==='wood'){for(let k=0;k<6;k++)bx(w/2,.02+k*.33,0,w-.02,.318,T,L.woodTrim,shade(K.c,.84+((k*7+(d.x*3|0))%5)*.05));bx(w/2,.03,0,w-.04,h-.06,T*.6,L.woodTrim,0x5a4a34);for(const z of[-1,1]){bx(w-.12,.98,z*.05,.03,.03,.06,L.metalWorn,0x9a8a60);bx(w-.18,.98,z*.08,.14,.025,.02,L.metalWorn,0x9a8a60)}}
  else if(d.kind==='padded'){bx(w/2,.02,0,w-.02,h-.03,T,L.cloth);for(const z of[-1,1])for(let j=0;j<6;j++)for(let i=0;i<4;i++)bx(.18+i*(w-.36)/3,.2+j*.32,z*T*.5,.035,.035,.02,L.metalWorn,0xb09a58);for(const z of[-1,1])bx(w-.1,.95,z*.08,.03,.18,.05,L.metalWorn,0x9a8a60)}
  else if(d.kind==='steel'){bx(w/2,.02,0,w-.02,h-.03,T);for(const z of[-1,1]){for(const y of[.35,1.55])bx(w/2,y,z*T*.6,w-.12,.09,.03,m,0x8a7c66);for(const x of[.05,w-.05])bx(x,.04,z*T*.51,.07,h-.08,.006,m,0x6e4a34);bx(w/2,.03,z*T*.515,w-.06,.1,.006,m,0x5a3a28);bx(w-.16,.95,z*.07,.22,.045,.03,L.metalWorn,0x8a8a80)}}
  else if(d.kind==='mesh'){for(const[x,y,a,q]of[[.025,0,.05,h],[w-.025,0,.05,h],[w/2,0,w,.05],[w/2,h-.05,w,.05],[w/2,h*.5,w,.04]])bx(x,y,0,a,q,T);b.kind='cutout';b.quad([0,0,.005],[w,0,.005],[w,h,.005],[0,h,.005],L.grating,0x7a5a44);b.quad([w,0,-.005],[0,0,-.005],[0,h,-.005],[w,h,-.005],L.grating,0x7a5a44);b.kind='opaque'}
  else{bx(w/2,.01,0,w+.14,h+.05,T*.7);bx(w/2,.08,0,w-.06,h-.12,T);for(const z of[-1,1]){for(const y of[.45,1.5])bx(w/2,y,z*T*.56,w-.05,.13,.05,m,0x7f7a68);for(let k=0;k<12;k++){const a=k/12*6.283,q=(k+1)/12*6.283;b.beam([w/2+Math.cos(a)*.21,1.04+Math.sin(a)*.21,z*.15],[w/2+Math.cos(q)*.21,1.04+Math.sin(q)*.21,z*.15],.03,.03,m,0x8a2a1c)}for(let k=0;k<2;k++){const a=k*1.57+.4;b.beam([w/2-Math.cos(a)*.2,1.04-Math.sin(a)*.2,z*.15],[w/2+Math.cos(a)*.2,1.04+Math.sin(a)*.2,z*.15],.025,.025,m,0x8a2a1c)}b.beam([w/2,1.04,z*.05],[w/2,1.04,z*.16],.05,.05,m,DKK)}for(const y of[.25,1.7])bx(-.02,y,0,.1,.16,T+.06,m,0x5e5a4c)}
  ctx.scene.add(g)}
 const free=d=>{for(const p of[ctx.player,...ctx.ai?.enemies||[]]){if(!p?.pos||p.alive===false)continue;if(Math.abs(p.pos.y-d.y)<1.6&&Math.hypot(p.pos.x-d.x,p.pos.z-d.z)<.85)return false}return true};
 const set=(d,on,{who='player',quiet=false}={})=>{if(d.open===on||(on&&d.locked)||(!on&&!free(d)))return false;d.open=on;physics.setPart(d.part,!on);d.auto=who==='guard'?3:0;if(!quiet){const K=LOOK[d.kind];ctx.audio?.playAt?.(d.kind==='wood'||d.kind==='padded'?'door_wood':d.kind==='steel'?'door_steel':d.kind==='mesh'?'mesh_door':'door_pressure',d.pos,{volume:on?1:.8,pitch:d.kind==='padded'?.7:1});bus.emit('door',{id:d.id,open:on,by:who});if(who==='player')ctx.player.makeNoise(K.noise*(ctx.player.crouched?.55:1)*(d.quiet||1),'door',d.pos.clone())}return true};
 const side=(d,p)=>d.alongX?p.z-d.z:p.x-d.x,lat=(d,p)=>Math.abs(d.alongX?p.x-d.x:p.z-d.z);
 const api={list:D,get:id=>by.get(id),set,
  prep(){for(const d of D)physics.setPart(d.part,false)},
  finish(mats){for(const d of D){for(const m of d.b.build(null,mats)){m.matrixAutoUpdate=true;d.g.add(m)}delete d.b}},
  reset(){for(const d of D){d.open=d.start==='open';d.locked=d.start==='locked';d.auto=0;d.t=d.open?1:0;physics.setPart(d.part,!d.open);d.g.rotation.y=d.base-d.side*SWING*d.t}},
  // the player's prompts; the list of extras is emptied on every reset, so call this after it
  offer(){const P=ctx.player;for(const d of D){const near=()=>Math.abs(P.pos.y-d.y)<1.2,o={kind:'door',id:d.id,pos:d.pos,radius:1.75,once:false,blind:true};
   P.addInteractable({...o,id:d.id+'+',hold:d.wheel,text:d.wheel?'Turn the wheel':'Open the door',enabled:()=>!d.open&&!d.locked&&near(),onUse:()=>set(d,true)});
   P.addInteractable({...o,id:d.id+'-',low:d.kind!=='mesh',text:'Close the door',enabled:()=>d.open&&d.t>.9&&near()&&free(d),onUse:()=>set(d,false)});
   if(d.start==='locked'&&d.out){P.addInteractable({...o,id:d.id+'b',hold:.8,text:'Slide the bolt',enabled:()=>d.locked&&near()&&side(d,P.pos)*d.out>0,onUse:()=>{d.locked=false;set(d,true)}});P.addInteractable({...o,id:d.id+'x',text:'Bolted',deny:'Bolted from the other side',enabled:()=>d.locked&&near()&&side(d,P.pos)*d.out<0,onUse(){}})}}},
  update(dt){for(const d of D){for(const e of ctx.ai?.enemies||[]){if(!e.alive||!e.path||Math.abs(e.pos.y-d.y)>1.2||Math.abs(e.pos.x-d.x)>1.7||Math.abs(e.pos.z-d.z)>1.7)continue;const s=side(d,e.pos);let cross=false,p=e.pos;for(let i=e.pi;i<Math.min(e.path.length,e.pi+3);i++){const q=e.path[i],a=side(d,p),b=side(d,q);if(a*b<=0&&Math.abs(a-b)>.05){const t=Math.abs(a)/Math.abs(a-b);cross=Math.abs(d.alongX?p.x+(q.x-p.x)*t-d.x:p.z+(q.z-p.z)*t-d.z)<d.w/2+.2;break}p=q}if(!cross&&Math.abs(s)>.5)continue;if(cross&&!d.open&&!d.sealed){d.locked=false;set(d,true,{who:'guard'})}if(d.auto)d.auto=3}
   if(d.auto>0&&d.open&&(d.auto-=dt)<=0){d.auto=.4;if(set(d,false,{who:'guard'}))d.auto=0}
   const w=d.open?1:0;if(d.t!==w){d.t+=Math.sign(w-d.t)*Math.min(Math.abs(w-d.t),dt*(d.kind==='pressure'?1.1:2.4));const k=d.t*d.t*(3-2*d.t);d.g.rotation.y=d.base-d.side*SWING*k}}}};
 return api}
const DKK=0x2b2d2a;

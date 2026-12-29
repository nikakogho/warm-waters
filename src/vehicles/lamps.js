// Burning lamps for any vehicle: one additive mesh per car, drawn only while
// something is lit. A lamp is {role,x,y,z,w,h,dir}: half sizes, dir +1 or -1 the way
// it faces along z. Roles: head, rear, left, right, and pool, the patch of road ahead.
//   const l=createLamps(spec,road);root.add(l.mesh);l.set({head,rear,left,right,back})   levels 0..1
// `road` is the height of the road in the same axes. From the rear lamps come, without anything in
// the spec: `brake`, a wider red round them once rear is over the tail level, `back`, the white
// reversing lamp (where the spec has no clear lens of its own), and what both throw on the road.
import * as T from 'three';
import {CAR} from './tune.js';
import {sideOf,working,dress} from './headlights.js';

export const ROLE=['head','rear','left','right','pool','brake','back','redroad','whiteroad'];
const TINT={head:[5.2,4.7,3.6],rear:[2.3,.020,.012],left:[4.2,1.65,.10],right:[4.2,1.65,.10],pool:[.034,.030,.021],
 // red has to stay red: brighter than this the tone curve turns it into a white lamp
 brake:[.95,.010,.006],back:[2.6,2.5,2.2],redroad:[.013,.0004,.0002],whiteroad:[.016,.015,.013]};
const N=12,shapes=new WeakMap();let material;
export const TAIL=.28; // the rear lamp as a tail light; 1 is braking
// how far the lamps are up, from the weather's daylight; the same ramp drives the real beam
export const dusk=(daylight=1)=>Math.min(1,Math.max(0,(.42-daylight)/.31));

// Window glass is drawn unlit, so without this it would glow at night.
const panes=[];let level0=-1;
export function daylit(m){panes.push([m,m.color.clone()]);level0=-1;return m}
export function dim(daylight=1){const v=Math.round((.10+.90*Math.min(1,Math.max(0,daylight)))*50)/50;if(v===level0)return;level0=v;for(const [m,c] of panes)m.color.copy(c).multiplyScalar(v)}

// what follows from the rear lamps. One lamp in the middle is a motorcycle: no reverse gear
function behind(spec,road){
 const rear=spec.filter(l=>l.role==='rear'),out=[];if(!rear.length)return out;
 for(const l of rear)out.push({...l,role:'brake',halo:Math.max(3.4,.17/Math.max(l.w,l.h))});
 const pair=rear.length>1,{y,z,dir}=rear[0],reach=Math.max(...rear.map(l=>Math.abs(l.x)));
 if(pair&&!spec.some(l=>l.role==='back'))for(const l of rear)out.push({...l,role:'back',x:l.x-Math.sign(l.x)*l.w*(l.w>.08?.62:0),w:l.w>.08?l.w*.34:l.w*.8,h:l.h*.8,halo:3.2});
 const pool=(role,w,h)=>({role,x:0,y:road+.09,z:z+dir*h*.7,w,h,dir:dir<0?-1:1,flat:true});
 out.push(pool('redroad',reach+1,2.1));if(pair)out.push(pool('whiteroad',reach+.9,2.9));
 return out
}
// centre, bright rim, dark rim: the glow needs no texture
function shape(own,road){
 let s=shapes.get(own);if(s)return s;
 const p=[],index=[],who=[];
 for(const l of [...own,...behind(own,road)]){
  const o=p.length/3,flat=l.role==='pool'||l.flat,side=l.role==='head'?sideOf(l):0,r=ROLE.indexOf(l.role);
  const at=(u,v,out)=>flat?p.push(l.x+u*l.w,l.y,l.z+v*l.h*l.dir):p.push(l.x+u*l.w,l.y+v*l.h,l.z+out*l.dir);
  at(0,0,0);who.push([r,1,side]);
  for(const [size,power,out] of flat?[[.4,.55,0],[1,0,0]]:[[1,.8,0],[l.halo||2.6,0,l.halo?.007:.004]])for(let i=0;i<N;i++){
   const a=i/N*Math.PI*2,c=Math.cos(a),q=Math.sin(a),k=size===1&&!flat?1/Math.max(Math.abs(c),Math.abs(q))**.7:1;
   at(c*k*size,q*k*size,out);who.push([r,power,side])
  }
  // seen from the front only; a pool from above
  const front=flat?l.dir<0:l.dir>0,tri=(a,b,c)=>front?index.push(a,b,c):index.push(a,c,b);
  for(let i=0;i<N;i++){const j=(i+1)%N,a=o+1+i,b=o+1+j,c=a+N,d=b+N;tri(o,a,b);tri(a,c,b);tri(b,c,d)}
 }
 const position=new T.Float32BufferAttribute(p,3),g=new T.BufferGeometry();g.setAttribute('position',position);g.computeBoundingSphere();
 shapes.set(own,s={position,index:new T.Uint16BufferAttribute(index,1),who,sphere:g.boundingSphere});return s
}
export function createLamps(spec,road=0){
 const s=shape(spec,road),g=new T.BufferGeometry(),c=new T.Float32BufferAttribute(new Float32Array(s.position.count*3),3);
 g.setAttribute('position',s.position);g.setAttribute('color',c);g.setIndex(s.index);g.boundingSphere=s.sphere;
 material??=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const mesh=new T.Mesh(g,material);mesh.name='Lamps';mesh.visible=false;mesh.renderOrder=3;mesh.raycast=()=>{};
 let was='',mark=null,dead=0;const level=ROLE.map(()=>0);
 return {mesh,level,set({head=0,rear=0,left=0,right=0,back=0,blind=0}={}){
  // blind: headlights shot out, see headlights.js. head stays the level of the switch, the rest follows it
  if(blind!==dead){dead=blind;mark=dress(mesh.parent||mesh,spec,blind,mark)}
  const brake=(rear-TAIL)/(1-TAIL);
  // on the road only after dark, when the car's own lamps are on
  [head,rear,left,right,head*working(blind),brake,back,brake*head,back*head].forEach((v,i)=>{level[i]=Math.round(Math.min(1,Math.max(0,v))*32)/32});
  const key=level.join()+blind;if(key===was)return;was=key;
  mesh.visible=level.some(v=>v>0);if(!mesh.visible)return;
  s.who.forEach(([r,k,side],i)=>{const t=TINT[ROLE[r]],v=side&&(side&blind)===side?0:level[r]*k;c.setXYZ(i,t[0]*v,t[1]*v,t[2]*v)});c.needsUpdate=true
 }}
}

// ---- the cars of the garage and the patrols; they face -Z, heights from the ground
const own=new Map();
export function carLamps(paint,kit){
 if(own.has(paint))return own.get(paint);
 const Y=-CAR.ride,L=(role,x,y,z,w,h,dir)=>({role,x,y:y+Y,z,w,h,dir}),out=[];
 if(kit?.bike)out.push(L('head',0,.93,-.645,.07,.07,-1),L('rear',0,.79,.88,.036,.026,1));
 else for(const s of [-1,1]){
  if(kit){const len=kit.extents[1],w=kit.extents[0];out.push(L('head',s*(w-.33),.777,-len-.024,.15,.05,-1),L('rear',s*(w-.33),.777,len+.024,.15,.05,1))}
  else out.push(L('head',s*.43,.82,-1.80,.07,.07,-1),L('rear',s*.72,.80,1.822,.034,.034,1))
 }
 own.set(paint,out);return out
}

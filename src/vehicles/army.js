// The occupation's own vehicles as downloaded models, packed by tools/vehicles/build-*.mjs:
//   carrier  "Abandoned Soviet BTR - 80" by Coozy (GameDevNick), CC BY 4.0
//   truck    "Ural 4320" by Brout (davidbroutian), CC BY 4.0
// +Z forward, road at 0, as in fleet.js, whose code-built models come back when a file is missing: every function here
// then returns null, and the callers keep what they had. Everything that depends on the shape is in one place below.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshBVH,acceleratedRaycast} from 'three-mesh-bvh';
import {scan,painted,ScanPaint} from './scans.js';

const FILE={apc:'btr',shuttle:'ural',truck:'ural'},both=[-1,1],V=(...a)=>new T.Vector3(...a);
export const army=kind=>FILE[kind]&&scan(FILE[kind])||null;

// Half width and half length of the hull, without aerial and mirrors. [new, height] and the crew's places.
const DATA={
 apc:{half:[1.49,3.82],height:1.9,axles:[2.0905,-2.4517],track:1.135,
  // the gunner is counted from the turret's axis
  seats:[[.5,1.645,1.86],[0,1.995,-.13]],pivot:.912,muzzle:[0,2.147,1.631]},
 ural:{half:[1.46,3.64],height:3.14,axles:[2.2024,-2.5304],track:1.142,
  seats:[[.5,1.70,1.12],[-.5,1.70,1.12]],
  // what a shot through the driver's side window has to pass, and where his head is
  window:{head:[.5,2.33,1.12],x:1.02,y:[2.08,2.58],z:[.90,1.64]}}
};
const data=kind=>army(kind)?DATA[kind==='apc'?'apc':'ural']:null;
export const size=kind=>data(kind)?.half||null;
export const shape=kind=>data(kind);
export const seats=kind=>data(kind)?.seats||null;
export const cabWindow=()=>data('shuttle')?.window||null;

// ---- one material for the model and for what is added in code. A vertex with a texture coordinate below zero
// (see bare) has no texture: plain vertex colour. So crew, curtain and hatches darken and burn with their vehicle.
export class ArmyPaint extends ScanPaint{
 constructor(p){super(p);this.name='army paint'}
 customProgramCacheKey(){return 'army-paint'}
 onBeforeCompile(s){
  super.onBeforeCompile(s);
  s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
#ifdef USE_MAP
if(vMapUv.x<-.5){diffuseColor.rgb=diffuse*vColor.rgb;roughnessFactor=.8;metalnessFactor=0.;}
#endif`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
#ifdef USE_MAP
if(vMapUv.x<-.5)normal=nonPerturbedNormal;
#endif`)}
}
const paints=new WeakMap();
export function armyMaterial(kind){
 const s=army(kind);if(!s)return null;
 if(!paints.has(s)){const m=new ArmyPaint();m.copy(s.material);m.name='army paint';paints.set(s,m)}
 return paints.get(s)
}
// harmless for the untextured fleet material, so the callers need not ask which one they have
export function bare(g){
 if(!g)return g;const n=g.attributes.position.count,a=new Float32Array(n*2).fill(-2);
 g.setAttribute('uv',new T.BufferAttribute(a,2));return g
}
const tint=(g,hex)=>{const n=g.attributes.position.count,c=new T.Color(hex),a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return bare(g)};
const box=(x,y,z,w,h,d,c,rx=0,ry=0)=>tint(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).translate(x,y,z),c);
const drum=(x,y,z,r,h,c,n=18,r2=r)=>tint(new T.CylinderGeometry(r2,r,h,n).translate(x,y,z),c);
const white=g=>painted(g,0xffffff),OLIVE=0x4d553a,DARK=0x33382a,BLACK=0x14150f,STEEL=0x5b5c50;

// ---- parts
const cache=new Map();
const once=(s,k,f)=>{let m=cache.get(s);if(!m)cache.set(s,m=new Map());if(!m.has(k))m.set(k,f());return m.get(k)};
function hubs(s){return Object.entries(s.nodes).filter(([,n])=>n.extras.wheels).map(([name,n])=>({name,at:n.at,hubs:n.extras.wheels,r:n.extras.radius}))}
function wheels(s){
 const out=[];
 for(const w of hubs(s))for(const [x,y,z] of w.hubs){const g=s.parts[w.name].clone().translate(...w.at.map(v=>-v));if(x<0)g.rotateY(Math.PI);out.push(white(g.translate(x,y,z)))}
 return out
}
export function tyre(kind){
 const s=army(kind);if(!s)return null;const w=hubs(s)[0];
 return {r:w.r,x:Math.abs(w.hubs[0][0]),z:[...new Set(w.hubs.map(h=>h[2]))],geometry:once(s,'tyre',()=>white(s.parts[w.name].clone().translate(...w.at.map(v=>-v))))}
}
// The open hatches of a carrier with its crew up. The model's own lids are drawn shut, so each opening is a dark well
// inside a raised rim that hides them, with the lid swung away.
function driverHatch(){
 const x=.5,y=1.914,z=1.86;
 return [tint(new T.LatheGeometry([[.36,-.03],[.36,.03],[.29,.04],[.28,.012],[0,.012]].map(p=>new T.Vector2(...p)),20).translate(x,y,z),OLIVE),drum(x,y+.015,z,.275,.008,BLACK,20),
  // lid, hinged ahead of him, lying forward on the deck
  drum(x,y+.052,z+.62,.33,.03,OLIVE,20),drum(x,y+.075,z+.62,.25,.018,DARK,16),box(x,y+.045,z+.335,.3,.04,.07,STEEL)]
}
function gunnerHatch(){
 const y=2.264,z=-.13;
 return [tint(new T.LatheGeometry([[.33,-.02],[.33,.055],[.265,.065],[.255,.012],[0,.012]].map(p=>new T.Vector2(...p)),20).translate(0,y,z),OLIVE),drum(0,y+.015,z,.25,.008,BLACK,20),
  box(0,y+.14,z-.37,.50,.24,.035,OLIVE,-.25),...both.map(s=>box(s*.15,y+.045,z-.335,.05,.05,.06,STEEL))]
}
// Turret and gun out of the simple far model: it has them in one piece with the hull.
function split(g){
 const p=g.attributes.position,hull=[],head=[],q=g.index.array,z0=DATA.apc.pivot;
 const on=i=>{const x=p.getX(i),y=p.getY(i),z=p.getZ(i);return y>1.86&&(Math.hypot(x,z-z0)<.95||y>1.95&&Math.abs(x)<.2&&z>z0&&z<2.7)};
 for(let i=0;i<q.length;i+=3){const t=[q[i],q[i+1],q[i+2]];(t.every(on)&&t.some(k=>p.getY(k)>1.95)?head:hull).push(...t)}
 // only the corners each half uses, so that its bounds are its own
 const cut=list=>{
  const used=[...new Set(list)],to=new Map(used.map((v,i)=>[v,i])),o=new T.BufferGeometry();
  for(const [name,a] of Object.entries(g.attributes)){const b=new T.BufferAttribute(new a.array.constructor(used.length*a.itemSize),a.itemSize,a.normalized);used.forEach((v,i)=>{for(let k=0;k<a.itemSize;k++)b.setComponent(i,k,a.getComponent(v,k))});o.setAttribute(name,b)}
  o.setIndex(list.map(v=>to.get(v)));return o
 };return [cut(hull),cut(head)]
}
const ready=g=>{g.computeBoundingBox();g.computeBoundingSphere();return g};
const merge=list=>ready(mergeGeometries(list));
// a carrier with its crew up: hull and turret apart, near and far. The turret's axis is its origin along z
export function carrier(){
 const s=army('apc');if(!s)return null;
 return once(s,'carrier',()=>{
  const back=g=>g.translate(0,0,-DATA.apc.pivot),[hull,head]=split(s.parts.far),lid=driverHatch(),ring=gunnerHatch();
  return {pivot:DATA.apc.pivot,muzzle:V(...DATA.apc.muzzle),
   near:{hull:merge([white(s.parts.body),...wheels(s),...lid]),turret:merge([back(mergeGeometries([white(s.parts.turret),white(s.parts.gun)])),...ring])},
   far:{hull:merge([white(hull),...lid]),turret:merge([back(white(head).clone()),...ring])}}
 })
}
// the convoy's truck. The bench is for the pair that rides in the back, see life.js
export function truck(){
 const s=army('shuttle');if(!s)return null;
 return once(s,'truck',()=>{
  const bench=[box(0,1.683,-2.44,2.1,.07,.42,0x4a4433),...both.flatMap(x=>[box(x*.85,1.55,-2.44,.07,.22,.34,DARK)])];
  return {near:merge([white(s.parts.body),white(s.parts.canvas),...wheels(s),...bench]),far:merge([white(s.parts.far),...bench])}
 })
}
// parked, shut and empty: what core/props.js calls a scan, so that scans.js of the world draws it with three levels of detail
export const PARKED={army_btr:'apc',army_ural:'truck'};
export function parkedScan(id){
 const kind=PARKED[id],s=army(kind);if(!s)return null;
 return once(s,'parked',()=>{
  const near=merge([...Object.keys(s.parts).filter(n=>n!=='far'&&!s.nodes[n].extras.wheels).map(n=>white(s.parts[n])),...wheels(s)]),far=ready(white(s.parts.far));
  return {id,parts:[{name:id,material:armyMaterial(kind),lods:[near,near,far]}],size:near.boundingBox.clone()}
 })
}
// Curtain over the truck's rear opening, hung from its top edge, y 0 downwards; scale.y rolls it up.
export const CURTAIN=[0,2.835,-3.515];
export function curtain(){
 if(!army('shuttle'))return null;
 const rows=5,cols=20,p=[],c=[],index=[],a=new T.Color(0x565a3c),b=new T.Color(0x3c402b),q=new T.Color();
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols*2-1,v=j/rows,w=1.0+(1.13-1.0)*v,top=-.10*u*u;
  p.push(u*w,top+(-.845-top)*v,.018*Math.sin(i*1.9)*(.3+.7*v));q.copy(a).lerp(b,.5+.5*Math.sin(i*1.9+.7)).toArray(c,c.length)
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i,n=k+cols+1;index.push(k,k+1,n,k+1,n+1,n)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(index);g.computeVertexNormals();return ready(bare(g))
}
// the tailboard a seized battery is hung on
export const tailboard=()=>army('shuttle')?V(0,1.56,-3.76):null;
// windscreen, two flat panes, corners as cab.js wants them
export const cabPanes=()=>army('shuttle')?both.map(s=>[[s*.045,2.09,1.948],[s*.93,2.09,1.832],[s*.90,2.575,1.712],[s*.045,2.575,1.828]]):null;

// ---- lamps on the models' own lenses, see lamps.js
const L=(role,x,y,z,w,h,dir=1)=>({role,x,y,z,w,h,dir}),turn=s=>s>0?'left':'right';
const LAMPS={
 apc:[...both.flatMap(s=>[L('head',s*1.06,1.58,2.75,.07,.07),L(turn(s),s*1.11,1.45,2.865,.03,.03),L('rear',s*.82,1.75,-3.64,.095,.05,-1)]),L('pool',0,.10,7.4,2.1,3.8)],
 shuttle:[...both.flatMap(s=>[L('head',s*.87,1.35,3.105,.095,.095),L(turn(s),s*1.06,1.42,3.10,.04,.04),L('rear',s*1.08,1.20,-3.53,.09,.06,-1),L(turn(s),s*1.28,1.20,-3.53,.06,.06,-1)]),L('pool',0,.10,7.6,2.1,3.8)]
};
export const lamps=kind=>army(kind)?LAMPS[kind]:null;

// ---- level of detail for a vehicle that moves. Shots always meet the near shape.
export const NEAR=45;
export function detail(mesh,near,far){
 // a search tree, or every bullet would ask twenty thousand triangles
 near.boundsTree??=new MeshBVH(near,{indirect:true});
 mesh.raycast=function(ray,hits){const g=this.geometry;this.geometry=near;acceleratedRaycast.call(this,ray,hits);this.geometry=g};
 // d2 is the squared distance as it looks through the present lens; some way between the two, so it does not flicker
 return d2=>{const on=mesh.geometry===near;mesh.geometry=d2<(on?NEAR+3:NEAR)**2?near:far}
}

// ---- the drivable copy from outside: -Z ahead, origin at the centre of mass, `ride` above the road
export function drivenHull(kind,ride){
 const s=army(kind);if(!s)return null;
 return once(s,'driven'+ride,()=>merge([...Object.keys(s.parts).filter(n=>n!=='far'&&!s.nodes[n].extras.wheels).map(n=>white(s.parts[n]).clone())]).clone().rotateY(Math.PI).translate(0,-ride,0))
}

// The occupation's battle tank, a T-90A. Art only. +Z is forward, y 0 the road, x and z centred on
// the hull. The shapes come from t90-data.js (tools/build-t90.mjs, artist credit there and in Credits).
//   const t=buildTank();scene.add(t.root)
//   t.turret.rotation.y   traverse, positive to the tank's left (+x)
//   t.barrel.rotation.x   pitch, NEGATIVE raises the gun: TANK.pitch[0] up to lowest(yaw)
//   t.muzzle              empty object at the tip, its +Z out of the bore
//   t.roll(left,right)    metres each track has run since the last call; no call, no work
// Seven draws, one material. Geometry is shared by all tanks, so dispose only t.dispose().
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {dynamicGeometry} from './fleet.js';
import {T90} from './t90-data.js';

export const TANK={length:7,width:3.6,deck:1.27,roof:1.9,top:2.54,ring:[0,1.185,.205],trunnion:[0,.311,1.208],barrel:4.43,pitch:[-.24,.09],
 track:{x:1.336,width:.586,wheel:.368,axle:.402},keypad:[0,.74,-3.36]};
export const lowest=yaw=>Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))<1.9?TANK.pitch[1]:-.07;
const steel=0x565850,black=0x232624,rubber=0x2b2c2a,bare=0x6f7069,yellow=0xc79a2c;
const tau=Math.PI*2;

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function decode({p,n,c,i}){
 const g=new T.BufferGeometry(),P=new Int16Array(bytes(p).buffer),N=new Int8Array(bytes(n).buffer),C=bytes(c);
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(P,v=>v/4000),3));
 g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(N,v=>v/127),3));
 g.setAttribute('color',new T.BufferAttribute(Float32Array.from(C,v=>(v/255)**2),3));
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(i).buffer),1));return g
}
function drawn(f){
 const B=new Batch({chunk:0});f(B,(x,y,z,w,h,d,c,l=L.metal)=>B.box(x,y-h/2,z,w,h,d,l,c,{skip:'',ao:.8}));
 const g=dynamicGeometry(B);g.deleteAttribute('uv');return g
}
function joined(a,b){
 const g=new T.BufferGeometry(),n=a.attributes.position.count,ix=q=>q.index?[...q.index.array]:Array.from({length:q.attributes.position.count},(_,i)=>i);
 for(const k of ['position','normal','color']){const u=a.attributes[k].array,v=b.attributes[k].array,o=new Float32Array(u.length+v.length);o.set(u);o.set(v,u.length);g.setAttribute(k,new T.BufferAttribute(o,3))}
 g.setIndex([...ix(a),...ix(b).map(i=>i+n)]);return g
}
// armoured lock box on the stern plate below the fuel drums, facing -Z: striped frame, twelve keys, a small display
const keypad=()=>drawn((B,box)=>{
 const [x,y,z]=TANK.keypad;box(x,y,z+.27,.46,.40,.64,steel);box(x,y+.215,z-.03,.50,.03,.18,steel);
 for(let i=0;i<8;i++){const k=(i-3.5)*.0575,c=i%2?black:yellow;box(x+k,y+.172,z-.055,.0575,.045,.012,c);box(x+k,y-.172,z-.055,.0575,.045,.012,c)}
 for(let i=0;i<5;i++)for(const s of [-1,1])box(x+s*.207,y+(i-2)*.0598,z-.055,.045,.0598,.012,i%2?yellow:black);
 box(x,y,z-.052,.35,.29,.01,black);box(x,y+.105,z-.06,.27,.05,.012,0x3f6b4a);
 for(let r=0;r<4;r++)for(let c=0;c<3;c++)box(x+(c-1)*.082,y+.045-r*.052,z-.064,.062,.036,.018,r===3&&c===2?0x992d1a:0xb9b8a8)
});
const link=()=>drawn((B,box)=>{
 // one shoe, outside at -y, running along z: twin plates, cross rib, pins, guide horns
 const w=TANK.track.width;for(const s of [-1,1]){B.box(s*.135,-.019,0,.21,.036,.128,L.metal,steel,{skip:''})}
 B.box(0,-.032,.055,w,.045,.04,L.metal,bare,{skip:''});B.box(0,.015,0,.05,.065,.07,L.metal,black)
});

// ---- running gear
const R=TANK.track.wheel,road=[8.18,4.92,1.66,-1.60,-4.86,-8.12].map(x=>({z:(x+1.785)*.2443,y:TANK.track.axle,r:R}));
const drive={z:-2.261,y:.627,r:.292},idler={z:3.154,y:.624,r:.242};
// the belt: tightest line round the wheels, as evenly spaced [z,y,angle]
function belt(){
 const pts=[];for(const w of [...road,drive,idler])for(let i=0;i<48;i++){const a=i/48*tau,r=w.r+.019;pts.push([w.z+Math.cos(a)*r,w.y+Math.sin(a)*r])}
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const half=list=>{const h=[];for(const p of list){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=1e-9)h.pop();h.push(p)}h.pop();return h};
 const line=[...half(pts),...half([...pts].reverse())],len=line.map((p,i)=>{const q=line[(i+1)%line.length];return Math.hypot(q[0]-p[0],q[1]-p[1])}),total=len.reduce((a,b)=>a+b);
 return {total,at(s){s=(s%total+total)%total;let i=0;while(i<len.length-1&&s>len[i])s-=len[i++];const p=line[i],q=line[(i+1)%line.length],t=s/len[i];return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,Math.atan2(q[1]-p[1],q[0]-p[0])]}}
}
let kit;
const make=()=>{const b=belt(),n=Math.round(b.total/.149);return {hull:joined(decode(T90.hull),keypad()),turret:decode(T90.turret),gun:decode(T90.gun),road:decode(T90.road),drive:decode(T90.drive),idler:decode(T90.idler),link:link(),belt:b,links:n,pitch:b.total/n,
 material:new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.05,side:T.DoubleSide})}};

export function buildTank(){
 kit??=make();
 const mesh=(g,name)=>{const m=new T.Mesh(g,kit.material);m.name=name;m.castShadow=m.receiveShadow=true;return m};
 const root=new T.Group();root.name='Tank';
 const body=mesh(kit.hull,'Tank hull'),tower=mesh(kit.turret,'Tank turret'),barrel=mesh(kit.gun,'Tank gun'),muzzle=new T.Object3D();
 tower.position.set(...TANK.ring);barrel.position.set(...TANK.trunnion);muzzle.position.z=TANK.barrel;muzzle.name='Tank muzzle';
 barrel.add(muzzle);tower.add(barrel);root.add(body,tower);
 const many=(g,name,n)=>{const m=new T.InstancedMesh(g,kit.material,n);m.name=name;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m);return m};
 const sets=[[many(kit.road,'Tank wheels',12),road],[many(kit.drive,'Tank sprockets',2),[drive]],[many(kit.idler,'Tank idlers',2),[idler]]],links=many(kit.link,'Tank tracks',kit.links*2),moving=[...sets.map(s=>s[0]),links];
 const run=[0,0],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),k=new T.Vector3(1,1,1);
 function lay(side){
  const s=side?-1:1,d=run[side]; // 0 is the tank's left, +x
  q.identity();for(const [set,at] of sets)for(const [i,w] of at.entries()){q.setFromEuler(e.set(d/w.r*s,s>0?0:Math.PI,0,'YXZ'));set.setMatrixAt(side*at.length+i,m.compose(p.set(s*TANK.track.x,w.y,w.z),q,k))}
  // the lower run stays on the road while the tank goes forward, so the belt turns backwards there
  for(let i=0;i<kit.links;i++){const [z,y,a]=kit.belt.at(i*kit.pitch-d);q.setFromEuler(e.set(-a,0,0));links.setMatrixAt(side*kit.links+i,m.compose(p.set(s*TANK.track.x,y,z),q,k))}
 }
 function roll(left=0,right=left){
  if(!left&&!right)return;
  if(left){run[0]+=left;lay(0)}if(right){run[1]+=right;lay(1)}
  for(const x of moving)x.instanceMatrix.needsUpdate=true
 }
 lay(0);lay(1);for(const x of moving)x.computeBoundingSphere();
 return {root,turret:tower,barrel,muzzle,roll,dispose(){for(const x of moving)x.dispose();root.removeFromParent()}}
}

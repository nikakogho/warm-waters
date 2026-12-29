// Ladas left at the kerb along both avenues. parkedRow() places them, parkedSolids() makes them solid, installParked() draws
// them all as two shared meshes per distance. src/vehicles/hijack.js turns the one he takes into a car that drives.
import * as T from 'three';
import {along} from './survey-sites.js';
import {crossings} from './pavement.js';
import {obstacles} from './survey-life.js';
import {rng} from '../world/geo.js';
import {ladaStreet} from '../vehicles/lada.js';
import {sedan} from '../vehicles/sedan.js';

export const COLORS=[0xb9b6aa,0x596c75,0x7d3a35,0xa99a72,0x4f5f4c,0x2f3d52,0x8f8d86];
export const KERB=8.8;               // middle of the car from the centre line: the kerb is at 10, traffic keeps inside 7
export const SIZE=[1.8,1.36,4.3];    // its box
export const RANGE=230,NEAR=55;
// metres along the first avenue where a mission, a shop or a motorbike uses the kerb
export const BUSY=[88,98,1104,1360,1375,1488,1530,1574,1660,1905,2020,2045,2842];   // 2020: the convoy turns
const OPEN=290;
const part=id=>'metal#door-'+id;     // "#door": nobody sees through it, see physics.clear

// uptown: roads, distance, ground, lanes; ids are the place along the road, so that a save still finds its car
export function parkedRow(u){
 const out=[],cross=crossings(u.roads),keep=obstacles(u);
 const mouths=(u.lanes||[]).flatMap(({points})=>[points[0],points.at(-1)]);
 for(const [route,road] of u.roads.entries()){
  let length=0;for(let i=1;i<road.length;i++)length+=Math.hypot(road[i][0]-road[i-1][0],road[i][1]-road[i-1][1]);
  for(const side of [-1,1]){
   const R=rng(4021+route*2+(side>0));
   // runs of two to five cars, then a gap. The road up from the baths has single cars only, so that they do not
   // hide the people he is meant to see on the first drive (tools/commuters-test.mjs)
   const quiet=s=>route===0&&s<OPEN;
   for(let s=16+R()*20,run=2;s<length-16;){
    const [x,z]=along(road,s,side*KERB),a=along(road,s-2.4,side*KERB),b=along(road,s+2.4,side*KERB),color=Math.floor(R()*COLORS.length),turn=R()<.12;
    const dx=(b[0]-a[0])/4.8,dz=(b[1]-a[1])/4.8,h=u.ground(x,z),rise=(u.ground(...b)-u.ground(...a))/4.8;
    const lost=Math.hypot(dx,dz)<.9||Math.hypot(dx,dz)>1.1            // a bend
     ||route===0&&BUSY.some(m=>Math.abs(m-s)<12)
     ||z>-186||!Number.isFinite(h)||Math.abs(rise)>.16
     ||[a,b,[x,z]].some(([X,Z])=>u.distance(X,Z)<KERB-.35)           // another road comes in here
     ||cross.some(q=>Math.hypot(q.x-x,q.z-z)<Math.hypot(KERB,7))
     ||mouths.some(([X,Z])=>Math.hypot(X-x,Z-z)<17)
     ||keep.some(q=>Math.hypot(q.x-x,q.z-z)<(q.r??2.7)+4.2)
     ||(u.army?.gates||[]).some(q=>Math.hypot(q.x-x,q.z-z)<14.5)||(u.army?.vehicles||[]).some(q=>Math.hypot(q.x-x,q.z-z)<7.4)
     ||(u.forts||[]).some(f=>Math.hypot(f.x-x,f.z-z)<30)
     ||out.some(q=>Math.hypot(q.x-x,q.z-z)<5.1);
    if(!lost){
     const flip=(side>0?0:Math.PI)+(turn?Math.PI:0);
     out.push({id:'parked-'+route+(side>0?'r':'l')+Math.round(s),x,y:h,z,yaw:Math.atan2(dx,dz)+flip,pitch:-Math.atan(rise)*(Math.cos(flip)>0?1:-1),color:COLORS[color]})
    }
    if(quiet(s)){run=1;s+=26+R()*26}
    else if(--run>0)s+=5.4+R()*1.5;else{run=2+Math.floor(R()*4);s+=18+R()*44}
   }
  }
 }
 return out
}
// without the model's file: the saloon built in code
function plain(){const g=sedan(0xffffff,'saloon'),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.74});return {material,near:{paint:g},far:{paint:g}}}
export function parkedSolids(C,row){
 for(const q of row){C.box(part(q.id),q.x,q.y-.25,q.z,SIZE[0],1.1,SIZE[2],q.yaw);C.box(part(q.id),q.x-Math.sin(q.yaw)*.3,q.y+.8,q.z-Math.cos(q.yaw)*.3,1.35,SIZE[1]-.8,2.1,q.yaw)}
}

// visible(id,on): the car has been driven away, or is back
export function installParked(g,row=g.world.uptown?.parked||[]){
 const gone=new Set(),kit=row.length?ladaStreet()??plain():null,sets=[];
 if(kit)for(const lod of ['near','far'])for(const [name,geo] of Object.entries(kit[lod])){
  const m=new T.InstancedMesh(geo,kit.material,row.length);m.name='Parked cars '+lod+' '+name;m.count=0;m.receiveShadow=true;m.castShadow=lod==='near'&&name==='paint';m.matrixAutoUpdate=false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(row.length*3).fill(1),3);m.raycast=()=>{};
  g.scene.add(m);sets.push({m,lod,tint:name==='paint'})
 }
 const e=new T.Euler(0,0,0,'YXZ'),mats=row.map(q=>new T.Matrix4().makeRotationFromEuler(e.set(q.pitch,q.yaw,0)).setPosition(q.x,q.y,q.z)),tint=row.map(q=>new T.Color(q.color));
 let dirty=true,lx=1e9,lz=1e9,lk=0;
 return {row,gone,part,
  visible(id,on=true){if(on===!gone.has(id))return;on?gone.delete(id):gone.add(id);g.physics?.setPart?.(part(id),on);dirty=true},
  // the closest one within r metres
  near(pos,r){let best=null,d=r*r;for(const q of row)if(!gone.has(q.id)){const n=(q.x-pos.x)**2+(q.z-pos.z)**2+(q.y-pos.y)**2;if(n<d){d=n;best=q}}return best},
  update(){
   if(!row.length)return;
   const p=g.camera.position,k=Math.tan(g.camera.fov*Math.PI/360)/.767;
   if(!dirty&&Math.hypot(p.x-lx,p.z-lz)<3&&Math.abs(k-lk)<.04)return;
   dirty=false;lx=p.x;lz=p.z;lk=k;
   for(const {m,lod,tint:paint} of sets){
    let n=0;
    for(const [i,q] of row.entries()){
     const d=Math.hypot(q.x-p.x,q.z-p.z);
     if(gone.has(q.id)||d>RANGE||(d*k<NEAR)!==(lod==='near'))continue;
     m.setMatrixAt(n,mats[i]);if(paint)m.setColorAt(n,tint[i]);n++
    }
    m.count=n;m.visible=n>0;
    if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere()}
   }
  }}
}

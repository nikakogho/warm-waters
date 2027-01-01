// Civilian cars left at the kerb along both avenues. parkedRow() places them, parkedSolids() makes them solid, installParked() draws
// them in shared instanced batches per distance. src/vehicles/hijack.js turns the one he takes into a car that drives.
import * as T from 'three';
import {along} from './survey-sites.js';
import {crossings} from './pavement.js';
import {obstacles} from './survey-life.js';
import {rng} from '../world/geo.js';
import {districtAt} from './occupation.js';
import {CAR} from '../vehicles/tune.js';
import {vehicleProfile} from '../vehicles/profiles.js';
import {mmcPaint} from '../vehicles/mmc-paint.js';
import {streetStyle,modernStreet} from '../vehicles/modern.js';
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
 // Keep the two middle bays free. Parked art faces +Z, driving uses -Z.
 const hotel=u.iveria;
 if(hotel?.parking?.length===4){
  for(const [bay,style,color] of [[0,'executive',0xd4d4ce],[3,'suv',0x303c4a]]){
   const {x,y,z}=hotel.parking[bay];
   out.push({id:'parked-iveria-'+style,x,y,z,yaw:hotel.yaw+Math.PI,pitch:0,color})
  }
 }
 return out
}
// without the model's file: the saloon built in code
function plain(){const g=sedan(0xffffff,'saloon'),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.74});return {material,near:{paint:g},far:{paint:g}}}
export function parkedSolids(C,row){
 const assigned=parkedStyles(row,true);
 for(const q of row){
  const style=assigned.get(q.id);
  if(['coupe','exotic','offroader','van','estate','crossover'].includes(style)){
   const {box,roof}=vehicleProfile('sedan',style),[bottom,top]=box;
   // Body-local -Z forward, parked artwork +Z forward. Bake from fixed
   // assignments even on a headless builder without the optional GLBs.
   const belt=bottom[4]+CAR.ride,offset=(top[2]+top[5])/2;
   C.box(part(q.id),q.x,q.y-.25,q.z,2*bottom[3],belt+.25,2*bottom[5],q.yaw);
   C.box(part(q.id),q.x-Math.sin(q.yaw)*offset,q.y+belt-.04,q.z-Math.cos(q.yaw)*offset,2*top[3],roof-belt+.04,top[5]-top[2],q.yaw);
   continue
  }
  C.box(part(q.id),q.x,q.y-.25,q.z,SIZE[0],1.1,SIZE[2],q.yaw);C.box(part(q.id),q.x-Math.sin(q.yaw)*.3,q.y+.8,q.z-Math.cos(q.yaw)*.3,1.35,SIZE[1]-.8,2.1,q.yaw)}
}

// Per ten stable hash buckets, cumulative executive and SUV cutoffs.
const mix={stairs:[2,3],liberty:[4,6],rustaveli:[6,8],vera:[5,8],mast:[3,4]};
// Stable surveyed slots keep the luxury fleet sparse and longer vans in clear gaps.
const coupes=['parked-0r943','parked-0l1436','parked-0r2239','parked-0l2889'];
const exotics=['parked-0l1020','parked-0l1887','parked-0r2779'];
const vans=['parked-0r613','parked-0r771','parked-1l49','parked-0l373','parked-0r129'];
// Replace only these eight saloons. Assign after the repetition guard so
// neighbouring slots keep their previous style and collision boxes.
const editions=new Map([
 ['parked-0r673',['estate',0xd32729]],
 ['parked-0r52',['estate',0x78c9ea]],
 ['parked-0r1793',['estate',0xffce1a]],
 ['parked-0l2824',['estate',0x149679]],
 ['parked-0l1077',['crossover',0x294562]],
 ['parked-0l1556',['crossover',0x8c3444]],
 ['parked-0r2134',['crossover',0xeee7d9]],
 ['parked-0r2824',['crossover',0x798977]]
]);
export function parkedColor(q,style){
 const edition=editions.get(q.id);
 if(edition&&edition[0]===style)return edition[1];
 if(style==='coupe'&&coupes.includes(q.id))return mmcPaint(2+coupes.indexOf(q.id));
 if(style==='exotic')return [0xff6514,0xffbb1a,0x258fb2][exotics.indexOf(q.id)]??q.color;
 if(style==='offroader'&&q.id==='parked-0l285')return 0x95b7c9;
 if(style==='van')return 0xe6e8e7;
 return q.color
}
export function parkedStyles(row,bake=false){
 const styles=new Map();
 let prior,run=0,side;
 for(const q of row){
  const {id}=q,kerb=id.match(/^parked-\d+[lr]/)?.[0];
  if(!kerb){styles.set(id,streetStyle(id));continue}
  const [executive,modern]=mix[districtAt(q,true)]??mix.stairs;
  let h=0;for(const ch of id)h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
  const n=h%10;
  let style=n<executive?'executive':n<modern?'suv':'classic';
  if(coupes.includes(id))style='coupe';
  else if(exotics.includes(id))style='exotic';
  else if(vans.includes(id))style='van';
  else if(id==='parked-0l285'||style==='suv'&&Math.floor(h/10)%3===1)style='offroader';
  if(kerb===side&&run===2&&prior===style){
   style=Math.floor(h/10)%3===0&&style!=='suv'?'suv':style==='executive'?'classic':'executive'
  }
  run=kerb===side&&prior===style?run+1:1;prior=style;side=kerb;
  const replacement=editions.get(id)?.[0];
  if(replacement&&(bake||streetStyle(id,replacement)))style=replacement;
  styles.set(id,bake?style:streetStyle(id,style))
 }
 return styles
}
// visible(id,on): the car has been driven away, or is back
export function installParked(g,row=g.world.uptown?.parked||[]){
 const gone=new Set(),sets=[],groups=new Map(),styles=parkedStyles(row);
 // Choose once. Updates visit only the indices belonging to a batch.
 row.forEach((q,i)=>{
  const style=styles.get(q.id);
  if(!groups.has(style))groups.set(style,{kit:style?modernStreet(style):ladaStreet()??plain(),indices:[]});
  groups.get(style).indices.push(i)
 });
 for(const [style,{kit,indices}] of groups)for(const lod of ['near','far'])for(const [name,geo] of Object.entries(kit[lod])){
  const m=new T.InstancedMesh(geo,name==='glass'&&kit.glassMaterial||kit.material,indices.length);m.name='Parked cars '+lod+' '+name+(style?' '+style:'');m.count=0;m.receiveShadow=true;m.castShadow=lod==='near'&&name==='paint';m.matrixAutoUpdate=false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(indices.length*3).fill(1),3);m.raycast=()=>{};
  g.scene.add(m);sets.push({m,lod,indices,tint:name==='paint'})
 }
 const e=new T.Euler(0,0,0,'YXZ'),mats=row.map(q=>new T.Matrix4().makeRotationFromEuler(e.set(q.pitch,q.yaw,0)).setPosition(q.x,q.y,q.z)),tint=row.map(q=>new T.Color(parkedColor(q,styles.get(q.id))));
 let dirty=true,lx=1e9,lz=1e9,lk=0;
 return {row,gone,part,style:id=>styles.get(id),
  visible(id,on=true){if(on===!gone.has(id))return;on?gone.delete(id):gone.add(id);g.physics?.setPart?.(part(id),on);dirty=true},
  // the closest one within r metres
  near(pos,r){let best=null,d=r*r;for(const q of row)if(!gone.has(q.id)){const n=(q.x-pos.x)**2+(q.z-pos.z)**2+(q.y-pos.y)**2;if(n<d){d=n;best=q}}return best},
  update(){
   if(!row.length)return;
   const p=g.camera.position,k=Math.tan(g.camera.fov*Math.PI/360)/.767;
   if(!dirty&&Math.hypot(p.x-lx,p.z-lz)<3&&Math.abs(k-lk)<.04)return;
   dirty=false;lx=p.x;lz=p.z;lk=k;
   for(const {m,lod,indices,tint:paint} of sets){
    let n=0;
    for(const i of indices){
     const q=row[i];
     const d=Math.hypot(q.x-p.x,q.z-p.z);
     if(gone.has(q.id)||d>RANGE||(d*k<NEAR)!==(lod==='near'))continue;
     m.setMatrixAt(n,mats[i]);if(paint)m.setColorAt(n,tint[i]);n++
    }
    m.count=n;m.visible=n>0;
    if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere()}
   }
  }}
}

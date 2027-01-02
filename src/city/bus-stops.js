// Kerbside modern Tbilisi glass-and-steel bus-stop shelters at the 5 open-world transit stops (u.stops).
// Offset safely onto the pavement facing the street, clearing parked cars and buildings, with subtle night canopy lighting.
import * as THREE from 'three';

const KERB_OFFSET=13.6,NIGHT_DAYLIGHT=.55;

function nearestSegment(roads,x,z){
 let best=null,bestD2=Infinity;
 for(const road of roads||[]){
  for(let i=1;i<road.length;i++){
   const [x0,z0]=road[i-1],[x1,z1]=road[i];
   const vx=x1-x0,vz=z1-z0,l2=vx*vx+vz*vz;
   if(l2<1e-4)continue;
   const t=Math.max(0,Math.min(1,((x-x0)*vx+(z-z0)*vz)/l2));
   const px=x0+vx*t,pz=z0+vz*t,d2=(x-px)**2+(z-pz)**2;
   if(d2<bestD2){
    const len=Math.sqrt(l2);
    bestD2=d2;best={x:px,z:pz,dx:vx/len,dz:vz/len}
   }
  }
 }
 return best
}

function signTexture(label){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=256;c.height=64;
 const x=c.getContext('2d');
 if(!x)return null;
 x.fillStyle='#1c4f82';x.fillRect(0,0,256,64);
 x.fillStyle='#f2ece0';x.fillRect(0,56,256,8);
 x.fillStyle='#ffffff';x.font='bold 18px sans-serif';x.textAlign='center';
 x.fillText('ავტობუსი · BUS',128,24);
 x.font='600 16px sans-serif';x.fillStyle='#dbe9f7';
 x.fillText(label.toUpperCase(),128,48);
 const t=new THREE.CanvasTexture(c);
 t.colorSpace=THREE.SRGBColorSpace;
 return t
}

function buildShelter(stop,pos,yaw,mats){
 const g=new THREE.Group();
 g.name='tbilisi-bus-stop-'+stop.label.toLowerCase().replace(/\s+/g,'-');
 g.position.copy(pos);
 g.rotation.y=yaw;
 const add=(geo,mat,x,y,z,rx=0,ry=0)=>{
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.rotation.set(rx,ry,0);
  m.castShadow=true;m.receiveShadow=true;
  g.add(m);return m
 };
 // Rear dark steel columns & roof beams (local +Z faces street)
 for(const x of [-1.75,0,1.75])add(new THREE.BoxGeometry(.09,2.45,.09),mats.steel,x,1.225,-.62);
 // Cantilevered curved-edge anthracite roof canopy
 add(new THREE.BoxGeometry(4.0,.11,1.68),mats.steel,0,2.48,.05,.04);
 add(new THREE.BoxGeometry(3.86,.04,1.52),mats.trim,0,2.42,.05,.04);
 // Rear architectural glass panels + left windbreak
 add(new THREE.BoxGeometry(3.38,2.08,.04),mats.glass,0,1.22,-.62);
 add(new THREE.BoxGeometry(.04,2.08,1.25),mats.glass,-1.75,1.22,-.02);
 // Slatted timber bench
 add(new THREE.BoxGeometry(2.35,.07,.44),mats.wood,.18,.48,-.34);
 for(const x of [-.8,.18,1.16])add(new THREE.BoxGeometry(.06,.45,.34),mats.steel,x,.225,-.34);
 // Right-side route timetable lightbox & Tbilisi blue transit header
 add(new THREE.BoxGeometry(.14,1.88,.96),mats.steel,1.76,1.12,-.08);
 add(new THREE.BoxGeometry(.16,1.32,.78),mats.board,1.76,1.22,-.08);
 const stex=signTexture(stop.label);
 const signMat=stex?new THREE.MeshStandardMaterial({map:stex,roughness:.55}):mats.blue;
 add(new THREE.BoxGeometry(1.75,.34,.06),signMat,0,2.24,.84);
 // Warm under-canopy night LED strip
 const strip=new THREE.Mesh(new THREE.BoxGeometry(3.2,.03,.12),mats.lamp);
 strip.position.set(0,2.39,.05);
 g.add(strip);
 g.userData.strip=strip;
 return g
}

export function installBusStops(g){
 const u=g.world?.uptown;
 if(!u?.survey||!u?.stops?.length||g.replayId){
  return {shelters:[],update(){}}
 }

 const {scene}=g;
 const shelters=[];
 const mats=scene?{
  steel:new THREE.MeshStandardMaterial({color:0x2b3036,roughness:.58,metalness:.42}),
  trim:new THREE.MeshStandardMaterial({color:0x464e56,roughness:.5,metalness:.35}),
  glass:new THREE.MeshStandardMaterial({color:0xa8c4d4,transparent:true,opacity:.34,roughness:.15,metalness:.1,depthWrite:false}),
  wood:new THREE.MeshStandardMaterial({color:0x8c6239,roughness:.82}),
  board:new THREE.MeshStandardMaterial({color:0xe8e2d2,emissive:0xf6ecd2,emissiveIntensity:.15,roughness:.6}),
  blue:new THREE.MeshStandardMaterial({color:0x1c4f82,roughness:.55}),
  lamp:new THREE.MeshStandardMaterial({color:0xfff0d0,emissive:0xffdfa0,emissiveIntensity:0,roughness:.4})
 }:null;

 const parked=u.parked||[];
 for(const stop of u.stops){
  const seg=nearestSegment(u.roads,stop.x,stop.z);
  if(!seg)continue;
  // Pick whichever pavement side (+1 or -1) has more clearance from parked cars
  let best=null,bestScore=-Infinity;
  for(const side of [-1,1]){
   const px=seg.x-seg.dz*side*KERB_OFFSET;
   const pz=seg.z+seg.dx*side*KERB_OFFSET;
   let minCar=99;
   for(const c of parked){
    const d=Math.hypot((c.x??c[0]??0)-px,(c.z??c[1]??0)-pz);
    if(d<minCar)minCar=d
   }
   // Prefer right side slightly when clear, avoid parked cars within 4.5 m
   const score=Math.min(minCar,14)+(side>0?.1:0);
   if(score>bestScore){
    bestScore=score;
    const gy=u.ground?u.ground(px,pz):0;
    const yaw=Math.atan2(seg.dz*side,-seg.dx*side);
    best={pos:new THREE.Vector3(px,gy,pz),yaw,side}
   }
  }
  if(!best)continue;
  const mesh=scene?buildShelter(stop,best.pos,best.yaw,mats):null;
  if(mesh)scene.add(mesh);
  shelters.push({label:stop.label,pos:best.pos,yaw:best.yaw,side:best.side,mesh})
 }

 function update(){
  if(!mats)return;
  const day=g.city?.weather?.daylight??1;
  const night=day<NIGHT_DAYLIGHT;
  mats.lamp.emissiveIntensity=night?2.4:0;
  mats.board.emissiveIntensity=night?.55:.08
 }

 return {shelters,update}
}

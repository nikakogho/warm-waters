// Interactive parked car alarms: shooting, blasting or smashing a parked civilian car
// trips a 12-second pulsing klaxon + flashing headlamps that draws nearby street patrols
// and fort sentries off their posts to investigate. Shooting the hood again silences it.
import * as THREE from 'three';
import {def} from '../audio/registry.js';
import {buf,env,norm} from '../audio/dsp.js';

const DURATION=12,COOLDOWN=35,NOISE_RADIUS=34,NOISE_EVERY=1.75;

// Procedural twin-tone European car alarm pulse (440 Hz + 554 Hz modulated klaxon).
def('car_alarm',{db:-11,ref:6,max:68,roll:1.15,cap:2,prio:6,send:.35},()=>{
 const n=.44,x=buf(n),sr=x.length/n;
 for(let i=0;i<x.length;i++){
  const t=i/sr;
  const s=Math.sin(6.2832*440*t)*.55+Math.sin(6.2832*554*t)*.45+Math.sin(6.2832*880*t)*.18;
  x[i]=Math.tanh(s*1.6)*.8
 }
 return norm(env(x,t=>t<.015?t/.015:t>n-.04?Math.max(0,(n-t)/.04):1),.85)
});

export function installCarAlarms(g){
 const parked=g.world?.uptown?.parked;
 if(!parked?.length||g.replayId){
  return {active:[],trigger:()=>false,silence:()=>false,update(){}}
 }

 const {bus,scene}=g;
 const state=new Map(); // carId -> {car,left,pulseT,noiseT,coolUntil,dead}
 let flashLight=null;
 const flashQuads=[];
 if(scene){
  flashLight=new THREE.PointLight(0xffb84d,0,18,1.8);
  flashLight.name='car-alarm-flash';
  scene.add(flashLight);
  const geo=new THREE.SphereGeometry(.12,8,6);
  const mat=new THREE.MeshBasicMaterial({color:0xffe296,transparent:true,opacity:.94,depthWrite:false,toneMapped:false});
  for(let i=0;i<2;i++){
   const m=new THREE.Mesh(geo,mat);
   m.scale.set(1.3,.78,.55);
   m.visible=false;
   m.name='car-alarm-lamp-'+i;
   scene.add(m);
   flashQuads.push(m)
  }
 }

 const activeGame=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;
 const now=()=>g.time??0;

 function findCarAt(point){
  let best=null,bestD2=9e9;
  for(const c of parked){
   if(g.city?.hijack?.isTaken?.(c.id))continue;
   const dx=point.x-c.x,dz=point.z-c.z,dy=point.y-c.y;
   if(dy<-.3||dy>2.2)continue;
   const d2=dx*dx+dz*dz;
   if(d2>2.85*2.85||d2>=bestD2)continue;
   // Check rotated car footprint (length ~4.4 m, width ~2.0 m)
   const s=Math.sin(c.yaw),k=Math.cos(c.yaw);
   const lx=dx*k-dz*s,lz=dx*s+dz*k;
   if(Math.abs(lx)<=1.15&&Math.abs(lz)<=2.35){best=c;bestD2=d2}
  }
  return best
 }

 function trigger(car,by='player'){
  if(!car||g.city?.hijack?.isTaken?.(car.id))return false;
  const t=now();
  let st=state.get(car.id);
  if(st?.dead)return false;
  // Shooting an ALREADY blaring car a second time disables its battery/alarm.
  if(st&&st.left>0){
   st.left=0;st.dead=true;
   const pos=new THREE.Vector3(car.x,car.y+.85,car.z);
   g.weapons?.fx?.puffs?.(pos,'metal',new THREE.Vector3(0,1,0),1.3);
   g.audio?.playAt?.('impact_metal',pos,{volume:.8,pitch:.75});
   bus?.emit?.('city:carAlarmStopped',{id:car.id,reason:'disabled',pos});
   if(by==='player')g.ui?.toast?.('Car alarm disabled','info');
   return false
  }
  if(st&&t<st.coolUntil)return false;
  st={car,left:DURATION,pulseT:0,noiseT:0,coolUntil:t+DURATION+COOLDOWN,dead:false,age:0};
  state.set(car.id,st);
  const pos=new THREE.Vector3(car.x,car.y+.9,car.z);
  g.ai?.noise?.(pos,NOISE_RADIUS,'alarm');
  g.audio?.playAt?.('car_alarm',pos,{volume:.95});
  bus?.emit?.('city:carAlarm',{id:car.id,pos,by});
  if(by==='player')g.ui?.toast?.('Car alarm tripped · Drawing nearby patrols','good');
  return true
 }

 function silence(id){
  const st=state.get(id);
  if(!st||st.left<=0)return false;
  st.left=0;
  bus?.emit?.('city:carAlarmStopped',{id,reason:'silenced',pos:new THREE.Vector3(st.car.x,st.car.y+.9,st.car.z)});
  return true
 }

 bus?.on?.('impact',({point,by})=>{
  if(!point||!activeGame()||by==='rock')return;
  const car=findCarAt(point);
  if(car)trigger(car,by||'player')
 });

 bus?.on?.('player:melee',({pos})=>{
  if(!pos||!activeGame())return;
  const p=g.player;
  const probe=pos.clone().add(new THREE.Vector3(-Math.sin(p?.yaw||0)*1.1,0,-Math.cos(p?.yaw||0)*1.1));
  const car=findCarAt(probe);
  if(car)trigger(car,'player')
 });

 bus?.on?.('explosion',({pos,radius=6})=>{
  if(!pos||!activeGame())return;
  const r=radius+2.5;
  for(const c of parked){
   if((c.x-pos.x)**2+(c.z-pos.z)**2<=r*r)trigger(c,'explosion')
  }
 });

 bus?.on?.('reset',()=>{
  state.clear();
  if(flashLight)flashLight.intensity=0;
  for(const q of flashQuads)q.visible=false
 });

 function update(dt){
  if(!(dt>0))return;
  let primary=null,bestD2=9e9;
  const px=g.player?.pos?.x??0,pz=g.player?.pos?.z??0;
  for(const [id,st] of state){
   if(st.left<=0)continue;
   if(g.city?.hijack?.isTaken?.(id)){st.left=0;continue}
   st.left=Math.max(0,st.left-dt);
   st.age+=dt;
   st.pulseT-=dt;
   st.noiseT-=dt;
   const c=st.car;
   if(st.pulseT<=0){
    st.pulseT=.58;
    g.audio?.playAt?.('car_alarm',new THREE.Vector3(c.x,c.y+.9,c.z),{volume:.9})
   }
   if(st.noiseT<=0){
    st.noiseT=NOISE_EVERY;
    g.ai?.noise?.(new THREE.Vector3(c.x,c.y+.9,c.z),NOISE_RADIUS,'alarm')
   }
   if(st.left===0){
    bus?.emit?.('city:carAlarmStopped',{id,reason:'expired',pos:new THREE.Vector3(c.x,c.y+.9,c.z)});
    continue
   }
   const d2=(c.x-px)**2+(c.z-pz)**2;
   if(d2<bestD2){bestD2=d2;primary=st}
  }
  if(flashLight){
   if(primary&&Math.floor(primary.age*3.5)%2===0){
    const c=primary.car,s=Math.sin(c.yaw),k=Math.cos(c.yaw);
    flashLight.position.set(c.x+s*2.25,c.y+.85,c.z+k*2.25);
    flashLight.intensity=18;
    for(let i=0;i<2;i++){
     const side=i?1:-1,q=flashQuads[i];
     q.position.set(c.x+s*1.96+k*side*.56,c.y+.68,c.z+k*1.96-s*side*.56);
     q.rotation.set(0,c.yaw,0);
     q.visible=true
    }
   }else{
    flashLight.intensity=0;
    for(const q of flashQuads)q.visible=false
   }
  }
 }

 return {
  get active(){return [...state.values()].filter(s=>s.left>0).map(s=>s.car.id)},
  trigger:id=>trigger(parked.find(c=>c.id===id)),
  silence,
  update
 }
}

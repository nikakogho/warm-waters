// Night & Blackout Officer Illumination Flares:
// When occupation guards engage or search for the player in darkness (night or blackout),
// an officer telegraphs for 1.8 s (crimson upward aim glint) then pops a drifting parachute
// illumination flare that lights a 36 m radius for 18 s (raising P.lit in stealth.js).
// Counter-play: drop the officer during the 1.8 s telegraph, or shoot the descending flare out of the sky!
import * as THREE from 'three';
import {def} from '../audio/registry.js';
import {buf,env,norm} from '../audio/dsp.js';

const TELEGRAPH=1.8,FLARE_LIFE=18,FLARE_R=36,COOLDOWN=35,SHOOT_R=1.35;

def('flare_pop',{db:-10,ref:8,max:85,roll:1.1,cap:2,prio:7,send:.4},()=>{
 const n=.35,x=buf(n),sr=x.length/n;
 for(let i=0;i<x.length;i++){
  const t=i/sr,thump=Math.sin(t*220*Math.exp(-t*8))*Math.exp(-t*18);
  const hiss=(Math.random()*2-1)*Math.exp(-t*6)*.45;
  x[i]=Math.tanh((thump+hiss)*1.5)
 }
 return norm(env(x,t=>t<.004?t/.004:Math.exp(-t*5)),.9)
});

export function installFlares(g){
 const {bus,scene,ai,player:p}=g;
 const flares=[]; // {id,pos,vel,left,smokeT,mesh}
 let pending=null; // {enemy,left,glint}
 let nextAllowed=0,serial=0;

 // Pooled light + flare meshes (0 MB, 1 non-shadow PointLight).
 let light=null,glintMesh=null;
 const flareGroup=scene?new THREE.Group():null;
 if(scene){
  flareGroup.name='illumination-flares';
  scene.add(flareGroup);
  light=new THREE.PointLight(0xff8460,0,46,1.35);
  light.name='flare-light';
  scene.add(light);
  glintMesh=new THREE.Mesh(
   new THREE.SphereGeometry(.14,8,6),
   new THREE.MeshBasicMaterial({color:0xff4430,toneMapped:false})
  );
  glintMesh.name='flare-telegraph-glint';
  glintMesh.visible=false;
  scene.add(glintMesh)
 }

 function makeFlareMesh(){
  const grp=new THREE.Group();
  const star=new THREE.Mesh(
   new THREE.SphereGeometry(.18,8,6),
   new THREE.MeshBasicMaterial({color:0xffc2a0,toneMapped:false})
  );
  const chute=new THREE.Mesh(
   new THREE.ConeGeometry(.55,.35,10,1,true),
   new THREE.MeshBasicMaterial({color:0xd8cfc0,side:THREE.DoubleSide})
  );
  chute.position.y=.95;
  grp.add(star,chute);
  return grp
 }

 const isDark=()=>{
  const day=g.city?.weather?.daylight;
  if(day!==undefined&&day<.38)return true;
  if(g.city?.subsurfaceHijack?.blackoutActive?.('rustaveli')||g.city?.subsurfaceHijack?.blackoutActive?.('liberty')||g.city?.subsurfaceHijack?.blackoutActive?.('vera'))return true;
  return false
 };

 function launch(origin,by='enemy'){
  const pos=origin.clone();
  pos.y+=21;
  const mesh=flareGroup?makeFlareMesh():null;
  if(mesh){mesh.position.copy(pos);flareGroup.add(mesh)}
  const f={id:'flare-'+(++serial),pos,vel:new THREE.Vector3((Math.random()-.5)*.8,-1.05,(Math.random()-.5)*.8),left:FLARE_LIFE,smokeT:0,mesh};
  flares.push(f);
  nextAllowed=(g.time||0)+COOLDOWN;
  g.audio?.playAt?.('flare_pop',origin,{volume:.95});
  bus?.emit?.('city:flareLaunched',{id:f.id,pos:pos.clone(),by});
  g.ui?.toast?.('Illumination flare overhead · Shoot it down or take cover','warn');
  return f
 }

 function shootDown(f){
  const idx=flares.indexOf(f);
  if(idx<0)return false;
  flares.splice(idx,1);
  if(f.mesh)f.mesh.removeFromParent();
  g.weapons?.fx?.puffs?.(f.pos,'metal',new THREE.Vector3(0,-1,0),1.4);
  g.audio?.playAt?.('impact_metal',f.pos,{volume:.8,pitch:1.3});
  bus?.emit?.('city:flareDown',{id:f.id,pos:f.pos.clone()});
  g.ui?.toast?.('Illumination flare shot down · Darkness restored','good');
  return true
 }

 // Allow shooting a descending flare out of the sky (ray proximity check on player shots!).
 bus?.on?.('shot',({by,pos,dir})=>{
  if(by!=='player'||!flares.length||!pos||!dir)return;
  const d=dir.clone().normalize(),v=new THREE.Vector3();
  for(const f of flares.slice()){
   v.subVectors(f.pos,pos);
   const along=v.dot(d);
   if(along<2||along>130)continue;
   const perp2=v.lengthSq()-along*along;
   if(perp2<=SHOOT_R*SHOOT_R){shootDown(f);return}
  }
 });

 // Night illumination contribution to P.lit in player/stealth.js.
 function lightAt(pos){
  if(!pos||!flares.length)return -1;
  let best=-1;
  for(const f of flares){
   const d=Math.hypot(pos.x-f.pos.x,pos.z-f.pos.z);
   if(d>FLARE_R)continue;
   const val=.35+.65*Math.max(0,1-d/FLARE_R);
   if(val>best)best=val
  }
  return best
 }

 function tryStartTelegraph(){
  const now=g.time||0;
  if(pending||flares.length||now<nextAllowed||!isDark())return false;
  if(!ai?.enemies?.length||!p?.pos)return false;
  // Prefer an officer in combat/alarm/search within 42 m of player; fallback to any alerted rifleman.
  let pick=null,bestScore=-1;
  for(const e of ai.enemies){
   if(!e.alive||e.yielded||e.held||e.disarmed||e.asleep||e.type==='sniper')continue;
   if(e.state!=='combat'&&e.state!=='alarm'&&e.state!=='search')continue;
   const d=e.pos.distanceTo(p.pos);
   if(d<6||d>45)continue;
   const score=(e.type==='officer'?100:20)-d;
   if(score>bestScore){bestScore=score;pick=e}
  }
  if(!pick)return false;
  pending={enemy:pick,left:TELEGRAPH};
  pick.actor?.play?.('alert');
  g.audio?.playAt?.('radio_off',pick.eye||pick.pos,{volume:.85,pitch:1.25});
  g.ui?.toast?.('Officer preparing illumination flare!','warn');
  return true
 }

 bus?.on?.('reset',()=>{
  pending=null;nextAllowed=0;
  for(const f of flares)f.mesh?.removeFromParent();
  flares.length=0;
  if(light)light.intensity=0;
  if(glintMesh)glintMesh.visible=false
 });

 let pollT=0;
 function update(dt){
  if(!(dt>0))return;
  if((pollT-=dt)<=0){pollT=1.2;tryStartTelegraph()}
  if(pending){
   const e=pending.enemy;
   if(!e?.alive||e.yielded||e.held||e.disarmed){
    pending=null;
    if(glintMesh)glintMesh.visible=false;
    g.ui?.toast?.('Flare launch interrupted','good')
   }else{
    pending.left-=dt;
    if(glintMesh){
     glintMesh.visible=true;
     const eye=e.eye||e.pos;
     glintMesh.position.set(eye.x,eye.y+.55,eye.z);
     glintMesh.scale.setScalar(.85+.35*Math.sin((g.time||0)*18))
    }
    if(pending.left<=0){
     const origin=e.pos.clone();
     pending=null;
     if(glintMesh)glintMesh.visible=false;
     launch(origin,'enemy')
    }
   }
  }
  let topFlare=null;
  for(let i=flares.length-1;i>=0;i--){
   const f=flares[i];
   f.left-=dt;
   f.pos.addScaledVector(f.vel,dt);
   f.pos.x+=Math.sin((g.time||0)*1.9+i)*dt*.45;
   if(f.mesh){
    f.mesh.position.copy(f.pos);
    f.mesh.rotation.z=Math.sin((g.time||0)*2.2+i)*.14
   }
   if((f.smokeT-=dt)<=0){
    f.smokeT=.16;
    g.weapons?.fx?.smoke?.(f.pos,.65,.14)
   }
   if(f.left<=0||f.pos.y<=(p?.pos?.y??0)+1.5){
    f.mesh?.removeFromParent();
    flares.splice(i,1);
    continue
   }
   topFlare=f
  }
  if(light){
   if(topFlare){
    light.position.copy(topFlare.pos);
    light.intensity=58*Math.min(1,topFlare.left*.5)*(.92+.08*Math.sin((g.time||0)*23))
   }else light.intensity=0
  }
 }

 return {
  flares,
  get pending(){return pending},
  lightAt,
  launch,
  shootDown,
  tryStartTelegraph,
  update
 }
}

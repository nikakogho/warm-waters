// Hostile Occupation Recon Quadcopter Drones patrolling open-world Military Bases and Wanted 3-5 pursuits.
// 0-MB procedural 4-rotor military airframe with fast spinning blades, red/amber nav LEDs, and glowing downward scan cone.
// Counters: shoot down (2 hits -> fiery crash & salvage), EMP pulse (base-pulse.js), or duck under Tbilisi balconies/awnings/smoke.
import * as THREE from 'three';

const VIS_R=165,SCAN_H=26,SCAN_COS=Math.cos(32*Math.PI/180),CRUISE_Y=10.5;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const a=V(),b=V();

function buildDroneMesh(){
 const grp=new THREE.Group();
 grp.name='occupation-recon-drone';
 const bodyMat=new THREE.MeshStandardMaterial({color:0x32383a,roughness:.55,metalness:.55});
 const oliveMat=new THREE.MeshStandardMaterial({color:0x4a523e,roughness:.7,metalness:.25});
 const rotorMat=new THREE.MeshBasicMaterial({color:0x1b1e20,transparent:true,opacity:.72,side:THREE.DoubleSide});
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);grp.add(m);return m
 };
 // Central armored fuselage + top dome + underslung gimbal optic
 add(new THREE.BoxGeometry(.52,.16,.46),bodyMat,0,0,0);
 add(new THREE.BoxGeometry(.36,.09,.32),oliveMat,0,.12,0);
 add(new THREE.SphereGeometry(.11,10,8),bodyMat,0,-.12,.06);
 const eyeLed=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({color:0x22e8ff,toneMapped:false}));
 eyeLed.position.set(0,-.14,.14);grp.add(eyeLed);
 // Landing skids
 for(const s of [-1,1]){
  add(new THREE.BoxGeometry(.04,.04,.46),bodyMat,s*.18,-.22,0);
  add(new THREE.BoxGeometry(.03,.16,.04),bodyMat,s*.18,-.14,0)
 }
 // 4 diagonal arms + motor hubs + spinning rotor blades + corner nav LEDs
 const rotors=[];
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const ax=sx*.52,az=sz*.42;
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.06,.045,.66),bodyMat);
  arm.position.set(ax*.5,.03,az*.5);
  arm.rotation.y=Math.atan2(ax,az);
  grp.add(arm);
  add(new THREE.CylinderGeometry(.075,.075,.11,10),bodyMat,ax,.06,az);
  const nav=new THREE.Mesh(new THREE.SphereGeometry(.035,6,6),new THREE.MeshBasicMaterial({color:sz>0?0xff3822:0x38ff7a,toneMapped:false}));
  nav.position.set(ax,.13,az);grp.add(nav);
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.56,.012,.055),rotorMat);
  blade.position.set(ax,.14,az);
  grp.add(blade);rotors.push(blade)
 }
 // Volumetric downward scan cone (cyan while patrolling, amber tracking, red spotted)
 const coneGeo=new THREE.ConeGeometry(7.2,SCAN_H,16,1,true);
 coneGeo.translate(0,-SCAN_H*.5,0);
 const coneMat=new THREE.MeshBasicMaterial({color:0x28d8ff,transparent:true,opacity:.11,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
 const cone=new THREE.Mesh(coneGeo,coneMat);
 cone.position.set(0,-.15,0);
 grp.add(cone);
 return {grp,rotors,eyeLed,cone,coneMat}
}

export function installReconDrones(g){
 const bases=g.world?.uptown?.bases||[];
 if(!bases.length||g.replayId){
  let archive;
  return {drones:[],destroyed:new Set(),hit:()=>false,update(){},snapshot:()=>archive,restore(s){archive=s}}
 }

 const {bus,player:p,scene}=g;
 const destroyed=new Set();
 const drones=[];
 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;

 function makeDrone(id,site,center,radius,isWanted=false){
  const vis=scene?buildDroneMesh():null;
  if(vis){vis.grp.visible=false;scene.add(vis.grp)}
  const d={
   id,siteId:site?.id||null,district:site?.district||'rustaveli',
   center:center.clone(),radius,isWanted,
   pos:center.clone().setY(center.y+CRUISE_Y),
   phase:Math.random()*6.28,hp:2,meter:0,told:0,alive:true,
   vis,trap:{p:new THREE.Vector3(),r:.62,hit:()=>damageDrone(d,1,'player')}
  };
  d.trap.p.copy(d.pos);
  drones.push(d);
  return d
 }

 for(const s of bases){
  makeDrone('drone:base:'+s.id,s,s.at(0,22,0),26,false)
 }
 // 1 dynamic hunter drone slot for Wanted 3-5 pursuits
 const hunter=makeDrone('drone:wanted:0',null,V(0,0,0),20,true);
 hunter.alive=false;

 function damageDrone(d,amt=1,by='player'){
  if(!d||!d.alive)return false;
  d.hp-=amt;
  const fx=g.weapons?.fx;
  fx?.impact?.(d.pos,V(0,1,0),'metal',1.4);
  g.audio?.playAt?.('impact_metal',d.pos,{volume:.85});
  if(d.hp>0){
   g.ui?.toast?.('Recon drone damaged','info');
   return true
  }
  d.alive=false;d.meter=0;
  if(!d.isWanted)destroyed.add(d.id);
  if(d.vis)d.vis.grp.visible=false;
  const T=g.weapons?.ball?.traps;
  if(T){const idx=T.indexOf(d.trap);if(idx>=0)T.splice(idx,1)}
  fx?.explosion?.(d.pos.clone(),2.6,null);
  g.audio?.playAt?.('explosion',d.pos,{volume:.65});
  if(by==='player'){
   g.city?.progression?.award?.('drone:'+d.id,{xp:45,cash:75,district:d.district});
   g.ui?.toast?.('Occupation recon drone shot down · +₾75 salvage','good')
  }
  bus?.emit?.('city:droneDestroyed',{id:d.id,pos:d.pos.clone(),by});
  g.city?.requestSave?.();
  return true
 }

 function armTraps(){
  const T=g.weapons?.ball?.traps;
  if(!T)return;
  for(const d of drones){
   const idx=T.indexOf(d.trap);
   if(d.alive&&!destroyed.has(d.id)){if(idx<0)T.push(d.trap)}
   else if(idx>=0)T.splice(idx,1)
  }
 }

 bus?.on?.('reset',()=>{
  hunter.alive=false;hunter.hp=2;hunter.meter=0;
  for(const d of drones)if(!d.isWanted){d.alive=!destroyed.has(d.id);d.hp=2;d.meter=0}
  armTraps()
 });

 function scanPlayer(d){
  if(!p?.alive||p.hidden||g.state!=='playing')return false;
  const target=p.eye?p.eye():V(p.pos.x,p.pos.y+1.5,p.pos.z);
  a.subVectors(target,d.pos);
  const dist=a.length();
  if(dist>SCAN_H||dist<1)return false;
  // Cone points straight down (0, -1, 0)
  if((-a.y)/dist<SCAN_COS)return false;
  // Balconies, awnings, bus-stop roofs & smoke canisters cleanly break aerial scan!
  if(g.weapons?.smoke?.inside?.(p.pos)||g.weapons?.smoke?.blocks?.(d.pos,target))return false;
  if(g.physics?.lineOfSight&&!g.physics.lineOfSight(d.pos,target))return false;
  return true
 }

 function update(dt){
  if(!(dt>0))return;
  const on=active(),px=p?.pos?.x??0,pz=p?.pos?.z??0,py=p?.pos?.y??0;
  const heat=g.city?.occupation?.heat||0;

  // Activate dynamic hunter drone at Wanted 3-5
  if(on&&heat>=3){
   if(!hunter.alive&&hunter.hp>0){
    hunter.alive=true;hunter.center.set(px,py,pz);hunter.pos.set(px+16,py+CRUISE_Y,pz+16)
   }
   hunter.center.lerp(p.pos,Math.min(1,dt*.65))
  }else if(hunter.alive){
   hunter.alive=false;if(hunter.vis)hunter.vis.grp.visible=false
  }

  if(on)armTraps();

  for(const d of drones){
   if(!on||!d.alive||(!d.isWanted&&destroyed.has(d.id))){
    if(d.vis)d.vis.grp.visible=false;
    continue
   }
   if(d.siteId){
    const bs=g.city?.bases?.sites?.find?.(x=>x.id===d.siteId);
    if(bs?.captured){if(d.vis)d.vis.grp.visible=false;continue}
   }
   const d2=(d.center.x-px)**2+(d.center.z-pz)**2;
   const vis=d2<VIS_R*VIS_R;
   if(d.vis)d.vis.grp.visible=vis;
   if(!vis)continue;

   // EMP pulse jams and crashes the drone cleanly!
   if(g.city?.prototypes?.jammed?.(d.pos)){damageDrone(d,99,'emp');continue}

   // Smooth figure-8 patrol loop over yard or pursuit area
   d.phase+=dt*(d.isWanted?.55:.36);
   const tx=d.center.x+Math.cos(d.phase)*d.radius;
   const tz=d.center.z+Math.sin(d.phase*2)*d.radius*.55;
   const gy=g.world?.groundAt?g.world.groundAt(tx,tz):d.center.y;
   const ty=gy+CRUISE_Y+Math.sin(d.phase*3)*.65;
   b.set(tx,ty,tz);
   const yaw=Math.atan2(tx-d.pos.x,tz-d.pos.z);
   d.pos.lerp(b,Math.min(1,dt*2.4));
   d.trap.p.copy(d.pos);

   if(d.vis){
    d.vis.grp.position.copy(d.pos);
    d.vis.grp.rotation.set(0,yaw,0);
    for(const r of d.vis.rotors)r.rotation.y+=dt*34
   }

   const sees=scanPlayer(d);
   if(sees){
    d.meter=Math.min(1,d.meter+dt*.75);
    if(d.meter>=1){
     d.meter=0;d.told=2.5;
     g.ai?.noise?.(p.pos.clone(),32,'alarm');
     g.city?.occupation?.tip?.(p.pos);
     g.ui?.toast?.('Spotted by occupation recon drone!','warn');
     bus?.emit?.('city:droneSpotted',{id:d.id,pos:p.pos.clone()})
    }
   }else{
    d.meter=Math.max(0,d.meter-dt*.45)
   }
   if(d.told>0)d.told-=dt;
   if(d.vis){
    const col=d.told>0?0xff3822:d.meter>.05?0xffb028:0x28d8ff;
    d.vis.coneMat.color.setHex(col);
    d.vis.eyeLed.material.color.setHex(col)
   }
  }
 }

 return {
  drones,destroyed,hunter,
  hit:(id,amt=1)=>damageDrone(drones.find(d=>d.id===id),amt,'player'),
  update,
  snapshot:()=>({v:1,destroyed:[...destroyed]}),
  restore(s){
   destroyed.clear();
   for(const id of Array.isArray(s?.destroyed)?s.destroyed.slice(0,16):[])if(typeof id==='string')destroyed.add(id);
   for(const d of drones)if(!d.isWanted)d.alive=!destroyed.has(d.id)
  }
 }
}

// Living Tbilisi Metro commuters for both station platforms, exit stairways, and inside R46 coaches.
// Uses the game's full-detail city civilian models (ctx.actors.seatedBody) in live play so platform
// passengers match the visual fidelity of Tbilisi street pedestrians; falls back to lightweight
// untextured sculpted figures in headless unit tests where actors aren't loaded.
import * as T from 'three';

const STAIR_X=-6,STAIR_Z0=9.3,STAIR_Z1=17.0,STAIR_H=3.5;
export const stairY=(z,x=STAIR_X)=>Math.abs(x-STAIR_X)>2.1||z<=STAIR_Z0?0:z>=STAIR_Z1?STAIR_H:((z-STAIR_Z0)/(STAIR_Z1-STAIR_Z0))*STAIR_H;

const COATS=[0x2c3b48,0x5a352a,0x3d4a3a,0x6e5942,0x2a2930,0x7a3438,0x495360,0x8b7355,0x324c54,0x574252];
const PANTS=[0x23272e,0x2d3440,0x3a322a,0x1f2228,0x343d48];
const SKINS=[0xdfb492,0xd4a37d,0xc89572,0xe3be9e];
const HAIRS=[0x1d1816,0x2f231b,0x473324,0x6a5c50,0x171618];
const SCARVES=[0xb83834,0xd4a04a,0x3b6e68,0xcbc0ae,null,null];

const geoCache=new Map();
function tintGeo(key,build,hex,topMul=1.14,botMul=.70){
 const k=key+'|'+hex;
 let g=geoCache.get(k);
 if(g)return g;
 g=build().toNonIndexed();
 g.computeBoundingBox();
 const bb=g.boundingBox,h=Math.max(.001,bb.max.y-bb.min.y);
 const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),col=new T.Color(hex);
 for(let i=0;i<p.count;i++){
  const ny=n.getY(i),nz=n.getZ(i),t=(p.getY(i)-bb.min.y)/h;
  const f=(botMul+(topMul-botMul)*t)*(.86+.18*ny+.06*nz);
  c[i*3]=Math.min(1,col.r*f);c[i*3+1]=Math.min(1,col.g*f);c[i*3+2]=Math.min(1,col.b*f)
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));
 geoCache.set(k,g);
 return g
}

const cyl=(k,rt,rb,h,hex,seg=8)=>tintGeo(k,()=>new T.CylinderGeometry(rt,rb,h,seg),hex);
const sph=(k,r,hex,sx=1,sy=1,sz=1)=>tintGeo(k,()=>new T.SphereGeometry(r,10,8).scale(sx,sy,sz),hex);
const box=(k,w,h,d,hex)=>tintGeo(k,()=>new T.BoxGeometry(w,h,d),hex);
const mat=new T.MeshBasicMaterial({vertexColors:true});

function makePerson(seed,actors){
 if(actors?.seatedBody){
  const body=actors.seatedBody('civilian',seed%6,(seed*3)%10);
  const root=new T.Group();
  root.rotation.order='YXZ';
  body.mesh.frustumCulled=false;
  body.mesh.castShadow=false;
  body.mesh.receiveShadow=false;
  root.add(body.mesh);
  return {root,skinned:true,body,seatedOnce:false}
 }
 const pick=a=>a[seed%a.length];
 const coat=pick(COATS),pant=pick(PANTS),skin=pick(SKINS),hair=pick(HAIRS),scarf=SCARVES[(seed*3)%SCARVES.length];
 const scale=.94+(seed%5)*.032;
 const root=new T.Group();
 root.scale.setScalar(scale);

 const mk=(g,x,y,z)=>{const m=new T.Mesh(g,mat);m.position.set(x,y,z);return m};

 // Articulated legs (thigh + knee + shin + rounded shoe) so seated commuters rest feet flat on floor.
 function makeLeg(side){
  const hip=new T.Group();
  hip.position.set(side*.095,.84,0);
  hip.add(mk(cyl('thigh',.074,.062,.42,pant),0,-.21,0));
  const knee=new T.Group();
  knee.position.set(0,-.42,0);
  knee.add(
   mk(cyl('shin',.058,.046,.39,pant),0,-.195,0),
   mk(sph('shoe',.055,0x1a1715,1.0,.62,1.9),0,-.39,.045)
  );
  hip.add(knee);
  return {hip,knee}
 }
 const legL=makeLeg(-1),legR=makeLeg(1);

 const torso=new T.Group();
 torso.position.set(0,.84,0);
 const longCoat=seed%3===0;
 torso.add(
  mk(cyl(longCoat?'coatL':'coatS',.165,longCoat?.195:.152,longCoat?.72:.58,coat,10),0,longCoat?.22:.30,0),
  mk(sph('shoulders',.16,coat,1.35,.55,.78),0,.56,0),
  mk(cyl('neck',.048,.054,.10,skin,8),0,.63,0)
 );
 if(scarf)torso.add(mk(cyl('scarf',.095,.11,.085,scarf,10),0,.60,0));
 if(seed%3===1){
  torso.add(mk(box('pack',.24,.32,.12,0x2a2623),0,.34,-.16))
 }

 const head=new T.Group();
 head.position.set(0,.67,0);
 head.add(
  mk(sph('head',.102,skin,.94,1.12,1.0),0,.11,0),
  mk(sph('hair',.106,hair,.98,.86,1.04),0,.16,-.018)
 );
 torso.add(head);

 function makeArm(side){
  const sh=new T.Group();
  sh.position.set(side*.21,.54,0);
  sh.add(
   mk(cyl('uarm',.054,.046,.28,coat,8),0,-.14,0),
   mk(cyl('farm',.044,.038,.26,coat,8),0,-.39,.02),
   mk(sph('hand',.042,skin,.9,1.1,.9),0,-.54,.03)
  );
  return sh
 }
 const armL=makeArm(-1),armR=makeArm(1);
 if(seed%4===2){
  armR.add(mk(box('bag',.07,.26,.34,0x3c2b20),.05,-.64,.03))
 }
 torso.add(armL,armR);
 root.add(legL.hip,legR.hip,torso);
 return {root,torso,head,legL,legR,armL,armR}
}

function poseWalk(rig,phase,moving,seated=false,dt=1/30,speed=1.2){
 if(rig.skinned){
  const {body,root}=rig;
  body.rig.vf=moving?speed:0;
  body.rig.vs=0;
  body.rig.crouch=false;
  if(seated){
   if(!rig.seatedOnce){body.rig.play('sit');rig.seatedOnce=true}
   body.rig.vf=0
  }else if(rig.seatedOnce){
   body.rig.play('idle');rig.seatedOnce=false
  }
  const y=root.position.y;
  body.rig.dt=dt;
  body.rig.update(dt,root,()=>y,false);
  body.pal.dirty=true;
  body.pal.update();
  return
 }
 if(seated){
  rig.torso.position.y=.51;
  rig.legL.hip.position.y=.51;rig.legR.hip.position.y=.51;
  rig.legL.hip.rotation.x=-1.48;rig.legR.hip.rotation.x=-1.48;
  rig.legL.knee.rotation.x=1.48;rig.legR.knee.rotation.x=1.48;
  rig.armL.rotation.x=-.42;rig.armR.rotation.x=-.42;
  rig.head.rotation.y=Math.sin(phase*.45)*.30;
  return
 }
 rig.torso.position.y=.84+(moving?Math.abs(Math.sin(phase))*.026:0);
 rig.legL.hip.position.y=.84;rig.legR.hip.position.y=.84;
 const sw=moving?Math.sin(phase)*.52:0;
 rig.legL.hip.rotation.x=sw;rig.legR.hip.rotation.x=-sw;
 rig.legL.knee.rotation.x=moving?Math.max(0,-Math.cos(phase))*.45:0;
 rig.legR.knee.rotation.x=moving?Math.max(0,Math.cos(phase))*.45:0;
 rig.armL.rotation.x=-sw*.60;rig.armR.rotation.x=sw*.60;
 rig.head.rotation.y=moving?0:Math.sin(phase*.5)*.26
}

// Door centers along the 3-car train (coach centers at -18.18, 0, +18.18).
const DOORS=[-14.5,-5.8,5.8,14.5];

function makeHallCrowd(hall,baseSeed,actors){
 const group=new T.Group();
 group.name='Metro commuters';
 hall.add(group);
 const people=[];

 const add=(role,x,z,yaw,extra={})=>{
  const idx=people.length;
  const rig=makePerson(baseSeed+idx*7,actors);
  rig.root.position.set(x,stairY(z,x),z);
  rig.root.rotation.y=rig.skinned?yaw+Math.PI:yaw;
  group.add(rig.root);
  poseWalk(rig,idx*1.3,false,role==='sit',0,0);
  people.push({role,rig,x,z,yaw,phase:idx*1.3,speed:1.15+(idx%4)*.14,tx:x,tz:z,...extra})
 };

 // 3 seated commuters on the wooden platform benches at x = -12, 0, +12 (feet flat on floor!).
 add('sit',-12.5,8.24,Math.PI);
 add('sit',.6,8.24,Math.PI);
 add('sit',11.6,8.24,Math.PI);

 // 4 waiting/boarding commuters along the platform who step onto the train once doors open.
 add('board',-13.8,3.25,Math.PI,{doorX:DOORS[0],boarded:false});
 add('board',-5.2,3.45,Math.PI,{doorX:DOORS[1],boarded:false});
 add('board',5.4,3.30,Math.PI,{doorX:DOORS[2],boarded:false});
 add('board',13.6,3.55,Math.PI,{doorX:DOORS[3],boarded:false});

 // 3 concourse/stairway commuters actively descending from street or heading up to EXIT (centred at STAIR_X = -6).
 add('stairs',STAIR_X-.85,13.6,Math.PI,{dir:-1,lane:STAIR_X-.85});
 add('stairs',STAIR_X+.92,10.2,0,{dir:1,lane:STAIR_X+.92});
 add('stroll',-8.0,5.4,Math.PI/2,{minX:-15.5,maxX:15.5,dir:1});

 // 2 alighting commuters who emerge from the open train doors and head up the exit stairs.
 add('alight',DOORS[1],.3,0,{doorX:DOORS[1],active:false,stage:0});
 add('alight',DOORS[2],.3,0,{doorX:DOORS[2],active:false,stage:0});

 function reset(){
  for(const p of people){
   p.rig.root.visible=true;
   if(p.role==='board'){
    p.boarded=false;p.x=p.doorX+(p.doorX>0?-.5:.5);p.z=3.35;p.yaw=Math.PI
   }else if(p.role==='alight'){
    p.active=false;p.stage=0;p.x=p.doorX;p.z=.35;p.rig.root.visible=false
   }else if(p.role==='stairs'){
    p.x=p.lane;p.z=p.dir<0?13.6:9.8
   }
   p.rig.root.position.set(p.x,stairY(p.z,p.x),p.z);
   p.rig.root.rotation.y=p.rig.skinned?p.yaw+Math.PI:p.yaw
  }
 }

 function step(dt,doorsOpen,px,pz){
  for(const p of people){
   p.phase+=dt*(p.role==='sit'?1.4:p.speed*4.2);
   if(p.role==='sit'){
    poseWalk(p.rig,p.phase,false,true,dt,0);continue
   }
   let moving=false;
   const moveToward=(gx,gz,spd=p.speed)=>{
    const dx=gx-p.x,dz=gz-p.z,d=Math.hypot(dx,dz);
    if(d<.08)return true;
    const stepD=Math.min(d,spd*dt);
    p.x+=dx/d*stepD;p.z+=dz/d*stepD;
    if(px!==undefined&&p.z<9.1){
     const pdx=p.x-px,pdz=p.z-pz,pd=Math.hypot(pdx,pdz);
     if(pd>.05&&pd<.95){p.x+=pdx/pd*dt*.7;p.z=Math.max(2.35,p.z+pdz/pd*dt*.4)}
    }
    p.yaw=Math.atan2(dx,dz);
    moving=true;
    return false
   };

   if(p.role==='stairs'){
    if(p.dir<0){
     if(p.z>6.2)moveToward(STAIR_X-.95,6.0);
     else{p.dir=1;p.lane=STAIR_X+.95}
    }else{
     if(moveToward(STAIR_X+.95,16.8)){p.z=16.8;p.dir=-1;p.lane=STAIR_X-.95}
    }
   }else if(p.role==='stroll'){
    const targetX=p.dir>0?p.maxX:p.minX;
    if(moveToward(targetX,5.6+(p.dir>0?.4:-.4),1.05))p.dir=-p.dir
   }else if(p.role==='board'){
    if(doorsOpen&&!p.boarded){
     if(moveToward(p.doorX,.35,1.35)){p.boarded=true;p.rig.root.visible=false}
    }else if(!doorsOpen&&!p.boarded){
     p.yaw=Math.PI+.35;
     moving=false
    }
   }else if(p.role==='alight'){
    if(doorsOpen&&!p.active){
     p.active=true;p.stage=0;p.x=p.doorX;p.z=.45;p.rig.root.visible=true
    }
    if(p.active){
     if(p.stage===0){
      if(moveToward(p.doorX,4.6,1.35))p.stage=1
     }else if(p.stage===1){
      if(moveToward(STAIR_X+.95,9.4,1.25))p.stage=2
     }else{
      if(moveToward(STAIR_X+.95,16.9,1.05))p.rig.root.visible=false
     }
    }
   }

   const onEsc=p.z>9.4&&p.z<16.8&&Math.abs(p.x-STAIR_X)<2.0;
   p.rig.root.position.set(p.x,stairY(p.z,p.x),p.z);
   p.rig.root.rotation.y=p.rig.skinned?p.yaw+Math.PI:p.yaw;
   poseWalk(p.rig,p.phase,moving&&!onEsc,false,dt,onEsc?0:p.speed)
  }
 }

 return {group,people,reset,step}
}

// Fellow passengers riding inside the 3-car R46 train (sway subtly with train speed).
function makeTrainRiders(train,actors){
 const group=new T.Group();
 group.name='Metro riders';
 train.add(group);
 const riders=[];
 const spots=[
  [-4.4,-.74,0,true],[-2.9,.76,Math.PI,true],[3.4,-.74,0,true],[5.2,.68,Math.PI,false],
  [-16.5,-.74,0,true],[-19.5,.74,Math.PI,true],[16.4,-.74,0,true],[19.2,.68,Math.PI,false]
 ];
 spots.forEach(([x,z,yaw,seated],i)=>{
  const rig=makePerson(91+i*11,actors);
  rig.root.position.set(x,.18,z);
  rig.root.rotation.y=rig.skinned?yaw+Math.PI:yaw;
  poseWalk(rig,i*1.7,false,seated,0,0);
  group.add(rig.root);
  riders.push({rig,x,z,yaw,seated,phase:i*1.7})
 });
 function step(dt,speed){
  for(const r of riders){
   r.phase+=dt*(1.2+speed*2.4);
   poseWalk(r.rig,r.phase,false,r.seated,dt,0);
   if(r.rig.torso)r.rig.torso.rotation.z=Math.sin(r.phase)*speed*.055;
   else r.rig.root.rotation.z=Math.sin(r.phase)*speed*.04
  }
 }
 return {group,riders,step}
}

export function installMetroCommuters(halls,train,actors){
 const crowds=halls.map((h,i)=>makeHallCrowd(h,17+i*53,actors));
 const riders=makeTrainRiders(train,actors);
 return {
  crowds,
  riders,
  reset(){for(const c of crowds)c.reset()},
  update(dt,{origin=0,stage='wait',open=0,speed=0,px,pz}={}){
   if(!(dt>0))return;
   const doorsOpen=open>.65;
   const activeIdx=(stage==='ride'||stage==='arrived'||stage==='alight')?1-origin:origin;
   halls[activeIdx]?.userData?.stepEscalators?.(dt);
   crowds[activeIdx]?.step(dt,doorsOpen&&stage!=='ride',px,pz);
   riders.step(dt,speed)
  }
 }
}

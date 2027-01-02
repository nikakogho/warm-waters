// Far Cry 4 / Dying Light Anchor-Point Grappling Hook across high Tbilisi balconies, roof cornices & compound overlooks.
// Aiming within 18 deg of a high anchor (4.5-34 m) shows a grapple prompt; pressing [E] fires a taut braided rope + 3-prong claw.
// While hanging on the rope: hold [LMB] to climb UP, hold [RMB] to rappel DOWN, [WASD] to swing, [Space] to vault/release!
import * as THREE from 'three';

const MIN_D=4.0,MAX_D=34.0,AIM_COS=Math.cos(18*Math.PI/180),CLIMB_SPEED=7.2,RAPPEL_SPEED=6.8;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const UP=V(0,1,0),dir=V(),toA=V(),mid=V(),rightV=V(),fwdV=V();

function buildAnchorMesh(pos,mats){
 const g=new THREE.Group();
 g.name='grapple-anchor';
 g.position.copy(pos);
 const plate=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,.08),mats.steel);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.11,.024,8,16),mats.brass);
 ring.position.set(0,-.04,.06);
 const ribbon=new THREE.Mesh(new THREE.BoxGeometry(.06,.38,.018),mats.ribbon);
 ribbon.position.set(0,-.26,.08);ribbon.rotation.z=.15;
 g.add(plate,ring,ribbon);
 return g
}

function buildRopeMesh(){
 const grp=new THREE.Group();
 grp.name='grapple-rope';
 const rope=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1,6,1),new THREE.MeshStandardMaterial({color:0xc9b48a,roughness:.85}));
 const claw=new THREE.Group();
 const steel=new THREE.MeshStandardMaterial({color:0x3c4248,roughness:.4,metalness:.75});
 claw.add(new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.18,8),steel));
 for(let i=0;i<3;i++){
  const a=i*2.094;
  const prong=new THREE.Mesh(new THREE.BoxGeometry(.024,.14,.024),steel);
  prong.position.set(Math.cos(a)*.065,.04,Math.sin(a)*.065);
  prong.rotation.set(Math.sin(a)*.65,0,-Math.cos(a)*.65);
  claw.add(prong)
 }
 grp.add(rope,claw);
 grp.visible=false;
 grp.userData={rope,claw};
 return grp
}

export function installGrapple(g){
 const u=g.world?.uptown;
 if(!u?.survey||g.replayId){
  return {anchors:[],active:null,target:null,fire:()=>false,cancel(){},update(){}}
 }
 const {player:p,scene,input,physics,bus}=g;
 const anchors=[];
 const group=scene?new THREE.Group():null;
 if(group){group.name='city-grapple-anchors';scene.add(group)}
 const mats=scene?{
  steel:new THREE.MeshStandardMaterial({color:0x383e42,roughness:.55,metalness:.6}),
  brass:new THREE.MeshStandardMaterial({color:0xe2b24a,emissive:0x604010,emissiveIntensity:.35,roughness:.38,metalness:.72}),
  ribbon:new THREE.MeshStandardMaterial({color:0xf2b82e,emissive:0x4a3208,emissiveIntensity:.25,roughness:.75})
 }:null;
 const ropeMesh=scene?buildRopeMesh():null;
 if(ropeMesh)scene.add(ropeMesh);

 let built=false,ride=null,target=null,cooldown=0;
 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active&&!g.city?.hotelBalconyRoom?.inside;

 function addAnchor(id,label,anchorPos,landPos){
  const mesh=group?buildAnchorMesh(anchorPos,mats):null;
  if(mesh)group.add(mesh);
  anchors.push({id,label,pos:anchorPos.clone(),land:landPos.clone(),mesh})
 }

 function buildAnchors(){
  if(built)return;
  built=true;
  const ROOF_NAMES={
   yard:'Old Town sniper nest',bend:'Abano bend sniper nest',square:'Freedom Sq. sniper nest',
   hillfoot:'Mtatsminda foot sniper nest',camera:'Rustaveli checkpoint nest',theatre:'Opera Theatre sniper nest',
   metro:'Rustaveli Metro sniper nest',park:'Vera Park sniper nest',garden:'Philharmonic sniper nest',
   climb:'Funicular climb sniper nest',hill:'Hillside sniper nest',station:'Lower Funicular sniper nest'
  };
  const dedupe=(pos)=>anchors.some(a=>a.pos.distanceToSquared(pos)<9);

  // 1. Hotel Lile 4th-floor projecting balcony (~12 m high) -> Open French doors into Furnished Suite 404 & Hotel Hallway!
  if(u.hotel){
   const h=u.hotel;
   addAnchor('hotel-balcony-204','Hotel Suite 404 · 4th-floor balcony',h.at(0,8.42,12.06),h.at(0,7.80,11.06))
  }

  // 2. All 12 Army Rooftop Sniper Nests across Tbilisi (real sandbagged parapet overlooks with sniper & supply crate!)
  for(const rp of u.roofPosts||[]){
   if(!rp?.pos||typeof rp.on!=='function')continue;
   const edge=rp.on(0,.12).clone().setY(rp.top+1.05);
   const land=rp.pos.clone().setY(rp.top+.06);
   if(!dedupe(edge))addAnchor('roof-nest-'+rp.id,ROOF_NAMES[rp.id]||`${rp.id} sniper nest`,edge,land)
  }

  // 3. Military Signal Towers & Base HQ Roof Infiltration Hatches (from validated world climbs!)
  const climbs=g.world?.markers?.climbs||[];
  for(const c of climbs){
   if(c.tunnel||!c.top||!c.bottom)continue;
   if(c.depot){
    // Occupation Signal Tower catwalk -> sabotage radio dish directly without climbing exposed ladder
    const aPos=c.top.clone().add(V(0,1.02,0));
    const lPos=c.top.clone().add(V(0,.05,0));
    if(!dedupe(aPos))addAnchor('tower-radio-'+c.depot,'Signal Tower radio deck',aPos,lPos)
   }else if(c.base){
    // Military Base HQ roof -> leads directly to the roof infiltration hatch into the secured base workshop!
    const aPos=c.top.clone().add(V(0,.92,0));
    const lPos=c.top.clone().add(V(0,.05,0));
    if(!dedupe(aPos))addAnchor('base-hatch-'+c.base,'Base HQ roof hatch',aPos,lPos)
   }
  }

  // 4. All 12 Prison Corner Sniper Watchtowers (walkable tower decks overlooking cell yards & searchlights)
  for(const pr of u.prisons||[]){
   for(const [idx,k] of [-1,1].entries()){
    const aPos=pr.at(k*26,k*24.4,7.4);
    const lPos=pr.at(k*26,k*25.0,5.9);
    if(!dedupe(aPos))addAnchor(`prison-tower-${pr.id}-${idx}`,`${pr.label||pr.id} watchtower`,aPos,lPos)
   }
  }

  // 5. All 12 Military Base Sniper Watchtowers (front & rear sniper decks overlooking compound courtyards)
  for(const bs of u.bases||[]){
   for(const [idx,[tx,tz]] of [[47,48],[-48,-46]].entries()){
    const aPos=bs.at(tx,tz-.6,8.4);
    const lPos=bs.at(tx,tz,6.05);
    if(!dedupe(aPos))addAnchor(`base-tower-${bs.id}-${idx}`,`${bs.label||bs.id} sniper tower`,aPos,lPos)
   }
  }
 }

 function findTarget(){
  if(!active()||ride||cooldown>0||!p?.alive||p.mode!=='walk'||p.carrying||p.handsBusy||g.vehicles?.mine)return null;
  const eye=p.eye?p.eye():V(p.pos.x,p.pos.y+1.6,p.pos.z);
  dir.set(-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)).normalize();
  let best=null,bestScore=0;
  for(const a of anchors){
   toA.subVectors(a.pos,eye);
   const d=toA.length();
   if(d<MIN_D||d>MAX_D)continue;
   // High-elevation grappling: target must be meaningfully above the player (>= 3.5 m)
   if(a.pos.y<p.pos.y+3.5)continue;
   const dot=toA.dot(dir)/d;
   if(dot<AIM_COS)continue;
   if(physics?.lineOfSight&&!physics.lineOfSight(eye,a.pos))continue;
   const sc=dot-(d/MAX_D)*.18;
   if(sc>bestScore){bestScore=sc;best=a}
  }
  return best
 }

 function fire(anchor=target){
  if(!anchor||ride||!p?.alive)return false;
  const start=p.pos.clone(),end=anchor.land.clone();
  const groundY=u.ground?u.ground(start.x,start.z):start.y;
  const hangPos=start.clone();
  // Lift feet smoothly off the pavement when latching onto the taut rope
  hangPos.y=Math.max(start.y+.65,groundY+.55);
  const ropeVec=hangPos.clone().sub(anchor.pos);
  const len=Math.max(2.0,ropeVec.length());
  // Unit hang direction pointing from anchor down toward the player
  const hangDir=ropeVec.divideScalar(Math.max(.001,ropeVec.length()));
  ride={
   anchor,start,end,groundY,
   len,minLen:1.65,maxLen:Math.max(len+3.0,anchor.pos.y-groundY+1.0),
   hangDir,swing:V(),t:0
  };
  p.pos.copy(hangPos);
  p.mode='grapple';p.sprinting=p.sliding=p.crouched=false;
  p.vel.set(0,0,0);p.grounded=false;
  g.audio?.play?.('impact_metal');
  g.audio?.play?.('cloth');
  bus?.emit?.('player:grapple',{on:true,id:anchor.id,pos:anchor.pos.clone()});
  return true
 }

 function cancel(landed=false){
  if(!ride)return;
  const a=ride.anchor;
  if(landed){
   if(p._.move?.teleport)p._.move.teleport(ride.end);
   else p.pos.copy(ride.end);
   p.vel.set(0,0,0);p.grounded=true
  }
  ride=null;cooldown=.45;
  if(p.mode==='grapple')p.mode='walk';
  if(ropeMesh)ropeMesh.visible=false;
  g.ui?.prompt?.(null);
  bus?.emit?.('player:grapple',{on:false,id:a.id,landed})
 }

 function updateRope(from,to){
  if(!ropeMesh)return;
  ropeMesh.visible=true;
  const {rope,claw}=ropeMesh.userData;
  const delta=toA.subVectors(to,from),len=Math.max(.05,delta.length());
  mid.lerpVectors(from,to,.5);
  rope.position.copy(mid);
  rope.scale.set(1,len,1);
  rope.quaternion.setFromUnitVectors(UP,delta.clone().divideScalar(len));
  claw.position.copy(to);
  claw.quaternion.copy(rope.quaternion)
 }

 bus?.on?.('reset',()=>{cancel(false);built=false;anchors.length=0;if(group)group.clear();buildAnchors()});

 function update(dt){
  if(!(dt>0))return;
  if(!built)buildAnchors();
  if(cooldown>0)cooldown=Math.max(0,cooldown-dt);

  if(ride){
   if(!p.alive||g.state!=='playing'){cancel(false);return}
   if(input?.pressed?.('jump')){cancel(ride.len<=3.0);return}
   ride.t+=dt;
   const climbing=!!input?.down?.('fire');
   const rappelling=!!input?.down?.('aim');
   if(climbing&&!rappelling)ride.len=Math.max(ride.minLen,ride.len-CLIMB_SPEED*dt);
   else if(rappelling&&!climbing)ride.len=Math.min(ride.maxLen,ride.len+RAPPEL_SPEED*dt);

   // Gentle pendulum damping toward straight-down under the anchor (with slight wall standoff) + WASD lateral swing
   const horiz=Math.hypot(ride.hangDir.x,ride.hangDir.z);
   const pullIn=climbing?Math.min(1,dt*2.4):Math.min(1,dt*.9);
   if(horiz>.22){
    const targetHoriz=Math.max(.18,horiz*(1-pullIn*.45));
    const scale=targetHoriz/horiz;
    ride.hangDir.x*=scale;ride.hangDir.z*=scale
   }
   const strafe=(input?.down?.('right')?1:0)-(input?.down?.('left')?1:0);
   if(strafe){
    rightV.set(Math.cos(p.yaw),0,-Math.sin(p.yaw));
    ride.hangDir.addScaledVector(rightV,strafe*dt*.42)
   }
   if(ride.hangDir.y>-.35)ride.hangDir.y=-.35;
   ride.hangDir.normalize();

   // Position player cleanly at the end of the taut rope
   p.pos.copy(ride.anchor.pos).addScaledVector(ride.hangDir,ride.len);
   const floorY=u.ground?u.ground(p.pos.x,p.pos.z):ride.groundY;
   if(rappelling&&p.pos.y<=floorY+.18){
    p.pos.y=floorY;p.vel.set(0,0,0);p.grounded=true;
    cancel(false);return
   }
   if(p.pos.y<floorY+.15)p.pos.y=floorY+.15;
   p.vel.set(0,0,0);p.grounded=false;

   // Anchor rope cleanly from player's raised grapple hand up to the 3-prong claw hooked on the balcony rail
   rightV.set(Math.cos(p.yaw),0,-Math.sin(p.yaw));
   fwdV.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw));
   const hand=(p.eye?p.eye():p.pos.clone().add(V(0,1.55,0))).addScaledVector(rightV,-.20).addScaledVector(fwdV,.26).add(V(0,-.22,0));
   updateRope(hand,ride.anchor.pos);
   g.ui?.prompt?.('Hold [LMB] Climb up  ·  Hold [RMB] Rappel down  ·  [Space] Release');

   // Mantle cleanly onto the balcony/rooftop once reeled all the way up!
   if(climbing&&ride.len<=ride.minLen+.05){cancel(true);return}
   return
  }

  target=findTarget();
  if(target&&!p.promptText){
   g.ui?.prompt?.(`[E] Grapple · ${target.label}`,undefined,{action:'interact'});
   if(input?.pressed?.('interact'))fire(target)
  }
 }

 return {
  anchors,
  get active(){return ride},
  get target(){return target},
  buildAnchors,fire,cancel,update
 }
}

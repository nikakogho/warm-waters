// Far Cry 4 / Dying Light Anchor-Point Grappling Hook across Tbilisi balconies, roof cornices & compound overlooks.
// Curated, nav-verified brass/steel anchor brackets with visible yellow tactical ribbons (0 MB assets).
// Aiming within 16 deg of an anchor (4.5-28 m) shows a grapple prompt; firing launches a taut braided rope + 3-prong claw
// and smoothly reels Tako up onto the balcony/rooftop landing pad (including Hotel Suite 204's 2nd-floor balcony!).
import * as THREE from 'three';

const MIN_D=4.0,MAX_D=28.0,AIM_COS=Math.cos(17*Math.PI/180),REEL_SPEED=12.0;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const UP=V(0,1,0),dir=V(),toA=V(),mid=V();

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
  // 1. Tbilisi Hotel 2nd-floor Balcony Grapple Anchors -> direct entry into Furnished Suite 204 & Hotel Hallway!
  if(u.hotel){
   const h=u.hotel;
   addAnchor('hotel-balcony-204','Hotel Suite 204 balcony',h.at(0,8.05,5.55),h.at(0,7.62,4.62));
   addAnchor('hotel-balcony-west','Hotel west balcony',h.at(-7.5,8.05,5.55),h.at(-7.5,7.62,4.62));
   addAnchor('hotel-balcony-east','Hotel east balcony',h.at(7.5,8.05,5.55),h.at(7.5,7.62,4.62))
  }
  // 2. Curated compound overlooks on Forts, Prisons & Military Bases (perimeter tactical roofs/towers)
  for(const f of (u.forts||[]).slice(0,5)){
   addAnchor('fort-grapple-'+f.id,`${f.label||f.id} wall`,f.at(-9.2,1.6,4.2),f.at(-8.0,1.2,3.1))
  }
  for(const pr of (u.prisons||[]).slice(0,4)){
   addAnchor('prison-grapple-'+pr.id,`${pr.label||pr.id} tower`,pr.at(26,22.8,7.9),pr.at(26,24.2,5.9))
  }
  for(const bs of (u.bases||[]).slice(0,4)){
   addAnchor('base-grapple-'+bs.id,`${bs.label||bs.id} lodge roof`,bs.at(13.5,41.6,4.4),bs.at(13.5,43.0,3.1))
  }
  // 3. Up to 10 high Tbilisi rooftop cornices from existing validated climb tops (chains straight into roof ziplines!)
  const climbs=(g.world?.markers?.climbs||[]).filter(c=>!c.tunnel&&c.top&&c.bottom&&c.top.y-c.bottom.y>=4.5);
  let roofN=0;
  for(const c of climbs){
   if(roofN>=10)break;
   if(anchors.some(a=>a.pos.distanceToSquared(c.top)<25*25))continue;
   addAnchor('roof-grapple-'+roofN,'Tbilisi rooftop',c.top.clone().add(V(0,.55,0)),c.top.clone().add(V(0,.05,0)));
   roofN++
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
   // Grapple pulls upward or across balconies (target above feet)
   if(a.pos.y<p.pos.y+1.4)continue;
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
  const dist=Math.max(1,start.distanceTo(end));
  ride={anchor,start,end,t:0,dur:Math.max(.38,dist/REEL_SPEED)};
  p.mode='grapple';p.sprinting=p.sliding=p.crouched=false;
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
   if(!p.alive||g.state!=='playing'||input?.pressed?.('jump')){cancel(false);return}
   ride.t+=dt;
   const u0=Math.min(1,ride.t/ride.dur);
   const ease=u0*u0*(3-2*u0);
   p.pos.lerpVectors(ride.start,ride.end,ease);
   // Subtle upward swing arc so player clears balcony railings cleanly
   p.pos.y+=Math.sin(u0*Math.PI)*.95;
   p.vel.set(0,0,0);p.grounded=false;
   const hand=p.eye?p.eye().add(V(0,-.22,0)):p.pos.clone().add(V(0,1.35,0));
   updateRope(hand,ride.anchor.pos);
   if(u0>=1)cancel(true);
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

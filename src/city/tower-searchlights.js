// Shootable night watchtower sweeping volumetric searchlights across all 6 Prisons & 6 Military Bases (24 towers).
// Reuses world/power.js's volumetric additive beam shader with 2 pooled nearest SpotLights (zero perf cliff),
// integrates with night stealth P.lit, smoke canister concealment, lens-shatter sniping, and generator/blackout cuts.
import * as THREE from 'three';

const NIGHT_DAYLIGHT=.55,REACH=68,VIS_RANGE=175,HALF=.105,COS=Math.cos(HALF*1.08),HIT_R=.85,BLAST_R=6.0;
const BV=`varying vec3 vN,vV;varying float vT;void main(){vT=-position.z;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*vec3(position.xy,0.);vV=-m.xyz;gl_Position=projectionMatrix*m;}`;
const BF=`uniform float k,len;varying vec3 vN,vV;varying float vT;void main(){float e=abs(dot(normalize(vN),normalize(vV))),d=vT*len;float a=pow(e,2.1)*(1.-smoothstep(.70,1.,vT))*smoothstep(0.,.02,vT)*(.58/(1.+d*.04)+.06)*smoothstep(.6,5.,length(vV));gl_FragColor=vec4(vec3(.88,.95,1.)*a*k,1.);}`;

const a=new THREE.Vector3(),b=new THREE.Vector3(),rayP=new THREE.Vector3();

function towerPath(kind,s,idx){
 if(kind==='prison'){
  return idx===0
   ?[s.at(12,18,.4),s.at(-14,22,.4),s.at(-16,-4,.4),s.at(10,4,.4)]
   :[s.at(-12,-14,.4),s.at(14,-16,.4),s.at(16,12,.4),s.at(-12,12,.4)]
 }
 return idx===0
  ?[s.at(18,36,.4),s.at(-14,42,.4),s.at(-8,12,.4),s.at(24,14,.4)]
  :[s.at(-22,-22,.4),s.at(14,-24,.4),s.at(16,14,.4),s.at(-20,16,.4)]
}

export function installTowerSearchlights(g){
 const u=g.world?.uptown;
 const prisons=u?.prisons||[],bases=u?.bases||[];
 if((!prisons.length&&!bases.length)||g.replayId){
  let archive;
  return {
   towers:[],
   lightAt:()=>-1,
   isLit:()=>false,
   shatter:()=>false,
   update(){},
   snapshot:()=>archive,
   restore(s){archive=s}
  }
 }

 const {bus,player:p,scene}=g;
 const broken=new Set();
 const towers=[];
 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;

 const coneGeo=scene?new THREE.CylinderGeometry(1,.03,1,20,1,true).rotateX(-Math.PI/2).translate(0,0,-.5):null;
 const boxGeo=scene?new THREE.BoxGeometry(.72,.58,.52):null;
 const lensGeo=scene?new THREE.CircleGeometry(.28,16).rotateY(Math.PI):null;
 const housingMat=scene?new THREE.MeshStandardMaterial({color:0x3f453b,roughness:.72,metalness:.25}):null;

 const pools=[];
 if(scene){
  for(let i=0;i<2;i++){
   const sl=new THREE.SpotLight(0xdcebff,0,REACH,HALF*1.25,.55,1.6);
   sl.castShadow=false;
   sl.name='watchtower-searchlight-pool-'+i;
   scene.add(sl,sl.target);
   pools.push(sl)
  }
 }

 function addTower(kind,s,idx,origin){
  const id=`${kind}:${s.id}:t${idx}`;
  const P=towerPath(kind,s,idx);
  const seg=P.map((pt,i)=>pt.distanceTo(P[(i+1)%P.length]));
  const len=seg.reduce((m,v)=>m+v,0)||1;
  let head=null,glass=null,bm=null;
  if(scene){
   head=new THREE.Group();
   head.name='tower-searchlight-'+id;
   head.position.copy(origin);
   const body=new THREE.Mesh(boxGeo,housingMat);
   body.position.set(0,0,.06);
   head.add(body);
   glass=new THREE.Mesh(lensGeo,new THREE.MeshStandardMaterial({color:0x1f242b,emissive:0xe4f1ff,emissiveIntensity:0,roughness:.28}));
   glass.position.set(0,0,-.21);
   head.add(glass);
   bm=new THREE.Mesh(coneGeo,new THREE.ShaderMaterial({
    uniforms:{k:{value:.22},len:{value:48}},
    vertexShader:BV,fragmentShader:BF,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false
   }));
   bm.frustumCulled=false;bm.renderOrder=19;bm.visible=false;
   head.add(bm);
   head.visible=false;
   scene.add(head)
  }
  const q={
   id,kind,siteId:s.id,district:s.district||'rustaveli',
   o:origin.clone(),d:new THREE.Vector3(0,0,-1),aim:new THREE.Vector3(),
   P,seg,len,speed:kind==='base'?7.2:5.8,t:(idx*len*.47)%len,far:48,
   head,glass,bm
  };
  aimTower(q);
  towers.push(q)
 }

 for(const s of prisons){
  for(const [idx,k] of [-1,1].entries()){
   addTower('prison',s,idx,s.at(k*26,k*25,7.7))
  }
 }
 for(const s of bases){
  for(const [idx,[x,z]] of [[47,48],[-48,-46]].entries()){
   addTower('base',s,idx,s.at(x,z,8.7))
  }
 }

 function atPath(q,t,out){
  let d=((t%q.len)+q.len)%q.len,i=0;
  while(d>q.seg[i]&&i<q.seg.length-1)d-=q.seg[i++];
  const u=q.seg[i]?d/q.seg[i]:0;
  return out.copy(q.P[i]).lerp(q.P[(i+1)%q.P.length],u*u*(3-2*u)*.6+u*.4)
 }

 function aimTower(q){
  atPath(q,q.t,q.aim);
  q.d.copy(q.aim).sub(q.o).normalize();
  if(q.head)q.head.rotation.set(Math.asin(Math.max(-1,Math.min(1,q.d.y))),Math.atan2(-q.d.x,-q.d.z),0,'YXZ')
 }

 function isNight(){
  const day=g.city?.weather?.daylight;
  return day===undefined?false:day<NIGHT_DAYLIGHT
 }

 function isPowered(q){
  if(broken.has(q.id))return false;
  if(g.city?.subsurfaceHijack?.blackoutActive?.(q.district))return false;
  if(g.city?.compoundGenerators?.powerOff?.(q.kind,q.siteId))return false;
  if(g.city?.grid?.blackout?.(q.district))return false;
  if(q.kind==='prison'){
   const ps=g.city?.prisons?.sites?.find?.(s=>s.id===q.siteId);
   if(ps&&(ps.captured||ps.fuseCut||ps.blackout))return false
  }
  if(q.kind==='base'){
   const bs=g.city?.bases?.sites?.find?.(s=>s.id===q.siteId);
   if(bs&&(bs.captured||bs.powerOff))return false
  }
  return true
 }

 const isLit=q=>isNight()&&isPowered(q);

 function shatter(q,by='player'){
  if(!q||broken.has(q.id))return false;
  broken.add(q.id);
  const fx=g.weapons?.fx;
  fx?.puffs?.(q.o,'glass',q.d,1.6);
  fx?.impact?.(q.o,q.d,'metal',1.4);
  g.audio?.playAt?.('impact_glass',q.o,{volume:.95});
  if(by==='player'){
   g.ai?.noise?.(q.o.clone(),18,'sparks');
   g.ui?.toast?.('Watchtower searchlight shattered','good')
  }
  bus?.emit?.('city:searchlightShot',{id:q.id,kind:q.kind,siteId:q.siteId,pos:q.o.clone()});
  g.city?.requestSave?.();
  return true
 }

 // Check player shots against nearby intact watchtower searchlight lenses.
 bus?.on?.('shot',s=>{
  if(s.by!=='player'||!active()||!s.pos||!s.dir)return;
  const maxD=Math.min(180,(g.weapons?.lastShot?.distance??160)+1.2);
  let best=null,bestD=maxD;
  for(const q of towers){
   if(broken.has(q.id))continue;
   rayP.subVectors(q.o,s.pos);
   const along=rayP.dot(s.dir);
   if(along<=.5||along>bestD)continue;
   const perpSq=rayP.lengthSq()-along*along;
   if(perpSq<=HIT_R*HIT_R){bestD=along;best=q}
  }
  if(best)shatter(best,'player')
 });

 bus?.on?.('explosion',({pos,radius=6,by})=>{
  if(!active()||!pos)return;
  const r2=(Math.max(radius,BLAST_R))**2;
  for(const q of towers){
   if(!broken.has(q.id)&&q.o.distanceToSquared(pos)<=r2)shatter(q,by||'player')
  }
 });

 // Returns 1.0 when `pos` stands inside a sweeping night searchlight beam (masked by smoke canisters!).
 function lightAt(pos){
  if(!active()||!isNight()||!pos)return -1;
  if(g.weapons?.smoke?.inside?.(pos))return -1;
  for(const q of towers){
   if(!isLit(q))continue;
   for(const h of [1.45,.55]){
    a.set(pos.x,pos.y+h,pos.z);
    b.subVectors(a,q.o);
    const d=b.length();
    if(d>REACH||d<1.2||b.dot(q.d)/d<COS)continue;
    if(g.weapons?.smoke?.blocks?.(q.o,a))continue;
    b.copy(q.o).addScaledVector(q.d,.7);
    if(!g.physics?.lineOfSight||g.physics.lineOfSight(b,a))return 1
   }
  }
  return -1
 }

 let tick=0;
 function update(dt){
  if(!(dt>0))return;
  const on=active(),night=on&&isNight(),px=p?.pos?.x??0,pz=p?.pos?.z??0;
  const fast=g.ai?.alert==='combat'?1.7:1;
  const nearLit=[];

  for(let i=0;i<towers.length;i++){
   const q=towers[i];
   const d2=(q.o.x-px)**2+(q.o.z-pz)**2;
   const vis=on&&d2<VIS_RANGE*VIS_RANGE;
   const lit=night&&vis&&isPowered(q);
   if(lit){
    q.t+=dt*q.speed*fast;
    aimTower(q);
    if(d2<120*120)nearLit.push({q,d2})
   }
   if(q.head){
    q.head.visible=vis;
    if(q.glass)q.glass.material.emissiveIntensity=lit?14:0;
    if(q.bm){
     q.bm.visible=lit;
     if(lit){
      const w=Math.tan(HALF)*q.far;
      q.bm.scale.set(w,w,q.far);
      q.bm.material.uniforms.len.value=q.far
     }
    }
   }
  }

  // Round-robin ray-trim 1 nearby lit searchlight per frame so beams stop cleanly on ground/walls.
  if(nearLit.length&&g.physics?.raycast){
   const q=nearLit[tick++%nearLit.length].q;
   b.copy(q.o).addScaledVector(q.d,.8);
   const h=g.physics.raycast(b,q.d,REACH);
   q.far=h?Math.min(REACH,h.distance+1.2):REACH
  }

  // Assign the 2 pooled active SpotLights to the 2 closest lit watchtowers.
  nearLit.sort((u1,u2)=>u1.d2-u2.d2);
  for(let i=0;i<pools.length;i++){
   const sl=pools[i],pick=nearLit[i]?.q;
   if(pick){
    sl.intensity=185;
    sl.position.copy(pick.o).addScaledVector(pick.d,.35);
    sl.target.position.copy(pick.o).addScaledVector(pick.d,24);
    sl.target.updateMatrixWorld()
   }else{
    sl.intensity=0
   }
  }
 }

 return {
  towers,
  broken,
  lightAt,
  isLit:id=>isLit(towers.find(q=>q.id===id)),
  shatter:id=>shatter(towers.find(q=>q.id===id),'player'),
  update,
  snapshot:()=>({v:1,broken:[...broken]}),
  restore(s){
   broken.clear();
   for(const id of Array.isArray(s?.broken)?s.broken.slice(0,32):[])if(typeof id==='string')broken.add(id)
  }
 }
}

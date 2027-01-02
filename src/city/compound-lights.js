// Shootable compound security floodlights across forts, prisons and military bases.
// Casts real night illumination pools (raising player P.lit for stealth detection) that
// shatter in glass/sparks when shot or blasted, and go dark during district blackouts or fuse cuts.
import * as THREE from 'three';

const CONE_RANGE=15.5,HIT_R=.62,BLAST_R=5.2,NIGHT_DAYLIGHT=.55;
const m4=new THREE.Matrix4(),q0=new THREE.Quaternion(),sc=new THREE.Vector3(),v1=new THREE.Vector3();

export function installCompoundLights(g){
 const defs=g.world?.uptown?.compoundLights;
 if(!defs?.length||g.replayId){
  let archive;
  return {
   lights:[],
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
 const items=defs.map(d=>({
  ...d,
  pos:new THREE.Vector3(...d.pos),
  bulb:new THREE.Vector3(d.pos[0]+d.dir[0]*.22,d.pos[1]-.16,d.pos[2]+d.dir[1]*.22),
  dx:d.dir[0],dz:d.dir[1]
 }));

 // Shared instanced glowing lenses (1 draw call for all 56 floodlights) + 2 pooled real PointLights for nearest lit yard fixtures.
 let bulbs=null;
 const pools=[];
 if(scene){
  const geo=new THREE.SphereGeometry(.095,8,6);
  const mat=new THREE.MeshBasicMaterial({color:0xfff1c4,toneMapped:false});
  bulbs=new THREE.InstancedMesh(geo,mat,items.length);
  bulbs.name='compound-floodlight-bulbs';
  bulbs.frustumCulled=false;
  scene.add(bulbs);
  for(let i=0;i<2;i++){
   const pl=new THREE.PointLight(0xffe6b0,0,22,1.6);
   pl.name='compound-floodlight-pool-'+i;
   scene.add(pl);
   pools.push(pl)
  }
 }

 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;

 function isPowered(it){
  if(broken.has(it.id))return false;
  if(g.city?.subsurfaceHijack?.blackoutActive?.(it.district))return false;
  if(g.city?.compoundGenerators?.powerOff?.(it.kind,it.siteId))return false;
  if(g.city?.grid?.blackout?.(it.district))return false;
  if(it.kind==='fort'&&g.city?.forts?.has?.(it.siteId))return false;
  if(it.kind==='prison'){
   const ps=g.city?.prisons?.sites?.find?.(s=>s.id===it.siteId);
   if(ps&&(ps.captured||ps.fuseCut||ps.blackout))return false
  }
  if(it.kind==='base'){
   const bs=g.city?.bases?.sites?.find?.(s=>s.id===it.siteId);
   if(bs&&(bs.captured||bs.powerOff))return false
  }
  return true
 }

 function isNight(){
  const day=g.city?.weather?.daylight;
  return day===undefined?false:day<NIGHT_DAYLIGHT
 }

 function isLit(it){
  return isNight()&&isPowered(it)
 }

 function shatter(it,by='player'){
  if(!it||broken.has(it.id))return false;
  broken.add(it.id);
  const wasLit=isLit(it)||isPowered(it);
  const fx=g.weapons?.fx;
  v1.set(it.dx,-.25,it.dz).normalize();
  fx?.puffs?.(it.bulb,'glass',v1,1.3);
  fx?.puffs?.(it.bulb,'metal',v1,1.1);
  g.audio?.playAt?.('impact_glass',it.bulb,{volume:.9,pitch:1.1});
  g.audio?.playAt?.('impact_metal',it.bulb,{volume:.55,pitch:1.25});
  g.ai?.noise?.(it.bulb.clone(),15,'glass');
  bus?.emit?.('city:lightShattered',{id:it.id,kind:it.kind,siteId:it.siteId,district:it.district,pos:it.bulb.clone(),wasLit,by});
  if(by==='player'&&isNight())g.ui?.toast?.('Floodlight shot out · Shadow opened','good');
  g.city?.requestSave?.();
  return true
 }

 // Check if a player bullet/bolt/melee impact hits a compound floodlight housing.
 bus?.on?.('impact',({point,by})=>{
  if(!point||!active()||by==='rock')return;
  for(const it of items){
   if(broken.has(it.id))continue;
   if(point.distanceToSquared(it.bulb)<=HIT_R*HIT_R||point.distanceToSquared(it.pos)<=HIT_R*HIT_R){
    shatter(it,by||'player');
    return
   }
  }
 });

 bus?.on?.('explosion',({pos,radius=6,by='player'})=>{
  if(!pos||!active())return;
  const r=Math.min(BLAST_R,radius);
  for(const it of items){
   if(broken.has(it.id))continue;
   if(pos.distanceToSquared(it.bulb)<=r*r)shatter(it,by)
  }
 });

 // Dynamic night illumination contribution to P.lit for stealth perception.
 function lightAt(pos){
  if(!pos||!isNight())return -1;
  let best=-1;
  for(const it of items){
   if(!isPowered(it))continue;
   const dx=pos.x-it.bulb.x,dz=pos.z-it.bulb.z,dy=it.bulb.y-pos.y;
   if(dy<-1.2||dy>7.5)continue;
   const d2=dx*dx+dz*dz;
   if(d2>CONE_RANGE*CONE_RANGE)continue;
   const d=Math.sqrt(d2)||.001;
   const fwd=(dx*it.dx+dz*it.dz)/d;
   if(d>2.4&&fwd<.18)continue; // directional cone into the yard
   const falloff=Math.max(0,1-d/CONE_RANGE);
   const cone=d<=2.4?1:Math.min(1,(fwd-.18)/.55);
   const val=.32+.68*falloff*cone;
   if(val>best)best=val
  }
  return best
 }

 let timer=0;
 function update(dt){
  if(!bulbs)return;
  if((timer-=dt)>0)return;
  timer=.16;
  const night=isNight();
  const px=p?.pos?.x??0,pz=p?.pos?.z??0;
  const near=[];
  for(let i=0;i<items.length;i++){
   const it=items[i];
   const on=night&&isPowered(it);
   sc.setScalar(on?1:0);
   m4.compose(it.bulb,q0,sc);
   bulbs.setMatrixAt(i,m4);
   if(on){
    const d2=(it.bulb.x-px)**2+(it.bulb.z-pz)**2;
    if(d2<48*48)near.push({it,d2})
   }
  }
  bulbs.instanceMatrix.needsUpdate=true;
  near.sort((a,b)=>a.d2-b.d2);
  for(let i=0;i<pools.length;i++){
   const pl=pools[i],pick=near[i]?.it;
   if(pick){
    pl.position.set(pick.bulb.x+pick.dx*1.4,pick.bulb.y-.2,pick.bulb.z+pick.dz*1.4);
    pl.intensity=34
   }else pl.intensity=0
  }
 }

 return {
  lights:items,
  lightAt,
  isLit:id=>{const it=items.find(q=>q.id===id);return !!it&&isLit(it)},
  isBroken:id=>broken.has(id),
  shatter:id=>shatter(items.find(q=>q.id===id)),
  update,
  snapshot:()=>({v:1,broken:[...broken]}),
  restore(s){
   broken.clear();
   for(const id of Array.isArray(s?.broken)?s.broken.slice(0,128):[])if(typeof id==='string')broken.add(id);
   timer=0
  }
 }
}

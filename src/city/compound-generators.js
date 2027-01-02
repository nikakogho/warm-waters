// Interactive portable diesel generators (23 placed across forts, prisons & military bases).
//   1. While running: diesel hum masks player footsteps within 9 m (via perception.js).
//   2. Quiet [E] sabotage (1.4 s): cuts local site power (floodlights, alarms, base tripod MG)
//      for 90 s and emits a 22 m mechanical stall sound to lure the nearest guard over.
//   3. Shoot-to-rupture (~35 dmg) or nearby blast: brief 0.9 s fuel hiss & flame jet, then
//      5.5 m explosion that permanently destroys the generator (persisted across saves).
import * as THREE from 'three';

const MASK_R=9,SABOTAGE_CD=90,STALL_NOISE_R=22,HIT_R=.72,BLAST_R=4.6,MAX_HP=35,FUSE=.9;
const m4=new THREE.Matrix4(),q0=new THREE.Quaternion(),sc=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);

export function installCompoundGenerators(g){
 const defs=g.world?.uptown?.compoundGenerators;
 if(!defs?.length||g.replayId){
  let archive;
  return {
   generators:[],
   powerOff:()=>false,
   masks:()=>false,
   sabotage:()=>false,
   damage:()=>false,
   update(){},
   snapshot:()=>archive,
   restore(s){archive=s}
  }
 }

 const {bus,player:p,scene}=g;
 const items=defs.map(d=>({
  ...d,
  pos:new THREE.Vector3(...d.pos),
  center:new THREE.Vector3(d.pos[0],d.pos[1]+.48,d.pos[2]),
  led:new THREE.Vector3(d.pos[0],d.pos[1]+.82,d.pos[2]),
  hp:MAX_HP,
  sabotagedUntil:0,
  destroyed:false,
  fuse:0,
  by:'player',
  smokeT:0
 }));

 // Shared instanced status beacon LED (1 draw call for all 23 generators).
 let leds=null;
 if(scene){
  const geo=new THREE.SphereGeometry(.055,6,5);
  const mat=new THREE.MeshBasicMaterial({color:0x66ff99,toneMapped:false});
  leds=new THREE.InstancedMesh(geo,mat,items.length);
  leds.name='compound-generator-leds';
  leds.frustumCulled=false;
  scene.add(leds)
 }

 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;
 const now=()=>g.time??0;

 function siteOwned(it){
  if(it.kind==='fort')return !!g.city?.forts?.has?.(it.siteId);
  if(it.kind==='prison'){
   const ps=g.city?.prisons?.sites?.find?.(s=>s.id===it.siteId);
   return !!ps?.captured
  }
  if(it.kind==='base'){
   const bs=g.city?.bases?.sites?.find?.(s=>s.id===it.siteId);
   return !!(bs?.captured||bs?.state?.captured)
  }
  return false
 }

 function isRunning(it){
  if(it.destroyed||it.fuse>0||siteOwned(it))return false;
  if(now()<it.sabotagedUntil)return false;
  return true
 }

 // True if ANY generator belonging to (kind, siteId) is sabotaged or destroyed (cuts site power).
 function powerOff(kind,siteId){
  for(const it of items){
   if(it.kind!==kind||it.siteId!==siteId)continue;
   if(it.destroyed||it.fuse>0||now()<it.sabotagedUntil)return true
  }
  return false
 }

 // Diesel engine hum masks footsteps within MASK_R when the generator is running.
 function masks(enemy,pos){
  if(!pos||!active())return false;
  const r2=MASK_R*MASK_R;
  for(const it of items){
   if(!isRunning(it))continue;
   if(pos.distanceToSquared(it.pos)<=r2)return true
  }
  return false
 }

 function sabotage(it){
  if(!it||!isRunning(it))return false;
  it.sabotagedUntil=now()+SABOTAGE_CD;
  g.audio?.playAt?.('impact_metal',it.center,{volume:.65,pitch:.55});
  g.weapons?.fx?.smoke?.(it.center,.65,.22);
  g.ai?.noise?.(it.center.clone(),STALL_NOISE_R,'machine');
  bus?.emit?.('city:generatorOff',{id:it.id,kind:it.kind,siteId:it.siteId,district:it.district,reason:'sabotage',pos:it.center.clone()});
  g.ui?.toast?.('Generator sabotaged · Local lights & alarm cut (90 s)','good');
  return true
 }

 function damage(it,amount,by='player'){
  if(!it||it.destroyed||it.fuse>0||amount<=0)return false;
  it.hp=Math.max(0,it.hp-amount);
  g.weapons?.fx?.puffs?.(it.center,'metal',up,1.2);
  g.audio?.playAt?.('impact_metal',it.center,{volume:.8,pitch:.85});
  if(it.hp===0){
   it.fuse=FUSE;
   it.by=by;
   g.weapons?.fx?.flame?.(it.led,1.1,1.0);
   g.ai?.noise?.(it.center.clone(),16,'fire');
   if(by==='player')g.ui?.toast?.('Generator ruptured · Stand clear!','warn');
   return true
  }
  return false
 }

 function explode(it){
  it.fuse=0;
  it.destroyed=true;
  it.hp=0;
  g.weapons?.explode?.(it.center.clone(),5.5,95,it.by);
  bus?.emit?.('city:generatorOff',{id:it.id,kind:it.kind,siteId:it.siteId,district:it.district,reason:'destroyed',pos:it.center.clone()});
  g.city?.requestSave?.()
 }

 bus?.on?.('reset',()=>{
  for(const it of items){
   it.sabotagedUntil=0;it.fuse=0;
   if(!it.destroyed)it.hp=MAX_HP;
   p?.addInteractable?.({
    id:'gen-sabotage-'+it.id,kind:'generator',pos:it.pos,radius:2.2,hold:1.4,once:false,
    text:'Sabotage generator · Cut site power',
    enabled(){
     return active()&&isRunning(it)&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.carrying
    },
    onUse(){if(active()&&isRunning(it))sabotage(it)}
   })
  }
 });

 bus?.on?.('impact',({point,by})=>{
  if(!point||!active()||by==='rock')return;
  for(const it of items){
   if(it.destroyed)continue;
   if(point.distanceToSquared(it.center)<=HIT_R*HIT_R){
    damage(it,18,by||'player');
    return
   }
  }
 });

 bus?.on?.('explosion',({pos,radius=6,by='player'})=>{
  if(!pos||!active())return;
  const r=Math.min(BLAST_R,radius);
  for(const it of items){
   if(it.destroyed||it.fuse>0)continue;
   if(pos.distanceToSquared(it.center)<=r*r){
    it.hp=0;it.fuse=.28;it.by=by
   }
  }
 });

 let ledT=0;
 function update(dt){
  if(!(dt>0))return;
  const on=active();
  for(const it of items){
   if(it.fuse>0){
    it.fuse-=dt;
    if((it.smokeT-=dt)<=0){
     it.smokeT=.08;
     g.weapons?.fx?.flame?.(it.led,1.2,1.1);
     g.weapons?.fx?.smoke?.(it.led,.7,.2)
    }
    if(it.fuse<=0)explode(it)
   }else if(it.destroyed){
    if(on&&(it.smokeT-=dt)<=0&&p?.pos&&it.pos.distanceToSquared(p.pos)<45*45){
     it.smokeT=.55;
     g.weapons?.fx?.smoke?.(it.led,.5,.12)
    }
   }
  }
  if(leds&&(ledT-=dt)<=0){
   ledT=.22;
   for(let i=0;i<items.length;i++){
    const it=items[i];
    sc.setScalar(on&&isRunning(it)?1:0);
    m4.compose(it.led,q0,sc);
    leds.setMatrixAt(i,m4)
   }
   leds.instanceMatrix.needsUpdate=true
  }
 }

 return {
  generators:items,
  isRunning:id=>{const it=items.find(q=>q.id===id);return !!it&&isRunning(it)},
  powerOff,
  masks,
  sabotage:id=>sabotage(items.find(q=>q.id===id)),
  damage:(id,amt,by)=>damage(items.find(q=>q.id===id),amt,by),
  update,
  snapshot:()=>({v:1,destroyed:items.filter(q=>q.destroyed).map(q=>q.id)}),
  restore(s){
   const dead=new Set(Array.isArray(s?.destroyed)?s.destroyed.slice(0,64):[]);
   for(const it of items){
    it.destroyed=dead.has(it.id);
    it.hp=it.destroyed?0:MAX_HP;
    it.sabotagedUntil=0;it.fuse=0
   }
   ledT=0
  }
 }
}

// Liberated forts visibly transform into active Resistance Forward Posts:
//   1. Georgian crimson-and-white resistance banners & field supply cache appear in the yard.
//   2. 2 friendly resistance fighters stream in within 85 m, man the sandbags/gate, and open
//      real covering fire (via ai.rebelHit) against any occupation enemies who approach or pursue you.
//   3. A reusable Resistance Supply Cache ([E]) dresses wounds (+35 HP) and tops up reserve ammo (180 s cd).
import * as THREE from 'three';
import {yawTo} from '../ai/types.js';

const STREAM_IN=85,STREAM_OUT=105,FIRE_RANGE=48,RESTOCK_CD=180;
const tmp=new THREE.Vector3(),muzzle=new THREE.Vector3();

function buildDecor(h){
 const g=new THREE.Group();
 g.name='fort-resistance-'+h.id;
 g.position.set(h.x,0,h.z);
 g.rotation.y=h.yaw;
 const red=new THREE.MeshStandardMaterial({color:0xb82424,roughness:.85});
 const white=new THREE.MeshStandardMaterial({color:0xf2ece0,roughness:.85});
 const wood=new THREE.MeshStandardMaterial({color:0x6e5438,roughness:.9});
 const green=new THREE.MeshStandardMaterial({color:0x2e6e48,roughness:.8});
 const add=(geo,mat,x,y,z,rx=0,ry=0)=>{
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.rotation.set(rx,ry,0);
  m.castShadow=true;m.receiveShadow=true;
  g.add(m);return m
 };
 // 1. Georgian resistance cloth banner draped over the front sandbag cover at (-8, 1).
 const sy=h.at(-8,1).y;
 add(new THREE.BoxGeometry(2.2,.95,.05),white,-8,sy+.52,1.86);
 add(new THREE.BoxGeometry(2.2,.16,.07),red,-8,sy+.52,1.87);
 add(new THREE.BoxGeometry(.16,.95,.07),red,-8,sy+.52,1.87);
 // 2. Rear perimeter resistance banner mounted flush on the right corrugated wall panel at (2.5, -7).
 const ry=h.at(2.5,-6.85).y;
 add(new THREE.BoxGeometry(2.6,1.15,.05),white,2.5,ry+1.52,-6.86);
 add(new THREE.BoxGeometry(2.6,.18,.07),red,2.5,ry+1.52,-6.84);
 add(new THREE.BoxGeometry(.18,1.15,.07),red,2.5,ry+1.52,-6.84);
 // 3. Resistance Field Supply Cache beside the cargo pallet at (6.2, 2.4).
 const cy=h.at(6.2,2.4).y;
 add(new THREE.BoxGeometry(1.1,.52,.65),wood,6.2,cy+.26,2.4);
 add(new THREE.BoxGeometry(.42,.22,.32),white,6.0,cy+.63,2.35,0,.18);
 add(new THREE.BoxGeometry(.18,.05,.05),red,6.0,cy+.75,2.35,0,.18);
 add(new THREE.BoxGeometry(.05,.05,.18),red,6.0,cy+.75,2.35,0,.18);
 add(new THREE.BoxGeometry(.36,.18,.24),green,6.48,cy+.61,2.44,0,-.15);
 g.visible=false;
 return g
}

export function installFortLiberation(g){
 const layout=g.world?.uptown?.forts;
 if(!layout?.length||g.replayId){
  return {posts:[],restockAt:()=>false,update(){}}
 }

 const {bus,player:p,ai,scene}=g;
 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;
 const captured=id=>!!g.city?.forts?.has?.(id);
 const posts=layout.map((h,idx)=>{
  const decor=scene?buildDecor(h):null;
  if(decor)scene.add(decor);
  const cachePos=h.at(6.2,2.4);
  const guardSpots=[
   {pos:h.at(-6.2,2.8),yaw:h.yaw+Math.PI,variant:idx%3},
   {pos:h.at(5.0,3.2),yaw:h.yaw+Math.PI+.18,variant:(idx+1)%3}
  ];
  return {id:h.id,district:h.district,h,decor,cachePos,guardSpots,rebels:[],restockUntil:0,fireCd:0}
 });

 function despawnRebels(post){
  for(const r of post.rebels)r.actor?.dispose?.();
  post.rebels.length=0
 }

 function spawnRebels(post){
  if(post.rebels.length||!g.actors?.spawn)return;
  for(const s of post.guardSpots){
   const actor=g.actors.spawn('rebel',{variant:s.variant});
   actor.root.position.copy(s.pos);
   actor.root.rotation.y=s.yaw;
   actor.play?.('idle');
   post.rebels.push({actor,pos:s.pos.clone(),baseYaw:s.yaw,cd:.4+Math.random()*.5})
  }
 }

 function restock(post){
  const now=g.time??0;
  if(!captured(post.id)||now<post.restockUntil)return false;
  let did=false;
  if(p&&Number.isFinite(p.health)&&p.health<100){
   p.health=Math.min(100,p.health+35);
   did=true
  }
  const slots=g.weapons?.slots;
  if(Array.isArray(slots)){
   for(const [id,amt] of [['ak',30],['pistol',12]]){
    const s=slots.find(q=>q.id===id);
    if(s&&Number.isFinite(s.reserve)&&s.reserve<(s.maxReserve??210)){
     s.reserve=Math.min(s.maxReserve??210,s.reserve+amt);
     did=true
    }
   }
  }
  if(!did){
   g.ui?.toast?.('Full health and reserve ammo','info');
   return false
  }
  post.restockUntil=now+RESTOCK_CD;
  g.audio?.playAt?.('cloth',post.cachePos,{volume:.75});
  g.ui?.toast?.('Resistance cache · Dressed wounds & topped up ammo','good');
  bus?.emit?.('city:fortRestock',{id:post.id,district:post.district});
  return true
 }

 bus?.on?.('reset',()=>{
  for(const post of posts){
   despawnRebels(post);
   post.restockUntil=0;
   if(post.decor)post.decor.visible=false;
   p?.addInteractable?.({
    id:'fort-resupply-'+post.id,kind:'fort-cache',pos:post.cachePos,radius:2.35,hold:1.1,once:false,
    text:'Resistance supply cache · Heal & resupply',
    enabled(){
     if(!active()||!captured(post.id)||p.mode!=='walk'||!p.grounded||p.handsBusy)return false;
     const left=Math.ceil(post.restockUntil-(g.time??0));
     this.deny=left>0?`Cache restocking (${left} s)`:null;
     return true
    },
    onUse(){if(active()&&captured(post.id))restock(post)}
   })
  }
 });

 bus?.on?.('city:fortCaptured',({id})=>{
  const post=posts.find(q=>q.id===id);
  if(!post)return;
  if(post.decor)post.decor.visible=true;
  g.ui?.toast?.('Resistance forward post established · Friendly cover & cache active','good')
 });

 function findThreat(post){
  if(!ai?.enemies?.length)return null;
  let best=null,bestD2=FIRE_RANGE*FIRE_RANGE;
  for(const e of ai.enemies){
   if(!e.alive||e.yielded||e.held||e.asleep)continue;
   if(e.state!=='combat'&&e.state!=='alarm'&&e.state!=='search')continue;
   const d2=(e.pos.x-post.h.x)**2+(e.pos.z-post.h.z)**2;
   if(d2>=bestD2)continue;
   bestD2=d2;best=e
  }
  return best
 }

 function update(dt){
  if(!(dt>0))return;
  const px=p?.pos?.x??0,pz=p?.pos?.z??0;
  for(const post of posts){
   const owned=active()&&captured(post.id);
   if(post.decor)post.decor.visible=owned;
   if(!owned){despawnRebels(post);continue}
   const d2=(post.h.x-px)**2+(post.h.z-pz)**2;
   if(d2<STREAM_IN*STREAM_IN)spawnRebels(post);
   else if(d2>STREAM_OUT*STREAM_OUT){despawnRebels(post);continue}
   if(!post.rebels.length)continue;

   const foe=findThreat(post);
   for(const r of post.rebels){
    r.cd=Math.max(0,r.cd-dt);
    if(foe){
     const yaw=yawTo(r.pos,foe.pos);
     r.actor.root.rotation.y=yaw;
     r.actor.play?.('aim');
     tmp.set(foe.pos.x,foe.pos.y+1.25,foe.pos.z);
     r.actor.aimAt?.(tmp);
     if(r.cd<=0){
      muzzle.set(r.pos.x,r.pos.y+1.42,r.pos.z);
      if(!g.physics?.lineOfSight||g.physics.lineOfSight(muzzle,tmp)){
       r.cd=.75+Math.random()*.55;
       r.actor.play?.('fire');
       const fx=g.weapons?.fx;
       fx?.tracer?.(muzzle,tmp,{speed:210,len:4.5,width:.016,color:[7,6,2]});
       fx?.worldFlash?.(muzzle,tmp.clone().sub(muzzle).normalize(),.85);
       g.audio?.playAt?.('shot_ak',muzzle,{volume:.68});
       // Route damage through ai.rebelHit for street-post foes or direct ai.damage for pursuing patrol enemies.
       if(!ai.rebelHit?.(foe,14,muzzle)){
        ai.damage?.(foe,{amount:14,by:'resistance',part:'body',weapon:'ak',dir:tmp.clone().sub(muzzle).normalize(),point:tmp.clone()})
       }
      }else r.cd=.45
     }
    }else{
     r.actor.root.rotation.y=r.baseYaw;
     r.actor.aimAt?.(null);
     r.actor.play?.('idle')
    }
   }
  }
 }

 return {
  posts,
  restockAt:id=>restock(posts.find(q=>q.id===id)),
  update
 }
}

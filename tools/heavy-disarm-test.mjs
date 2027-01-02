// Verifies heavy armor combat (chest plate + Altyn helmet absorption, zero frontal stunlock,
// physical armor detachment + floor bounce physics) and post-disarm pistol/knife melee AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {create as createActors} from '../src/actors/index.js';
import {bindScans} from '../src/actors/cloth.js';
import {damage,PLATE,HELMET} from '../src/ai/targets.js';
import {meleeTick} from '../src/ai/combat.js';
import {fireControl} from '../src/ai/fire.js';
import {create as createAI} from '../src/ai/index.js';

function flatPhysics(){
 const up=new T.Vector3(0,1,0);
 return {
  raycast:(o,d,max)=>d.y<0&&o.y>=0&&-o.y/d.y<=max?{point:o.clone().addScaledVector(d,-o.y/d.y),normal:up.clone(),distance:-o.y/d.y}:null,
  lineOfSight:()=>true
 }
}

test('heavy chest plate and Altyn helmet absorb frontal bursts without stunlock and physically detach onto the floor when broken',async t=>{
 globalThis.location={search:''};
 const stub2d=new Proxy({},{get:(_,k)=>k.includes('Gradient')?()=>({addColorStop(){}}):()=>{}});
 globalThis.document={createElement:()=>({getContext:()=>stub2d})};
 t.mock.method(globalThis,'fetch',async path=>new Response(await fs.promises.readFile(path)));
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async path=>{const tx=new T.Texture();tx.name=path;return tx});
 bindScans(null,8);

 const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1,.01,200);
 camera.position.set(0,1.6,4);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
 const sounds=[],toasts=[],events=[];
 const physics=flatPhysics();
 const ctx={
  scene,camera,mission:{map:'winter'},physics,
  audio:{playAt:(name,pos)=>sounds.push({name,y:pos.y})},
  ui:{toast:(msg)=>toasts.push(msg)},
  bus:{emit:(ev,data)=>events.push({ev,data}),on(){}},
  stats:{}
 };
 const actors=await createActors(ctx);
 const actor=actors.spawn('heavy');
 actor.root.position.set(0,0,0);
 actor.root.rotation.y=0;
 actor.pose();

 assert.equal(actor.armorPieces.chest.intact,true);
 assert.equal(actor.armorPieces.helmet.intact,true);

 const e={
  id:'hv-1',type:'heavy',actor,pos:actor.root.position,yaw:0,
  health:300,maxHealth:300,armor:PLATE,helmet:HELMET,alive:true,
  state:'combat',sees:1,stagger:0,ramp:1,charge:0,hitT:-9,
  mem:{pos:new T.Vector3(0,0,-5),t:0,known:true}
 };
 const A={ctx,t:5,enemies:[e],bodies:[],alive:1,P:{pos:new T.Vector3(0,0,-5)},paths:{snap(){}},engage(){},report(){},bark(){},checkCleared(){}};
 const dir=new T.Vector3(0,0,1); // incoming frontal shot (+Z against yaw=0 heavy facing -Z)

 // 1. Frontal AK chest hit absorbs 75% into plate with ZERO stunlock and ZERO ramp reset.
 damage(A,e,{amount:34,part:'body',weapon:{id:'ak'},dir,point:new T.Vector3(0,1.3,-.2),by:'player'});
 assert.ok(e.armor<PLATE&&e.armor>0,'plate partially damaged');
 assert.equal(e.stagger,0,'intact chest plate prevents frontal stunlock');
 assert.equal(e.ramp,1,'intact chest plate does not reset firing ramp');
 assert.equal(actor.armorPieces.chest.intact,true,'chest plate still attached');

 // 2. Continue firing AK at front chest until plate shatters (~5 total hits): chest plate physically detaches!
 for(let i=0;i<4;i++)damage(A,e,{amount:34,part:'body',weapon:{id:'ak'},dir,point:new T.Vector3(0,1.3,-.2),by:'player'});
 assert.equal(e.armor,0,'chest plate broken');
 assert.equal(e.stagger,.55,'breaking plate briefly staggers heavy');
 assert.equal(actor.armorPieces.chest.intact,false,'chest plate detached from heavy');
 assert.equal(actors.armorDrops.active.length,1,'detached chest plate entered falling physics pool');
 assert.ok(toasts.includes('Chest plate shattered'));

 // 3. Frontal AK headshot absorbs 80% into Altyn helmet (no 3x insta-kill!), zero stunlock on first hit.
 const hpBeforeHead=e.health;
 e.stagger=0;
 damage(A,e,{amount:34,part:'head',weapon:{id:'ak'},dir,point:new T.Vector3(0,1.7,-.1),by:'player'});
 assert.ok(e.helmet>0&&e.helmet<HELMET,'helmet partially damaged');
 assert.ok(hpBeforeHead-e.health<20,'first AK headshot absorbed mostly by Altyn helmet');
 assert.equal(e.stagger,0,'intact helmet does not stunlock');
 assert.equal(actor.armorPieces.helmet.intact,true,'helmet still attached');

 // 4. Second AK headshot shatters helmet -> Altyn helmet pops off into falling physics!
 damage(A,e,{amount:34,part:'head',weapon:{id:'ak'},dir,point:new T.Vector3(0,1.7,-.1),by:'player'});
 assert.equal(e.helmet,0,'helmet knocked off');
 assert.equal(actor.armorPieces.helmet.intact,false,'helmet detached from heavy');
 assert.equal(actors.armorDrops.active.length,2,'both chest plate and helmet falling in world');
 assert.ok(toasts.includes('Helmet knocked off'));

 // 5. Step simulation 3 seconds -> both armor pieces bounce and settle cleanly on the y=0 floor with metallic audio!
 for(let i=0;i<180;i++)actors.update(1/60);
 for(const drop of actors.armorDrops.active){
  assert.equal(drop.rest,true,'armor piece settled on floor');
  assert.ok(drop.mesh.position.y>=drop.radius-.02&&drop.mesh.position.y<drop.radius+.15,'resting flush on floor y='+drop.mesh.position.y);
 }
 assert.ok(sounds.some(s=>s.name==='impact_metal'),'metallic clatter audio fired on floor bounce');

 // 6. Third headshot on bare exposed head deals full 2x (68 dmg).
 const hpBare=e.health;
 damage(A,e,{amount:34,part:'head',weapon:{id:'ak'},dir,point:new T.Vector3(0,1.7,-.1),by:'player'});
 assert.equal(hpBare-e.health,68,'exposed bare head takes full 2x headshot damage');
});

test('winning the F struggle disarms the soldier and switches randomly to pistol or melee knife combat',async t=>{
 globalThis.location={search:''};
 const stub2d=new Proxy({},{get:(_,k)=>k.includes('Gradient')?()=>({addColorStop(){}}):()=>{}});
 globalThis.document={createElement:()=>({getContext:()=>stub2d})};
 t.mock.method(globalThis,'fetch',async path=>new Response(await fs.promises.readFile(path)));
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async path=>{const tx=new T.Texture();tx.name=path;return tx});
 bindScans(null,8);

 const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1,.01,200);
 camera.position.set(0,1.6,4);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
 const physics=flatPhysics();
 const fired=[],damaged=[],sidearmEvs=[],disarmEvs=[];
 const listeners=new Map();
 const bus={
  on:(k,fn)=>{if(!listeners.has(k))listeners.set(k,[]);listeners.get(k).push(fn)},
  emit:(k,d)=>{if(k==='enemy:sidearm')sidearmEvs.push(d);if(k==='enemy:disarmed')disarmEvs.push(d);for(const fn of listeners.get(k)||[])fn(d)}
 };
 const player={
  pos:new T.Vector3(0,0,-1.4),vel:new T.Vector3(),alive:true,mode:'walk',visibility:1,
  eye:()=>new T.Vector3(0,1.6,-1.4),
  damage:(amt,info)=>damaged.push({amt,info}),
  addInteractable:()=>()=>{}
 };
 const ctx={
  THREE:T,scene,camera,mission:{map:'winter'},physics,bus,state:'playing',time:5,
  difficulty:{enemyHealth:1,enemyDamage:1,enemyAccuracy:1,tokens:3,reaction:0,ramp:.1,reinforcements:0},
  world:{markers:{enemySpawns:[]},navAreas:[]},
  nav:{nodes:[],path:()=>null,walkable:()=>true,nearest:p=>p},
  player,
  weapons:{enemyFire:(m,d,o)=>fired.push(o),current:{id:'ak'}},
  audio:{playAt(){}},ui:{toast(){}},stats:{}
 };
 ctx.actors=await createActors(ctx);
 const ai=createAI(ctx);
 ai.init();

 // Helper to create a live combat rifleman and win the disarm struggle with a deterministic Math.random value.
 function spawnAndDisarm(randVal){
  const e=ai.enemies.length;
  const actor=ctx.actors.spawn('rifleman');
  actor.root.position.set(0,0,0);actor.pose();
  const soldier={
   id:'r-'+e,n:e,type:'rifleman',actor,pos:actor.root.position,yaw:0,
   health:100,maxHealth:100,armor:0,helmet:0,sidearm:null,primaryLost:false,
   meleePhase:'',meleeT:0,meleeCd:0,meleeHit:false,alive:true,state:'combat',
   sees:1,stagger:0,ramp:1,token:2,tokenCd:0,burst:0,burstCd:0,bursts:0,shotT:0,
   mag:30,reload:0,react:0,suppress:false,suppressN:2,busyT:0,canShoot:true,
   eye:new T.Vector3(0,1.6,0),mem:{pos:player.pos.clone(),vel:new T.Vector3(),t:5,known:true},
   goal:new T.Vector3(),path:null,waiting:false,pt2:0
  };
  ai.enemies.push(soldier);
  const origRand=Math.random;
  Math.random=()=>randVal;
  try{ai.grapple(soldier);ai.release(soldier,'win')}finally{Math.random=origRand}
  return soldier
 }

 // 1. Pistol branch (rand < 0.5): rifle dropped, pistol attached, fires pistol shots (not rifle!).
 const pGuy=spawnAndDisarm(0.2);
 assert.equal(pGuy.primaryLost,true,'primary rifle lost');
 assert.equal(pGuy.sidearm,'pistol','drew backup pistol');
 assert.equal(pGuy.actor.sidearm?.kind,'pistol','pistol mesh attached to actor');
 assert.equal(pGuy.actor.rig.hold,'pistol','rig switched to pistol hold');
 assert.equal(pGuy.mag,12,'pistol mag size');
 assert.equal(disarmEvs.length,1,'primary rifle dropped into world');
 // Clear stagger and let fireControl shoot.
 pGuy.stagger=0;
 const mockA={ctx,t:10,enemies:[pGuy],D:ctx.difficulty,P:{pos:player.pos,chest:new T.Vector3(0,1.1,-1.4),eye:player.eye(),speed:0,crouched:false,grapple:false,active:true},paths:{cancel(){}},stats:{shots:0,hits:0},lastFight:0,los:()=>true};
 fireControl(mockA,pGuy,.05,true);
 fireControl(mockA,pGuy,.05,true);
 assert.ok(fired.length>=1&&fired[0].type==='pistol','disarmed pistol soldier fires pistol rounds');

 // 2. Knife branch (rand >= 0.5): rifle dropped, knife attached, NEVER shoots, rushes and slashes player!
 fired.length=0;damaged.length=0;
 const kGuy=spawnAndDisarm(0.8);
 assert.equal(kGuy.primaryLost,true);
 assert.equal(kGuy.sidearm,'knife','drew combat knife');
 assert.equal(kGuy.actor.sidearm?.kind,'knife','knife mesh attached to right hand');
 assert.equal(kGuy.role,'melee','assigned melee role');
 assert.equal(kGuy.canShoot,false);
 kGuy.stagger=0;kGuy.meleeCd=0;
 fireControl(mockA,kGuy,.1,true);
 assert.equal(fired.length,0,'knife soldier never fires bullets');

 // Step meleeTick at close range (1.4 m): initiates wind-up -> lands knife slash at t=0.38s!
 meleeTick(mockA,kGuy,.05);
 assert.equal(kGuy.meleePhase,'swing','entered knife slash wind-up');
 for(let i=0;i<10;i++)meleeTick(mockA,kGuy,.05);
 assert.equal(damaged.length,1,'knife slash damaged player in range');
 assert.equal(damaged[0].info.type,'knife');

 // Dodge out of range (4 m) -> slash misses cleanly!
 damaged.length=0;
 kGuy.meleePhase='';kGuy.meleeCd=0;
 player.pos.set(0,0,-4.0);
 meleeTick(mockA,kGuy,.05);
 assert.notEqual(kGuy.meleePhase,'swing','does not swing from 4 m away');

 // Killing a knife soldier drops the knife into armorDrops!
 const dropsBefore=ctx.actors.armorDrops.active.length;
 kGuy.actor.die();
 assert.equal(ctx.actors.armorDrops.active.length,dropsBefore+1,'knife dropped on death');
 assert.equal(sidearmEvs.length,2,'emitted enemy:sidearm for both outcomes');
});

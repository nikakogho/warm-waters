// node tools/gpu.mjs tools/test-drive-tank.mjs
// Stage an empty yard and a shut-down tank with the flag still hostile.
// From the rear keypad onward use only the normal player controls.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'tank-driver',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('tankHUD',async()=>{
  const jpg=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(94).toString('base64')
  });
  writeFileSync('shots/milestones/tank-drive-hud.jpg',Buffer.from(jpg,'base64'))
 });
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{city:c,input:i,player:P}=g,t=c.tank,draw=g.render;
  const f=g.world.uptown.forts.find(q=>q.id==='barracks');
  const wait=seconds=>g.step(seconds,1/60);
  const hold=(key,dt)=>{i.set(key,true);wait(dt);i.set(key,false)};
  const pictures={},uses=[],shots=[],blasts=[];
  const frame=name=>{
   for(let k=0;k<5;k++)draw(1/30);
   pictures[name]=g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]
  };
  const state=()=>({mode:P.mode,seated:t.seated,active:t.active,...structuredClone(t.snapshot()),
   health:P.health,at:t.root.position.toArray(),distance:P.pos.distanceTo(t.root.position),
   player:P.pos.toArray(),prompt:P.promptText,id:P._.interact.current?.id});
  const evidence={uses,shots,blasts,pictures,errors:g.errors};
  const record=key=>evidence[key]=state();
  g.bus.on('interact',q=>uses.push(q.id));
  g.bus.on('tank:fire',q=>shots.push({by:q.by,at:q.pos?.toArray(),target:q.target?.toArray()}));
  g.bus.on('explosion',q=>{if(q.by==='player')blasts.push(q.pos.toArray())});
  wait(.4);g.render=()=>{};
  try{
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.6);
   // Stage the post-raid flag and approach it on foot before starting a separate hostile-yard trial.
   c.forts.restore({barracks:{captured:true,armorCodes:true}});
   t.restore({disabled:true,hp:300,x:9,ride:{pos:f.at(9,10.45).toArray(),yaw:f.yaw+Math.PI/2,shells:3,reload:0}});
   const flag=f.flag,near=f.at(0,-.55,.05);
   P.teleport(near,Math.atan2(near.x-flag.x,near.z-flag.z));
   P.pitch=0;wait(.7);
   evidence.check={flag:flag.toArray(),alert:g.ai.alert,wanted:c.occupation.wanted,captured:c.forts.has('barracks'),ground:P.grounded,handsBusy:P.handsBusy,at:near.toArray(),yaw:P.yaw,pitch:P.pitch};
   const before=c.progression.cash;
   record('supply');
   hold('interact',2);wait(.3);
   evidence.cost=before-c.progression.cash;
   record('rearmed');
   c.forts.restore({barracks:{armorCodes:true,guards:f.guards.map(()=>({hp:0}))}});
   t.restore({disabled:true,hp:300,x:9});
   const start=f.at(4.1,10.45,.08),rear=f.at(5.4,10.45,.74);
   P.teleport(start,Math.atan2(start.x-rear.x,start.z-rear.z));wait(.25);
   const aim=rear.clone().sub(P.eye()).normalize();
   P.yaw=Math.atan2(-aim.x,-aim.z);P.pitch=Math.asin(aim.y);wait(.25);
   evidence.flag=c.forts.has('barracks');record('ready');
   i.set('interact',true);wait(.72);record('short');wait(.65);i.set('interact',false);wait(.48);
   record('aboard');
   if(!t.seated){frame('tank-entry-failed');return evidence}
   i.set('forward',true);hold('right',.45);wait(1.25);i.set('forward',false);
   record('moving');frame('tank-drive');
   await new Promise(done=>setTimeout(done,240));await window.tankHUD();
   hold('jump',1.2);wait(.55);
   record('stopped');
   const yaw=P.yaw;
   i.look(70,4);wait(.12);i.set('aim',true);wait(.8);
   evidence.sight={turn:P.yaw-yaw,zoom:P.cam?.zoom};
   hold('fire',.12);wait(.18);hold('fire',.12); // still reloading
   i.set('aim',false);wait(1.6);
   record('fired');
   i.tap('interact');wait(.7);
   record('exit');
   if(!t.seated){
    t.restore(JSON.parse(JSON.stringify(t.snapshot())));wait(.4);
    record('restored');
   }
   return evidence
  }finally{i.clear();g.render=draw}
 });
 const {pictures,...r}=result;
 for(const [name,jpeg] of Object.entries(pictures))writeFileSync('shots/milestones/'+name+'.jpg',Buffer.from(jpeg,'base64'));
 console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.equal(r.flag,false);assert.equal(r.ready.active,false);
 assert.equal(r.ready.id,'tank-board');assert.equal(r.short.seated,false);
 assert.deepEqual(r.uses,['tank-rearm','tank-board']);assert.equal(r.aboard.seated,true);
 const shift=(a,b)=>Math.hypot(...a.at.map((v,j)=>v-b.at[j]));
 assert.ok(shift(r.moving,r.aboard)>2);
 assert.ok(Math.abs(Math.sin(r.moving.ride.yaw-r.aboard.ride.yaw))>.08);
 assert.ok(Math.abs(r.sight.turn)>.02&&r.sight.zoom>1.2);
 assert.ok(shift(r.fired,r.stopped)<.1);
 assert.equal(r.fired.seated,true);
 assert.deepEqual(r.shots.map(q=>q.by),['player']);
 assert.ok(r.blasts.some(pos=>Math.hypot(...pos.map((v,j)=>v-r.shots[0].target[j]))<1));
 assert.equal(r.fired.ride.shells,r.aboard.ride.shells-1);
 assert.equal(r.exit.seated,false);assert.equal(r.exit.mode,'walk');
 assert.ok(r.exit.health>0&&r.exit.distance>1.8);
 assert.ok(shift(r.restored,r.exit)<.25);
 assert.equal(r.restored.ride.shells,r.fired.ride.shells);
 assert.equal(r.cost,120);assert.equal(r.rearmed.ride.shells,6);
 assert.equal(r.restored.active,false);assert.equal(r.restored.seated,false)
}finally{await close()}

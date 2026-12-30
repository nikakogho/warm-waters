// Isolate trigger behaviour in the live Lamp Nine scene. The player is placed at
// a clear sightline, enemy thinking is suspended for the first encounter, and a rifleman is ordered to
// yield on the frame after the first real shot. No calls to damage or fire APIs.
import {open} from './lib/open.mjs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const {app,p,close}=await open({page:'?legacy=1&mission=vera&auto=1&hold=1',tag:'critic',args:['--ww-hidden','--mute-audio']});
const baseline=process.argv.includes('--observe');
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const intro=await p.evaluate(async()=>{
  const g=window.__game,{player:P,story:S,ai:A,weapons:W,input:I,THREE:T}=g;
  const {look,wait}= (await import('/src/player/tests/ghost.js')).controls(g,1/60);
  const tick=()=>g.step(1/120,1/60),draw=g.render;
  tick();tick();g.render=()=>{};const think=A.update;A.update=()=>{};
  const shots=[],events=[];
  g.bus.on('shot',e=>{if(e.by==='player')shots.push(g.time)});
  for(const k of ['mission:failed','enemy:surrender','enemy:killed','enemy:hit','enemy:tied'])g.bus.on(k,e=>events.push([k,e.enemy?.id,e.reason]));
  function start(gun='crossbow'){
   I.clear();g.startMission('rebel',{mission:'vera',skipIntro:true});
   wait(.5);W.select(gun);wait(.8);if(W.current.id!==gun)throw Error('Missing '+gun);shots.length=0;events.length=0
  }
  function face(v){
   const a=P.eye();
   look(v.x,v.z,Math.atan2(v.y+1.1-a.y,Math.hypot(v.x-a.x,v.z-a.z)));tick()
  }
  function setup(c,min,max){
   const pos=c.pos;
   for(let d=max;d>=min;d-=.5)for(let k=0;k<32;k++){
    const a=k*Math.PI/16;
    const node=g.nav.nearest(pos.clone().add(new T.Vector3(d*Math.sin(a),0,d*Math.cos(a))),1);
    if(!node)continue;const loc=new T.Vector3(node.x,node.y,node.z);
    if(Math.abs(loc.y-pos.y)>.45||loc.distanceTo(pos)<min)continue;
    const o=loc.clone();o.y+=1.6;
    const target=pos.clone().setY(pos.y+1.1);
    if(!g.physics.lineOfSight(o,target))continue;
    if(c.alive&&!g.nav.walkable(loc,pos))continue;
    P.teleport(loc.clone().setY(loc.y+.04));wait(.24);face(pos);wait(.22);
    const eye=P.eye(),dir=g.camera.getWorldDirection(new T.Vector3());
    const civ=S.raycastCivilian(eye,dir,20),hostile=A.raycast(eye,dir,20);
    if(civ?.civilian!==c&&hostile?.enemy!==c)continue;
    if(civ?.civilian===c&&hostile?.distance<civ.distance)continue;
    if(hostile?.enemy===c&&civ?.distance<hostile.distance)continue;
    return {at:P.pos.toArray(),d:+P.pos.distanceTo(pos).toFixed(2),target:c.id,weapon:W.current.id}
   }
   throw Error('No visible sightline for '+c.id+' at '+pos.toArray())
  }
  start();
  const vet=S.script.people.vet,v=setup(vet,5.2,8);
  draw.call(g,1/60);draw.call(g,1/60);
  window.critic={tick,start,setup,shots,events,draw,wait,think,face};
  return {...v,story:S.script.state.vet,mode:P.mode,god:!!P.godMode,label:document.getElementById("hold-fire")?.textContent}
 });
 console.log('Before contact',intro);
 await p.waitForTimeout(250);
 const image=await app.evaluate(async({BrowserWindow})=>{
  const wc=BrowserWindow.getAllWindows()[0].webContents;
  const img=await wc.capturePage(undefined,{stayHidden:true,stayAwake:true});
  return img.toJPEG(87).toString('base64')
 });
 if(image)writeFileSync(join(tmpdir(),'ww-critic-vera.jpg'),Buffer.from(image,'base64'));
 const result=await p.evaluate(()=>{
  const g=window.__game,{story:S,ai:A,input:I}=g;
  const {tick,start,setup,shots,events,draw,wait,think,face}=window.critic;
  function burst(afterShot){
   I.set('fire',true);
   for(let i=0;i<14&&g.state==='playing';i++){
    tick();
    if(shots.length&&afterShot){afterShot();afterShot=null}
   }
   I.clear();wait(.22);
   return {state:g.state,reason:S.failReason,shots:shots.length,events:events.slice(),shotSurrendered:!!g.stats.shotSurrendered,refuse:A.debug.yields.refuse}
  }
  const friend=burst();
  start('smg');
  const man=A.enemies.find(q=>q.id==='bar');
  const at=setup(man,3,4);
  A.update=think;
  const surrender=burst(()=>{if(man.alive)A.debug.yields.yield(man)});
  const P=g.player;
  const tie={};
  if(man.yielded&&g.state==='playing'){
   I.set('forward',true);
   for(let n=0;n<100&&P.pos.distanceTo(man.pos)>1.8;n++)face(man.pos);
   I.clear();face(man.pos);wait(.24);
   tie.range=P.pos.distanceTo(man.pos);tie.prompt=P.promptText;tie.kind=P._.interact.current?.kind;
   I.set('interact',true);wait(1.8);I.clear();wait(.2);
   tie.tied=man.tied;tie.last=P.lastInteract?.kind;tie.promptAfter=P.promptText
  }
  g.render=draw;
  return {friend,at,surrender,tie,yielded:man.yielded,hp:man.health,errors:g.errors}
 });
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);
 assert.ok(result.surrender.events.some(([e])=>e==='enemy:surrender'),'surrender was not staged');
 if(!baseline){
  assert.match(intro.label,/Vetrov/i);
  assert.equal(result.friend.shots,0);
  assert.equal(result.surrender.shots,1);
  assert.equal(result.tie.tied,true,'Unable to bind at close range');
  assert.equal(result.friend.state,'playing','Reflex burst ended the chapter');
  assert.equal(result.surrender.shotSurrendered,false,'Mid-burst hands-up counted as execution');
  assert.ok(result.yielded&&result.hp>0,'Hands-up man was killed by original burst')
 }
}finally{await close()}

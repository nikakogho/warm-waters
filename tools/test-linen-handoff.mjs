// A real free-roam errand. The only staging is completing The Stairs,
// setting dry weather and positioning the spectator beside the counter.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {open} from './lib/open.mjs';
// Optional suffix keeps labelled before/after captures side by side.
const label=process.argv[2]||'';
assert.match(label,/^[a-zA-Z0-9_-]*$/);
const target='shots/benchmark/handoff'+(label?'-'+label:'');
fs.mkdirSync(target,{recursive:true});
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'linen',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:360000});
 await p.exposeFunction('saveFrame',async id=>{
  const frame=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1440}).toJPEG(94).toString('base64'));
  fs.writeFileSync(target+'/'+id+'.jpg',Buffer.from(frame,'base64'));
 });
 const r=await p.evaluate(async()=>{
  const g=__game,{city:c,player:P,input:I,weapons:W}=g,V=g.THREE.Vector3;
  const {look}=(await import('/src/player/tests/ghost.js')).controls(g);
  const {B,LINEN_GRIP}=await import('/src/actors/bones.js');
  const w=c.life.walkers.find(q=>q.shop?.trade==='towels');
  const draw=g.render,step=(d=1/60)=>g.step(d,Math.min(d,1/30));
  const log=[],frames=[];
  let shots=0,bag;
  const off=g.bus.on('shot',e=>{if(e.by==='player')shots++});
  // Independent geometry check. Skin the imported hand with the actor
  // palette and measure the actual tubular handle's centre to its surface.
  function skinDistance(a,point){
   const mesh=a.mesh.geometry,{position,skinIndex,skinWeight}=mesh.attributes;
   const t=new g.THREE.Triangle(),m=new g.THREE.Matrix4(),q=new V(),hand=[];
   const local=a.root.worldToLocal(point.clone()).divideScalar(a.scale);
   for(let i=0;i<position.count;i++){
    const b=skinIndex.getX(i);
    if(b<B.handL||b>B.thL)continue;
    const v=hand[i]=new V();
    for(let j=4*i;j<4*i+4;j++)if(skinWeight.array[j]){
     m.fromArray(a.rig.out,16*skinIndex.array[j]);
     v.addScaledVector(q.fromBufferAttribute(position,i).applyMatrix4(m),skinWeight.array[j]/255)
    }
   }
   let gap=Infinity;const ix=mesh.index.array;
   for(let j=0;j<ix.length;j+=3){
    const x=hand[ix[j]],y=hand[ix[j+1]],z=hand[ix[j+2]];
    if(x&&y&&z)gap=Math.min(gap,t.set(x,y,z).closestPointToPoint(local,q).distanceTo(local))
   }
   return gap*a.scale
  }
  function read(id){
   const a=w.actors[0],k=B.handL*3;
   const wrist=new V().fromArray(a.rig.X,k);
   const rotation=new g.THREE.Quaternion().fromArray(a.rig.Q,B.handL*4);
   const hand=new V().fromArray(LINEN_GRIP).applyQuaternion(rotation).add(wrist);
   a.root.localToWorld(hand.multiplyScalar(a.scale));
   a.root.localToWorld(wrist.multiplyScalar(a.scale));
   const loc=bag.getWorldPosition(new V());
   const q={id,t:g.time,wait:w.wait,at:a.root.position.toArray(),wrist:wrist.toArray(),grip:hand.toArray(),strap:loc.toArray(),skin:id==='motion'?undefined:skinDistance(a,loc),distance:hand.distanceTo(loc),
    fear:w.fear,held:bag.parent===a.root,visible:bag.visible,shopping:a.rig.shopping===true,instances:g.scene.getObjectsByProperty('name','Laundry tote').length};
   log.push(q);return q
  }
  async function capture(id){
   for(let i=0;i<5;i++)draw.call(g,1/60);
   await new Promise(resolve=>setTimeout(resolve,90));
   await window.saveFrame(id)
  }
  async function shot(id){
   await capture(id);
   const q=read(id);frames.push(q);return q
  }
  try{
   for(let i=0;i<6;i++)step();
   g.render=()=>{};g.settings.guide=false;
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   // Route 1101 works two shifts on occupied streets. At 14:00 it
   // legitimately stays home, so observe the dry afternoon shift.
   step(3);g.story.hush();c.weather.restore({time:16.5});
   W.select('pistol');step(1);if(!W.holstered)I.tap('holster');step(.5);
   // Before the shopper reaches the hatch, an unobstructed wall view.
   P.teleport(new V(18.3,g.world.groundAt(18.3,-52)+.07,-52));step(.25);
   look(20,-47,-.03);step(.2);await capture('wall');
   // Stay off the approach and look across the left shoulder.
   P.teleport(new V(20.35,g.world.groundAt(20.35,-50.5)+.07,-50.5));step(.25);
   look(18.24,-47.25,-.12);step(.2);
   const stamp=g.time;
   while(g.time-stamp<65&&!w.browsing)step(.1);
   bag=g.scene.getObjectByName('Laundry tote');
   if(!bag||!w.browsing)throw Error('No pickup '+JSON.stringify({wait:w.wait,phase:w.phase,hour:c.weather.hour,awake:w.awake,actors:w.actors.length,rain:c.weather.rainfall,at:P.pos.toArray(),roaming:g.story.roaming,hasBag:!!bag}));
   const events=[['ready',3.55],['reach',2.99],['touch',2.33],['lift',1.75],['draw',1.20],['settled',.58]];
   for(const [id,t] of events){
    while(w.browsing&&w.wait>t){step();read('motion')}
    await shot(id);
   }
   step(.84);
   const aim=()=>{const a=w.actors[0].root.position;look(a.x,a.z,-.16);step(.1)};
   aim();await shot('leave');
   // Remain holstered until the carrier is clear of the sight-only
   // reaction radius. The suppressed pistol can be heard up to 9 m.
   for(let i=0;i<80&&w.actors[0].root.position.distanceTo(P.pos)<5;i++)step(.1);
   if(W.holstered){I.tap('holster');step(.65)}
   const before=read('before');P.pitch=1.3;I.set('fire',true);I.tap('fire');step(.1);I.clear();
   const after=read('after');step(.6);aim();await shot('flee');
   return {log,frames,shots,before,after,errors:g.errors};
  }finally{off?.();I.clear();g.render=draw}
 });
 fs.writeFileSync(target+'/proof.json',JSON.stringify(r,null,2));
 const [ready,,touch,lift,,rest,leave,escape]=r.frames;
 const at=r.log.findIndex(q=>q.held);
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 console.log('Pickup',r.frames.map(q=>[q.id,+q.wait.toFixed(2),+q.distance.toFixed(4),q.held,q.skin]),'fired',r.shots);
 assert.deepEqual(r.errors,[]);
 assert.ok(r.log.every(q=>q.instances===1&&q.visible),'bag missing or doubled');
 assert.ok(!ready.held&&!touch.held&&touch.distance<.035,'wrist missed the handle');
 assert.ok(touch.skin<.008&&lift.skin<.008&&rest.skin<.008,'strap outside skinned hand');
 assert.ok(at>0&&dist(r.log[at].strap,r.log[at-1].strap)<.035,'bag jumped on grip');
 assert.ok(lift.held&&lift.strap[1]>ready.strap[1]+.04,'bag did not lift off the stone shelf');
 assert.ok(rest.held&&leave.held&&escape.held,'lost hold of the bag');
 assert.ok(r.shots===1&&!r.before.fear&&r.after.fear>0&&dist(escape.at,r.after.at)>1,'gunfire reaction');
}finally{await close()}

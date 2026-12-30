// Real paired route and alarm response. Stage one street post and a
// liberated-territory receipt for contrast. Do not change actor poses.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const dir='shots/benchmark/street-paper';
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'paper',args:['--ww-hidden','--mute-audio']});
try{
 await p.exposeFunction('saveFrame',async id=>{
  const frame=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(94).toString('base64'));
  writeFileSync(dir+'/'+id+'.jpg',Buffer.from(frame,'base64'))
 });
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const q=await p.evaluate(async shoulder=>{
  const g=window.__game,{player:p,city:c,world:w,ai}=g;
  const walk=c.life.walkers.find(a=>a.seed===1040&&a.pair);
  const draw=g.render,step=(s=1/30)=>g.step(s,1/30);

  const frames=[];
  try{
   for(let j=0;j<8;j++)step();
   step(.5);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   if(!g.weapons.holstered)g.input.tap('holster');step(.75);
   if(!g.weapons.holstered)throw Error('Failed to holster after warmup');
   g.render=()=>{};
   c.weather.restore({time:16.5});step(.6);g.story.hush();
   const dist=()=>Math.min(walk.phase,2*walk.span-walk.phase);
   function point(d,side=0){
    const x=walk.x+walk.dx*d+walk.dz*side,z=walk.z+walk.dz*d-walk.dx*side;
    return new g.THREE.Vector3(x,w.groundAt(x,z)+.05,z)
   }
   function aim(d){
    p.teleport(point(d-2.65,.75));const a=point(d).sub(p.eye());a.y+=1.3;
    p.yaw=Math.atan2(-a.x,-a.z);p.pitch=Math.atan2(a.y,Math.hypot(a.x,a.z))
   }
   const paper=()=>walk.actors[1]?.root.getObjectByName('Tailor · The Voice');
   const awaitPose=(pose,sec)=>{
    for(let j=0;j<sec*30;j++){step();if(walk.pose===pose)return}
    throw Error('Missing '+pose+' '+JSON.stringify([walk.pose,walk.district,dist(),walk.wait,walk.fear,walk.chatIn,c.life.traffic.filter(a=>a.mesh.position.distanceTo(p.pos)<30).map(a=>[a.id,a.i,a.army,a.away]),walk.actors.length,walk.watch,g.weapons.holstered,ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(p.pos)<48).map(e=>[e.id,e.state,e.pos.distanceTo(p.pos),e.pos.y-p.pos.y]),c.weather.rainfall,ai.alert,p.pos]))
   };
   async function shot(name){
    const a=paper();
    frames.push({name,pose:walk.pose,visible:!!a?.visible,width:a?.scale.x,stationary:walk.actors.every(a=>!a.rig.vf),at:walk.actors.map(a=>a.root.position.toArray())});
    for(let i=0;i<4;i++)draw.call(g,1/30);
    await new Promise(resolve=>setTimeout(resolve,180));await window.saveFrame(name)
   }
   const liberated=c.territories.liberated,occupied=!liberated(walk.district);
   c.territories.liberated=id=>id===walk.district||liberated(id);
   aim(dist()-1.6);
   awaitPose('read',35);aim(dist());step(1.15);
   for(let i=0;i<4;i++){draw.call(g,1/60);step()}
   await shot('reading');
   if(shoulder&&paper()?.visible){
    // Camera-only insert. Keep the same simulated reader, palm grip and time.
    const cam=g.camera,at=cam.position.clone(),rot=cam.quaternion.clone();
    const root=walk.actors[1].root;
    try{
     cam.position.copy(root.localToWorld(new g.THREE.Vector3(.34,1.81,.16)));
     cam.lookAt(paper().getWorldPosition(new g.THREE.Vector3()));
     for(let j=0;j<4;j++)draw.call(g,1/30);
     await new Promise(resolve=>setTimeout(resolve,180));await window.saveFrame('shoulder')
    }finally{cam.position.copy(at);cam.quaternion.copy(rot);cam.updateMatrixWorld()}
   }

   const post=ai.placePost({id:'paper-watch',type:'rifleman',pos:point(dist()+7),yaw:Math.atan2(-walk.dx,-walk.dz),patrol:[]});
   if(!post)throw Error('No legal sentry site');
   step(.4);await shot('liberated');
   c.territories.liberated=liberated;
   awaitPose('tuck',1);step(.19);await shot('concealing');
   step(.68);await shot('hidden');
   const withdrawn=ai.withdrawPost(post);
   p.teleport(point(dist(),2.7));
   let quiet=false;
   for(let j=0;j<600&&!quiet;j++){
    step(.1);
    if(walk.pose==='read'&&paper()?.visible&&paper().scale.x>.18)quiet=true
   }
   return {occupied,frames,withdrawn,quiet,errors:g.errors}
  }finally{g.render=draw}
 },process.argv.includes('--shoulder'));
 console.log(JSON.stringify(q));
 assert.ok(q.occupied);assert.deepEqual(q.errors,[]);
 assert.deepEqual(q.frames.map(a=>a.visible),[true,true,true,false]);
 assert.ok(q.frames[2].width<q.frames[0].width&&q.frames.every(a=>a.stationary));
 assert.deepEqual(q.frames[0].at,q.frames[3].at)
}finally{await close()}

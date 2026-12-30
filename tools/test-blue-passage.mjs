// node tools/gpu.mjs tools/test-blue-passage.mjs blueA [previous-label]
// Fresh campaign with default kit and weather. Positions and yaw from blind run 1 frames 71-73,
// approximate pitch. The walkthrough uses actual forward input after staging at the mouth.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import {packageDir} from './lib/package-location.mjs';
const [label='blueA',previous]=process.argv.slice(2);
for(const id of [label,previous].filter(Boolean))assert.match(id,/^[a-z0-9_-]+$/i);
const root='shots/benchmark/',dir=root+label;
const ref=previous&&JSON.parse(readFileSync(root+previous+'/stats.json'));
mkdirSync(root,{recursive:true});mkdirSync(dir);
const report={version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev',frames:[]};
const {app,p,close}=await open({page:'?mission=baths&city=1&survey=1&hold=1&auto=1',windowed:false,tag:'blue',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:480000});
 await p.exposeFunction('bluePhoto',async info=>{
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const image=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(95).toString('base64'));
  writeFileSync(dir+'/'+info.name+'.jpg',Buffer.from(image,'base64'));
  report.frames.push(info);
  console.log(info.name,info.player,info.phase,info.aim,info.calls,info.tris);
  writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1))
 });
 await p.evaluate(async()=>{
  const g=window.__game,{player:P,world:w,input:I,camera:C,weapons:W,THREE:{Vector3:V}}=g;
  const run=(n)=>{for(let i=0;i<n;i++)g.step(1/30,1/30)};
  const face=(x,z)=>Math.atan2(P.pos.x-x,P.pos.z-z);
  const stage=(x,z,yaw,pitch=-.22,y=w.groundAt(x,z))=>{
   P.teleport(new V(x,y+.08,z),yaw);P.pitch=pitch;run(10)
  };
  const snap=async name=>{
   if(g.errors.length||g.state!=='playing')throw Error(g.state+' '+g.errors);
   const {calls,tris}=g.cine.post.scenePass;
   await window.bluePhoto({name,player:P.pos.toArray(),eye:C.position.toArray(),rotation:C.quaternion.toArray(),fov:C.fov,
    phase:g.story.phase,aim:W.aiming,mode:P.mode,calls,tris,quality:g.settings.quality,
    size:[g.renderer.domElement.width,g.renderer.domElement.height]})
  };
  run(24);
  stage(-57,11.5,-1.84,-.38);await snap('stairs');
  stage(-43,18,Math.atan2(-6,2.15));await snap('approach');
  stage(-41.4,19.2,-19.81,-.22,8.6);await snap('blind71');
  P.yaw=-20.44;run(9);await snap('blind72');
  stage(-42.5,11,-20.05,-.22,7.7);await snap('blind73');
  stage(-43,12,Math.atan2(-3,-5));await snap('street');
  stage(-42,15.8,-Math.PI/2);await snap('mouth');
  I.set('aim',true);run(15);await snap('aim');
  I.clear();run(10);
  P.yaw=face(-34,15.5);I.set('forward',true);
  for(let i=1;i<=84;i++){
   run(1);if(i%21===0)await snap('step'+i)
  }
  I.clear()
 });
 const get=name=>report.frames.find(f=>f.name===name);
 assert.ok(get('aim').aim);
 assert.ok(get('step84').player[0]-get('mouth').player[0]>11,'Passage blocked');
 assert.ok(get('step84').player[1]<get('mouth').player[1]-2,'Did not descend');
 if(ref){
  const camera=({name,player,eye,rotation,fov,size,quality})=>({name,player,eye,rotation,fov,size,quality});
  assert.deepEqual(report.frames.map(camera),ref.frames.map(camera));
 }
}finally{await close()}

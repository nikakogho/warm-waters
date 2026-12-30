// node tools/gpu.mjs tools/test-optics-find.mjs opticA [previous-label] [--street]
// Disposable city campaign. Stage the rifle and observers, freeze enemy
// decisions, then use the ordinary pickup, sight and empty case.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import {packageDir} from './lib/package-location.mjs';
const args=process.argv.slice(2),street=args.includes('--street');
const [label='opticA',previous]=args.filter(k=>k!=='--street');
for(const id of [label,previous].filter(Boolean))assert.match(id,/^[a-z0-9_-]+$/i);
const root='shots/benchmark/',dir=root+label;
const ref=previous&&JSON.parse(readFileSync(root+previous+'/stats.json'));
mkdirSync(root,{recursive:true});mkdirSync(dir);
const report={version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev',frames:[]};
const {app,p,close}=await open({page:'?mission=baths&city=1&survey=1&hold=1&auto=1',tag:'optic',args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1920,1080));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:480000});
 await p.exposeFunction('photo',async info=>{
  await new Promise(resolve=>setTimeout(resolve,250));
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const png=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));
  writeFileSync(dir+'/'+info.name+'.png',Buffer.from(png,'base64'));
  report.frames.push(info);
  console.log(info.name,info.player,info.prompt,info.mounted,info.calls,info.tris)
 });
 report.details=await p.evaluate(async street=>{
  const g=window.__game,{player:P,weapons:W,input:I,camera:C,THREE:{Vector3:V}}=g;
  if(!g.city||!g.world.uptown.survey||g.mission.id!=='baths')throw Error('Expected full Baths');
  const run=n=>{for(let i=0;i<n;i++)g.step(1/30,1/30)};
  g.ai.update=()=>{};run(8);g.story.hush();W.give('ak');W.select('ak');run(48);
  if(W.holstered){I.tap('holster');run(22)}
  const s=W.finds.spots.reddot,t=s.pos.clone();t.y+=.12;
  const snap=async name=>{
   if(g.errors.length||g.state!=='playing')throw Error(g.state+' '+g.errors);
   const {calls,tris}=g.cine.post.scenePass;
   const screen=t.clone().project(C);
   await window.photo({name,player:P.pos.toArray(),eye:C.position.toArray(),rotation:C.quaternion.toArray(),fov:C.fov,
    calls,tris,screen:screen.toArray(),prompt:P.promptText??null,quality:g.settings.quality,gun:W.current.id,aim:W.aiming,
    size:[innerWidth,innerHeight],stock:s.thing.visible,shell:s.g.visible,mounted:W.has('ak','reddot'),remaining:W.finds.left.reddot})
  };
  // Use the most nearly head-on clear approach to each face of the lid.
  function spot(sign,r){
   for(let i=0;i<14;i++){
    const a=s.g.rotation.y+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/18;
    const goal=s.pos.clone().add(new V(Math.sin(a)*sign*r,0,Math.cos(a)*sign*r));
    const n=g.nav.nearest(goal,1);
    if(!n||Math.abs(n.y-s.pos.y)>1.5||Math.hypot(n.x-goal.x,n.z-goal.z)>.75)continue;
    const pos=new V(n.x,n.y+.06,n.z),eye=pos.clone();eye.y+=1.55;
    if(!g.physics.lineOfSight(eye,t))continue;
    return pos
   }
   throw Error('No clear approach '+sign+' '+r+' '+s.pos.toArray())
  }
  const place=(sign,r,level=false)=>{
   P.teleport(spot(sign,r));const v=t.clone().sub(P.eye());
   P.yaw=Math.atan2(-v.x,-v.z);
   P.pitch=level?-.12:Math.atan2(v.y,Math.hypot(v.x,v.z));
   run(12)
  };
  if(street){
   // Optional unpaired view from the public approach. Keep the real tin.
   const a=new V(-45.1,t.y,16.1).lerp(t,.51);
   const n=g.nav.nearest(a,3);
   if(n){
    P.teleport(new V(n.x,n.y+.08,n.z));P.yaw=Math.atan2(P.pos.x-t.x,P.pos.z-t.z);
    P.pitch=-.12;run(12);await snap('street')
   }
  }
  for(const [id,sign] of [['back',1],['front',-1]]){
   place(sign,3.7,true);await snap(id+'-approach');
   place(sign,1.26);await snap(id+'-close')
  }
  I.tap('interact');run(15);await snap('empty');
  P.pitch=-.14;I.set('aim',true);run(30);await snap('aim');
  const sight=W.vm.sightNdc(),dot=W.vm.models.ak.att.reddot.userData.dot.visible;
  I.clear();run(12);place(1,1.26);await snap('empty-back');
  return {tin:s.pos.toArray(),lid:s.g.rotation.y,medkit:g.world.markers.medkits[2].toArray(),sight,dot,errors:g.errors}
 },street);
 writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
 const {details}=report,frames=report.frames.filter(q=>q.name!=='street');
 console.log(details);
 assert.deepEqual(details.errors,[]);
 assert.ok([frames[1],frames[3]].every(q=>/red dot/i.test(q.prompt)));
 assert.ok(frames.slice(0,4).every(q=>q.stock&&q.shell&&!q.mounted&&q.remaining===1));
 assert.ok(frames.slice(4).every(q=>!q.stock&&q.shell&&q.mounted&&!q.remaining));
 assert.ok(frames[5].aim&&frames[5].gun==='ak'&&details.dot&&details.sight.every(q=>Math.hypot(...q)<.02));
 if(ref){
  const camera=({name,player,eye,rotation,fov,size,quality})=>({name,player,eye,rotation,fov,size,quality});
  assert.deepEqual(details.tin,ref.details.tin);
  assert.deepEqual(frames.map(camera),ref.frames.filter(q=>q.name!=='street').map(camera))
 }
}finally{await close()}

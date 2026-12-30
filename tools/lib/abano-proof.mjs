import assert from 'node:assert/strict';
import fs from 'node:fs';

// Optional native follow-up to the Abano cameras. The previous test has
// finished The Stairs. Stage the observer and weather only, never the walker,
// route phase, shopping state or fear. One real pistol shot goes into the sky.
export async function checkLinen(app,p){
 const out='shots/benchmark/linen';
 fs.mkdirSync(out,{recursive:true});
 await p.exposeFunction('linenPhoto',async name=>{
  const jpg=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(89).toString('base64'));
  fs.writeFileSync(out+'/'+name+'.jpg',Buffer.from(jpg,'base64'));
 });
 const r=await p.evaluate(async()=>{
  const g=__game,{player:P,input:I,weapons:W,city:C}=g;
  const w=C.life.walkers.find(q=>q.shop?.trade==='towels');
  if(!g.story.roaming||!w)throw Error('Requires city free roam with linen route');
  const {look}=(await import('/src/player/tests/ghost.js')).controls(g);
  const draw=g.render,wait=t=>g.step(t,1/30),start=g.time,marks=[];
  let fired=0;
  const off=g.bus.on('shot',e=>{if(e.by==='player')fired++});
  const actor=()=>w.actors[0],bag=()=>actor()?.root.getObjectByName('Laundry tote');
  const mark=id=>{
   const a=actor();
   const q={id,t:+(g.time-start).toFixed(2),at:a?.root.position.toArray(),fear:w.fear,
    wait:w.wait,phase:w.phase,browsing:!!w.browsing,reaching:!!a?.rig?.linenReach,
    onSill:g.scene.getObjectByName('Laundry tote')?.parent===g.scene,carrying:!!a?.rig?.shopping&&!!bag(),visible:!!bag()?.visible};
   marks.push(q);return q
  };
  const photo=async id=>{
   const a=actor().root.position,eye=P.eye();
   look(a.x,a.z,Math.atan2(a.y+1-eye.y,Math.hypot(a.x-eye.x,a.z-eye.z)));
   for(let k=0;k<4;k++){wait(1/30);draw.call(g,1/30)}
   await new Promise(resolve=>setTimeout(resolve,130));
   await window.linenPhoto(id);return mark(id)
  };
  try{
   g.render=()=>{};
   // Route 1101 is not on shift at 14:00 in an occupied district.
   // If the camera tour caught the errand in progress, leave streaming
   // range and return for the next visit. Never reset its route phase.
   if(actor()?.rig?.shopping||w.browsing){
    P.teleport(new g.THREE.Vector3(-878.357,g.world.groundAt(-878.357,-340.376)+.07,-340.376));wait(1)
   }
   C.weather.restore({time:16.5});
   P.teleport(new g.THREE.Vector3(16,g.world.groundAt(16,-52)+.07,-52));
   W.select('pistol');wait(.8);
   if(!W.holstered){I.tap('holster');wait(.5)}
   mark('arrive');
   for(let k=0;k<650&&!w.browsing;k++)wait(.1);
   if(!w.browsing)return {marks,last:mark('no-stop'),hour:C.weather.hour,errors:g.errors};
   const parcel=g.scene.getObjectByName('Laundry tote');
   await photo('choose');
   for(let k=0;k<60&&w.browsing&&w.wait>2.55;k++)wait(1/30);
   await photo('touch');
   for(let k=0;k<60&&w.browsing&&!bag();k++)wait(1/30);
   const transferred=!!parcel&&bag()===parcel;
   await photo('lift');
   for(let k=0;k<60&&w.browsing;k++)wait(.1);
   wait(.8);
   const paid=await photo('carry');
   if(W.holstered){I.tap('holster');wait(.7)}
   const before=mark('before-shot');
   P.pitch=1.35;I.set('fire',true);I.tap('fire');wait(.1);I.clear();
   const react=mark('react');
   wait(.72);const escape=await photo('escape');
   wait(.95);await photo('retreat');
   if(!W.holstered)I.tap('holster');wait(.55);
   // Separate staged report. The silent shot above need not attract a patrol.
   const watch=()=>({heat:C.occupation.heat,hidden:document.querySelector('#city-watch')?.hidden});
   g.bus.emit('city:patrol',{});wait(.4);
   const report=watch();
   for(let k=0;k<300&&C.occupation.wanted;k++)wait(.1);
   wait(.15);
   return {marks,transferred,paid,before,react,escape,fired,report,settled:watch(),errors:g.errors};
  }finally{off?.();I.clear();g.render=draw}
 });
 console.log('Linen proof',JSON.stringify(r));
 fs.writeFileSync(out+'/proof.json',JSON.stringify(r,null,2));
 assert.deepEqual(r.errors,[]);
 assert.ok(r.marks.some(q=>q.id==='choose'&&q.browsing&&!q.carrying),'local did not pause empty-handed');
 assert.ok(r.marks.some(q=>q.id==='touch'&&q.reaching&&q.onSill&&!q.carrying),'no reach before transfer');
 assert.ok(r.transferred&&r.marks.some(q=>q.id==='lift'&&q.carrying&&q.visible),'same tote did not change hands');
 assert.ok(r.paid.carrying&&r.paid.visible&&!r.paid.fear,'laundry not collected');
 assert.ok(r.fired&&!r.before.fear&&r.react.fear>0,'shot did not cause a reaction');
 const d=Math.hypot(...r.escape.at.map((x,i)=>x-r.react.at[i]));
 assert.ok(d>1&&r.escape.fear>0,'no visible escape');
 assert.ok(r.report.heat>0&&r.report.hidden===false,'staged watch failed to show');
 assert.deepEqual(r.settled,{heat:0,hidden:true},'watch remained visible after search');
}

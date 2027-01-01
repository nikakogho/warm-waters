// node tools/gpu.mjs tools/test-second-key.mjs [keys|hearing|published|staff|--coupe-only] [0|1|2]
// Stage chapter completion and a pavement starting point. Use W and E thereafter.
// staff additionally stages loss of the car with the officer safely on foot.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const branch=process.argv[2]||'keys',surrender=Number(process.argv[3]??0);
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'second-key',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync('shots/second-key',{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('keyShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(91).toString('base64')
  });
  writeFileSync('shots/second-key/'+branch+'-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const r=await p.evaluate(async({branch,surrender})=>{
  const g=window.__game,c=g.city,P=g.player,i=g.input,draw=g.render,log=[];
  const {SITE:S}=await import('/src/city/key-site.js');
  const staged=!c.secondKey;
  if(staged)c.secondKey=(await import('/src/city/second-key.js')).installSecondKey(g);
  const j=c.secondKey;let handover,appointment,primarySave;
  const {cityKey}=await import('/src/city/trips.js');
  const receipts=[];
  function checkpoint(){
   const state=j.snapshot(),saved=c.save(),raw=saved&&localStorage.getItem(cityKey);
   const q=raw&&JSON.parse(raw).secondKey;
   receipts.push({phase:state.phase,outcome:state.outcome,saved,match:!!q&&q.phase===state.phase&&q.outcome===state.outcome});
   if(q?.outcome===branch)primarySave=raw
  }
  const wait=t=>{for(let k=0;k<Math.round(30*t);k++){g.step(1/30,1/30);if(staged)j.update(1/30)}};
  const point=([x,z])=>new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z);
  const dist=([x,z])=>Math.hypot(P.pos.x-x,P.pos.z-z);
  const face=([x,z])=>{P.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);P.pitch=-.19};
  const record=name=>{
   const s=j.snapshot();
   const son=j.people?.officer;
   const seen=[...g.actors.list].filter(a=>a.root.name==='Lt Sokolov').length;
   log.push({name,seen,seated:!!son?.ride,phase:s.phase,metres:s.cars.distance,suv:s.cars.escortDistance,escort:s.escort,departed:s.cars.departed,after:s.after,car:s.car,foot:s.foot,hp:P.health,alert:g.ai.alert,at:P.pos.toArray(),prompt:P.promptText,outcome:s.outcome})
  };
  async function shot(name){
   wait(.1);record(name);for(let k=0;k<5;k++)draw(1/30);
   await new Promise(r=>setTimeout(r,180));await window.keyShot(name)
  }
  function walk(q,r=1.12){
   for(let k=0;k<130&&P.alive&&dist(q)>r;k++){face(q);i.set('forward',true);wait(.1)}
   i.clear();face(q);wait(.3);
   if(dist(q)>r+.65)throw Error('Blocked '+q)
  }
  async function press(id,q,shotName=id){
   walk(q);await shot(shotName);
   if(P._.interact.current?.id!==id)throw Error('Missing prompt '+id);
   i.tap('interact');wait(.4);
   if(P.lastInteract?.id!==id)throw Error('Rejected '+id)
  }
  try{
   wait(.35);g.render=()=>{};g.mission.surrender=surrender;
   for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
   wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.65);
   P.teleport(point(S.walk[1]),0);c.chapters.restore({done:['winter','cups','vera','rustaveli','mast']});wait(.75);
   const sport=c.keyTraffic.find(a=>a.id==='key-sport');
   const watch=()=>{const q=sport.mesh.position;face([q.x,q.z]);P.pitch=-.055};
   watch();await shot('arrival');const initial=j.snapshot();checkpoint();
   if(branch!=='--coupe-only')j.restore(j.snapshot());wait(.3);
   face(S.desk);P.pitch=-.08;await shot('hire-sign');
   await press('read',S.desk);
   if(branch!=='published')await press('recall',S.radio);
   for(let k=0;k<250&&j.snapshot().phase==='drive';k++){
    wait(.2);
    if(k===8){watch();await shot('drive')}
   }
   face(S.stop);await shot('parked');
   if(branch==='--coupe-only'){
    const require=(ok,msg)=>{if(!ok)throw Error(msg)};
    require(!staged&&g.weapons.holstered&&initial.phase==='drive'&&log[0].seated,'Expected registered visit and seated officer');
    require(j.snapshot().phase==='recalled'&&!j.people.officer?.ride&&j.people.officer?.alive,'Officer did not leave the car');
    // Walk round the bonnet to the opposite door. Never call adopt or enter here.
    const local=(x,z)=>{const v=sport.at(x,z);return [v.x,v.z]};
    for(const q of [local(-1.9,3.25),local(1.85,3.25),local(1.95,.52)])walk(q,.52);
    face([sport.door.x,sport.door.z]);await shot('door');
    const prompt=P._.interact.current;
    require(prompt?.id==='take-key-sport'&&prompt.hold>0,'Missing wedding car hold prompt');
    i.set('interact',true);wait(.55);await shot('hold');
    require(!g.vehicles.mine&&P.interactProgress>0,'Theft did not require holding E');
    wait(prompt.hold-.55+.25);i.clear();wait(.75);
    const k=g.vehicles.mine;
    require(k?.id==='key-sport'&&P.mode==='drive'&&k.view.style==='coupe','Expected driver seat of the coupé');
    require(!sport.active&&!sport.mesh.visible&&g.vehicles.cars.filter(a=>a.id===k.id).length===1,'Duplicated mission vehicle');
    const w=k.view.windows,v=w.panes[0],n=new g.THREE.Vector3(...v.n);
    const centre=new g.THREE.Vector3(...[0,1,2].map(h=>v.q.reduce((t,q)=>t+q[h]/4,0)));
    const pane=w.cross(centre.addScaledVector(n,.35),n.negate(),.7)?.i;
    require(w.panes.length===4&&pane===0&&!v.broken,'Missing intact windscreen');
    await shot('seat');
    const from=k.body.pos.clone(),heading=k.body.B.clone();
    i.set('forward',true);i.set('right',true);wait(.52);i.set('right',false);wait(.65);i.clear();
    const metres=k.body.pos.distanceTo(from),turn=heading.angleTo(k.body.B);
    await shot('drive-away');
    require(metres>1&&turn>.001,'No movement or turn');
    i.set('jump',true);wait(1);i.clear();wait(.35);i.tap('interact');wait(1);
    const snap=j.snapshot();
    require(snap.car==='stolen'&&snap.cars.garage?.id===k.id&&snap.cars.garage.at.every(Number.isFinite),'No garage receipt');
    checkpoint();
    const disk=receipts.at(-1).saved?JSON.parse(localStorage.getItem(cityKey)).secondKey:null;
    if(disk)require(disk.car==='stolen'&&disk.cars.garage.id===k.id,'Campaign save lost stolen car');
    return {coupe:true,log,receipts,errors:g.errors,id:k.id,style:k.view.style,pane,metres,turn,mode:P.mode,garage:snap.cars.garage.at,disk:!!disk}
   }
   checkpoint();appointment=j.snapshot();j.restore(appointment);wait(.25);
   if(branch==='published')await press('publish',S.publish);
   else{
    await press('take',j.snapshot().foot);
    checkpoint();const saved=j.snapshot();if(branch==='staff')saved.car='wrecked';
    j.restore(saved);wait(.4);
    for(const q of S.walk.slice(1)){
     walk(q,.7);wait(.45);
     if(q===S.walk[3]){face(j.snapshot().foot);await shot('walk')}
    }
    wait(2);await press('deliver',S.contact);
    checkpoint();handover=j.snapshot();j.restore(handover);wait(.5);
    if(branch==='hearing')await press('hearing',S.hearing);
    else await press('return',S.keys)
   }
   face(S.stop);wait(2.3);await shot('departure');
   j.restore(j.snapshot());wait(branch==='staff'?25:16);await shot('restored');
   checkpoint();const locations=j.locations;
   let pressure,alternatives=[];
   if(branch==='keys'){
    // Reuse the same handover and stage an unavailable car for the backup.
    async function alternate(data,id,at,t){
     j.restore(data);wait(.4);
     await press(id,at,'alt-choice-'+id);face(S.stop);wait(t);
     const s=j.snapshot();
     alternatives.push({outcome:s.outcome,car:s.car,people:s.people,metres:s.cars.staffDistance,departed:s.cars.departed});
     await shot('alt-'+id)
    }
    await alternate(handover,'hearing',S.hearing,5);
    await alternate({...handover,car:'wrecked'},'return',S.keys,25);
    for(const q of S.walk.slice(2).reverse())walk(q,.9);
    await alternate(appointment,'publish',S.publish,5);
    // Independent staged pressure check. Start a fresh visit, outside the crowd.
    const guard=g.ai.enemies.find(e=>e.id==='key-escort-rifleman');
    if(guard)g.ai.withdrawPost(guard);
    j.restore(initial);wait(.25);
    P.teleport(sport.at(0,3.2,.06),0);watch();P.pitch=-.145;wait(.35);
    await shot('driver');
    if(g.weapons.holstered)i.tap('holster');
    for(let k=0;k<70&&j.snapshot().phase==='drive';k++)wait(.1);
    pressure={guards:g.ai.enemies.filter(e=>e.id==='key-escort-rifleman').length,phase:j.snapshot().phase,arm:!g.weapons.holstered,foot:j.snapshot().foot,alert:g.ai.alert};
    for(let k=0;k<5;k++)draw(1/30);
    await new Promise(r=>setTimeout(r,180));await window.keyShot('block')
   }
   if(primarySave)localStorage.setItem(cityKey,primarySave);
   return {staged,log,errors:g.errors,locations,pressure,alternatives,receipts,reload:!!primarySave}
  }catch(e){await shot('failure');return {staged,log,errors:g.errors,reason:String(e.stack||e),state:j.snapshot()}}
 },{branch,surrender});
 console.log(JSON.stringify(r));assert.equal(r.reason,undefined);assert.deepEqual(r.errors,[]);
 if(branch==='--coupe-only')assert.ok(r.coupe);
 else {
 if(r.reload){
  await p.reload();
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  const res=await p.evaluate(()=>{
   const g=window.__game;g.step(1);const s=g.city.secondKey.snapshot();
   return {phase:s.phase,outcome:s.outcome,departed:s.cars.departed,errors:g.errors,locations:g.city.secondKey.locations,
    officers:[...g.actors.list].filter(a=>a.root.name==='Lt Sokolov').length}
  });
  console.log('reloaded',JSON.stringify(res));assert.equal(res.outcome,branch);assert.ok(res.officers<=1);assert.deepEqual(res.errors,[])
 }
 const primary=r.log.find(q=>q.name==='restored');assert.equal(primary.outcome,branch);
 assert.equal(primary.alert,'calm');
 if(branch==='keys'){
  assert.equal(r.pressure.phase,'yielded');
  assert.equal(r.log.find(q=>q.name==='driver').seated,true);
  assert.equal(r.log.find(q=>q.name==='walk').seated,false);
  assert.ok(r.log.every(q=>q.seen<=1));
  assert.deepEqual(r.alternatives.map(q=>q.outcome),['hearing','staff','published']);
  assert.equal(primary.departed,true);assert.equal(r.alternatives[1].departed,true)
 }
 }
}finally{await close()}

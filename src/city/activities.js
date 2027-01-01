import {activityBlock} from './activity-access.js';
import {linenBasket,streetDrop} from './street-drops.js';
import {clearSight} from './street-sight.js';
import * as T from 'three';
import {printDesk,printRun} from './print-run.js';
import {laundryLead,porterTip} from './laundry.js';
import {boardsFor,quietIds} from './activity-data.js';

// Small, double-sided cork boards share a visual language with the dead drops.
// Only the current errand's prop is visible, so missions never share prompts.
const mint=0x5de2c6,ink=0x193837,paper=0xffefce;
function poster(root,site){
 if(!globalThis.document)return ()=>{};
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=384;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const face=new T.PlaneGeometry(.99,.59),material=new T.MeshBasicMaterial({map});
 for(const side of [1,-1]){
  const sheet=new T.Mesh(face,material);
  sheet.position.set(0,1.19,side*.061);sheet.rotation.y=side===1?0:Math.PI;root.add(sheet)
 }
 return (job,taken,closed)=>{
  c.fillStyle='#f4e6c3';c.fillRect(0,0,640,384);
  c.fillStyle='#163f3d';c.fillRect(0,0,640,88);
  c.fillStyle='#93ede3';c.font='bold 29px system-ui';c.fillText('სამეზობლო',31,54);
  c.fillStyle='#fffbde';c.textAlign='right';c.fillText(site.label.toUpperCase(),608,54,315);
  c.textAlign='left';c.fillStyle='#163f3d';c.font='bold 42px Georgia';
  c.fillText(job?.title||'Thank you',30,151,566);
  c.fillStyle='#422f25';c.font='26px Georgia';
  let line='',y=202;
  for(const word of (job?.brief||'Everyone on the street has been helped.').split(' ')){
   if(c.measureText(line+word).width>568){c.fillText(line,31,y);line='';y+=32}
   line+=word+' '
  }
  c.fillText(line,31,y);c.fillStyle='#a7462d';c.fillRect(30,307,580,3);c.font='bold 24px system-ui';
  if(closed)c.fillText(closed,30,351,570);
  else c.fillText(taken?'HOLD E TO CANCEL':job?'OPTIONAL · HOLD E TO ACCEPT':'ALL REQUESTS FILLED',30,351,358);
  if(job&&!closed){c.textAlign='right';c.fillText('₾'+job.cash+'   •   '+job.xp+' XP',606,351);c.textAlign='left'}
  map.needsUpdate=true
 }
}
function models(scene,print){
 const cube=new T.BoxGeometry(),paints=new Map();
 function group(){
  const root=new T.Group();root.visible=false;scene.add(root);
  return {root,box(x,y,z,w,h,d,color,lit=false){
   const key=color+(lit?0x1000000:0);
   if(!paints.has(key))paints.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.78}));
   const m=new T.Mesh(cube,paints.get(key));m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m);return m
  }}
 }
 function board(site){
  const {root,box}=group();root.position.copy(site.pos);root.rotation.y=site.yaw;
  for(const side of [-1,1])box(side*.46,.7,0,.055,1.98,.08,ink);
  box(0,1.22,0,1.12,.85,.07,0x805838);box(0,1.75,0,1.25,.09,.32,ink);
  const ribbon=box(0,1.61,0,1.16,.14,.1,mint,true);
  for(const side of [-1,1]){
   const x=side*.23;
   box(x,1.18,0,.355,.485,.08,paper).rotation.z=side*.085;
   for(const face of [-1,1]){
    box(x,1.36,face*.046,.04,.04,.012,0xaa3927);
    for(let n=0;n<4;n++)box(x,1.27-.064*n,face*.046,n===3?.16:.25,.024,.01,ink)
   }
  }
  return {root,ribbon,paint:poster(root,site)}
 }
 const props={};
 for(const kind of ['cut','watch','gate']){
  const {root,box}=group();props[kind]=root;
  if(kind==='gate'){
   for(const s of [-1,1]){
    box(2.6*s,.52,0,.18,1.15,.18,ink);
    box(2.6*s,.97,0,.19,.32,.19,mint,true)
   }
   box(0,.06,0,5.2,.036,.16,mint,true);
   continue
  }
  const h=kind==='watch'?2.45:1;
  box(0,h/2,0,.072,h+.22,.072,ink);
  box(0,h,0,.55,.46,.24,ink);
  box(0,h+.17,0,.57,.095,.25,mint,true);
  if(kind==='watch'){
   box(0,h-.05,0,.34,.22,.25,paper);
   for(const x of [-.09,0,.09])box(x,h-.05,0,.04,.14,.26,ink)
  }else if(kind==='cut'){
   box(.11,h-.06,0,.08,.2,.28,0xe5451e);box(-.1,h-.06,0,.09,.1,.29,paper)
  }
 }
 if(print){
  const {root,box}=group();props.papers=root;
  box(0,.48,0,.38,.96,.34,ink);
  box(0,.98,0,.63,.08,.48,mint,true);
  for(const x of [-.145,.145]){
   box(x,1.09,0,.266,.14,.38,paper);
   box(x,1.09,0,.026,.15,.39,0x93522e);
   box(x,1.163,-.124,.24,.006,.04,ink)
  }
 }
 return {board,props}
}
function anchor(g,site){
 const {x,z,kind}=site,pos=new T.Vector3(x,g.world.groundAt(x,z),z);
 if(kind!=='gate'){
  const n=g.nav.nearest(pos,4);
  if(n&&Math.abs(n.y-pos.y)<1.5)pos.set(n.x,n.y,n.z)
 }
 return {...site,x:pos.x,z:pos.z,pos}
}
export function installActivities(g){
 const desk=printDesk(g.world.uptown),p=g.player,{board,props}=models(g.scene,desk);
 const sites=boardsFor(g.world.uptown).concat(desk?[desk]:[]).map(data=>{
  const site=anchor(g,data);
  return {...site,...board(site),jobs:data.jobs.map(j=>({...j,district:j.district||site.district,stages:j.stages.map(t=>anchor(g,t))}))}
 });
 const all=sites.flatMap(b=>b.jobs),done=new Set(),rays=new T.Vector3(),look=new T.Vector3();
 let job=null,print=null,index=0,remaining=0,focus=0,prompt,saveIn=0,remove=[];
 const distance=site=>Math.hypot(site.x-p.pos.x,site.z-p.pos.z);
 const current=()=>job?.stages[index];
 let activeProp,checkOwnership=false;
 const next=b=>b.jobs.find(j=>!done.has(j.id));
 const locations=sites.map(b=>({x:b.x,z:b.z,label:b.label+' requests'}));
 function register(){
  for(const off of remove)off();remove=[];
  for(const root of Object.values(props))root.visible=false;
  for(const [i,b] of sites.entries()){
   const j=next(b);
   b.closed=!job&&j?activityBlock(g,b.pos):null;
   b.ribbon.visible=!!(job||j)&&!b.closed;
   b.paint(job||j,!!job,b.closed);
   locations[i].label=b.label+' · '+(job?'Cancel '+job.title:b.closed?'Closed · '+b.closed:j?'Optional · '+j.title:'Complete');
   if(b.closed)locations[i].summary=j.title+' · '+b.closed;
   else delete locations[i].summary;
   if(!j&&!job)continue;
   const text=job?'Cancel '+job.title:b.closed||'Optional · '+j.title+' · ₾'+j.cash+(j.seconds?' · '+j.seconds+' s':'');
   remove.push(p.addInteractable({kind:'notice',id:b.district,pos:b.pos,text,once:false,hold:job?1.65:.65,radius:2.65,
    enabled:()=>p.mode==='walk'&&p.grounded&&!p.handsBusy,onUse:()=>job?returnJob(job.id):start(j,b)}))
  }
  const t=current();if(!t)return;
  const linen=job.id==='laundry'&&index===0;
  const key=linen?'linen':t.kind;
  if(!props[key]&&t.kind==='parcel'){
   props[key]=linen?linenBasket():streetDrop();props[key].visible=false;g.scene.add(props[key])
  }
  activeProp=props[key];
  activeProp.position.copy(t.pos);activeProp.rotation.y=t.yaw??0;
  if(key==='parcel'){
   const prev=job.stages[index-1]||sites.find(b=>b.district===job.district);
   if(prev)activeProp.rotation.y=t.yaw??Math.atan2(prev.x-t.x,prev.z-t.z)
  }
  if(t.kind==='gate'){
   const prev=job.stages[index-1]||sites.find(b=>b.district===job.district);
   props.gate.rotation.y=t.yaw??Math.atan2(t.x-prev.x,t.z-prev.z)
  }else if(t.kind!=='watch'){
   remove.push(p.addInteractable({kind:'errand',id:job.id+index,pos:t.pos,text:t.verb,hold:t.kind==='cut'?2.4:.8,radius:2.3,once:false,
    enabled:()=>current()===t&&p.mode==='walk'&&p.grounded&&!p.handsBusy,onUse:()=>{if(current()===t)advance()}}))
  }
 }
 function refreshBoards(){
  // The world restores site ownership after the desks on some old saves.
  // Rebuild copied interaction text only when a board actually changes.
  checkOwnership=false;
  if(!job&&sites.some(b=>next(b)&&b.closed!==activityBlock(g,b.pos)))register()
 }
 for(const event of ['city:target','city:fortCaptured','city:complete','city:control'])g.bus.on(event,refreshBoards);
 function start(j,b){
  const closed=activityBlock(g,b.pos)||activityBlock(g,p.pos);
  if(closed){g.ui.toast(closed,'warn');return}
  // Chapters already require a clear request slot on entry. Keep the
  // reciprocal rule at street boards while that chapter holds the route.
  if(g.city.bases?.active||g.city.prisons?.active||g.city.deadLetter?.active||g.city.secondKey?.active||g.city.honestFrame?.active||g.city.chapters?.running){
   g.ui.toast('Finish the current operation before taking a street request','warn');return
  }
  job=j;remaining=j.seconds;index=focus=0;prompt=undefined;register();
  if(j.id==='edition')print=printRun(g);
  g.ui.subtitle('Neighbourhood desk',print?.brief||j.brief,6);g.bus.emit('city:activity',{id:j.id,step:0});saveIn=.3
 }
 function clearRequestPin(){
  if(g.city.pin?.request!==job.id)return;
  g.city.pin=null;g.city.footpath=null
 }
 function returnJob(id){
  if(!job||job.id!==id)return false;
  stop();
  // The map may still be open. If combat prevents a safe snapshot, the
  // regular update retries after play resumes. No reward for returning it.
  if(g.city.save())saveIn=0;
  g.ui.toast('Request cancelled · Retry at the original board','good');
  return true
 }
 function stop(reason){
  if(!job)return;
  clearRequestPin();
  job=print=null;index=remaining=focus=0;prompt=undefined;register();saveIn=.3;
  if(reason)g.ui.toast(reason+' · Retry at the notice board','warn')
 }
 function advance(){
  const j=job,t=current();
  if(t.kind==='cut'){
   p.makeNoise(42,'sabotage',t.pos);
   g.bus.emit('city:transmission',{x:t.x,z:t.z})
  }
  clearRequestPin();
  index++;focus=0;prompt=undefined;
  const complete=index===j.stages.length;
  g.bus.emit('city:activity',{id:j.id,step:index,complete});
  if(!complete){
   register();saveIn=.3;
   if(j.id==='laundry'&&g.mission?.id==='baths'&&!g.story?.roaming)
    g.ui.toast('Key collected · Scout the washhouse approach with B','warn');
   else g.ui.toast(t.verb+' · '+index+'/'+j.stages.length,'good');
   return
  }
  const issue=print,{cash,xp}=issue?.pay()||j;
  done.add(j.id);stop();
  const before=g.city.progression.cash;
  const paid=g.city.progression.award('side.'+j.id,{cash,xp,rep:xp>=180?3:2,district:j.district});
  if(paid===false)return;
  issue?.delivered();
  const pay=Number.isFinite(before)?g.city.progression.cash-before:cash;
  if(j.id==='laundry')porterTip(g,done);
  g.ui.toast(j.title+' complete · ₾'+pay+' · '+xp+' XP','good')
 }
 function update(dt){
  if(!(dt>0)||g.state!=='playing')return;
  if(checkOwnership)refreshBoards();
  if(saveIn>0&&(saveIn-=dt)<=0&&!g.city.save())saveIn=4;
  for(const b of sites)b.root.visible=distance(b)<60;
  if(!job)return;
  print?.update(dt);
  if(print&&g.city.pin?.passage&&(!print.quiet||(!print.needsPassage&&g.city.pin.escape)))clearRequestPin();
  if(job.seconds&&(remaining-=dt)<=0){stop('Time ran out');return}
  const t=current(),d=distance(t);
  activeProp.visible=d<100;
  if(t.kind==='gate'){
   const k=g.vehicles.mine;
   prompt=k?.m?.temporary?'Switch vehicles · leave the patrol ride behind':undefined;
   if(k&&!k.m?.temporary&&d<4.7&&Math.abs(t.pos.y-p.pos.y)<3)advance();
   return
  }
  if(t.kind!=='watch')return;
  const aim=rays.copy(t.pos);aim.y+=2.45;
  const eye=p.eye(),clear=p.binoculars&&d>6&&d<55&&clearSight(g,eye,aim);
  const on=clear&&g.camera.getWorldDirection(look).dot(aim.sub(eye).normalize())>.999;
  focus=on?focus+dt:0;
  prompt=d<=6?'Back up to read the plate · 6–55 m':d<55?(on?'Reading · '+Math.floor(focus*100/1.25)+'%':'[B] Centre the teal marker · '+t.verb):undefined;
  if(focus>=1.25)advance()
 }
 function clearLead(){
  if(g.city.pin?.crewTip!=='c2')return;
  g.city.pin=null;g.city.footpath=null
 }
 g.bus.on('captive:freed',({id})=>{if(id==='c2')clearLead()});
 g.bus.on('reset',()=>{
  if(g.mission?.id!=='baths')clearLead();
  register()
 });
 g.bus.on('shot',e=>{if(e.by!=='player')return;print?.shot();if(quietIds.has(job?.id))stop('The shot gave you away')});
 return {get locations(){if(checkOwnership)refreshBoards();return locations},update,returnJob,get needsPassage(){return !!print?.needsPassage},
  summary:()=>job?{id:job.id,title:job.title,step:index+1,total:job.stages.length,cash:job.cash,xp:job.xp}:null,
  lead:()=>laundryLead(g,done),
  target(){
   const t=current();if(!t)return null;
   return {x:t.x,z:t.z,request:job.id,label:job.title+' · '+t.verb+(print?' · '+print.status():job.seconds?' · '+Math.ceil(remaining)+' s':''),prompt}
  },
  snapshot:()=>({done:[...done],active:job?.id,index,remaining,...(print?{print:print.snapshot()}:{})}),
  restore(s){
   done.clear();
   // Keep this full-scale receipt through a round trip to compact streets.
   if(Array.isArray(s?.done)&&s.done.includes('edition')||g.city.progression.claimed?.('side.edition'))done.add('edition');
   for(const j of all)if(Array.isArray(s?.done)&&s.done.includes(j.id))done.add(j.id);
   job=all.find(j=>j.id===s?.active&&!done.has(j.id))||null;
   index=job&&Number.isInteger(s.index)&&s.index>=0&&s.index<job.stages.length?s.index:0;
   remaining=job&&Number.isFinite(s.remaining)?Math.min(job.seconds,Math.max(0,s.remaining)):0;
   print=job?.id==='edition'?printRun(g,s.print||{}):null;
   focus=saveIn=0;prompt=undefined;register();checkOwnership=true
  }}
}

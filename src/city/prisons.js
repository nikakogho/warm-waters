// A break-in is local. No chapter ownership, campaign-wide alarm, or change
// to which army posts must fall for district liberation.
import {prisonGuards} from './prison-guards.js';
import {createPrisonPeople} from './prison-people.js';
import {installGates,CELLS} from './prison-hall.js';
import {installShutters} from './prison-shutters.js';
import {PRISON_STORIES} from './prison-stories.js';
import {prisonInfiltration,workshopFlags} from './prison-infiltration.js';
import {prisonPA,PA_LOCAL} from './prison-pa.js';

const flags=['keys','fuse','riot','alarm','forced','done','briefed','clean',...workshopFlags];
const point=(q,label)=>({x:q.x,z:q.z,label});
const finished=s=>s.state.complete;
const number=i=>String(i+1).padStart(2,'0');
const otherLocked=s=>s.people.prisoners.some(row=>row.index&&row.state==='locked');
const hasLocks=s=>s.people.prisoners.some(row=>row.state==='locked');
const count=s=>s.people.prisoners.reduce((n,row)=>n+Number(row.state==='escaped'),0);
const tally=q=>q.escaped+'/'+CELLS.length+' safe';
export function installPrisons(g){
 const {player:p,city:c,bus}=g,u=g.world?.uptown;
 const nearby=s=>(p.pos.x-s.x)**2+(p.pos.z-s.z)**2;
 const closure=()=>g.replayId?'No transfers in mission replay.':
  g.mission.id==='stairs'&&g.story?.roaming?'Transfers paused. Return in free roam.':
  'Transfers begin after The Stairs. Return in free roam.';
 const closed=s=>({id:s.id,district:s.district,...point(s.at(0,30),PRISON_STORIES[s.district].title),
  status:'Closed',summary:closure()});
 function checkGate(s,on){
  const shut=s.shutters(on);
  if(!shut||nearby(s)>45**2){s.notified=false;return}
  if(s.notified||g.ai.alert!=='calm'||g.state!=='playing')return;
  const [x,z]=s.local(p.pos.x,p.pos.z);
  if(Math.abs(z-30)<5&&Math.min(Math.abs(x),Math.abs(x+23))<4&&Math.abs(p.pos.y-s.y)<4){
   s.notified=true;g.ui?.toast?.(closure())
  }
 }
 if(!u?.survey||!u.prisons?.length||g.replayId){
  const scenery=g.replayId&&u?.survey?u.prisons?.map(s=>({s,gates:installGates(g,s)})):null;
  for(const {s} of scenery||[]){
   s.showYardKeys?.(false);s.shutters=installShutters(g,s)
  }
  let archive;
  return {sites:[],locations:scenery?.map(({s})=>closed(s))||[],target:()=>null,active:false,restricted:()=>false,
   update(){if(scenery)for(const {s,gates} of scenery){checkGate(s,false);gates.setVisible(nearby(s)<210**2)}},
   snapshot:()=>archive,restore(q){archive=q}}
 }
 const sites=u.prisons,lookup=new Map(),save=()=>c.requestSave?.();
 const toast=(t,k)=>g.ui?.toast?.(t,k);
 const play=(sound,pos,opts)=>g.audio?.playAt?.(sound,pos,opts);
 const roaming=()=>g.mission.id==='stairs'&&g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const free=()=>roaming()&&!c.bases?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!c.smuggling?.active&&!['loaded','across'].includes(c.smuggling?.phase)&&
  !c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active&&!c.ambush?.active;
 const calm=()=>g.ai.alert==='calm'&&!c.occupation?.wanted&&!c.life?.alerted;
 // Allow an assault directly inside the perimeter even under fire.
 // Waiting companions pin their location but never monopolise city travel.
 const walking=()=>sites.find(s=>s.people.escort&&!s.people.escort.held);
 const canResume=id=>{const other=walking();return free()&&(!other||other.id===id)};
 for(const s of sites){
  const story=PRISON_STORIES[s.district],locks=CELLS.map(c=>s.at(c.x,c.gateZ+Math.sign(-12-c.gateZ)*.4));
  Object.assign(s,{story,name:story.name,variant:story.variant,exit:s.at(0,30),covert:s.at(-23,30),
   keys:s.at(-9,21),bell:s.at(8,10),fuse:s.at(-19,4),pa:s.at(...PA_LOCAL),locks,lock:locks[0],
   state:{escaped:0,complete:false},controls:[],near:false});
  s.people=createPrisonPeople(g,s);
  s.gates=installGates(g,s);
  s.shutters=installShutters(g,s);
  lookup.set(s.id,s)
 }
 const guards=prisonGuards(g,sites,finished,report,s=>s.state.fuse||!!g.city.compoundGenerators?.powerOff?.('prison',s.id));
 const workshop=prisonInfiltration(g,guards);
 const pa=prisonPA(g,guards);
 function report(s,runner){
  if(s.state.fuse||finished(s))return;
  s.state.alarm=true;
  if(runner){
   bus.emit('city:prisonAlarm',{id:s.id,district:s.district,pos:runner});
   toast('Prison alarm · Guards searching for escapees','warn')
  }else{
   bus.emit('city:fortAlarm',{id:s.id,district:s.district,pos:s.fuse.clone(),street:s.at(0,40),keep:(x,z)=>s.inside(x,z,3)});
   toast('Prison alarm · City on alert','warn')
  }
  save()
 }
 function sync(s){
  s.showYardKeys?.(!!roaming()&&!s.state.keys&&nearby(s)<75**2&&hasLocks(s));
  for(const q of s.people.prisoners)s.gates.setOpen(q.index,q.state!=='locked')
 }
 function distract(s,pos){
  play('impact_metal',pos,{volume:2,pitch:.72});
  guards.challenge(s,pos,pos===s.bell?3:1)
 }
 function controls(s){
  const q=s.state;
  const force=i=>!q.keys&&!(i===0&&(q.pick||q.bypass))&&!guards.cleared(s);
  function offer(key,text,hold,allowed,act,index){
   const cell=index!==undefined,pos=cell?s.locks[index]:s[key];
   const ok=item=>s.near&&p.alive&&p.mode==='walk'&&!p.carrying&&p.pos.distanceToSquared(pos)<2.3**2&&canResume(s.id)&&allowed(item);
   s.controls.push(p.addInteractable({id:s.id+'-'+key,kind:'prison',pos,text,hold,once:false,
    enabled(){
     this.deny=null;
     if(!ok(this))return false;
     if(cell){
      const loud=force(index),pick=index===0&&q.pick&&!q.keys&&!guards.cleared(s);
      this.text=(loud?'Force lock (loud)':pick?'Pick quietly':'Unlock quietly')+' · '+number(index)+(index?' · Runs to gate':' · '+s.name);
      this.hold=loud?2.5:(pick?3.4:hold)/(c.progression.has('wire')?1.3:1)
     }
     if(key==='fuse')this.hold=hold/(c.progression.has('wire')?1.3:1);
     return true
    },
    onUse(){this.deny=null;if(ok(this)&&!this.deny){act();sync(s);save()}}
   }))
  }
  workshop.attach(s,offer);
  pa.attach(s,offer);
  offer('keys','Take cell keys',.7,()=>!q.keys&&hasLocks(s),()=>{
   q.keys=true;play('ui_confirm',s.keys);toast(q.done||s.people.escort?'Cell keys · Open individual locks quietly':'Cell 01 · '+s.name+' · Back left')
  });
  offer('fuse','Cut the prison alarm wire',1.3,()=>!q.fuse&&!finished(s),()=>{
   q.fuse=true;play('wire_cut',s.fuse);toast('Prison radio cut · Guards can still see you')
  });
  offer('bell','Start a riot · Release the other cells',.9,()=>otherLocked(s),()=>{
   q.riot=true;s.people.release();distract(s,s.bell);
   for(let i=0;i<3;i++)play('impact_metal',s.bell,{volume:2,pitch:1.3,delay:i*.35});
   toast(q.done?'Cell block open':s.people.escort?'Cell block open · Escort '+s.name:'Cell block open · '+s.name+' still in 01')
  });
  for(const row of s.people.prisoners){
   const i=row.index,pos=s.locks[i];
   offer(i?'lock-'+i:'lock','Open cell',1.3,()=>row.state==='locked',()=>{
    if(!(i?s.people.releaseOne(i):s.people.follow(0)))return;
    if(force(i)){q.forced=true;distract(s,pos)}
    play('cage_open',pos);
    if(i)toast('Cell '+number(i)+' · Cover the main gate');
    else{
     workshop.opened(s);
     g.ui?.subtitle?.(s.name,s.story.progress,5);
     toast('Escort '+s.name+' on foot · Either gate')
    }
   },i)
  }
 }
 // Escape events follow real movement. Neither a raised latch nor a
 // snapshot restore can pay. Derive totals from the saved people themselves.
 bus.on('city:prisonEscape',({site,index,escort})=>{
  const s=lookup.get(site);
  if(!s||s.people.prisoners[index]?.state!=='escaped'||escort!==(index===0))return;
  const q=s.state,out=count(s);
  if(out<=q.escaped)return;
  q.escaped=out;q.complete=out===CELLS.length;
  if(escort){
   q.done=true;q.clean=!q.alarm&&!guards.fatal(s);
   const paid=c.progression.award('prison:'+s.id,{district:s.district,xp:q.clean?400:300,rep:2});
   const intel=q.clean&&paid&&c.war?.list?.(s.district).find(t=>!c.war.known(t.id));
   if(intel)c.war.know(intel.id);
   toast(s.name+' safe'+(intel?' · '+intel.label+' marked':q.clean?' · Clean rescue':''),'good');
   g.ui?.subtitle?.(s.name,s.story.freed,5)
  }
  const running=s.people.prisoners.some(row=>row.state==='running');
  if(q.complete){
   c.progression.award('prison-block:'+s.id,{district:s.district,xp:120,rep:1});
   toast(s.story.title+' · '+tally(q),'good')
  }else if(!escort&&!running&&s.near)toast((q.riot?'Breakout clear · ':'Through the main gate · ')+tally(q),'good');
  // A single pending save for a wave instead of one full save per runner.
  if(escort||!running)save()
 });
 function detach(s){for(const remove of s.controls)remove();s.controls.length=0;s.near=false}
 bus.on('reset',()=>{workshop.reset();pa.reset();sites.forEach(s=>{detach(s);sync(s)})});
 function restore(data){
  workshop.reset();pa.reset();
  guards.restore(data?.guards);
  for(const s of sites){
   detach(s);
   const row=data?.sites?.[s.id];
   s.state=Object.fromEntries(flags.map(k=>[k,row?.[k]===true]));
   s.people.restore(row?.people);
   s.state.done=s.people.prisoners[0].state==='escaped';
   s.state.escaped=count(s);
   s.state.complete=s.state.escaped===CELLS.length;
   sync(s)
  }
 }
 function snapshot(){
  return {guards:guards.snapshot(),sites:Object.fromEntries(sites.map(s=>[s.id,{...s.state,people:s.people.snapshot()}]))}
 }
 function update(dt){
  const on=!!roaming();
  guards.update(dt,on);
  pa.update(dt);
  for(const s of sites){
   const d=nearby(s);
   s.gates.setVisible(d<210**2);
   s.showYardKeys?.(on&&!s.state.keys&&d<75**2&&hasLocks(s));
   const escort=s.people.escort;
   checkGate(s,on||!!escort);
   if(escort&&!escort.held&&escort.pos.distanceToSquared(p.pos)>140**2){
    s.people.hold();toast(s.name+' is waiting · Marked on the map')
   }
   s.people.update(dt,on);
   workshop.update(s,dt,on&&d<=65**2);
   if(!on||d>65**2){if(s.near)detach(s);continue}
   if(!s.near&&d<55**2&&free()&&(calm()||s.state.briefed||s.inside(p.pos.x,p.pos.z))){
    s.near=true;controls(s);
    if(!s.state.briefed&&calm()){
     s.state.briefed=true;
     toast(s.story.title+' · '+s.name+' · '+s.story.role);
     g.ui?.subtitle?.('Neighbour',s.story.brief,5);save()
    }
   }
  }
 }
 function target(){
  if(!roaming())return null;
  const s=walking()||sites.find(s=>s.near&&!finished(s));
  if(!s||!canResume(s.id)||!s.people.escort&&c.pin?.prison&&c.pin.prison!==s.id)return null;
  const escort=s.people.escort;
  const guide=(q,label)=>({...point(q,label),prison:s.id});
  if(escort){
   if(escort.held||escort.pos.distanceToSquared(p.pos)>9**2)return guide(escort.pos,'Return to '+s.name);
   const gate=s.exit.distanceToSquared(p.pos)<s.covert.distanceToSquared(p.pos)?s.exit:s.covert;
   return guide(gate,'Lead '+s.name+' through either gate')
  }
  if(s.state.done){
   const next=s.people.prisoners.find(row=>row.state==='locked');
   if(!next)return guide(s.exit,'Cover the main gate · '+tally(s.state));
   if(!s.state.keys&&!guards.cleared(s))return guide(s.keys,'Take keys or ring yard bell · '+tally(s.state));
   return guide(s.locks[next.index],'Open cell '+number(next.index)+' or ring yard bell · '+tally(s.state))
  }
  const hint=workshop.goal(s);
  if(hint)return guide(...hint);
  if(!s.state.keys&&!s.state.bypass&&!s.state.pick&&!guards.cleared(s))return guide(s.keys,'Steal keys or force cell 01 · '+s.name);
  return guide(s.lock,s.name+' · Cell 01')
 }
 return {sites,guards,pa,restricted:guards.restricted,canResume,update,restore,snapshot,target,
  get active(){return !!walking()},
  get locations(){
   if(!roaming())return sites.map(closed);
   return sites.map(s=>{
    const {id,district,name,story,state:q}=s,e=s.people.escort;
    return {id,district,name,...point(e?.pos||s.exit,story.title),
     status:q.complete?'Rescued':e?.held?'Waiting':e?'Escort':q.escaped?tally(q):'Prison',
     summary:q.complete?tally(q):q.done?name+' safe · '+(otherLocked(s)?'Unlock other cells or ring the yard bell.':'Cover the main gate.'):
      e?'Take '+name+' through either gate · '+tally(q):
      name+' · '+story.role+' · Steal keys, force cell 01 or start a riot as cover.'}
   })
  }
 }
}

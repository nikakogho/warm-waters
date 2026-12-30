// A break-in is local. No chapter ownership, campaign-wide alarm, or change
// to which army posts must fall for district liberation.
import {prisonGuards} from './prison-guards.js';
import {createPrisonPeople} from './prison-people.js';
import {installGates,CELLS} from './prison-hall.js';
import {installShutters} from './prison-shutters.js';
import {PRISON_STORIES} from './prison-stories.js';

const flags=['keys','fuse','riot','alarm','forced','done','briefed','clean'];
const point=(q,label)=>({x:q.x,z:q.z,label});
const finished=s=>s.state.done&&s.state.riot;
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
 const free=()=>roaming()&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!c.smuggling?.active&&!['loaded','across'].includes(c.smuggling?.phase)&&
  !c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active&&!c.ambush?.active;
 const calm=()=>g.ai.alert==='calm'&&!c.occupation?.wanted&&!c.life?.alerted;
 // Allow an assault directly inside the perimeter even under fire.
 // Waiting companions pin their location but never monopolise city travel.
 const walking=()=>sites.find(s=>s.people.escort&&!s.people.escort.held);
 const canResume=id=>{const other=walking();return free()&&(!other||other.id===id)};
 for(const s of sites){
  const story=PRISON_STORIES[s.district],cell=CELLS[0];
  Object.assign(s,{story,name:story.name,variant:story.variant,exit:s.at(0,30),covert:s.at(-23,30),
   keys:s.at(-9,21),bell:s.at(8,10),fuse:s.at(-19,4),lock:s.at(cell.x,cell.gateZ+.4),
   state:{},controls:[],near:false});
  s.people=createPrisonPeople(g,s);
  s.gates=installGates(g,s);
  s.shutters=installShutters(g,s);
  lookup.set(s.id,s)
 }
 const guards=prisonGuards(g,sites,finished,report,s=>s.state.fuse);
 function report(s){
  if(s.state.fuse||finished(s))return;
  s.state.alarm=true;
  bus.emit('city:fortAlarm',{id:s.id,district:s.district,pos:s.fuse.clone()});
  toast('Prison alarm · Patrols called to the yard','warn');save()
 }
 function sync(s){
  s.showYardKeys?.(!!roaming()&&!s.state.keys&&nearby(s)<75**2);
  for(const q of s.people.prisoners)s.gates.setOpen(q.index,q.state!=='locked')
 }
 function distract(s,pos){
  play('impact_metal',pos,{volume:2,pitch:.72});
  guards.challenge(s,pos)
 }
 function controls(s){
  const q=s.state;
  function offer(key,text,hold,allowed,act){
   const pos=s[key];
   const ok=()=>s.near&&p.alive&&p.mode==='walk'&&!p.carrying&&p.pos.distanceToSquared(pos)<2.3**2&&canResume(s.id)&&allowed();
   s.controls.push(p.addInteractable({id:s.id+'-'+key,kind:'prison',pos,text,hold,once:false,
    enabled(){
     if(!ok())return false;
     if(key==='lock'){
      const force=!q.keys&&!guards.cleared(s);
      this.text=(force?'Force lock (loud)':'Open cell')+' · '+s.name;
      this.hold=force?2.5:1.3
     }
     if(key==='fuse'||key==='lock'&&this.hold!==2.5)this.hold=hold/(c.progression.has('wire')?1.3:1);
     return true
    },
    onUse(){if(ok()){act();sync(s);save()}}
   }))
  }
  offer('keys','Take cell keys',.7,()=>!q.keys&&!q.done&&!s.people.escort,()=>{
   q.keys=true;play('ui_confirm',s.keys);toast('Cell 01 · '+s.name+' · Back left')
  });
  offer('fuse','Cut the prison alarm wire',1.3,()=>!q.fuse&&!finished(s),()=>{
   q.fuse=true;play('wire_cut',s.fuse);toast('Prison radio cut · Guards can still see you')
  });
  offer('bell','Start a riot · Release the other cells',.9,()=>!q.riot,()=>{
   q.riot=true;s.people.release();distract(s,s.bell);
   for(let i=0;i<3;i++)play('impact_metal',s.bell,{volume:2,pitch:1.3,delay:i*.35});
   toast(q.done?'Cell block open':'Cell block open · '+s.name+(s.people.escort?' is with you':' still in 01'))
  });
  offer('lock','Open cell',1.3,()=>!q.done&&!s.people.escort,()=>{
   if(!s.people.follow(0))return;
   if(!q.keys&&!guards.cleared(s)){q.forced=true;distract(s,s.lock)}
   play('cage_open',s.lock);g.ui?.subtitle?.(s.name,s.story.progress,5);
   toast('Escort '+s.name+' on foot · Either gate')
  })
 }
 bus.on('city:prisonEscape',({site,index,escort})=>{
  const s=lookup.get(site);
  if(!s||!escort||index!==0||s.state.done||s.people.prisoners[0].state!=='escaped')return;
  const q=s.state;
  q.done=true;q.clean=!q.alarm&&!guards.fatal(s);
  const paid=c.progression.award('prison:'+s.id,{district:s.district,xp:q.clean?400:300,rep:2});
  const intel=q.clean&&paid&&c.war?.list?.(s.district).find(t=>!c.war.known(t.id));
  if(intel)c.war.know(intel.id);
  toast(s.name+' safe'+(intel?' · '+intel.label+' marked':q.clean?' · Clean rescue':''),'good');
  g.ui?.subtitle?.(s.name,s.story.freed,5);save()
 });
 function detach(s){for(const remove of s.controls)remove();s.controls.length=0;s.near=false}
 bus.on('reset',()=>sites.forEach(s=>{detach(s);sync(s)}));
 function restore(data){
  guards.restore(data?.guards);
  for(const s of sites){
   detach(s);
   const row=data?.sites?.[s.id];
   s.state=Object.fromEntries(flags.map(k=>[k,row?.[k]===true]));
   s.people.restore(row?.people);
   sync(s)
  }
 }
 function snapshot(){
  return {guards:guards.snapshot(),sites:Object.fromEntries(sites.map(s=>[s.id,{...s.state,people:s.people.snapshot()}]))}
 }
 function update(dt){
  const on=!!roaming();
  guards.update(dt,on);
  for(const s of sites){
   const d=nearby(s);
   s.gates.setVisible(d<210**2);
   s.showYardKeys?.(on&&!s.state.keys&&d<75**2);
   const escort=s.people.escort;
   checkGate(s,on||!!escort);
   if(escort&&!escort.held&&escort.pos.distanceToSquared(p.pos)>140**2){
    s.people.hold();toast(s.name+' is waiting · Marked on the map')
   }
   s.people.update(dt,on);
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
  if(s.state.done)return guide(s.bell,'Release the other cells');
  if(!s.state.keys&&!guards.cleared(s)&&!s.state.riot)return guide(s.keys,'Steal keys or force cell 01 · '+s.name);
  return guide(s.lock,s.name+' · Cell 01')
 }
 return {sites,guards,restricted:guards.restricted,canResume,update,restore,snapshot,target,
  get active(){return !!walking()},
  get locations(){
   if(!roaming())return sites.map(closed);
   return sites.map(s=>{
    const {id,district,name,story,state:q}=s,e=s.people.escort;
    return {id,district,name,...point(e?.pos||s.exit,story.title),
     status:q.done?'Rescued':e?.held?'Waiting':e?'Escort':'Prison',
     summary:q.done?name+' safe'+(q.riot?' · Cell block open':' · Others still inside'):e?'Take '+name+' through either gate.':
      name+' · '+story.role+' · Steal keys, force cell 01 or start a riot as cover.'}
   })
  }
 }
}

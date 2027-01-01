import {keyState,advanceKey,keyOptions,chooseKey,gap} from './key-state.js';
import {keyStops,keyPreview,keyNotices,reconcileKeyPin} from './key-leads.js';
import {SITE} from './key-site.js';
export function keyVisit(g,keyCars,keyPeople,keyReview){
 const {city:c,player:p,world:w}=g;
 if(!w.uptown?.survey){
  let archive;
  return {locations:[],snapshot:()=>archive,restore(data){archive=data}}
 }
 const s=keyState(),here=()=>[p.pos.x,p.pos.z];
 const inCity=()=>!g.replayId&&g.mission?.id==='stairs'&&g.story?.roaming&&!c.chapters?.running;
 const roaming=()=>inCity()&&c.chapters?.finished('mast');
 const paired=()=>c.chapters?.finished('rustaveli')&&c.chapters?.finished('mast');
 const blocker=()=>c.activities?.summary?.()?'Finish the request or return it with M → R → Delete → Enter.':
  c.bases?.active||c.prisons?.active?'Complete the active operation first.':
  c.deadLetter?.active?'Finish Dead Letter first.':
  c.fatherRide?.active||c.extraction?.active?'Finish the passenger trip first.':
  g.metro?.active||c.funicular?.active?'Leave the transport first.':
  c.boxing?.active?'Finish sparring first.':'';
 const available=()=>roaming()&&!blocker();
 const walking=()=>p.alive&&p.grounded&&p.mode==='walk'&&!p.handsBusy;
 const save=()=>c.requestSave?.();
 const say=(who,line)=>g.ui.subtitle(who,line,7);
 const toast=line=>g.ui.toast(line);
 let cars,people,review,actions=[],distant=false,notice=keyNotices(g,s,available),sleeping=false;
 let lastPin,lastPhase,lastYield;
 function trackPin(){
  // Sleeping visits and long journeys to the desk must not rebuild the
  // entire list on each tick. Only the officer waypoint can walk away.
  const pin=c.pin;
  if(pin===lastPin&&s.phase===lastPhase&&s.review.yielded===lastYield&&pin?.secondKey!=='escort')return;
  lastPin=pin;lastPhase=s.phase;lastYield=s.review.yielded;
  reconcileKeyPin(c,locations)
 }
 function announce(id,before){
  if(id==='read'){
   say('Tako','Same trick as the baths. Our driver gets turned away. Lieutenant Anton Sokolov signs himself a wedding car.');
   g.ui.note({title:'Hire order 47 · Driver’s copy',author:'Paid in full · Wedding party departs at closing',
    body:'47   Red sports coupé. Two keys issued to the hired driver.\n\n47   Exception for official transport. Assigned to myself until closing.\nLt Anton Sokolov, Requisitions\nEndorsed by Col Viktor Sokolov, his father.\n\n11 other claims await review. To retain authority, the commander must certify disputed orders in person.'});
   toast(paired()?'Radio for a review or publish the order at the appointment':'Dispatch pair unavailable · Publish at the appointment')
  }
  if(id==='recall')say('Wheel operator',s.phase==='drive'?'Dispatch heard you. The lieutenant will stop on his next lap.':'He expects a formal review. If you take him, bring him to our contact on foot.');
  if(id==='take'){
   say('Lt Sokolov',before==='yielded'?'All right. Just let me call my father.':'You expect me to walk? My father always sends a car.');
   toast('M → Story & jobs · Bring the officer alive')
  }
  if(id==='deliver')g.ui.note({title:'One signature before closing',author:'Col Viktor Sokolov · District Transport',
   body:(s.car==='ok'?'Return both keys to the driver.':'Send my staff car for the couple.')+' The other eleven claims stay open.\n\nOr grant all drivers a hearing. The couple walk home. A hearing promises no payment.\n\nRelease my son alive on signature.'});
  if(id==='deliver')say('Contact','One order before closing. Give them a ride now, or they walk home and all the drivers get a hearing. No promise of payment.');
  if(s.outcome)g.ui.note({title:id==='publish'?'Exception suspended':'Order signed · V. Sokolov',author:'District Transport',
   body:({keys:'The hired driver gets both keys back. The wedding party can leave.',staff:'The couple have the use of my staff car.',hearing:'Register every driver for the hearing. The couple walk home.',published:s.dead?'The lieutenant is dead. The disputed order remains on file.':'Lt Sokolov must join the public queue.'})[s.outcome]+'\n\nEleven other claims require my personal certification.'});
  if(id==='return')say('Contact',s.outcome==='keys'?'Signed. The driver has his keys. Let the lieutenant go.':'Signed. The colonel sent his own car. Let the lieutenant go.');
  if(id==='hearing')say('Contact','Signed. The couple are walking home. Bring the other drivers in and release the lieutenant.');
  if(id==='publish')say('Tako',s.dead?'Lieutenant deceased. His father still has to defend that signature.':'His exception is suspended. He can stand in line like everybody else.')
 }
 function options(){
  if(!s.outcome)return keyOptions(s,SITE,paired());
  const all=review?.targets?.()||[review?.target?.()];
  return all.filter(Boolean).map((o,i)=>({...o,id:'review'+i}))
 }
 // Use the normal interaction selector. Re-register only when the available
 // physical targets change. The player owns the press latch and sight check.
 function sync(){
  const list=options();
  if(actions.length!==list.length||list.some((o,i)=>actions[i].id!==o.id||actions[i].label!==o.label)){
   for(const a of actions)a.remove();
   actions=list.map(({id,label})=>{
    const pos=new g.THREE.Vector3();
    const remove=p.addInteractable({kind:'secondKey',id,pos,text:label,once:false,radius:2.2,
     enabled:()=>walking()&&available(),
     onUse(){
      if(!walking()||!available())return;
      const item=options().find(o=>o.id===id&&o.label===label);
      if(!item||gap(here(),item.at)>2.25)return;
      if(item.use)item.use();
      else{
       const before=s.phase;
       if(chooseKey(s,SITE,id,paired(),here()))announce(id,before)
      }
      reconcileKeyPin(c,locations);sync();save()
     }});
    return {id,label,pos,remove}
   })
  }
  list.forEach(({at:[x,z]},i)=>{
   const pos=actions[i].pos;
   if(pos.x!==x||pos.z!==z)pos.set(x,w.groundAt(x,z),z)
  })
 }
 g.bus.on('reset',()=>{actions=[];notice=keyNotices(g,s,available);distant=false});
 function snapshot(){
  cars?.snapshot?.();people?.snapshot?.();review?.snapshot?.();
  return keyState(s)
 }
 function restore(data){
  Object.assign(s,keyState(data));
  cars?.restore?.();people?.restore?.();review?.restore?.();
  notice=keyNotices(g,s,available);distant=false;sleeping=false;lastPin=null
 }
 function update(dt){
  if(dt<=0||!roaming())return;
  notice(dt);
  // Suspend the appointment outside its streaming radius. Give every
  // renderer one last update to unregister the actors before sleeping.
  const remote=gap(here(),SITE.desk)>345&&gap(here(),s.foot)>180;
  if(remote&&(!cars&&!s.outcome&&!['custody','exchange'].includes(s.phase)||sleeping)){
   if(s.outcome)s.after+=dt;
   trackPin();
   return
  }
  sleeping=remote;
  if(!cars){
   cars=keyCars(g,SITE,s);people=keyPeople(g,SITE,s);review=keyReview(g,SITE,s)
  }
  const before=s.phase,car=s.car,escort=s.escort;
  cars.update(dt,remote);
  if(before==='drive'&&s.phase==='visit'){s.remaining=45;s.visits++}
  advanceKey(s,dt);people.update(dt);review.update(dt);
  if(s.phase==='dead')s.dead=true;
  if((s.phase==='custody'||s.phase==='exchange')&&gap(here(),s.foot)>65){
   s.phase='yielded';toast('No agreement signed · Return to the officer or publish at the desk')
  }
  if(s.phase!==before||s.car!==car||s.escort!==escort){
   if(gap(here(),SITE.desk)<120){
    if(s.phase==='drive')toast('Appointment missed · Next visit after one lap');
    if(s.phase==='dead')toast('Officer dead · Live exchange lost. The signed order can still be published.');
    if(s.phase==='yielded')toast(s.read?'Officer yielded · Take custody in person':'Officer yielded · Identify him at the hire desk');
    if(s.phase==='recalled')toast('Dispatch review · Meet the officer beside the car')
   }
   save()
  }
  trackPin();
  if(s.phase==='custody'){
   const far=gap(here(),s.foot)>9;
   if(far&&!distant)toast('Officer separated · Find him on the map');
   distant=far
  }
  sync()
 }
 const pin=([x,z],label)=>({x,z,label});
 function locations(){
  if(!roaming())return [];
  const stops=s.outcome?[review?.location?.()].filter(Boolean):keyStops(s,paired());
  const reason=blocker();
  return reason?stops.map(q=>({...q,status:'On hold',summary:reason})):stops
 }
 function target(){
  if(!roaming()||c.pin)return null;
  if(s.phase==='custody')return gap(here(),s.foot)>9?pin(s.foot,'Return to the officer'):pin(SITE.contact,'Bring the officer alive');
  if(s.phase==='exchange')return {...pin(SITE.contact,'The Second Key'),prompt:'Choose one · Brass keys for a ride · Paper forms for a hearing'};
  if(s.read&&!s.outcome&&gap(here(),SITE.desk)<75&&available()){
   if(s.phase==='yielded'||s.phase==='recalled')return pin(s.foot,'Lt Sokolov · E to take custody');
   if(s.phase==='dead')return pin(SITE.publish,'Publish the signed exception');
   if(s.requested)return pin(SITE.stop,'Dispatch review · Next lap');
   return {...pin(SITE.desk,'The Second Key'),prompt:paired()?'Dispatch radio for review · Red stand to publish at the appointment':'Red stand · Publish at the appointment'}
  }
  return null
 }
 return {update,snapshot,restore,target,
  get preview(){return inCity()?keyPreview(s,c.chapters?.finished('mast')):[]},
  get lead(){
   if(!inCity()||s.review.result)return '';
   if(!roaming())return 'The Second Key after One More Turn';
   if(!s.outcome)return s.read?'The Second Key':'The Second Key · Wedding hire';
   if(!s.review.accepted)return s.after<8?'In Person · Contact pending':'In Person · Meet the contact';
   return s.review.yielded?'In Person · Secure Sokolov':'In Person · Granit annex'
  },get review(){return review},get people(){return people},get cars(){return cars},get locations(){return locations()},
  get active(){return ['custody','exchange'].includes(s.phase)}}
}

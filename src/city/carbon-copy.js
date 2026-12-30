import {Vector3} from 'three';
import {installKerbside} from './kerbside-print.js';
import {along} from './survey-sites.js';
import {passengerApproach,passengerDoor,stepPassenger,leaveKerb} from './ride-walk.js';

const receipt='ride:carbon';
const near=(a,b,d)=>a.distanceToSquared(b)<d*d;
const pin=(p,label)=>({x:p.x,z:p.z,label,extraction:true});
const stopped=k=>k.body.speed<.4&&k.body.U.y>.8;
const usable=k=>k&&!k.m?.temporary&&!k.wreck&&!k.burning&&!k.body.dead&&!k.mount;

export function installExtraction(g){
 const {world:w,city:c,player:p,vehicles:f,bus}=g,u=w.uptown;
 const done=()=>c.progression.claimed(receipt);
 if(!u?.survey||!u.roads?.[0]||!f?.board){
  let archive;
  return {snapshot:()=>archive,restore:s=>{archive=s},
   get unlisted(){return !!archive?.ready&&!archive.recorded&&!archive.reported&&done()}}
 }
 const street=installKerbside(g);
 const point=(s,d)=>{
  const [x,z]=along(u.roads[0],s,d);return new Vector3(x,w.groundAt(x,z),z)
 };
 const pickup=point(1660,-11),end=point(1360,-8),stop=pickup.clone();
 const home=pin(end,'Natia · South of the van bay');
 const lane=u.lanes?.find(l=>l.label==='Griboedov South')?.points;
 const detour=lane?.[Math.floor(lane.length/2)];
 const back=detour&&{x:detour[0],z:detour[1],label:'Natia · Griboedov South',extraction:true,detour:true};
 const calm=()=>g.ai.alert==='calm'&&!c.life.alerted&&!c.occupation.wanted&&!c.occupation.inspection?.active;
 const available=()=>!c.bases?.active&&!c.prisons?.active&&!c.deadLetter?.active&&g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.running&&!g.metro?.active&&
  !c.funicular?.active&&!c.boxing?.active&&!c.fatherRide?.active&&!c.activities?.summary?.()&&
  c.smuggling?.phase!=='loaded'&&c.smuggling?.phase!=='across';
 const save=()=>c.requestSave?.();
 let ready=false,recorded=false,reported=false,actor=null,car=null,approach=null,walk=[],rest=false,aboard=false;
 let pending,retry=0,warning=false;
 const clearPin=()=>{if(c.pin?.extraction){c.pin=null;c.footpath=null}};
 const say=line=>g.ui.subtitle('Natia',line,5);
 function spawn(){
  actor=g.actors.spawn('civilian',{variant:1,id:'ride-natia'});
  actor.root.name='Natia · Carbon Copy';actor.root.position.copy(stop);
  actor.setWeaponVisible(false);actor.play('wave')
 }
 function reset(){
  if(aboard&&f.riding(actor))f.alight(car,{force:true});
  actor?.dispose();actor=car=approach=null;stop.copy(pickup);
  walk=[];aboard=rest=warning=false;retry=0;clearPin()
 }
 function unlock(){
  if(ready||done())return;
  ready=true;
  g.ui.toast('Carbon Copy · The radio courier needs a lift on Rustaveli [M]');
  save()
 }
 bus.on('city:parcelRescued',q=>{if(q.district==='rustaveli'&&q.reason)unlock()});
 const scrutiny=(k,post)=>aboard&&car===k&&post==='camera';
 bus.on('city:inspection',q=>{
  if(!aboard||q.post!=='camera'||q.car!==car.id)return;
  if(q.stage==='cleared'&&!q.manifest){
   recorded=true;save();g.ui.toast('Natia’s name recorded · The road is open');
   say('Two copies. One for the checkpoint, one for the house searches.')
  }else if(q.stage==='refused'){
   reported=true;save()
  }
 });
 bus.on('vehicle:alight',({actor:a,pos,why})=>{
  if(a!==actor||!actor)return;
  aboard=false;stop.copy(pos);clearPin();
  if(why==='left')say('I’ll wait here. One short honk when you’re ready.')
 });
 bus.on('reset',reset);
 function canBoard(k){return usable(k)&&!f.canBoard(k,actor,{far:true})}
 bus.on('vehicle:horn',({id})=>{
  const k=f.mine;
  if(!actor||aboard||approach||rest||walk.length||!available()||!p.alive||!calm()||
     !canBoard(k)||k.id!==id||car&&k!==car||!stopped(k)||!near(k.body.pos,stop,9))return;
  const path=passengerApproach(g,k,actor.root.position);
  if(!path){g.ui.toast('Natia · Give me room by the passenger door');return}
  approach=k;walk=path;actor.play('idle')
 });
 function embark(k){
  if(!near(passengerDoor(g,k),actor.root.position,.8)||!f.board(k,actor,{who:'natia'})){
   walk=[stop.clone()];return
  }
  aboard=true;car=k;clearPin();c.pin=home;c.footpath=null;
  say(recorded||reported||c.territories?.liberated?.('rustaveli')?
   'The van bay. Drop me just past it.':'They’ll take my name at the checkpoint. Pin Griboedov South on the map to go around.');
  save()
 }
 function finish(){
  if(!f.alight(car)){retry=2;g.ui.toast('Natia · Pull forward to a clear kerb');return}
  const clean=!recorded&&!reported;
  walk=leaveKerb(g,car,actor.root.position);rest=true;car=null;clearPin();
  c.progression.award(receipt,{district:'rustaveli',xp:clean?150:100,rep:clean?3:1});
  g.ui.toast(clean?'Carbon Copy · Unlisted · 150 XP':'Carbon Copy · Courier safe · 100 XP','good');
  say(clean&&!c.progression.claimed('mission:rustaveli')?'The dispatch desk uses Blue Four. You didn’t hear it from me.':
   recorded&&!c.progression.claimed('mission:rustaveli')?'Watch the next car they stop. Sometimes a guard walks over from dispatch.':
   clean?'That’s my stop. Same run tomorrow. They still don’t know my name.':
   'I’ll have to change routes. Tell the others to use the back door.');
  save()
 }
 function resume(s){
  if(!s||!ready||done()||!available()||!Array.isArray(s.at)||s.at.length!==3||!s.at.every(Number.isFinite))return;
  const k=f.cars.find(a=>a.id===s.id),q=new Vector3().fromArray(s.at);
  if(!usable(k)||!near(k.body.pos,q,12)||!near(p.pos,q,36))return;
  car=k;stop.copy(q);spawn()
 }
 function update(dt){
  street?.(dt);
  if(dt<=0||!p.alive)return;
  if(c.smuggling?.phase==='delivered')unlock();
  if(pending){resume(pending);pending=null}
  if(!ready)return;
  if(rest){
   if(!near(stop,p.pos,40)){reset();return}
   stepPassenger(actor,walk,p.pos,dt);return
  }
  if(done())return;
  const open=available();
  if(car&&(!usable(car)||!open)){
   // A wreck or another operation ends the attempt, not the courier.
   // Keep her at the kerb until the player leaves the area.
   if(aboard&&f.riding(actor))f.alight(car,{force:true});
   stop.copy(actor.root.position);walk=[];rest=true;aboard=false;
   actor.play(usable(car)?'idle':'panic');
   car=null;clearPin();save();return
  }
  if(!open||!near(p.pos,aboard?car.body.pos:stop,38)){
   if(actor||car)reset();return
  }
  if(aboard){
   if(f.mine!==car||p.mode!=='drive')return;
   if(back&&c.pin?.extraction&&c.pin.detour&&Math.hypot(p.pos.x-back.x,p.pos.z-back.z)<14)clearPin();
   if(!c.pin&&!near(car.body.pos,end,11))c.pin=home;
   if(!reported&&!recorded&&c.occupation.wanted&&c.occupation.trackedPlate===car.id){
    reported=true;save();g.ui.toast('Natia · Plate reported. Lose the search before the drop.','warn')
   }
   if(!warning&&!recorded&&!reported&&!c.pin?.detour&&!c.territories?.liberated?.('rustaveli')&&near(car.body.pos,pickup,100)&&!near(car.body.pos,pickup,28)){
    warning=true;
    g.ui.toast('Inspection records Natia · Pin Griboedov South [M] to go around')
   }
   retry-=dt;
   if(retry<=0&&near(car.body.pos,end,10)&&stopped(car)&&calm())finish();
   return
  }
  if(!actor){
   if(!near(p.pos,stop,30)||!calm())return;
   spawn()
  }
  if(approach&&(!calm()||f.mine!==approach||!canBoard(approach)||!stopped(approach))){
   approach=null;walk=[stop.clone()]
  }
  stepPassenger(actor,walk,p.pos,dt);
  if(approach&&!walk.length){const k=approach;approach=null;embark(k)}
 }
 function prompt(){
  if(!actor||rest||!available())return;
  if(aboard){
   if(near(car.body.pos,end,10))return {...home,prompt:calm()?'Natia · Stop at a clear kerb':'Natia · Lose the search first'};
   return
  }
  if(!near(p.pos,stop,13)||!calm())return;
  const k=f.mine;
  return {...pin(stop,'Natia'),prompt:approach?'Natia · Wait for me':car&&k!==car?'Natia · Return to the same vehicle':
   !usable(k)?'Natia · Bring a vehicle with a spare seat':!near(k.body.pos,stop,9)||!stopped(k)?'Natia · Pull over beside me':
   !canBoard(k)?'Natia · I need a free seat':car?'[H] Call Natia back':'[H] Take Natia past the checkpoint'}
 }
 function locations(){
  if(!ready||rest||done()||!available())return [];
  if(!aboard)return [{...pin(stop,car?'Natia · Waiting':'Natia · Carbon Copy'),status:'Courier extraction',
   summary:car?'Return with the same vehicle and honk [H].':'Pull over and honk [H]. A routine search records her name. A clean ride earns 50 extra XP.'}];
  const list=[{...home,status:'Carbon Copy',summary:'Stop past the van bay on a quiet street. The direct route crosses the checkpoint.'}];
  if(back&&!recorded&&!reported)list.push({...back,status:'Detour',summary:'Pin this crossing to skirt the sentries via Griboedov and Besiki.'});
  return list
 }
 return {update,prompt,scrutiny,get active(){return !!car},get aboard(){return aboard},get recorded(){return recorded},
  get unlisted(){return ready&&!recorded&&!reported&&done()},
  target:()=>aboard?home:pin(stop,'Natia · Return to your ride'),get locations(){return locations()},
  snapshot:()=>({ready,recorded,reported,ride:car?{id:car.id,at:(aboard?passengerDoor(g,car):stop).toArray()}:null}),
  restore(s){reset();ready=!!s?.ready||c.smuggling?.phase==='delivered';recorded=!!s?.recorded;reported=!!s?.reported;pending=s?.ride}}
}

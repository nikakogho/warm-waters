import {installAvenue} from './avenue.js';
import {createStage} from './operation.js';
import {crossed} from './doorsteps.js';
import {callBoxes} from './call-box.js';
import {trips,tripName,tripLabel,tripKey,departureURL} from './trips.js';

// A visitor can read the gate even before the corresponding story lead.
const notices={
 cups:['A scrap of paper in the door','The bell is broken again. If you find the door bolted, wait for my call.\n\nNanuli'],
 vera:['Parks department','Service gate closed for lawn maintenance. Staff must use the entrance by the bar and show their pass.'],
 rustaveli:['Dispatch office','No visitors during the change of shift. Leave outgoing mail with the clerk at the book stalls.']
};
export function installChapters(g){
 const board=callBoxes(g);
 const boards=trips.map(t=>{
  const [x,z]=g.world.uptown?.chapters?.[t.id]||[t.x,t.z];
  const at={...t,x,z,label:tripLabel(t,g.world.uptown?.survey)};return {...at,...board(at)}
 });
 const dist=t=>Math.hypot(g.player.pos.x-t.x,g.player.pos.z-t.z);
 let done=[],pending=null,away=null,saveTimer=0,conduct=[],storedMast;
 const returnView=()=>{
  const entry=away&&boards.find(t=>t.id===away)?.entry;
  return entry?{exitYaw:entry.yaw+Math.PI}:{}
 };
 const current=()=>g.mission.id==='stairs'&&g.story.roaming&&!away?boards.find(t=>!done.includes(t.id)):null;
 // Local operations live in the city and share the existing mission receipts.
 const u=g.world.uptown;
 function finish(id){
  if(current()?.id!==id)return;
  if(g.replayId===id)return g.city.finishReplay(id);
  done.push(id);pending=id;g.city.war?.unlock?.(id);
  g.city.pin=null;g.city.footpath=null;
  g.city.requestSave?.()
 }
 const avenue=u?.survey&&u.roads&&g.scene&&u.ground?installAvenue(g,()=>finish('rustaveli')):null;
 const kitchen=u?.installKitchen?.(g,()=>finish('cups'));
 const shelter=u?.installShelter?.(g,()=>finish('vera'));
 const mast=u?.installMastStory?.(g,()=>finish('mast'));
 const local={cups:kitchen,vera:shelter,rustaveli:avenue,mast};
 const running=()=>kitchen?.running?kitchen:shelter?.running?shelter:avenue?.running?avenue:mast?.running?mast:null;
 const revisit=t=>t.id==='vera'&&!!shelter&&!shelter.inside&&(shelter.running||done.includes('vera')&&!running());
 const stage=createStage(g,data=>{
  g.city.chapters.restore(data.chapters);
  const pose=data.checkpoint.player;
  if(Number.isFinite(pose.yaw))g.player.yaw=pose.yaw;
  if(Number.isFinite(pose.pitch))g.player.pitch=pose.pitch;
  g.city.requestSave()
 });
 // A request is optional. Show the way back to it before anyone holds E
 // on a departure that cannot start, including walk-through entrances.
 const requestCue='Finish or return the current request · M → R';
 const escortCue=()=>g.city.secondKey?.active?'Finish the handover or walk away first':g.city.honestFrame?.active?'Deliver the cloth roll first':g.city.bases?.active?'Carry the prototype out first':'Get the prisoner to safety first';
 const escort=()=>g.city.bases?.active||g.city.prisons?.active||g.city.secondKey?.active||g.city.honestFrame?.active;
 const onRequest=()=>!!g.city.activities?.snapshot().active;
 function blocked(revisit=false){
  if(escort()){g.ui.toast(escortCue(),'warn');return true}
  if(revisit||!onRequest())return false;
  g.ui.toast(requestCue,'warn');return true
 }
 // Preview the same force that go() commits. A shelter revisit does not
 // start a fresh chapter, even when the district outside has changed.
 function pressure(t){
  const war=g.city.war;
  if(!war?.active||revisit(t))return '';
  const force=war.force(t.id);
  return force>=1.08?' · Locks in '+force.toFixed(1)+'× guards':''
 }
 function go(t){
  if(g.city.deadLetter?.active){g.ui.toast('Warn Nino first','warn');return}
  if(blocked(revisit(t)))return;
  if(revisit(t))return shelter.start();
  if(running())return;
  if(t!==current())return;
  if(local[t.id]){
   local[t.id].start();
   // The number of men is fixed now: a save or a way outside does not change who is in there
   const war=g.city.war;
   if(war?.active&&running()){war.lock(t.id);g.city.requestSave?.()}
   return
  }
  if(g.recorder?.busy){g.ui.toast('Stop recording before leaving the city','warn');return}
  away=t.id;g.city.war?.lock?.(t.id);
  if(!g.city.save()){
   away=null;g.city.war?.unlock?.(t.id);g.ui.toast('Wait for the search to end before leaving','warn');return
  }
  g.city.reloading=true;
  if(stage?.enter(t.id))return;
  location.replace(departureURL(location.href,t.id,g.difficultyId))
 }
 g.bus.on('reset',()=>{
  for(const t of boards){
   const door=t.pos.clone();
   const hill=t.id==='mast'&&g.world.uptown?.survey;
   if(hill)g.player.addInteractable({
    kind:'funicular',id:'summit',once:false,pos:door,radius:2.65,hold:.8,
    text:'Ride the funicular to Mtatsminda',enabled:()=>(current()!==t||mast?.running)&&g.player.grounded&&g.player.mode==='walk',
    onUse:()=>{if(!blocked())g.city.funicular.board(null)}
   });
   if(t.entry){
    const [x,z]=t.entry.at(0,-3.07);
    door.set(x,t.entry.y,z);
    g.player.addInteractable({
     kind:'notice',id:'entry-'+t.id,once:false,pos:door,radius:2.1,low:true,text:'Read the gate notice',
     enabled:()=>t!==current()&&!done.includes(t.id)&&g.player.grounded&&g.player.mode==='walk',
     onUse(){
      const [author,body]=notices[t.id];
      g.ui.note({title:t.label,author,body})
     }
    })
   }
   const departure=(hill?'Ride to Mtatsminda':t.entry?'Enter':t.action)+' · '+tripName(t);
   g.player.addInteractable({
    kind:'departure',id:t.id,once:false,pos:door,radius:2.65,hold:1.2,
    text:departure,
    enabled(){
     if(escort()||g.city.deadLetter?.active||!g.player.grounded||g.player.mode!=='walk')return false;
     if(!revisit(t)&&(running()||current()!==t||onRequest()))return false;
     // The interaction system copies this record and checks it in range.
     this.text=departure+pressure(t);return true
    },
    onUse:()=>{if(!hill)return go(t);if(!blocked())g.city.funicular.board(()=>go(t))}
   });
   g.player.addInteractable({
    kind:'directions',id:t.id,once:false,pos:t.pos,radius:2.35,hold:.5,
    text:t.entry?'Check directions · Pin next meeting':'Call for directions · Pin next meeting',enabled:()=>!revisit(t)&&done.includes(t.id)&&!!current()&&g.player.grounded&&g.player.mode==='walk',
    onUse(){
     const next=current();
     if(!next)return;
     g.bus.emit('city:directions',{x:next.x,z:next.z,label:tripName(next)});
     g.ui.subtitle('Switchboard',next.label,4)
    }
   })
  }
 });
 if(new URLSearchParams(location.search).get('cityNew')==='1'){
  for(const t of trips)localStorage.removeItem(tripKey(t.id))
 }
 function target(){
  const t=current();if(!t)return null;
  if(running())return running().target();
  const distance=dist(t);
  if(g.player.mode==='walk'&&distance<(t.entry?8:4)){
   // Show the warning along the approach, through the edge of the 1.89 m
   // crossing lane and right up to the door. Interact range is unchanged.
   const [a,b]=t.entry?t.entry.local(g.player.pos):[0,0];
   const approach=t.entry&&Math.abs(a)<1.95&&b>-2.16;
   if((distance<4||approach)&&(escort()||onRequest()))return {x:t.x,z:t.z,label:tripName(t),prompt:escort()?escortCue():requestCue};
   if(approach)return {x:t.x,z:t.z,label:tripName(t),prompt:'Walk through the gate · '+tripName(t)+pressure(t)}
  }
  const side=g.city.jobs.target()||g.city.home.target();
  if(side&&dist(side)<10&&dist(t)>2.65)return null;
  return {x:t.x,z:t.z,label:tripName(t)+' · '+t.label}
 }
 return {
  avenue,kitchen,shelter,mast,finished:id=>done.includes(id),get nextId(){return current()?.id},get running(){return !!running()},get inside(){return !!shelter?.inside},
  get locations(){if(running())return running().locations();const t=current();return t?[{x:t.x,z:t.z,label:tripName(t)}]:[]},
  stage,target,snapshot:()=>({done:[...done],pending,away,...(avenue?{avenue:avenue.snapshot()}:{}),
   kitchen:kitchen?.snapshot(),shelter:shelter?.snapshot(),...(mast||storedMast?{mast:mast?.snapshot()??storedMast}:{}),...returnView(),...(conduct.length?{conduct}:{})}),
  restore(s){
   for(const t of boards)t.previous=null;
   done=trips.filter(t=>s?.done?.includes(t.id)).map(t=>t.id);
   pending=done.includes(s?.pending)?s.pending:null;
   conduct=pending&&Array.isArray(s.conduct)?s.conduct.slice(0,96):[];
   away=null;
   // Systems restore before the story has restored its roaming flag.
   const next=g.mission.id==='stairs'?trips.find(t=>!done.includes(t.id))?.id:null;
   avenue?.restore(next==='rustaveli'?s?.avenue:null);
   kitchen?.restore(next==='cups'||done.includes('cups')?s?.kitchen:null,done.includes('cups'));
   shelter?.restore(next==='vera'||done.includes('vera')?s?.shelter:null,done.includes('vera'));
   // A compact-layout visit must not resurrect a guard or restock the
   // summit. Only the survey can actually run this local operation.
   storedMast=!mast&&s?.mast?{...s.mast,running:false}:null;
   mast?.restore(next==='mast'?s?.mast:{...s?.mast,running:false},done.includes('mast'))
  },
  update(dt){
   if(g.state!=='playing'||!(dt>0))return;
   if(pending&&g.city.progression){
    const id=pending,account=g.city.progression;
    const district=({winter:'liberty',cups:'stairs'})[id]||id;
    const paid=account.award('mission:'+id,{xp:750,cash:210,rep:6,district,influence:45});
    if(conduct.length)g.bus.emit('city:fieldReport',{id,district,conduct});
    pending=null;conduct=[];saveTimer=.45;
    if(paid)g.ui.toast(tripName({id})+' complete','good')
   }
   if(saveTimer>0&&(saveTimer-=dt)<=0&&!g.city.save())saveTimer=2;
   const active=current();
   avenue?.update(dt);
   kitchen?.update(dt);
   shelter?.update(dt);
   mast?.update(dt);
   for(const t of boards){
    t.root.visible=(t.id==='mast'&&g.world.uptown?.survey||!!t.entry||t===active||done.includes(t.id))&&dist(t)<85;
    if(t.entry&&(!running()&&t===active||revisit(t))&&dist(t)<5&&g.player.mode==='walk'&&g.player.grounded){
     const local=t.entry.local(g.player.pos);
     if(crossed(t.previous,local)&&Math.abs(g.player.pos.y-t.entry.y)<.65)go(t);
     t.previous=local
    }else t.previous=null;
    if(t.root.visible)t.sign.material=t===active?t.live:t.idle;
   }
  }
 }
}

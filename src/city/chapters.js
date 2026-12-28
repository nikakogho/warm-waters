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
 let done=[],pending=null,away=null,saveTimer=0,conduct=[];
 const returnView=()=>{
  const entry=away&&boards.find(t=>t.id===away)?.entry;
  return entry?{exitYaw:entry.yaw+Math.PI}:{}
 };
 const current=()=>g.mission.id==='stairs'&&g.story.roaming&&!away?boards.find(t=>!done.includes(t.id)):null;
 const avenue=g.world.uptown?.survey&&g.world.uptown.roads&&g.scene&&g.world.uptown.ground?
  installAvenue(g,()=>{
   if(current()?.id!=='rustaveli')return;
   done.push('rustaveli');pending='rustaveli';
   g.city.pin=null;g.city.footpath=null
  }):null;
 const stage=createStage(g,data=>{
  g.city.chapters.restore(data.chapters);
  const pose=data.checkpoint.player;
  if(Number.isFinite(pose.yaw))g.player.yaw=pose.yaw;
  if(Number.isFinite(pose.pitch))g.player.pitch=pose.pitch;
  g.city.requestSave()
 });
 function go(t){
  if(t!==current())return;
  if(g.city.activities?.snapshot().active){g.ui.toast('Finish the current request before leaving','warn');return}
  if(g.recorder?.busy){g.ui.toast('Stop recording before leaving the city','warn');return}
  if(avenue&&t.id==='rustaveli')return avenue.start();
  away=t.id;
  if(!g.city.save()){
   away=null;g.ui.toast('Wait for the search to end before leaving','warn');return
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
    text:'Ride the funicular to Mtatsminda',enabled:()=>current()!==t&&g.player.grounded&&g.player.mode==='walk',
    onUse:()=>g.city.funicular.board(null)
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
   g.player.addInteractable({
    kind:'departure',id:t.id,once:false,pos:door,radius:2.65,hold:1.2,
    text:(hill?'Ride to Mtatsminda':t.entry?'Enter':t.action)+' · '+tripName(t),enabled:()=>!avenue?.running&&current()===t&&g.player.grounded&&g.player.mode==='walk',
    onUse:()=>hill?g.city.funicular.board(()=>go(t)):go(t)
   });
   g.player.addInteractable({
    kind:'directions',id:t.id,once:false,pos:t.pos,radius:2.35,hold:.5,
    text:t.entry?'Check directions · Pin next meeting':'Call for directions · Pin next meeting',enabled:()=>done.includes(t.id)&&!!current()&&g.player.grounded&&g.player.mode==='walk',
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
  if(avenue?.running)return avenue.target();
  // Keep local side operations usable while a dispatch is waiting elsewhere.
  if(t.entry&&dist(t)<4&&g.player.mode==='walk'){
   const [a,b]=t.entry.local(g.player.pos);
   if(Math.abs(a)<1.7&&b<3&&b>-.95)return {x:t.x,z:t.z,label:tripName(t),prompt:'Walk through the gate · '+tripName(t)}
  }
  const side=g.city.jobs.target()||g.city.home.target();
  if(side&&dist(side)<10&&dist(t)>2.65)return null;
  return {x:t.x,z:t.z,label:tripName(t)+' · '+t.label}
 }
 return {
  avenue,get locations(){if(avenue?.running)return avenue.locations();const t=current();return t?[{x:t.x,z:t.z,label:tripName(t)}]:[]},
  stage,target,snapshot:()=>({done:[...done],pending,away,...(avenue?{avenue:avenue.snapshot()}:{}),...returnView(),...(conduct.length?{conduct}:{})}),
  restore(s){
   for(const t of boards)t.previous=null;
   done=trips.filter(t=>s?.done?.includes(t.id)).map(t=>t.id);
   pending=done.includes(s?.pending)?s.pending:null;
   conduct=pending&&Array.isArray(s.conduct)?s.conduct.slice(0,96):[];
   away=null;
   // Systems restore before the story has restored its roaming flag.
   avenue?.restore(g.mission.id==='stairs'&&trips.find(t=>!done.includes(t.id))?.id==='rustaveli'?s?.avenue:null)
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
   const here=active?.id==='rustaveli'&&avenue;
   const riding=active?.id==='mast'&&g.city.funicular?.active;
   stage?.approach(here?undefined:active?.id,here?Infinity:riding?0:active?dist(active):Infinity);
   for(const t of boards){
    t.root.visible=(t.id==='mast'&&g.world.uptown?.survey||!!t.entry||t===active||done.includes(t.id))&&dist(t)<85;
    if(t.entry&&t===active&&dist(t)<5&&g.player.mode==='walk'&&g.player.grounded){
     const local=t.entry.local(g.player.pos);
     if(crossed(t.previous,local)&&Math.abs(g.player.pos.y-t.entry.y)<.65)go(t);
     t.previous=local
    }else t.previous=null;
    if(t.root.visible)t.sign.material=t===active?t.live:t.idle;
   }
  }
 }
}

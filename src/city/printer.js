// One favour from the Besiki printer. The soldier hears an ordinary
// world sound. He has to investigate it himself, just as with a thrown rock.
import {clearSight} from './street-sight.js';
import {printerWalk} from './printer-walk.js';

export function installPrinter(g,walk=printerWalk(g)){
 let spent=false;
 const persist={snapshot:()=>({spent}),restore(s){spent=s?.spent===true}};
 if(!walk)return persist;
 const {start,goal}=walk,{city:c,player:p,bus,ai}=g;
 const position=start.clone(),head=start.clone(),length=start.distanceTo(goal);
 const say=(text,time=3)=>g.ui.subtitle('Mariam',text,time);
 const earned=()=>c.press?.liberated||c.progression.claimed('side.edition');
 const street=()=>g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.inside&&
  (!c.chapters?.running||c.chapters.avenue?.running)&&!g.metro?.active&&!c.boxing?.active&&!c.activities?.summary?.();
 let person,homeYaw,phase='idle',distance=0,timer=0,fear=0;
 const calm=()=>!fear&&ai.alert==='calm'&&!c.occupation?.wanted&&!c.life?.alerted;
 const safe=()=>p.alive&&p.mode==='walk'&&!p.carrying&&g.weapons.holstered&&street()&&calm();
 const visible=()=>clearSight(g,p.eye(),head.copy(position).setY(position.y+1.45));
 function guard(){
  if(c.territories?.liberated('rustaveli'))return;
  return ai.enemies.find(e=>e.id==='post-camera-foot'&&e.alive&&!e.held&&!e.yielded&&
   !e.asleep&&!e.disarmed&&!e.chat&&(!e.duty||c.roadInspections?.active?.observer===e.id)&&
   (e.state==='post'||e.state==='patrol')&&e.pos.distanceToSquared(goal)<16**2)
 }
 function ready(){
  return person&&!spent&&phase==='idle'&&!timer&&safe()&&p.grounded&&!p.blocked&&!p.handsBusy&&!p.binoculars
 }
 function reset(){
  person?.dispose();person=null;position.copy(start);
  phase='idle';distance=timer=fear=0
 }
 function fright({pos}){
  if(person&&pos?.distanceToSquared(position)<40**2)fear=7
 }
 bus.on('shot',fright);bus.on('explosion',fright);
 bus.on('city:press',()=>{
  if(!spent&&!c.progression.claimed('side.edition')){
   say('Come to the blue rug on Besiki. I have a paper run for you. Find it on the map with R.',6)
  }
 });
 bus.on('reset',()=>{
  reset();
  const add=(id,text,check,onUse)=>{
   const enabled=()=>ready()&&check();
   p.addInteractable({kind:'talk',id,text,pos:start,low:true,once:false,radius:2.5,hold:.85,enabled,
    onUse(){if(enabled())onUse()}})
  };
  add('printer-meet','Ask Mariam about the press',()=>!earned(),()=>{
   say('Get our press back on Griboedov or take the Besiki paper run. Then I can draw that guard away.',6);
   timer=6
  });
  add('printer-call','Ask Mariam to distract the guard · Once',()=>earned()&&!!guard(),()=>{
   say('He kept my delivery permit. I’ll ask for it back. Watch him.');
   phase='walk'
  })
 });
 function call(e){
  // Keep her at the kerb. No fake inspection wins or remote distractions.
  if(!e||!clearSight(g,e.eye,head.copy(position).setY(position.y+1.45)))return false;
  person.move(position,Math.atan2(position.x-e.pos.x,position.z-e.pos.z),0);
  say('My permit, sergeant! You stamped it yourself!');
  bus.emit('noise',{pos:position.clone(),kind:'printer',radius:17});
  if(e.heard!=='printer'||!e.curious||!(e.stim?.distanceToSquared(position)<.25))return false;
  spent=true;phase='wait';timer=1.5;c.requestSave?.();return true
 }
 function update(dt){
  const d=p.pos.distanceToSquared(start);
  if(d>55**2){if(person)reset();return}
  if(!person){
   if(d>43**2||g.mission.id!=='stairs'||!g.story.roaming)return;
   person=walk.create();homeYaw=person.actor.root?.rotation.y??0
  }
  fear=Math.max(0,fear-dt);timer=Math.max(0,timer-dt);
  if(phase==='idle')return;
  if(phase==='walk'&&(!safe()||!guard()||p.pos.distanceToSquared(position)>20**2))phase='back';
  if(phase==='wait'&&(!timer||fear))phase='back';
  if(phase==='wait')return;
  const back=phase==='back',speed=fear?3.8:2;
  distance=back?Math.max(0,distance-speed*dt):Math.min(length,distance+speed*dt);
  position.lerpVectors(start,goal,distance/length);
  const atEnd=back?distance===0:distance===length;
  person.move(position,Math.atan2(start.x-goal.x,start.z-goal.z)+(back?Math.PI:0),atEnd?0:speed);
  if(!atEnd)return;
  if(back){phase='idle';timer=4;person.move(start,homeYaw,0)}
  else if(!visible()||!call(guard()))phase='back'
 }
 return {...persist,start,goal,position,update,get actor(){return person?.actor},get spent(){return spent},
  get calling(){return phase==='walk'||phase==='wait'},restore(s){reset();persist.restore(s)}}
}

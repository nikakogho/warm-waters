import {broadcastSource} from '../audio/recordings.js';
// Lamp Nine. Same city scene, player, equipment, traffic and collision world.
// The service shaft connects a short covered passage to the old shelter.
import * as T from 'three';
import {underground as at} from './shelter-geometry.js';
import {landing} from './doorsteps.js';
import {companions} from './war-force.js';
import {veraInserts} from './vera-inserts.js';
import {vera} from '../story/vera.js';
import {VERA,DURING} from '../story/voices/vera.js';
import {broadcast,commotion} from '../world/broadcast.js';
import {torches} from '../world/torch.js';

export function watches(){
 function guard(id,x,z,lx,lz,patrol=[],y=0){
  return {id:'shelter-'+id,type:id==='officer'?'officer':'rifleman',pos:at(x,z,y),
   yaw:Math.atan2(x-lx,z-lz),patrol:patrol.map(([a,b])=>at(a,b,y))}
 }
 return [
  guard('duty',-11.4,15.5,-11.5,18),guard('sleeper',-10.8,10.4,-11,8),
  guard('stores',-22.5,24.8,-21.5,21),
  guard('green',-54.5,19.1,-70,19.1,[[-52,19.1],[-83,19.1]]),
  guard('yellow',-67.9,30,-67.9,40,[[-67.9,28],[-67.9,58],[-36,63.1]]),
  guard('firstaid',-55.4,49.4,-53.5,50),
  guard('engineer',-19,71.4,-19,76,[[-19,71.6],[-13.4,76.6],[-24.6,75.6]],-1.5),
  guard('control1',-20.4,45.6,-19,45.6),guard('control2',-23.8,49.4,-22,51.6),
  guard('beige',-9.5,53.1,-26,53.1,[[-4,53.1],[-26,53.1]]),
  guard('officer',-17.4,56.8,-19,57.6)
 ]
}
const ENTRY=at(2.2,19.2),PLAN=at(-5.4,19.9),GIA=at(-52.7,53.5),
 VET=at(-19.7,61.3),DESK=at(-19.2,57.3),SWITCH=at(-37.6,77.8);
const papers=[[-11,17.6],[-11.5,12],[-45.6,8.6],[-34.6,78.6],[-29.6,37.6]];
const path=[['Find the evacuation plan',PLAN],['Find Gia · first aid',GIA],
 ['Get the key from Vetrov',VET],['Play the tape · announcing room',DESK],['Leave by the shaft',ENTRY]];
export function installShelter(g,finish){
 const u=g.world.uptown,scene=u.shelter;
 if(!scene)return null;
 const gate=landing(u,'vera'),p=g.player,guards=watches(),more=companions(g,guards);
 const covered=q=>q.y<0&&scene.inside(q.x,q.z),inside=()=>covered(p.pos);
 g.world.closedDark=covered;   // guards see down here as on Vera Park's own map (ai/dark.js)
 let running=false,complete=false,bits=0,read=0,off=false,health={},check=0,loaded=false;
 let inserts,queue=[],delay=0,tape=null,announcing=false,line=0,tail=0,light=null,gia,vet,nine,noise,hum,air;
 const save=()=>g.city.requestSave?.();
 const picks=()=>running&&bits===3&&g.city.deadLetter?.picks;
 const objective=()=>picks()?['Pick the broadcast desk or take Vetrov’s key',DESK]:bits===7&&off?['Restore power · battery room',SWITCH]:path[bits===0?0:bits===1?1:bits===3?2:bits===7?3:4];
 const target=()=>{
  if(!running)return complete&&inside()?{x:ENTRY.x,z:ENTRY.z,label:'Return to Vera Park'}:null;
  if(!inside())return {x:gate.x,z:gate.z,label:'Return to Vera shelter'};
  const [label,{x,z}]=objective();
  return {x,z,label:announcing?'Let it play':label}
 };
 function say(id,opts={}){
  const l=VERA[id];
  if(g.voice)return g.voice.say(l,opts).seconds;
  g.ui.subtitle(l.who,l.en,3);return 3
 }
 function talk(...lines){queue=lines;delay=0}
 function cast(){
  if(tape)return;
  tape=broadcast(g,{src:broadcastSource,desk:at(-19.2,57.3,1.1),
   horns:[at(-14,18.4,2.2),at(-56,18.4,2.2),at(-67.2,48,2.2),at(-20,52.4,2.2)]});
  inserts=veraInserts(g,tape,inside);
  noise=commotion(g,tape,{radio:at(-15.4,59.6,1.2),above:at(30,-20,14),above2:at(-30,40,14),
   duty:at(-12.7,15,1),tunnel:at(-28,66,.3),corridor:at(-24,53.1,.2),door:at(-17.5,54.2,1.2)});
  g.bus.on('broadcast:end',({finished})=>{
   if(finished&&announcing){tail=.01;g.ui.subtitle('','(a kitchen clock; someone breathing)',5)}
  });
  g.bus.on('state',({state})=>{if(announcing&&state!=='playing')tape.update(0)})
 }
 function actors(){
  if(loaded)return;
  loaded=true;
  const person=(id,type,pos,yaw,anim)=>{
   const a=g.actors.spawn(type,{id,look:id});
   a.root.position.copy(pos);a.root.rotation.y=yaw;a.setWeaponVisible?.(false);a.play?.(anim);
   return a
  };
  gia=person('gia','civilian',GIA,.4,'idle');
  vet=person('vetrov','officer',VET,.94,'surrender');
  nine=new T.Mesh(new T.SphereGeometry(.045,9,6),new T.MeshStandardMaterial({color:0x4a230e,emissive:0xffac33}));
  nine.position.copy(at(-19.86,57.78,.845));g.scene.add(nine);
  light=g.torch||torches(g,{dark:inside});g.torch=light;
  const base=g.world.lightAt;
  g.world.lightAt=q=>covered(q)?scene.lightAt?.(q)??(off ? .01 : .25):base?.(q)??-1
 }
 function ambient(){
  if(!loaded)return;
  const here=inside();
  gia.root.visible=here&&running&&(!(bits&2)||p.pos.distanceTo(GIA)<8);
  vet.root.visible=here&&running;
  for(const a of [gia,vet]){
   const pos=a.root.position;
   if(a.root.visible&&p.pos.distanceToSquared(pos)<12)a.root.rotation.y=Math.atan2(pos.x-p.pos.x,pos.z-p.pos.z)
  }
  nine.visible=here;
  if(here){
   air??=g.audio.play('bunker_air',{fade:1});
   if(!off)hum??=g.audio.play('bunker_hum',{fade:1})
  }else{
   air?.stop?.(.5);air=null;if(!light.ownedByPlayer){light.reset();for(const l of light.pool)l.visible=false}
   else{for(const q of light.items.slice())if(q.e)light.give(q.e,false);light.items.length=0}
  }
  if(!here||off){hum?.stop?.(.4);hum=null}
 }
 function move(to,yaw){
  g.ui.fade?.(.96,.04)?.then?.(()=>g.ui.fade(0,.42));
  g.audio.play?.('lock_snap');
  p.teleport(to.clone().setY(to.y+.06),yaw);p.pitch=0;
  g.city.pin=null;g.city.footpath=null;
  scene.update(g);ambient();save()
 }
 function leave(){
  const [x,z]=gate.at(0,.3);
  move(new T.Vector3(x,g.world.groundAt(x,z),z),gate.yaw+Math.PI);
  if(running&&bits===15){running=false;complete=true;finish();save()}
 }
 function deploy(){
  if(!running)return;
  for(const s of [...guards,...more(g.city.war?.force?.('vera'))]){
   if(health[s.id]<=0||g.ai.enemies.some(e=>e.id===s.id))continue;
   const e=g.ai.placePost(s);
   if(e){
    e.shelterGuard=true;
    if(health[s.id]>0)e.health=Math.min(e.health,health[s.id])
   }
  }
 }
 function reset(){
  queue=[];delay=tail=line=0;announcing=false;tape?.stop();ambient();
  const add=(id,pos,text,enabled,onUse,hold=.55,radius=2.25)=>{
   p.addInteractable({id:'shelter-'+id,kind:'shelter',pos,text,radius,hold,once:false,
    enabled:()=>inside()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&enabled(),onUse})
  };
  add('exit',ENTRY,'Climb to Vera Park',()=>true,leave,.8,2.7);
  add('map',PLAN,'Take the evacuation plan',()=>running&&!bits,()=>{
   bits=1;save();talk('here1','here2');g.audio.play('ui_page');
   g.ui.note({title:'Vera shelter · Evacuation plan',author:'Lamp Nine',body:'Entry corridor west to the yellow passage. Turn south to the infirmary and look for Gia. Communications is east of the infirmary. The battery room is at the south end.'})
  });
  add('gia',GIA,'Talk to Gia',()=>running&&bits===1,()=>{
   if(g.ai.alert==='combat'){g.ui.toast('Break contact first','warn');return}
   talk('gia1','gia2','gia3','gia4','gia5','gia6');bits=3;save()
  });
  // The borrowed tools open only the desk. Gia, power and the tape stay mandatory.
  add('pick',DESK,'Pick the desk lock with Nino’s tools',()=>picks()&&g.ai.alert==='calm',()=>{
   if(!picks()||g.ai.alert!=='calm')return;
   bits=7;g.audio.play('lock_snap');save();
   g.ui.toast(off?'Desk unlocked · Restore power in the battery room':'Desk unlocked · Play the tape')
  },3.5,1.85);
  add('key',VET,'Take the key · Vetrov has surrendered',()=>running&&bits===3,()=>{
   talk('vetrov');bits=7;save();g.audio.play('ui_page')
  });
  add('cut',SWITCH,'Cut the main power',()=>!off&&!announcing,()=>{off=true;check=0;save();g.audio.play('radio_off')});
  add('restore',SWITCH,'Restore power',()=>off,()=>{off=false;check=0;save();g.audio.play('radio_on')});
  add('desk',DESK,'Play the tape over the loudspeakers',()=>running&&bits===7&&!off&&!announcing,()=>{
   if(g.ai.alert==='combat'){g.ui.toast('Break contact before starting the tape','warn');return}
   cast();queue=[];line=tail=0;announcing=true;
   g.ui.toast('For the school. Do not record over.');
   tape.play().catch(()=>{announcing=false;g.ui.toast('Tape unavailable · Try again','warn')})
  },1.5);
  papers.forEach(([x,z],i)=>add('paper'+i,at(x,z),'Read · '+vera.notes[i].title,()=>!(read&(1<<i)),()=>{
   read|=1<<i;save();g.ui.note(vera.notes[i])
  },.25,1.65))
 }
 g.bus.on('reset',reset);
 g.bus.on('enemy:killed',({enemy})=>{if(enemy?.shelterGuard){health[enemy.id]=0;save()}});
 return {
  get hasPlan(){return !!bits},get inside(){return inside()},get running(){return running},target,
  locations(){
   const t=target();
   if(picks()&&inside())return [t,{x:VET.x,z:VET.z,label:path[2][0]}];
   return t?[t]:[]
  },
  start(){
   if(inside())return;
   const was=running;running=!complete;
   if(!g.city.save()){running=was;g.ui.toast('Lose the search before descending','warn');return}
   check=0;move(ENTRY,Math.PI/2);g.ui.toast('Vera shelter · L for torch · E at the shaft to leave')
  },
  snapshot(){
   for(const e of g.ai.enemies)if(e.shelterGuard)health[e.id]=e.alive&&!e.yielded?e.health:0;
   return {running,bits,health:{...health},off,read}
  },
  restore(s,completed=false){
   running=!!s?.running&&!completed;complete=completed;
   bits=completed?15:[1,3,7,15].includes(s?.bits)?s.bits:0;
   off=!!s?.off;read=s?.read&31;health={...s?.health};check=0
  },
  update(dt){
   scene.powered=!off;scene.update(g);
   if(!running&&!inside()&&!loaded)return;
   if(inside()){
    actors();ambient();
    if(scene.plan)scene.plan.visible=!bits;
    for(const l of light.pool)l.visible=true;
    light.update(dt);light.lateUpdate(dt);
    if((check-=dt)<=0){
     check=1;deploy();
     for(const e of g.ai.enemies)if(e.shelterGuard&&e.alive&&!e.yielded)light.give(e,off)
    }
    if(queue.length&&(delay-=dt)<=0)delay=say(queue.shift())+.4
   }
   if(!running&&!inside()&&loaded&&(check-=dt)<=0){
    check=1;
    for(const e of [...g.ai.enemies])if(e.shelterGuard&&e.alive)g.ai.withdrawPost(e)
   }
   if(announcing){
    tape.update(dt);noise.update(dt);inserts.update();
    while(tape.duration&&line<DURING.length&&tape.time/tape.duration>=DURING[line][0])say(DURING[line++][1],{radio:true});
    if(tail>0&&(tail+=dt)>6){
     announcing=false;bits=15;
     if(inside())g.ui.toast('Transmission complete · Return to the entrance');
     else{running=false;complete=true;finish()}
     save()
    }
   }
   if(nine)nine.material.emissiveIntensity=off?0:(tail>0&&tail<3&&tail%.5<.22?7:.35)
  }
 }
}

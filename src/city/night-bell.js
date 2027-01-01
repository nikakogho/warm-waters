// The overnight call board works independently of the clinic telephone and ledger.
import {nightBellSite} from './night-bell-site.js';
import {nightBellArt} from './night-bell-art.js';

const receipt='clinic:nightBell';
const ward=i=>'Ward 0'+(i+1);
const inBand=d=>d>=.38&&d<=.64;
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export function installNightBell(g){
 const {player:p,city:c,world:{uptown:u}}=g;
 const points=u?.survey&&!g.replayId&&nightBellSite(g);
 if(!points){
  let archive;
  return {locations:[],target:()=>null,update(){},snapshot:()=>archive,restore(q){if(!g.replayId)archive=q}}
 }
 const clinic=u.subsurface.clinic,s={},remove=[];
 let start=0;
 const on=()=>g.mission.id==='stairs'&&g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const free=()=>on()&&!c.bases?.active&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!c.funicular?.active&&!c.boxing?.active&&
  !c.occupation?.inspection?.active&&!c.secondKey?.active;
 const here=()=>Math.abs(p.pos.y-clinic.y)<2.4&&clinic.inside(p.pos.x,p.pos.z)&&!clinic.sealed(p.pos.x,p.pos.z);
 const ready=()=>p.alive&&p.grounded&&p.mode==='walk'&&!p.blocked&&!p.carrying&&!p.binoculars&&!g.vehicles?.mine&&free();
 const say=t=>g.ui?.subtitle?.('Night Bell',t,6);
 const save=()=>c.requestSave?.();
 const answer=i=>g.audio?.playAt?.('ui_confirm',points.pulls[i],{volume:.5,pitch:.85+i*.14});
 const note='“After the war we’ll shelter families here. I’ll take nights, but I can’t run between three wards at my age. Check the spoons at my desk.”';
 const returnNote=()=>s.outcome==='fixed'?'All three wards can call the night desk. Test any pull to drop its flag upstairs.':
  ward(s.fault)+' needs a night round on foot. The other two calls still work.';
 const hint='Follow the jumping spoon to the matching cord.';
 const draw='Hold E and back up slowly. Release in green. Cutting silences that bed for good.';
 function snapshot(){
  return {fault:s.fault,flags:[...s.flags],started:s.started,compared:s.compared,outcome:s.outcome,rewind:s.rewind}
 }
 function reset(q){
  const outcome=['fixed','cut'].includes(q?.outcome)?q.outcome:'';
  Object.assign(s,{fault:[0,1,2].includes(q?.fault)?q.fault:Math.floor(Math.random()*3),
   flags:[0,1,2].map(i=>q?.flags?.[i]===true),outcome,started:!!outcome||q?.started===true,
   rewind:outcome==='fixed'&&Number.isFinite(q?.rewind)?Math.max(0,Math.min(12,q.rewind)):0,
   compared:q?.compared===true,pulling:false,travel:0,time:0})
 }
 reset();
 const art=nightBellArt(g,points,s);
 function finish(outcome){
  if(s.outcome)return;
  s.started=true;s.outcome=outcome;s.flags[s.fault]=true;
  if(outcome==='cut'){
   const at=points.cut[s.fault];
   g.audio?.playAt?.('wire_cut',at);g.audio?.playAt?.('impact_metal',at,{volume:.94});
   g.ai.noise(at,21,'metal');
   say(returnNote())
  }else{
   answer(s.fault);
   say('All three calls work. The green button beside this cord now rings the desk. Guards can hear it.')
  }
  if(!c.progression.claimed(receipt))c.progression.award(receipt,{xp:120});
  save()
 }
 // A separate deliberate hold. Repairs and all ordinary flag tests remain quiet.
 function ring(){
  const at=points.cups[1].clone();
  at.z-=.48;
  s.rewind=12;s.flags[s.fault]=true;
  g.audio?.playAt?.('phone_ring',at,{volume:.94});
  g.ai.noise(at,12,'bell');
  save()
 }
 function cancel(){s.pulling=false;s.travel=0}
 function update(dt){
  if(!on()){cancel();art.dispose();return}
  s.time+=dt;
  if(s.rewind>0)s.rewind=Math.max(0,s.rewind-dt);
  if(s.pulling){
   const cord=points.pulls[s.fault],distance=gap(p.pos,cord);
   if(!here()||!ready()||distance>2.1||Math.abs(p.pos.x-cord.x)>.9||p.pos.z>=cord.z)cancel();
   else if(!g.input.down('interact')){
    // Judge the last visible position before release, excluding the player's stopping distance.
    if(inBand(s.travel))finish('fixed');
    else say(s.travel>.64?'Past the band. Step closer and try again.':draw);
    cancel()
   }else s.travel=Math.max(0,distance-start)
  }
  art.update(dt)
 }
 function tug(i){
  s.started=true;
  if(i!==s.fault||s.outcome==='fixed'){
   s.flags[i]=true;answer(i);save();
   say(ward(i)+' answered. Its number stays down on the board upstairs.'+(s.outcome?'':' The fault is still ringing.'));
   return
  }
  save();
  start=gap(p.pos,points.pulls[i]);
  if(start>1.42){say('Move closer to the shaking knot. '+draw);return}
  s.pulling=true;s.travel=0
 }
 function status(){
  if(s.outcome)return ward(s.fault)+(s.outcome==='fixed'?' · call restored':' · cord cut');
  return s.started?'Trace the call':'West Clinic · Vera stairs'
 }
 function cordText(i){
  if(i!==s.fault||s.outcome)return 'Test '+ward(i)+' call';
  if(!s.pulling)return 'Hold E and step back · release in green';
  return s.travel>.64?'Too far · release to retry':inBand(s.travel)?'Release now · reset the bell':'Back up slowly · '+Math.round(100*s.travel)+' cm / 38–64'
 }
 function offer(id,pos,radius,hold,label,allowed,use){
  const eligible=()=>ready()&&Math.abs(pos.y-p.pos.y)<1.65&&gap(p.pos,pos)<=radius&&(id==='board'||here())&&allowed();
  remove.push(p.addInteractable({kind:'nightBell',id:'night-bell-'+id,pos,radius,hold,once:false,girth:.14,
   enabled(){if(!eligible())return false;this.text=label();return true},
   onUse(){if(eligible())use()}}))
 }
 function bind(){
  for(const off of remove.splice(0))off?.();
  offer('board',points.board,2,.35,()=>!s.started?'Night Bell · read the orderly’s note':
   s.flags.some(Boolean)?'Night Bell · reset the numbered flags':'Night Bell · read the board',()=>true,()=>{
    s.started=true;s.flags.fill(false);save();
    if(s.outcome)say(returnNote());
    else g.ui?.subtitle?.('Lamara, retired orderly',note,8)
   });
  offer('cups',points.cups[1],2.2,0,()=>s.outcome?status():'Night Bell · compare the three spoons',()=>true,()=>{
   s.started=true;s.compared=true;save();
   say(s.outcome?returnNote():hint+' '+draw)
  });
  points.pulls.forEach((pos,i)=>{
   offer('pull-'+i,pos,1.98,0,()=>cordText(i),()=>!(i===s.fault&&s.outcome==='cut')&&(!s.pulling||i===s.fault),()=>tug(i));
   offer('cut-'+i,points.cut[i],.94,1.3,()=>'Cut '+ward(i)+' cord · loud and permanent',
    ()=>s.started&&!s.pulling&&!s.outcome&&i===s.fault,()=>finish('cut'));
   offer('ring-'+i,points.cut[i],.94,1.3,()=>'Ring desk bell · guards can hear',
    ()=>s.outcome==='fixed'&&!s.rewind&&i===s.fault,ring)
  })
 }
 g.bus.on('reset',bind);
 function target(){
  if(!s.started||s.outcome||!here()||!free())return null;
  // Follow the room the player chose, irrespective of which spring is stuck.
  if(p.pos.z>clinic.z+5.5){
   const dx=p.pos.x-clinic.x,i=dx< -6?0:dx>6?2:1;
   const {x,y,z}=points.pulls[i];
   return {x,y,z,label:ward(i)+' · check for a shaking cord'}
  }
  const wards=s.compared||p.pos.z>clinic.z+4;
  const {x,y,z}=wards?clinic.at(0,5):points.cups[1];
  return {x,y,z,label:wards?'Night Bell · match the shaking cord to the spoon':'Night Bell · compare the spoons at the nurses’ desk'}
 }
 return {state:s,points,snapshot,update,target,
  restore(q){reset(q);art.restore()},
  get locations(){
   const {x,z}=points.board;
   return on()?[{id:'night-bell',district:'vera',label:'Night Bell',x,z,status:status(),
    summary:s.outcome?returnNote()+(s.outcome==='fixed'?' Only the green button at '+ward(s.fault)+' rings the desk bell. Guards can hear it.':''):
     'Lamara, the retired orderly, plans to shelter families in West Clinic after the war. One of her three ward calls is stuck. Read her note on the Vera stairs or start at the nurses’ desk.'}]:[]
  }
 }
}

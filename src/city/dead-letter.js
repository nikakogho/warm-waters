import {deadLetterProps} from './dead-letter-props.js';

const receipt='dead-letter',district='rustaveli',limit=95;
export function installDeadLetter(g,build=deadLetterProps){
 const {player:p,city:c,bus}=g;
 if(!g.world.uptown?.survey){
  let archive;
  return {locations:[],active:false,target:()=>null,snapshot:()=>archive,restore(s){archive=s}}
 }
 const props=build(g),{slip,door}=props;
 const paper=slip.clone();paper.y+=1.32;
 const aim=slip.clone();
 function scan(eye,dir,depth){
  if(phase!=='open'||eye.distanceToSquared(paper)>100**2)return null;
  const distance=aim.subVectors(paper,eye).dot(dir);
  if(distance<0||distance>depth||aim.addScaledVector(dir,-distance).lengthSq()>.68**2)return null;
  if(!free()||c.steam?.blocks?.(eye,paper))return null;
  const watched=c.occupation.taggedWatch(paper);
  return {distance,label:watched?'Search order · Tagged sentry watching':'Search order · 95 s to warn Nino'}
 }
 let phase='open',reported=false,left=0,briefed=false;
 const carrying=()=>phase==='carrying';
 const roam=()=>g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.running;
 const free=()=>!c.bases?.active&&!c.prisons?.active&&roam()&&!c.activities?.summary?.()&&!c.extraction?.active&&!c.fatherRide?.active&&
  !g.metro?.active&&!c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active&&
  !['loaded','across'].includes(c.smuggling?.phase);
 const walking=()=>p.alive&&p.mode==='walk'&&p.grounded&&!p.handsBusy;
 const hot=()=>c.occupation.wanted||c.life?.alerted||g.ai.alert==='combat';
 const save=()=>c.requestSave?.();
 function change(next){
  phase=next;props.show(next);
  if(c.pin?.deadLetter){c.pin=null;c.footpath=null}
 }
 function expose(){
  if(!carrying()||reported)return;
  reported=true;left=Math.max(0,left-35);
  if(!left)return expire();
  g.ui.toast('Search brought forward · 35 s lost. Break contact.','warn');save()
 }
 function expire(){
  change('late');left=0;
  g.ui.toast('Dead Letter · Search party arrived first','warn');
  g.ui.subtitle('Lela','Nino got out through the yard. They took her tools and sealed the workshop.',5);
  save()
 }
 function take(){
  if(phase!=='open'||!free()||!walking())return;
  change('carrying');left=limit;
  g.audio?.play?.('ui_page');
  g.ui.subtitle('Tako','Nino the locksmith. I know that door. Three knocks.',4);
  if(c.occupation.witnessTheft(p.pos)||hot())expose();
  else{g.ui.toast('Dead Letter · Stay unseen until you warn Nino');save()}
 }
 function knock(){
  if(!carrying()||!roam()||!walking()||hot())return;
  for(const delay of [0,.17,.41])g.audio?.playAt?.('impact_wood',door,{volume:.65,pitch:.77,delay});
  change('saved');left=0;
  const xp=reported?105:205;
  const tools=!reported&&c.resistance?.canSupply(district);
  const money=c.progression.has('runner')?54:45;
  const award=c.progression.award(receipt,{district,xp,rep:reported?1:2,influence:reported?3:6,cash:reported||tools?0:45});
  if(award&&tools)c.resistance.supply(district);
  g.ui.toast('Dead Letter · '+xp+' XP'+(reported?'':tools?' · Rustaveli crew +1 tool':' · Stores full, ₾'+money+' instead'),'good');
  if(!reported&&!c.progression.claimed('mission:vera'))g.ui.toast('Nino’s picks · Open the broadcast desk in Vera without the key','good');
  g.ui.subtitle('Nino',reported?'I hear them. Leave the kit. I’ll take the back stairs.':
    tools?'Tell the crew the spare picks are under the mat. I’ll lock up.':'I can still get the kit out. Here, take this.',5);
  save()
 }
 bus.on('reset',()=>{
  const add=(id,text,pos,hold,enabled,onUse)=>p.addInteractable({id,kind:'deadLetter',pos,text,hold,once:false,
   radius:1.85,enabled:()=>walking()&&enabled(),onUse});
  add('slip','Take search order · 95 s, −35 if spotted',slip,1.25,()=>phase==='open'&&free(),take);
  add('door','Knock three times · Warn Nino',door,1.1,()=>carrying()&&roam()&&!hot(),knock)
 });
 bus.on('ai:sighting',expose);
 function update(dt){
  if(dt<=0||!p.alive)return;
  props.update?.(p.pos);
  if(carrying()){
   if(hot())expose();
   if(carrying()&&(left-=dt)<=0)expire()
  }else if(phase==='open'&&!briefed&&p.pos.distanceToSquared(slip)<22**2&&free()){
   briefed=true;
   g.ui.subtitle('Lela','Search order by the sentry. Take it when they look away. If you’re seen, they’ll go early.',6)
  }
 }
 function target(){
  if(!carrying())return null;
  const lock=hot(),time=Math.ceil(left)+' s';
  return {deadLetter:true,x:door.x,z:door.z,label:(lock?'Lose the search':'Warn Nino')+' · '+time}
 }
 function restore(s){
  reported=s?.reported===true;
  left=Number.isFinite(s?.left)?Math.min(reported?limit-35:limit,Math.max(0,s.left)):0;
  change(c.progression.claimed(receipt)||s?.phase==='saved'?'saved':s?.phase==='late'?'late':
   s?.phase==='carrying'&&left>0?'carrying':'open');
  if(!carrying())left=0;
  if(phase==='open')reported=false
 }
 return {update,scan,target,restore,get active(){return carrying()},get phase(){return phase},
  get picks(){return phase==='saved'&&!reported},
  snapshot:()=>({phase,left,reported}),
  get locations(){
   if(carrying())return [{...target(),status:'Dead Letter',summary:'Lose any pursuit and knock on the marked door before the search.'}];
   if(phase!=='open'||!free())return [];
   return [{deadLetter:true,x:slip.x,z:slip.z,label:'Dead Letter',status:'Search order',
    summary:'Warn a locksmith in 95 seconds. Being seen costs 35 seconds. Stay unseen to save her tools for the crew.'}]
  }}
}

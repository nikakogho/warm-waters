// Both ends of the same pavement are playable. A stolen seal is good until
// publication, even after a retreat. The edition is final whichever wins.
import {buildPressStand} from './press-stand.js';
import {yawTo} from '../ai/types.js';

const title='Free Press',schedule='press:schedule',index='press:index';
export function installPress(g){
 const {player:p,ai,city:c,bus}=g,u=g.world.uptown;
 const h=u?.survey&&(u.press||u.lanes?.some(l=>l.label==='Griboedov South')&&g.scene&&buildPressStand(u,g.scene));
 if(!h){
  let archive;
  return {locations:[],target:()=>null,restricted:()=>false,
   snapshot:()=>archive,restore(s){archive=s}}
 }
 const w=c.progression,crew=h.guards.map((pos,i)=>{
  const patrol=h.patrols[i];
  return {id:'press-'+i,type:'rifleman',pos,patrol,yaw:yawTo(pos,patrol[1]||h.seal)}
 });
 const states=new Map(crew.map(s=>[s.id,{}]));
 const save=()=>c.requestSave?.();
 const free=()=>g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.running&&!c.chapters?.inside&&
  !g.metro?.active&&!c.boxing?.active&&!c.activities?.summary?.();
 const calm=()=>ai.alert==='calm'&&!c.occupation?.wanted&&!c.life?.alerted;
 const canPrint=()=>c.resistance?.canPrint?.()!==false;
 let taken=false,choice='',quiet=true,near=false,occupied=false,timer=0;
 const restricted=q=>!choice&&Math.abs(q.y-h.stand.y)<4&&h.inside(q.x,q.z)&&free();
 function remember(e){
  const m=states.get(e.id);
  if(!m)return;
  m.hp=e.yielded?-1:e.alive?e.health:0;
  m.tagged=!!(e.alive&&e.tagged)
 }
 function dirty(){
  if(!choice&&quiet){quiet=false;save()}
 }
 bus.on('ai:sighting',({enemyId,id})=>{if(states.has(enemyId||id))dirty()});
 for(const event of ['enemy:killed','enemy:surrender'])bus.on(event,({enemy:e})=>{
  if(!states.has(e?.id))return;
  remember(e);if(!choice&&event==='enemy:killed')quiet=false;save()
 });
 function guards(d,available){
  occupied=false;
  for(const s of crew){
   const e=ai.enemies.find(a=>a.id===s.id);
   if(e){
    remember(e);
    if(!e.alive)continue;
    // No vanishing in front of the player or in a chase. Keep tagged
    // guards until completion, and remove the tag only on withdrawal.
    if((choice||!e.tagged)&&d>195**2&&e.pos.distanceToSquared(p.pos)>165**2&&!g.physics.lineOfSight(p.eye(),e.eye)){
     const tagged=e.tagged;e.tagged=false;
     if(ai.withdrawPost(e)){
      if(tagged){const j=p.tagged.indexOf(e);if(j>=0)p.tagged.splice(j,1)}
      continue
     }
     e.tagged=tagged
    }
    occupied=true;continue
   }
   const m=states.get(s.id);
   if(!available||choice||d>140**2||m.hp<=0)continue;
   const guard=ai.placePost(s);
   if(!guard)continue;
   occupied=true;guard.pressGuard=true;
   if(m.hp>0)guard.health=Math.min(guard.maxHealth,m.hp);
   if(m.tagged){guard.tagged=true;p.tagged.push(guard);guard.actor.highlight?.(true)}
  }
 }
 function clearPin(){
  if(c.pin?.id==='press'||c.pin?.label===title){c.pin=null;c.footpath=null}
 }
 function take(){
  taken=true;h.collect(true);clearPin();save();
  g.audio?.play?.('ui_page');
  g.ui.toast('Censor’s seal taken · Lose any pursuit and return to the newsstand')
 }
 function publish(result){
  if(!calm()){g.ui.toast('Lose the search before reopening the stand','warn');return}
  const print=result==='schedule';
  if(print&&!canPrint()){g.ui.toast('Intel stores full · Y to destroy the index','warn');return}
  if(w.claimed(schedule)||w.claimed(index))return;
  choice=result;
  const xp=quiet?225:150;
  w.award(print?schedule:index,{district:h.district,xp,influence:print?0:12});
  h.liberate(true,choice);clearPin();
  bus.emit('city:press',{choice,district:h.district,quiet,pos:h.stand.clone()});
  g.audio?.play?.('ui_page');
  g.ui.toast((print?'Patrol schedule published':'Informant index destroyed')+' · '+xp+' XP'+(quiet?' · Undetected':''),'good');
  save()
 }
 const seal=h.seal.clone();seal.y-=1;
 function ready(pos){
  return !choice&&p.alive&&!p.blocked&&!g.input.down('fire')&&!c.caches?.choosing&&
   p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.carrying&&!p.binoculars&&
   Math.abs(p.pos.y-pos.y)<1.6&&(p.pos.x-pos.x)**2+(p.pos.z-pos.z)**2<=2.15**2&&free()
 }
 bus.on('reset',()=>{
  timer=0;near=false;
  function add(id,text,pos,hold,check,onUse){
   const enabled=()=>ready(pos)&&check();
   p.addInteractable({kind:'press',id,text,pos,hold,radius:2.15,once:false,enabled,
    onUse(){if(enabled())onUse()}})
  }
  add('press-seal','Take the censorship seal',seal,1.35,()=>!taken,take);
  // Show a reason in place of the E/Y actions even with another pin active.
  p.addInteractable({kind:'press',id:'press-search',pos:h.stand,radius:2.15,once:false,
   deny:'Lose the search before reopening the stand',enabled:()=>taken&&!calm()&&ready(h.stand)});
  add('press-print','Print schedule · +2 intel   /   Y destroy index · +12 influence',h.stand,1.4,
   ()=>taken&&calm()&&canPrint(),()=>publish('schedule'));
  // A change of stock while holding E must never silently switch decisions.
  add('press-burn','Destroy index · +12 influence · Intel full',h.stand,1.4,
   ()=>taken&&calm()&&!canPrint(),()=>publish('index'))
 });
 function alternate(){
  // Y belongs to surrender, questioning or a checkpoint when in conflict.
  const id=p._?.interact?.current?.id;
  if((id!=='press-print'&&id!=='press-burn')||!ready(h.stand)||g.input.down('interact')||
     g.input.down('aim')||g.weapons?.aiming)return;
  const check=c.roadInspections?.active;
  if(ai.enemies.some(e=>e.yielded&&e.tied&&e.pos.distanceToSquared(p.pos)<=2.25**2||
     check?.parcel&&check.observer===e.id&&e.pos.distanceToSquared(p.pos)<25))return;
  publish('index')
 }
 const objective=()=>!taken?'Take the censorship seal':!calm()?'Lose the search':'Return to the newsstand';
 const point=()=>taken?h.stand:seal;
 return {
  get taken(){return taken},get choice(){return choice},get done(){return !!choice},
  get liberated(){return !!choice},get quiet(){return quiet},restricted,
  get locations(){
   if(!free())return [];
   const {x,z}=point();
   return [{id:'press',district:h.district,x,z,label:title,status:choice?'Liberated':objective(),
    summary:choice?(choice==='schedule'?'The patrol timetable is in print.':'The informants’ index is gone.'):
     'Print the patrol schedule for intel or destroy the index for influence. Avoid sightings and deaths for bonus XP.'}]
  },
  target(){
   if(!near||choice||!free())return null;
   const {x,z}=point();return {x,z,label:objective()}
  },
  update(dt){
   if(dt<=0)return;
   h.update(p.pos);
   if(taken&&!choice&&g.input.pressed('order')&&calm())alternate();
   if((timer-=dt)>0)return;
   timer=.4;
   const d=p.pos.distanceToSquared(h.stand),available=d<150**2&&free();
   if((available&&!choice)||occupied)guards(d,available);
   const here=available&&!choice&&d<38**2;
   if(here&&!near){
    clearPin();
    g.ui.toast(taken?objective():'Free Press · Take the seal unseen for bonus XP')
   }
   near=here
  },
  snapshot(){
   for(const e of ai.enemies)if(e.pressGuard)remember(e);
   return {taken,choice,quiet,guards:Object.fromEntries([...states].map(([id,m])=>[id,{...m}]))}
  },
  restore(s){
   choice=w.claimed(schedule)?'schedule':w.claimed(index)?'index':
    s?.choice==='schedule'||s?.choice==='index'?s.choice:'';
   taken=!!choice||!!s?.taken;quiet=s?.quiet!==false;
   timer=0;near=false;occupied=false;
   h.collect(taken);h.liberate(!!choice,choice);
   for(const {id} of crew){
    const m=s?.guards?.[id];
    states.set(id,{hp:Number.isFinite(m?.hp)&&m.hp>=-1?m.hp:undefined,tagged:!!m?.tagged})
   }
  }
 }
}

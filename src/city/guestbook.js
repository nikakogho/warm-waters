// Hotel Lile. An open job, never a modal mission or a replacement checkpoint.
// The lobby pays less if a witness sees Tako or a soldier dies. Either route
// can be abandoned. A copy remains good until delivery, including after a save.
import {lodging} from './lodging.js';
import {BESIKI} from './besiki-order.js';
import {yawTo} from '../ai/types.js';

const title='The Night Register';
export function installGuestbook(g){
 const {bus,ai,player:p,world}=g,h=world.uptown?.hotel;
 if(!h){
  let archive;
  return {locations:[],restricted:()=>false,target:()=>null,spendCoat:()=>false,snapshot:()=>archive,restore(s){archive=s}}
 }
 const states=new Map(),targets=[h.at(0,8),h.at(2,3),h.at(0,8),h.at(8,5),h.at(0,-2)];
 const crew=h.guards.map((pos,i)=>{
  const id='lile-'+i,patrol=h.patrols?.[i]||[];
  states.set(id,{});
  return {id,pos,yaw:yawTo(pos,patrol[0]||targets[i]),type:i===1?'officer':'rifleman',patrol}
 });
 let seen=false,off=false,copied=false,done=false,briefed=false,usedPhone=false;
 let timer=0,ring=0,near=false,occupied=false,notice=false;
 const active=()=>g.mission.id==='stairs'&&g.story.roaming;
 const free=()=>active()&&!g.city.chapters?.running&&!g.city.activities?.snapshot?.().active;
 const save=()=>g.city.requestSave?.();
 const inside=q=>Math.abs(q.y-h.records.y)<4&&h.inside(q.x,q.z);
 const distance=()=>p.pos.distanceToSquared(h.phone);
 const kills=()=>crew.reduce((count,s)=>count+Number(states.get(s.id).hp===0),0);
 let cleanReport;
 const ghost=()=>cleanReport??(!seen&&!kills());
 const room=lodging(g,h,active,()=>done,ghost);
 const restricted=q=>!done&&active()&&inside(q);
 const control=(q,label)=>({x:q.x,z:q.z,label});
 const toDrop=()=>ghost()?h.drop:h.phone;
 const localTarget=()=>{
  if(!copied)return control(h.records,'Copy the register · Back office');
  return control(toDrop(),ghost()?'Slip the copy into the street box':'Call from the street phone')
 };
 const onStreet=()=>!inside(p.pos);
 const page=()=>g.audio?.play?.('ui_page');
 const line=(who,text)=>g.ui.subtitle(who,text,5);
 const original=world.lightAt;
 const blackoutAt=q=>off&&!room.open&&inside(q);
 world.lightAt=q=>blackoutAt(q)? .035 : original?.(q)??-1;
 function remember(e){
  const m=states.get(e.id);if(!m)return;
  m.hp=e.yielded?-1:e.alive?e.health:0;
  m.tagged=!!(e.alive&&e.tagged)
 }
 function forgotten(id){
  const hp=states.get(id).hp;
  return hp===0||hp===-1
 }
 function alarm(){
  if(seen||done)return;
  seen=true;save();
  g.ui.toast('Hotel alerted · The street phone is still safe to use','warn')
 }
 bus.on('ai:sighting',({enemyId})=>{room.burn();if(states.has(enemyId))alarm()});
 for(const event of ['enemy:killed','enemy:surrender'])bus.on(event,({enemy})=>{
  if(!states.has(enemy?.id))return;
  remember(enemy);save()
 });
 function finish(){
  if(done||!copied||!onStreet())return;
  if(g.city.occupation?.wanted||ai.alert==='combat'||g.city.life?.alerted){
   g.ui.toast('Lose the search before contacting Lela','warn');return
  }
  const report={district:h.district,seen,kills:kills(),ghost:ghost()};
  cleanReport=report.ghost;done=true;ring=0;
  const cash=report.ghost?145:70,xp=report.ghost?525:260;
  g.city.progression.award('guestbook',{xp,cash,rep:report.ghost?4:1,district:h.district,influence:9});
  g.ui.toast(title+' · '+(report.ghost?'Undetected · ':'')+xp+' XP','good');
  line('Lela',report.ghost?'We got all seven out. They still think the ledger is safe.':'The names got through. We’ll have to move them again.');
  bus.emit('city:guestbook',report);save()
 }
 function distract(){
  if(usedPhone||off)return;
  usedPhone=true;ring=.1;save();
  g.ui.toast('Calling reception · Try the staff entrance')
 }
 function breaker(){
  if(off)return;
  off=true;ring=0;h.power(false);g.audio?.play?.('lock_snap');
  p.makeNoise(5,'metal');g.ui.toast('Lobby lights off · Stay low');save()
 }
 function take(){
  if(copied)return;
  copied=true;h.collect(true);page();
  const war=g.city.war;
  const transfer=war?.active&&!war.done(BESIKI)&&!war.free(h.district);
  if(transfer)war.know(BESIKI);
  save();
  line('Tako',transfer?
   'Seven names. Sunrise raids. A blank transfer order for Besiki lockup, too.':
   'Seven names. They’re going door to door at sunrise.');
  g.ui.toast(ghost()?'Use the street box outside':'Leave and use the street phone')
 }
 bus.on('reset',()=>{
  timer=ring=0;near=notice=occupied=false;
  room.register();
  function add(key,text,point,time,enabled,use){
   const pos=point.clone();pos.y-=1;
   p.addInteractable({id:'lile-'+key,kind:'guestbook',text,pos,radius:2.2,hold:time,once:false,
    enabled:()=>!done&&free()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&enabled(),
    onUse:()=>{if(!done&&free()&&enabled())use()}})
  }
  add('power','Cut lobby lights',h.breaker,1,()=>!off&&!onStreet(),breaker);
  add('dial','Ring reception · Distract the guard',h.phone,.7,()=>!copied&&!off&&!usedPhone&&onStreet(),distract);
  add('ledger','Copy the arrest list',h.records,2,()=>!copied&&!onStreet(),take);
  add('box','Leave the copy for Lela',h.drop,.85,()=>copied&&ghost()&&onStreet(),finish);
  add('call','Call Lela with the names',h.phone,1.9,()=>copied&&onStreet(),finish)
 });
 function guards(d){
  for(const s of crew){
   const e=ai.enemies.find(k=>k.id===s.id);
   if(e){
    remember(e);
    if(e.alive&&(done||!e.tagged)&&d>195**2&&e.pos.distanceToSquared(p.pos)>165**2&&!g.physics.lineOfSight(p.eye(),e.eye)){
     // A marked sentry should not hold the hotel closed forever. Only
     // release the tag when a quiet, unseen withdrawal actually succeeds.
     const tagged=e.tagged;e.tagged=false;
     if(!ai.withdrawPost(e))e.tagged=tagged;
     else if(tagged){const i=p.tagged.indexOf(e);if(i>=0)p.tagged.splice(i,1)}
    }
    continue
   }
   if(done||d>140**2||forgotten(s.id))continue;
   const a=ai.placePost(s);
   if(!a)continue;
   a.hotelGuard=true;
   const m=states.get(s.id);
   if(m.hp>0)a.health=Math.min(a.maxHealth,m.hp);
   if(m.tagged){a.tagged=true;p.tagged.push(a);a.actor.highlight?.(true)}
  }
 }
 function restore(s){
  copied=!!s?.copied;seen=!!s?.seen;off=!!s?.off;usedPhone=!!s?.usedPhone;briefed=!!s?.briefed;
  done=!!s?.done||!!g.city.progression?.claimed?.('guestbook');copied||=done;
  timer=ring=0;near=occupied=notice=false;
  room.restore(s?.roomKey,s?.coat);h.power(!off||room.open);h.collect(copied);
  for(const {id} of crew){
   const row=s?.crew?.[id];
   states.set(id,{hp:Number.isFinite(row?.hp)&&row.hp>=-1?row.hp:undefined,tagged:!!row?.tagged})
  }
  cleanReport=done?(typeof s?.cleanReport==='boolean'?s.cleanReport:!seen&&!kills()):undefined
 }
 return {
  blends:room.blends,canCall:room.canCall,spendCoat:room.spendCoat,get coat(){return room.coat},
  get lodging(){return room.locations},
  get locations(){
   if(done||!active())return [];
   const q=copied?toDrop():h.at(0,8);
   return [{id:'hotel',district:h.district,x:q.x,z:q.z,label:copied?'Deliver the register':title+' · Hotel Lile',
    summary:copied?'Break contact and send the names.':'Copy an arrest list. No sightings or kills earns extra pay and a forged manifest.'}]
  },
  get done(){return done},get copied(){return copied},get ghost(){return ghost()},
  blackoutAt,restricted,target:()=>near&&!done&&free()?localTarget():null,
  snapshot(){
   for(const e of ai.enemies)if(e.hotelGuard)remember(e);
   const rows={};for(const [id,m] of states)rows[id]={...m};
   return {copied,seen,off,usedPhone,briefed,done,cleanReport,roomKey:room.snapshot(),coat:room.coat,crew:rows}
  },restore,
  update(dt){
   if(!active()||dt<=0)return;
   if(ring>0&&(ring-=dt)<=0){
    const at=h.at(4,2,1);
    g.audio?.playAt?.('ui_confirm',at,{volume:.9});ai.noise(at,17,'phone');ring=0
   }
   if((timer-=dt)>0)return;
   timer=.4;
   const d=distance();
   if(d<150**2||occupied){guards(d);occupied=ai.enemies.some(e=>e.hotelGuard&&e.alive)}
   if(done){room.update();return}
   near=d<38**2;
   if(!near){notice=false;return}
   if(!free())return;
   const pin=g.city.pin;
   if(pin&&(pin.label===title+' · Hotel Lile'||pin.label==='Deliver the register')){g.city.pin=null;g.city.footpath=null}
   if(notice)return;
   notice=true;
   if(!briefed){
    briefed=true;
    line('Lela','Hotel Lile. Copy the arrest list in the back office. No witnesses, no bodies. Try the staff door.');
    save()
   }
   g.ui.toast(copied?localTarget().label:'The Night Register · Extra pay for no sightings or deaths')
  }
 }
}

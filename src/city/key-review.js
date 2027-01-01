import {Vector3} from 'three';
import {yawTo} from '../ai/types.js';

// In Person. A private agreement cannot settle eleven other claims. The
// serving commander has to certify his endorsement in person at the annex.
// His detail is independent of garrison strength and earns no bespoke bounty.
const ID='in-person-command',title='In Person';
const results={
 killed:'Sokolov is dead. His deputy inherits the signed order.',
 custody:'We have his seal. The deputy must honour the order.',
 challenged:'His admission is on the record. The deputy takes the seal.',
 lost:'Sokolov died before the review. The order still stands.',
 failed:'He had surrendered. The contract is void. The order still stands.'
};
export function keyReview(g,SITE,s){
 const {ai,city,player}=g;
 const ready=()=>s.outcome&&s.after>=8&&g.world.uptown?.survey&&!g.replayId&&
  g.mission?.id==='stairs'&&g.story?.roaming&&!city.chapters?.running;
 const calm=()=>ai.alert==='calm'&&!city.occupation?.wanted&&player.mode==='walk'&&g.weapons.holstered;
 const line=(name,text)=>g.ui?.subtitle?.(name,text,6);
 const ground=([x,z])=>new Vector3(x,g.world.groundAt(x,z),z);
 const desk=ground(SITE.challenge);
 const distance=([x,z])=>Math.hypot(player.pos.x-x,player.pos.z-z);
 let r,actor,clock,announced;
 function restore(){
  const d=s.review||{};
  r=s.review={accepted:!!s.outcome&&d.accepted===true};
  if(r.accepted){
   if(Object.hasOwn(results,d.result))r.result=d.result;
   if(Number.isFinite(d.hp)&&d.hp>0)r.hp=d.hp;
   if(d.yielded&&Array.isArray(d.at)&&d.at.length===3&&d.at.every(Number.isFinite)&&
      Math.hypot(d.at[0]-SITE.commander[0],d.at[2]-SITE.commander[1])<500){
    r.yielded=true;r.at=d.at.slice()
   }
  }
  actor=null;clock=0;announced=false
 }
 restore();
 function finish(result){
  if(!r.accepted||r.result)return;
  r.result=result;delete r.yielded;delete r.at;
  const pin=city.pin;
  if(!pin?.custom&&(pin?.secondKey||pin?.label===title)){city.pin=null;city.footpath=null}
  line('Contact',results[result]);city.requestSave?.()
 }
 function remember(e){
  if(e.yielded){r.yielded=true;r.at=e.pos.toArray()}
  else if(e.alive){r.hp=e.health;delete r.yielded;delete r.at}
 }
 const off=['hit','killed','surrender','freed','slip','tied','released'].map(kind=>
  g.bus.on('enemy:'+kind,({enemy:e,by,surrendered})=>{
   if(!actor||actor!==e||!r.accepted||r.result)return;
   if(kind==='killed')return finish(surrendered||r.yielded?'failed':by==='player'?'killed':'lost');
   // The permanent consequence is losing the seal. U can still release
   // him afterwards, and another soldier can still untie him.
   if(kind==='tied'&&e.yielded&&e.tied)return finish('custody');
   remember(e);
   if(kind==='surrender')g.ui?.toast?.('Sokolov surrendered · Tie his hands to take the seal');
   if(kind!=='hit')city.requestSave?.()
  }));
 function canChallenge(){
  return !!actor?.alive&&!actor.held&&actor.awareness<=.15&&
   actor.pos.distanceToSquared(desk)<10**2
 }
 function target(){
  if(!ready()||r.result||!calm())return null;
  const accept=!r.accepted;
  if(!accept&&!canChallenge())return null;
  const at=accept?SITE.contact:SITE.challenge;
  return {at,label:accept?'In Person · Take contract on Col. Sokolov':'Challenge his signature with the ledger',use(){
   if(!ready()||!calm()||r.result||accept===r.accepted||distance(at)>2.25)return false;
   if(accept){
    r.accepted=true;
    if(!city.pin?.custom&&(city.pin?.secondKey||city.pin?.label===title)){city.pin=null;city.footpath=null}
    line('Contact','Colonel Viktor Sokolov signs at the annex. Kill him, take him alive or challenge him with the ledger.')
   }else{
    if(!canChallenge())return false;
    finish('challenged')
   }
   return true
  }}
 }
 function location(){
  if(!ready()||r.result)return null;
  const [x,z]=!r.accepted?SITE.contact:r.yielded?[r.at[0],r.at[2]]:SITE.challenge;
  return {x,z,secondKey:!r.accepted?'contract':r.yielded?'secure':'annex',label:title,status:!r.accepted?'Optional contract':r.yielded?'Surrendered':'Granit transport annex',
   summary:!r.accepted?'Eleven claims remain. Lose any pursuit, stow your weapon with 0 and use E on foot at the contact.':
    r.yielded?'Secure Sokolov with E. Respect his surrender.':
    'Kill Col. Sokolov, secure him if he yields or stow your gun and challenge him at the ledger. Your agreement stands.'}
 }
 function update(dt){
  if(!r.accepted||r.result&&!actor||!ready()||dt<=0||(clock-=dt)>0)return;
  clock=.25;
  if(actor&&!ai.enemies.includes(actor))actor=null;
  const d=distance(SITE.commander);
  if(actor&&actor.alive&&d>190&&!actor.tagged&&actor.pos.distanceToSquared(player.pos)>155**2&&ai.withdrawPost(actor))actor=null;
  if(r.result)return;
  if(!actor&&(d<140||r.yielded&&distance([r.at[0],r.at[2]])<140)){
   const pos=r.yielded?new Vector3().fromArray(r.at):ground(SITE.commander);
   actor=ai.enemies.find(e=>e.id===ID)||ai.placePost({id:ID,pos,yaw:yawTo(pos,desk),type:'officer',surrender:1,patrol:[]});
   if(!actor)return;
   if(r.hp&&actor.alive)actor.health=Math.min(actor.health,r.hp);
   if(r.yielded&&actor.alive)ai.debug.yields.restorePrisoner(actor,r)
  }
  if(!actor)return;
  remember(actor);
  if(!announced&&d<15&&actor.alive&&!actor.yielded&&ai.alert==='calm'){
   announced=true;
   line('Col. Sokolov',s.dead?'You put my dead son’s name in print. Show me the ledger.':({
    keys:'They got their keys back. Why are eleven more drivers on my list?',
    staff:'I put the couple in my own car. Now you want eleven more?',
    hearing:'I promised those drivers a hearing. I never promised to pay them.',
    published:'That order was for my son. Who gave you leave to print it?'
   })[s.outcome])
  }
 }
 return {update,restore,target,location,dispose(){for(const fn of off)fn?.()}}
}

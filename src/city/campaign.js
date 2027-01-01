import {missionOf} from '../missions/index.js';
import {startChapterReplay} from './replay-chapters.js';
import {clearReplay,replaySaved} from '../core/replay-storage.js';
import {degree,neighbour} from '../core/nav-edges.js';
import {porterBearing} from './laundry.js';
import {lastCall} from './last-call.js';
import {driveGuide} from './drive-guide.js';
import {reachPin} from './escape-routes.js';
import {transferLayout} from './transfer.js';
import {upgradeCity} from './migration.js';
import {installSystems} from './systems.js';
import {installHome} from './home.js';
import {installJobs} from './jobs.js';
import {installLife} from './life.js';
import {NIGHT,untilNight} from './weather.js';
import {installSurveyLife} from './survey-life.js';
import {installGarage} from './garage.js';

import {cityKey as KEY} from './trips.js';
import {shelve} from './campaign-shelf.js';
const meetup={label:'The Stairs · Betlemi rendezvous',x:-464,z:-131.5};
function read(){
 try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}
}
// An in-place chapter change must survive a plain reload. Keep the old
// address until the first quiet checkpoint, then advance both in one turn.
export function writeHandoff(data,env=globalThis){
 if(data.mission!=='stairs'||data.checkpoint.mission!==data.mission)throw Error('Invalid chapter handoff');
 const url=new URL(env.location.href),store=env.localStorage,previous=store.getItem(KEY);
 url.searchParams.set('mission',data.mission);
 store.setItem(KEY,JSON.stringify(data));
 try{env.history.replaceState(env.history.state,'',url)}
 catch(error){
  if(previous===null)store.removeItem(KEY);else store.setItem(KEY,previous);
  throw error
 }
}
function compass(g){
 const guide=driveGuide(g),hud=document.createElement('div');
 hud.dataset.cityCompass='';
 hud.style.cssText='position:fixed;top:6rem;left:50%;transform:translateX(-50%);font:600 clamp(14px,.9rem,24px)/1.2 system-ui;letter-spacing:.04em;color:#ffe1a2;text-shadow:0 1px 3px #000;padding:7px 14px;background:linear-gradient(90deg,transparent,#141616bd 14%,#141616bd 86%,transparent);pointer-events:none;z-index:4;white-space:nowrap';
 const root=document.getElementById('ui')||document.body;
 hud.hidden=true;root.append(hud);
 return (t,tip)=>{
  const visible=g.state==='playing'&&!g.metro?.active&&!root.classList.contains('map-open');
  const road=visible?guide(t):null;
  hud.hidden=!visible||!t&&!road&&!tip;
  if(hud.hidden)return;
  if(tip){
   if(hud.textContent!==tip)hud.textContent=tip;
   return
  }
  const deadline=g.city.deadLetter?.active?g.city.deadLetter.target():null;
  if(road?.notice){
   const notice=deadline?deadline.label+'  |  '+road.notice:road.notice;
   if(hud.textContent!==notice)hud.textContent=notice;
   return
  }
  const p=g.player,aim=road||t,dx=aim.x-p.pos.x,dz=aim.z-p.pos.z;
  const angle=Math.atan2(dx,-dz)+p.yaw;
  const arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8];
  const range=road?Math.round(road.metres)+' m by road':Math.round(Math.hypot(dx,dz))+' m';
  const route=t.prompt||[arrow,t.label,range].join('   ');
  const line=deadline&&!t.deadLetter?deadline.label+'  |  '+route:route;
  if(hud.textContent!==line)hud.textContent=line;
 }
}
export function installCity(g){
 installGarage(g);
 // Baths and Stairs replays run the same map systems (including physical
 // doors and parked cars), but only save progress via their own story slots.
 const single=!!g.replayId&&g.replayId===g.mission.id;
 const w=g.world,p=g.player,cp=g.story.checkpoint,show=compass(g);
 const survey=!!w.uptown?.survey,call=lastCall(g);
 const jobs=installJobs(g),life=survey?installSurveyLife(g):installLife(g);
 let otherLayout;
 const home=installHome(g);
 let contact=null,stepTo=null;
 // Stay on the connected pavement beside the meeting point. Project a
 // short way ahead of a walker so the courier can step out of their path.
 function makeRoom(dt){
  const at=contact.root.position,dx=at.x-p.pos.x,dz=at.z-p.pos.z;
  if(!stepTo&&dx*dx+dz*dz<16&&Math.abs(at.y-p.pos.y)<1.6){
   const vx=p.vel?.x||0,vz=p.vel?.z||0;
   const t=Math.max(0,Math.min(.5,(dx*vx+dz*vz)/(vx*vx+vz*vz||1)));
   const gap=q=>(q.x-p.pos.x-t*vx)**2+(q.z-p.pos.z-t*vz)**2;
   const cell=gap(at)<1&&g.nav.nearest(at,1);
   if(cell){
    let best=1.2;
    for(let i=0;i<degree(cell);i++){
     const q=neighbour(cell,i);
     if(q.link||q.blocked||Math.abs(q.y-at.y)>.55||Math.hypot(q.x-meetup.x,q.z-meetup.z)>2.6)continue;
     const score=gap(q)-Math.abs((q.x-at.x)*vx+(q.z-at.z)*vz)*.5;
     if(score>best){stepTo=q;best=score}
    }
   }
  }
  if(stepTo){
   const d=at.distanceTo(stepTo),u=Math.min(1,dt*2.1/(d||1));
   const vx=(stepTo.x-at.x)*u/dt,vz=(stepTo.z-at.z)*u/dt;
   const a=contact.root.rotation.y;
   contact.setMove(-vx*Math.sin(a)-vz*Math.cos(a),vx*Math.cos(a)-vz*Math.sin(a));
   at.lerp(stepTo,u);
   if(u===1){stepTo=null;contact.setMove(0)}
  }
 }
 let prior=null,countdown=1,pending=false,started=false,handoff=false;
 const dist=t=>Math.hypot(p.pos.x-t.x,p.pos.z-t.z);
 function liberated(){
  if(!Array.isArray(prior?.freed)||!Array.isArray(prior?.cut))return;
  w.raiseFlag(1);
  for(const id of prior.freed)w.openCage(id);
  for(const id of prior.cut)w.setAlarmDisabled(id);
  for(const id of prior.broken||[])w.breakAlarm?.(id);
 }
 // A civilian must finish or leave an ID check before a quiet save.
 // The next load may defer that sentry until the player leaves the corner.
 const busy=()=>g.city?.trespass?.active||g.city?.occupation?.inspection?.civilian||life.alerted||g.city?.occupation?.wanted||g.city?.funicular?.active||g.city?.hotelLift?.active||g.metro?.active;
 function save(){
  if(single)return false;
  if(!started||g.city.reloading||busy()||!cp.quiet(true))return false;
  try{
   if(g.replayId)g.stats.time=Math.max(0,g.time-g.stats.startTime);
   const checkpoint=cp.snapshot('district transfer');
   if(!cp.valid(checkpoint))return false;
   const data={...systems.snapshot(),survey,otherLayout,mission:g.mission.id,difficulty:g.difficultyId,checkpoint,prior,home:home.snapshot(),jobs:jobs.snapshot(),life:life.snapshot(),time:Date.now()};
   if(handoff){writeHandoff(data);handoff=false}
   else localStorage.setItem(KEY,JSON.stringify(data));
   if(g.replayId)replaySaved();
   pending=false;countdown=45;return true
  }catch(e){console.warn('Campaign save',e);return false}
 }
 function start(q){
  const fresh=q.get('cityNew')==='1';
  if(fresh){
   const url=new URL(location.href);url.searchParams.delete('cityNew');history.replaceState(null,'',url);
   if(!g.replayId)shelve();
   localStorage.removeItem(KEY)
  }
  const data=fresh?null:read(),s=data?.checkpoint;
  const resume=s&&!!data.survey===survey&&s.mission===g.mission.id&&cp.valid(s);
  // the next save would replace a campaign that cannot go on from here (the address names another mission)
  if(s&&!resume&&!single&&!g.replayId)shelve();
  if(resume){otherLayout=data.otherLayout;prior=data.prior;home.restore(data.home);jobs.restore(data.jobs);life.restore(data.life);systems.restore(upgradeCity(data))}
  // Replays have no real campaign receipts. A blank war would otherwise
  // count every site as held and multiply the chapter's guard roster.
  if(g.replayId)g.city.war?.lock?.(g.replayId);
  if(g.replayId&&!resume){
   const baths=missionOf('baths');
   prior={freed:Object.keys(baths.captives),cut:baths.alarms};
   if(!startChapterReplay(g,g.replayId,q.get('diff')||'rebel'))throw Error('Missing operation '+g.replayId);
   pending=true;countdown=.2
  }else g.startMission(q.get('diff')||'rebel',{skipIntro:true,from:resume?s:null});
  liberated();
  // A cross-page launch needs a gesture for pointer lock and audio.
  // Offer the Baths film here only on deliberate new games.
  if(!q.has('hold')){
   g.city.replayOpening=!!g.replayId&&!resume&&q.get('skipIntro')!=='1';
   g.city.opening=fresh&&g.mission.id==='baths';
   g.setState('paused')
  }
  if(s&&!resume)g.ui.toast?.('Campaign save unavailable. Restarting chapter.','warn')
 }
 const atMeeting=()=>g.mission.id==='baths'&&g.story.roaming&&dist(meetup)<=3.5;
 const canMeet=()=>atMeeting()&&p.mode==='walk'&&p.grounded&&p.alive&&!busy()&&g.ai.alert==='calm';
 function beginStairs(){
  if(g.city.reloading||g.state!=='playing'||!canMeet())return false;
  call.clearPin();
  const s=cp.snapshot('district transfer'),pos=p.pos.clone();
  prior={freed:s.story.freed,cut:s.alarmsCut,broken:s.alarmsBroken};
  // Leave the courier at the rendezvous until the player has walked away.
  // A mission handoff must never make the person in front of the player vanish.
  if(contact){stepTo=null;contact.setMove(0);contact.play('talk')}
  g.startMission(g.difficultyId,{mission:'stairs',skipIntro:true});
  if(g.mission.id!=='stairs')return false;
  p.teleport(pos,s.player.yaw);p.pitch=s.player.pitch;cp.restoreGear(s);
  w.restore(s.extra.world);liberated();
  const wait=untilNight(g.city.weather?.hour??NIGHT);
  if(wait>0){g.city.weather.advance(wait);g.ui.fade?.(1,.001)?.then?.(()=>g.ui.fade(0,2.4))}
  handoff=true;started=false;pending=true;countdown=.5;
  g.ui.toast?.((wait>0?'After dark · ':'')+'The Stairs · Look for a ladder behind the long house','good');return true
 }
 function complete(){
  pending=true;countdown=.25;call.announce();
  g.ui.toast?.(g.mission.id==='baths'?'Quarter liberated · Meet in Betlemi · M then S to pin':'The lines are open · M then S to pin the next lead','good')
 }
 // An area clue has no point for the map to highlight.
 function target(){return porterBearing(g)?null:pointTarget()}
 function pointTarget(){
  if(g.city.chapters?.inside)return g.city.chapters.shelter.target();
  const pin=g.city.pin;
  if(pin&&pin.transport==null&&pin.parcel==null&&dist(pin)<3){
   if(pin.detained)call.clearPin();else reachPin(g.city)
  }
  // Arriving consumes a pin. Keep the actual meeting prompt until departure,
  // even with an optional job still running on the other side of town.
  if(atMeeting())
   return {...meetup,prompt:p.mode!=='walk'?'Leave the vehicle to meet your contact':busy()||g.ai.alert!=='calm'?'Lose your pursuers':call.prompt()};
  const relay=g.city.underLine?.target?.()||g.city.stationShelter?.target?.()||g.city.relay?.target?.()||g.city.nightBell?.target?.()||g.city.clinic?.target?.()||g.city.pumpHouse?.target?.();
  if(relay&&!g.city.deadLetter?.active&&!g.city.prisons?.active&&!g.city.bases?.active)return relay;
  const base=g.city.bases?.target?.();
  if(base&&(g.city.bases.active||!g.city.pin||g.city.pin.base===base.base))return base;
  const prison=g.city.prisons?.target?.();
  if(prison&&(g.city.prisons.active||!g.city.pin||g.city.pin.prison===prison.prison))return prison;
  const warning=g.city.deadLetter?.target();
  if(warning&&(!g.city.pin||g.city.pin.deadLetter))return warning;
  const side=g.city.activities?.target(),story=g.city.chapters?.target();
  const extra=side?.prompt&&(!g.city.pin||g.city.pin.request===side.request)?side:story?.prompt?story:null;
  if(extra)return extra;
  const atHome=g.story.roaming&&g.mission.id==='stairs'&&!jobs.target()&&home.target();
  if(atHome?.prompt)return atHome;
  const escort=g.city.extraction,pickup=escort?.prompt?.();
  if(pickup)return pickup;
  if(escort?.active&&(p.mode!=='drive'||!g.city.pin))return escort.target();
  const ride=g.city.fatherRide,boarding=ride?.prompt?.();
  if(boarding)return boarding;
  if(ride?.active&&(p.mode!=='drive'||!g.city.pin||g.city.pin.fatherRide))return ride.target();
  const frame=g.city.honestFrame?.target?.();
  if(g.city.honestFrame?.active&&frame)return frame;
  if(g.city.pin)return g.city.funicular?.nextStop?.(g.city.pin)??g.city.pin;
  if(side)return side;
  const visit=g.city.secondKey?.target?.();
  if(visit)return visit;
  const cargo=g.city.smuggling?.target?.();
  if(cargo)return cargo;
  if(frame)return frame;
  const hijack=g.city.subsurfaceHijack?.target?.();
  if(hijack&&!g.city.chapters?.running)return hijack;
  const press=g.city.press?.target?.();
  if(press&&!g.city.chapters?.running)return press;
  const hotel=g.city.guestbook?.target?.();
  if(hotel&&!g.city.chapters?.running)return hotel;
  const fort=g.city.forts?.target?.();
  if(fort&&!g.city.chapters?.running)return fort;
  if(!g.story.roaming)return null;
  if(g.mission.id==='baths')return meetup;
  const local=jobs.target()||home.target();
  return local?.prompt?local:story||local
 }
 function update(dt){
  const tip=porterBearing(g);
  // The close-range interaction already identifies the person. Looking
  // away restores the search clue until the lock has actually opened.
  const item=tip&&p._?.interact?.current;
  const atLock=item?.kind==='cage'&&item.id===g.city.pin?.crewTip;
  show(tip?null:pointTarget(),atLock?null:tip);
  if(g.state!=='playing'||dt<=0){call.cancel();g.city.weather.update(0);return}
  started=true;
  life.update(dt);
  systems.update(dt);
  if(g.state!=='playing'||g.city.funicular?.active||g.city.hotelLift?.active){call.cancel();return}
  if(g.story.roaming&&g.mission.id==='stairs'){
   jobs.update(dt);
   if(!jobs.target())home.update(dt)
  }
  if(contact&&dist(meetup)>65){contact.dispose();contact=null;stepTo=null}
  if(g.story.roaming&&g.mission.id==='baths'&&dist(meetup)<55){
   if(!contact){
    contact=g.actors.spawn('civilian',{id:'courier',variant:3});
    const at=w.layoutOf('stairs').playerSpawn.pos.clone();
    at.x+=1.65;
    const spot=g.nav.nearest(at,3);
    contact.root.position.copy(spot||at);
    contact.setWeaponVisible?.(false);contact.play('idle')
   }
   const at=contact.root.position;
   contact.root.rotation.y=Math.atan2(at.x-p.pos.x,at.z-p.pos.z);
   makeRoom(dt)
  }
  if(call.confirm(dt,canMeet()&&!document.getElementById('ui')?.classList.contains('map-open'))&&beginStairs())return;
  if(!single&&(countdown-=dt)<=0&&!save())countdown=pending?1:5
 }
 g.city={lastCall:call,surveyStops:w.uptown?.stops,jobs,life,home,meetup,start,complete,beginStairs,save,update,target};
 if(g.replayId&&!single)g.city.finishReplay=id=>{
  if(g.replayId!==id||g.city.reloading)return;
  g.city.reloading=true;
  const s=g.stats;
  s.time=Math.max(0,g.time-s.startTime);
  s.captivesTotal=s.intelTotal=s.captives=s.intel=0;
  g.story.hush();g.ui.prompt?.(null);clearReplay();
  g.setState('outro')
 };
 g.city.changeLayout=()=>{
  if(g.replayId)return 'Return to the menu to change replay map';
  if(g.city.chapters?.running||g.city.chapters?.inside)return 'Finish the operation and return to the street first';
  if(g.city.bases?.active)return 'Extract on foot through either gate or the tunnel';
  if(g.city.prisons?.active)return 'Escort the prisoner to safety or ask them to wait';
  if(g.city.secondKey?.active)return 'Finish the handover or walk away before changing city layout';
  if(g.city.honestFrame?.active)return 'Deliver the cloth roll before changing city layout';
  if(g.city.deadLetter?.active)return 'Warn Nino before changing city layout';
  if(g.city.extraction?.active)return 'Drop off Natia or walk away from the parked car first';
  if(g.city.fatherRide?.active)return 'Take Otar to the baths or walk away from the parked car first';
  if(g.recorder?.busy)return 'Stop recording first';
  if(g.city.activities.snapshot().active)return 'Finish or cancel the active request';
  if(!save())return 'Resume and find a quiet place on foot';
  try{
   const next=transferLayout(read());
   localStorage.setItem(KEY,JSON.stringify(next));
   g.city.reloading=true;
   const url=new URL(location.href);
   if(next.survey)url.searchParams.set('survey','1');else url.searchParams.delete('survey');
   url.searchParams.delete('cityNew');url.searchParams.set('mission',next.mission);
   url.searchParams.set('auto','1');url.searchParams.set('diff',next.difficulty);
   location.replace(url)
  }catch{return 'Cannot switch routes. Check available storage.'}
 };
 g.canTravel=()=>!g.city.secondKey?.active&&!g.city.honestFrame?.active&&!g.city.bases?.active&&!g.city.prisons?.active&&!g.city.deadLetter?.active&&!g.city.extraction?.active&&!g.city.fatherRide?.active&&!busy()&&cp.quiet(true);
 const systems=installSystems(g);
 g.city.requestSave=()=>{pending=true;countdown=.35};
 for(const event of ['city:home','city:relay','city:convoyDown','city:trade','city:reward','city:activity'])g.bus.on(event,g.city.requestSave);
 g.bus.on('checkpoint',()=>{pending=true;countdown=.05});
 g.bus.on('state',({state})=>{if(state==='paused')save()});
 // On pagehide the browser already chose the destination. Never advance
 // a still-pending chapter under the previous chapter's reload address.
 addEventListener('pagehide',()=>{if(!handoff&&!g.city.reloading)save()})
}

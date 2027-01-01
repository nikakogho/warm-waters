// The garrison between two alarms: papers on the pavement, a squad on the march, an errand to the baker, men who smoke, eat, play,
// sleep, telephone, unload a lorry, relieve each other. Limits and places: army-day.js. The scenes are in routine-scenes.js, the men
// in routine-men.js, what they hold in routine-kit.js, where there is room in routine-places.js.
// Only free roaming in an occupied district; everything comes and goes where the player does not see it.
import {routinePlaces} from './routine-places.js';
import {routineKit} from './routine-kit.js';
import {routineMen} from './routine-men.js';
import {routineScenes} from './routine-scenes.js';
import {districtAt} from './occupation.js';

const NEAR=240,LEAVE=255;                   // metres
const AGAIN=900,LOST=85;                    // seconds and metres round a place where they lost a man
const GAP=[150,35];                         // seconds: a round of scenes, and the pause at its end
const SQUAD=210;                            // seconds from one squad to the next at the earliest

// Their share of the soldiers round the player: two thirds, and a raid (four men) finds room beside it. On the
// mildest level a squad alone exceeds it, for the two minutes it takes to pass
export const share=men=>Math.min(Math.round(men*2/3),men-4);
// How likely each is at this hour. Rain leaves the walking ones. often: army-day.js, by difficulty; a hard occupation checks and
// marches, a mild one sits on its crates
export function wants(hour,rain=0,often=1){
 const h=(hour+24)%24,day=h>=7&&h<20,dry=(rain<.25?1:rain<.5?.35:0)/often,at=(a,b,x,y)=>h>=a&&h<b?x:y;
 return {
  check:at(6,22,3.4,1)*often,squad:at(7,22,2.6,.5)*often,shop:at(7,20,at(7,11,3,2.2),0),
  smoke:1.3*(dry||.15/often),eat:at(11.5,14.5,3,at(18,21,1.4,.15))*dry,board:at(14,22,1.7,0)*dry,phone:at(17,23,1.5,.7)*(dry||.3/often),
  sleep:at(13,16,1.3,day?.35:1.1)*dry,watch:at(9,20,1.1,0)*dry,relief:(h%6<1?2.6:.9)/often,boxes:at(8,18,1.8,0)*(dry||.4/often),truck:.8*(dry||.2/often)}
}

export function installArmyRoutine(g){
 const u=g.world.uptown,day=g.city.armyDay;
 if(!u?.survey||!day||!g.ai?.placePost||!g.ai.debug)return {};
 const places=routinePlaces(g),kit=routineKit(g),men=routineMen(g,kit,places),stage=routineScenes(g,{places,men,kit,day});
 const p=g.player,list=stage.list,dead=[],was=p.pos.clone(),eye=p.pos.clone();
 let losses=[],clock=0,began=0,slow=0,cool=2,last='',squadAt=-60,due=0,off=false,only=null;
 const away=q=>Math.hypot(q.x-p.pos.x,q.z-p.pos.z);
 stage.lost=q=>losses.some(l=>clock-l.at<AGAIN&&(l.x-q.x)**2+(l.z-q.z)**2<LOST*LOST);
 const thin=d=>losses.filter(l=>l.district===d&&clock-l.at<AGAIN).length;
 function lose(e){if(!e.counted){e.counted=true;losses.push({x:e.pos.x,z:e.pos.z,district:districtAt(e.pos,true),at:clock});if(losses.length>40)losses.shift()}}
 // men and things leave when he cannot see them; who fell or gave up stays where he is, as ever
 function close(s,force){
  for(let i=s.men.length;i--;){
   const e=s.men[i];
   if(!g.ai.enemies.includes(e)){stage.wind(s);s.men.splice(i,1);continue}
   if(!e.alive||e.yielded){stage.wind(s);lose(e);kit.hold(e.actor,null);dead.push(e);s.men.splice(i,1);continue}
   if(!force&&!stage.hidden(e.pos,.5))continue;
   const duty=e.duty;e.duty=null;if(g.ai.withdrawPost(e)){stage.wind(s);kit.hold(e.actor,null);s.men.splice(i,1)}else e.duty=duty
  }
  if(s.men.length||!force&&s.props.some(m=>m.parent===g.scene&&!day.unseen(m.position,.5,stage.far(),.4)))return false;
  stage.clear(s);list.splice(list.indexOf(s),1);return true
 }
 const pause=()=>(clock-began)%day.wait(GAP[0])>day.wait(GAP[0])-GAP[1];
 // Leave the street to its garrison or a passing column. Sample only at
 // scheduling time. Existing scenes keep their routes, including witnesses.
 function busyStreet(){
  const life=g.city.life;
  if(life?.alerted||places.reserved(p.pos))return true;
  for(const a of life?.traffic||[]){
   if((a.i<2||a.army)&&!a.away&&!a.captured&&!a.wreck&&a.crew&&!a.crew.empty&&
      a.mesh.position.distanceToSquared(p.pos)<90*90)return true
  }
  let stationed=0;
  for(const e of g.ai.enemies){
   if(!e.streetPost||!e.alive||e.yielded||e.pos.distanceToSquared(p.pos)>=115*115)continue;
   if(/^(routine|beat|roof)-/.test(e.id))continue;
   if(++stationed>=5)return true
  }
  return false
 }
 function choose(){
  const w=wants(stage.hour(),g.city.weather?.rainfall??0,day.often),here=list.filter(s=>away(s)<NEAR+15),heads=here.reduce((n,s)=>n+s.men.length,0),live=new Set(list.map(s=>s.kind));
  const night=stage.hour()<6||stage.hour()>=23,hard=day.often,scenes=night?1:2,most=Math.min(share(day.limit.men),hard<.9?2:hard>1.2?4:3),d=districtAt(p.pos,true),short=thin(d);
  if(short>=8||here.length>=(short>=4?1:scenes))return;
  // a squad needs almost the whole share: now and then the street is kept free for it
  const squad=clock-squadAt>day.wait(SQUAD)&&!live.has('squad');
  const room=!heads||heads+6<=most;
  if(squad&&!room&&!due)due=clock+150;
  if(due&&clock>due){due=0;squadAt=clock-day.wait(SQUAD-60)}
  // now and then the street belongs to nobody for a while: a raid needs a place as well as men
  if(!only&&!due&&pause())return;
  let l=only?[only]:[];
  if(!only)for(let a=Object.entries(w).filter(([k,v])=>v>0&&k!==last&&!live.has(k)&&(k!=='squad'||squad&&room)).map(([k,v])=>[k,Math.random()**(1/v)]).sort((a,b)=>b[1]-a[1]),i=0;i<a.length&&i<4;i++)l.push(a[i][0]);
  if(due&&!only){if(!room)return;l=['squad']}
  for(const k of l){
   if(!only&&heads+stage.kinds[k].men>most&&!(k==='squad'&&room))continue;
   const s=stage.kinds[k].start();if(!s)continue;
   s.kind=k;list.push(s);
   if(s.men.length<stage.kinds[k].men){stage.wind(s);s.over=true;close(s,true);continue}
   last=k;cool=stage.trend.length()>6?6:Math.max(8,day.wait(12));if(k==='squad'){squadAt=clock;due=0}return s
  }
  cool=1.5
 }
 function reset(){
  for(const s of list){stage.stop(s);stage.clear(s,true)}
  list.length=dead.length=0;stage.reset();stage.trend.set(0,0,0);cool=2;last='';due=0;began=clock;squadAt=clock-day.wait(SQUAD-25)
 }
 g.bus.on('reset',reset);
 g.bus.on('enemy:killed',({enemy})=>{if(enemy&&list.some(s=>s.men.includes(enemy)))lose(enemy)});
 const api={
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;
   const t0=performance.now();clock+=dt;stage.tick(dt);const roam=day.roam();
   if(roam)places.scan();
   for(const s of list)stage.step(s,dt);
   g.city.streetDoorKit?.update(dt);if(kit.out)kit.update();
   if((slow-=dt)<=0){
    // which way he is going, on foot or in a car
    slow=.4;const x=(p.pos.x-was.x)/.4,z=(p.pos.z-was.z)/.4;was.copy(p.pos);if(Math.hypot(x,z)<60)stage.trend.lerp(eye.set(x,0,z),.12);
    for(const s of [...list]){
     const d=away(s),free=!day.occupied(s);if(free&&!s.broken){stage.stop(s);s.t=1e9}
     if(s.over||s.broken||s.t>s.life||d>LEAVE||d>75&&s.t>25&&stage.hidden(s,2)&&!s.held.length&&behind(s)||(due&&!s.held.length||pause()&&!s.file)&&d>40&&stage.hidden(s,2)||!roam)if(d>LEAVE||!roam||s.broken||!s.host&&!s.men.some(e=>e.script))close(s)
    }
    for(let i=dead.length;i--;){const e=dead[i];if(!g.ai.enemies.includes(e)||!e.yielded&&away(e.pos)>LEAVE&&g.ai.retirePost(e))dead.splice(i,1)}
    if((cool-=.4)<=0&&!off&&day.calm()&&day.occupied(p.pos)&&!busyStreet())choose()
   }
   api.ms=api.ms*.98+(performance.now()-t0)*.02
  },
  ms:0,list,places,stage,kit,men,
  // for the tests: one kind at once, or nothing at all
  play(kind){only=kind;const s=choose();only=null;return s},
  set quiet(v){off=v},get quiet(){return off},close,
  // the scenes themselves are not worth a save; where they lost somebody is
  snapshot:()=>({losses:losses.filter(l=>clock-l.at<AGAIN).map(l=>({x:Math.round(l.x),z:Math.round(l.z),ago:Math.round(clock-l.at)}))}),
  restore(s){losses=(Array.isArray(s?.losses)?s.losses:[]).filter(l=>Number.isFinite(l?.x)&&Number.isFinite(l?.z)).slice(-40).map(l=>({x:l.x,z:l.z,district:districtAt(l,true),at:clock-Math.max(0,Number(l.ago)||0)}))}
 };
 const behind=s=>{const v=g.camera.getWorldDirection(eye);return (s.x-p.pos.x)*v.x+(s.z-p.pos.z)*v.z<0};
 return api
}

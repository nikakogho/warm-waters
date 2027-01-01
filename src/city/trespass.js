// An unarmed civilian on army ground, and a man in a stolen uniform. Owner, 2026-12-31: soldiers do not open fire at once, but they
// "react how real soldiers would react, shouting, telling you to go away, after enough seconds or if u get near enough drawing guns".
// ai/perception.js asks meet() at the moment a guard would open the fight, and passes() before he looks at all.
import {Vector3} from 'three';
import {districtAt} from './occupation.js';
import {uniformRules,DISTRICTS} from './uniform.js';
import {yawTo} from '../ai/types.js';
import {remember} from '../ai/perception.js';
import {goHome} from '../ai/calm.js';
import {halt} from '../ai/move.js';
import {trespassLine} from '../story/voices/trespass.js';
import {NAMES} from '../story/voices/cast.js';

export const TIMES={shout:7,aim:6,near:5,close:1.7,back:75,answer:10,ask:5.5,asks:240};
const ACTS=/^(fort|prison|base|depot|loot|outpost|flag|alarm|relay|clinic|pump)$/;
export function installTrespass(g){
 const {player:p,bus,ai}=g,c=g.city,A=ai?.debug;
 if(!g.world?.uptown?.survey||!A){let archive;return {meet:()=>false,passes:()=>false,dressed:()=>false,snapshot:()=>archive,restore(s){archive=s},update(){}}}
 const rules=uniformRules(1+Math.floor(Math.random()*1e6)),men=new Map(),cleared=new Map(),asked=new Map(),here=new Vector3();
 let t=0,stage='',place=null,since=0,left=0,said=0,hostile=-1e9,warned=new Map(),outfit=null,worn=false,hold=0,armedKey=false,ask=null,poll=0,lines=0;
 const flat=e=>Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z);
 const able=e=>e?.alive&&!e.held&&!e.yielded&&!e.disarmed&&!e.asleep&&!e.egress&&ai.enemies.includes(e);
 const district=()=>districtAt(p.pos,true);
 // Which army ground does this guard keep? Bunkers have no gate a civilian could take by mistake: they stay as they were.
 function ground(e){
  if(e.outpostGuard){const f=c.warOutposts?.posts?.find(q=>q.id===e.outpostGuard);return f&&!c.warOutposts.state(f.id)?.taken?{key:f.id,d:f.district,inside:f.site.inside}:null}
  if(e.fortGuard){const s=g.world.uptown.forts?.find(q=>q.id===e.fortGuard);return s&&!c.forts?.has?.(s.id)?{key:'fort:'+s.id,d:s.district,inside:s.inside}:null}
  const id=e.baseGuard||e.prisonGuard||e.depotGuard,L=e.baseGuard?c.bases?.sites:e.prisonGuard?c.prisons?.sites:e.depotGuard?c.warDepots?.sites:null,s=L?.find(q=>q.id===id);
  return s?{key:(e.baseGuard?'base:':e.prisonGuard?'prison:':'')+id,d:s.district,inside:s.inside,suspect:()=>e.baseGuard&&s.suspect>0}:null
 }
 const quiet=()=>g.state==='playing'&&p.alive&&p.mode==='walk'&&!p.carrying&&!p.blocked&&!c.occupation?.wanted&&!c.life?.alerted&&ai.alert!=='combat'&&t>hostile;
 // a weapon in the hand is no civilian; a rifle on a soldier is, until he raises it
 const unarmed=()=>g.weapons?.holstered!==false||g.weapons.hidden;
 const civil=()=>quiet()&&unarmed();
 const dressed=()=>worn&&quiet()&&!g.weapons?.aiming&&!g.weapons?.throwing&&!p.crouched&&!g.input?.down('fire');
 // Spoken from where he stands, subtitle and recording together; a line without a recording is a subtitle only (audio/voice.js). A guard keeps the voice he began with.
 const voices=new WeakMap();let mouth=null;
 const line=(e,kind,en)=>{const l=trespassLine(kind,{officer:e.type==='officer',who:voices.get(e),en});voices.set(e,l.who);return l};
 const hush=()=>{mouth?.h?.stop();mouth=null};
 function speak(e,l,o={}){hush();mouth={e,h:g.voice?.play?.(l,{pos:e.pos,follow:e,enemy:e,...o})}}
 function say(e,kind,seconds=3){
  const l=line(e,kind),o={pos:e.pos,follow:e,enemy:e,loud:/^(shout|aim|spy)$/.test(kind)};hush();
  if(g.voice?.say)mouth={e,kind,h:g.voice.say(l,o)};else g.ui?.subtitle?.(NAMES[l.who],l.en,seconds,o);
  e.actor.play?.('talk');said=t
 }
 // The panel shows his question. If he is still saying that the last answer was wrong, the question is heard after it.
 function askAloud(e,l,mine){
  const h=mouth?.e===e&&mouth.kind==='wrong'?mouth.h:null;
  if(h?.done)h.done.then(ok=>{if(ok&&ask===mine)speak(e,l)});else speak(e,l)
 }
 // ---- one soldier's part: he stands, turns with the stranger, lifts the gun when it comes to that
 function hands(e,dt){
  const row=men.get(e);if(!row)return false;
  if(!able(e)){free(e,false);return false}
  if(!row.stood){row.stood=true;halt(A,e);e.chat=null}
  e.faceYaw=yawTo(e.pos,p.pos);e.speedWant=0;
  if(stage==='aim'){if(row.pose!=='aim'){row.pose='aim';e.actor.play?.('aim')}e.actor.aimAt?.(here.copy(p.pos).setY(p.pos.y+1.15))}
  else if(row.pose!=='point'){row.pose='point';e.actor.aimAt?.(null);e.actor.play?.('point')}
  return true
 }
 function free(e,home=true){men.delete(e);if(e.script===hands)e.script=null;else return;e.actor?.aimAt?.(null);if(home&&able(e)){e.awareness=0;e.calmT=2;goHome(A,e)}}
 const sees=e=>flat(e)<30&&A.los(e.eye,p.eye());
 const nearest=()=>[...men.keys()].sort((a,b)=>flat(a)-flat(b))[0];
 function enter(e){if(men.has(e)||e.script)return;e.sees=0;e.awareness=.5;men.set(e,{});e.script=hands}
 function begin(e,q,to='shout'){
  if(place&&place.key!==q.key)end();
  place=q;enter(e);
  if(!stage){stage=to;since=t;left=0;say(e,to==='aim'?'aim':warned.get(q.key)>t?'again':'shout');g.ui?.toast?.(to==='aim'?'They are aiming at you · Walk out':'Army ground · Leave, or they will aim at you','warn');bus.emit('city:trespass',{stage,site:q.key,enemy:e.id})}
 }
 function end(last=null){
  const e=last&&nearest();if(e&&t-said>1)say(e,last);
  for(const q of [...men.keys()])free(q);stage='';place=null;left=0
 }
 // He did not listen, or did something no lost civilian does
 function fight(why){
  const key=place?.key,L=[...men.keys()];stage='';place=null;hostile=t+45;shut();hush();
  for(const e of L){free(e,false);if(!able(e)||!sees(e))continue;remember(A,e,p.pos);e.awareness=1;e.pt=0}
  // those who lost sight of him in that instant look for him
  for(const e of L)if(able(e)&&!sees(e)){e.awareness=.7;e.stim.copy(p.pos);goHome(A,e)}
  if(key)bus.emit('city:trespass',{stage:'hostile',site:key,why})
 }
 function meet(e){
  if(men.has(e))return true;
  const q=ground(e);if(!q||!q.inside(p.pos.x,p.pos.z)||q.suspect?.()||!civil())return false;
  if(e.state!=='post'&&e.state!=='patrol'&&e.state!=='return'&&e.state!=='suspicious'&&e.state!=='investigate')return false;
  begin(e,q,stage||(warned.get(q.key)>t||flat(e)<TIMES.near||p.crouched?'aim':'shout'));return true
 }
 // ---- the uniform
 const body=()=>{let best=null,d=2.1;for(const b of A.bodies){const e=b.enemy;if(!e||b.carried||e.stripped||e.type==='heavy')continue;const m=b.pos.distanceTo(p.pos);if(m<d&&(e.tied||!e.yielded)){d=m;best=e}}return best};
 const clean=e=>e.tied||e.byHand;
 bus.on('enemy:killed',({enemy,weapon,takedown})=>{if(enemy)enemy.byHand=!!takedown||weapon==='takedown'});
 const watched=()=>ai.enemies.some(e=>able(e)&&!e.script&&flat(e)<28&&Math.abs(Math.atan2(Math.sin(yawTo(e.pos,p.pos)-e.yaw),Math.cos(yawTo(e.pos,p.pos)-e.yaw)))<1.25&&A.los(e.eye,p.eye()));
 function note(d,from){const q=rules.learn(d,Math.random());if(!q)return null;g.audio?.play?.('ui_page');c.requestSave?.();return q}
 function paper(d,title){g.ui?.note?.({title,author:'4th “Granit” Brigade',body:rules.notes(d).join('\n')})}
 function strip(e){
  e.stripped=true;outfit={from:e.type,d:districtAt(e.pos,true)};wear(true);
  const q=note(outfit.d);if(q)paper(outfit.d,'Found in the pocket');
  bus.emit('city:uniform',{stage:'taken',enemy:e.id})
 }
 function wear(on){worn=!!on&&!!outfit;cleared.clear();asked.clear();g.weapons?.dress?.(worn);g.ui?.toast?.(worn?'In uniform · Walk upright, do not aim, know your answers':'Own clothes again',worn?'good':'info');bus.emit('city:uniform',{stage:worn?'on':'off'});c.requestSave?.()}
 function key(dt){
  const I=g.input,down=I?.down('uniform');
  if(!down){hold=0;armedKey=true;return}
  if(!armedKey||ask||p.mode!=='walk'||!p.grounded||p.handsBusy||p.carrying||ai.alert==='combat'){hold=0;return}
  const e=!worn&&body();
  if(!e&&!outfit){armedKey=false;g.ui?.toast?.('A uniform comes from a soldier tied up or taken by hand','warn');return}
  if(e&&!clean(e)&&!outfit){armedKey=false;g.ui?.toast?.('Blood all over it · Nobody would believe that','warn');return}
  if((hold+=dt)<(e&&clean(e)?3:1.6)){g.ui?.prompt?.(e&&clean(e)?'Taking the uniform':worn?'Changing back':'Putting on the uniform',hold/(e&&clean(e)?3:1.6));return}
  hold=0;armedKey=false;
  if(watched()){hostile=t+30;g.ui?.toast?.('Somebody saw you change','warn');return}
  if(e&&clean(e))strip(e);else wear(!worn)
 }
 // ---- questions at the gate
 const doc=globalThis.document,panel=doc?.createElement?.('aside');
 if(panel){panel.id='sentry-panel';panel.style.cssText='position:fixed;top:34%;left:58%;color:#ffefcf;background:#14191cee;border-left:3px solid #d58548;padding:12px 20px;min-width:300px;font:600 17px/1.6 system-ui;white-space:pre-line;z-index:5;pointer-events:none';panel.hidden=true;(doc.getElementById('ui')||doc.body)?.append(panel)}
 function shut(){ask=null;if(panel)panel.hidden=true}
 function put(e,q,tries,used=[]){const o=rules.question(q.d,used),l=line(e,o.kind,o.ask);o.ask=l.en;ask={e,q,tries,used:[...used,o.kind],o,end:t+TIMES.answer};enter(e);if(panel)panel.hidden=false;else g.ui?.subtitle?.(NAMES[l.who],l.en,TIMES.answer,{pos:e.pos,enemy:e});e.actor.play?.('talk');said=t;askAloud(e,l,ask);bus.emit('city:sentryQuestion',{site:q.key,kind:o.kind,enemy:e.id})}
 function answer(i){
  const {e,q,tries,used,o}=ask,ok=i===o.right;shut();
  bus.emit('city:sentryAnswer',{site:q.key,kind:o.kind,ok});
  if(ok&&tries.need<=1){cleared.set(q.key,t+TIMES.asks);asked.set(e,t+TIMES.asks);say(e,'pass');free(e);e.actor.play?.('salute');return}
  if(!ok&&tries.wrong>=1)return exposed(e,q);
  if(!ok)say(e,'wrong',1.6);
  put(e,q,{need:ok?tries.need-1:tries.need,wrong:tries.wrong+(ok?0:1)},used)
 }
 function exposed(e,q){
  shut();worn=false;outfit=null;g.weapons?.dress?.(false);rules.changed(q.d);cleared.clear();stage='';
  place=q;stage='aim';since=t+2;enter(e);say(e,'spy');g.ui?.toast?.('Found out · They will change every answer in this district','warn');bus.emit('city:uniform',{stage:'lost',site:q.key});c.requestSave?.()
 }
 function question(dt){
  if(ask){
   const {e,q}=ask,I=g.input;
   if(!able(e)||!dressed()){const was=ask;shut();if(able(e)&&!men.has(e))enter(e);if(able(e)&&sees(e)&&!dressed()&&quiet())return exposed(e,was.q);free(e);return}
   if(flat(e)>9)return exposed(e,q);
   if(panel)panel.textContent=(e.type==='officer'?'Officer: ':'Soldier: ')+ask.o.ask+'\n'+ask.o.options.map((s,i)=>`[${i+1}]  ${s}`).join('\n')+'\n'+'· '.repeat(Math.max(0,Math.ceil((ask.end-t)/2)));
   for(let i=0;i<3;i++)if(I?.pressed('slot'+(i+1)))return answer(i);
   if(t>ask.end)answer(-1);return
  }
  if(!dressed()||stage)return;
  if((poll-=dt)>0)return;poll=.3;
  for(const e of ai.enemies){
   if(!able(e)||e.script||e.type==='sniper'||flat(e)>TIMES.ask||!/^(post|patrol|return)$/.test(e.state)||e.chat||e.duty)continue;
   const q=ground(e);if(!q||!q.inside(p.pos.x,p.pos.z))continue;
   const officer=e.type==='officer';if(!officer&&cleared.get(q.key)>t||asked.get(e)>t)continue;
   if(Math.abs(Math.atan2(Math.sin(yawTo(e.pos,p.pos)-e.yaw),Math.cos(yawTo(e.pos,p.pos)-e.yaw)))>1.3||!A.los(e.eye,p.eye()))continue;
   return put(e,q,{need:officer?2:1,wrong:0})
  }
 }
 // ---- what ends the patience of everybody watching
 const seen=()=>[...men.keys()].some(e=>able(e)&&sees(e));
 bus.on('interact',({kind})=>{if(!ACTS.test(kind))return;if(stage&&seen())return fight('hands on it');
  if(worn&&dressed()){const e=ai.enemies.find(q=>able(q)&&!q.script&&ground(q)?.inside(p.pos.x,p.pos.z)&&flat(q)<18&&Math.abs(Math.atan2(Math.sin(yawTo(q.pos,p.pos)-q.yaw),Math.cos(yawTo(q.pos,p.pos)-q.yaw)))<1.2&&A.los(q.eye,p.eye()));if(e)exposed(e,ground(e))}});
 for(const k of ['enemy:hit','enemy:killed','shot','player:takedown'])bus.on(k,o=>{if(k!=='player:takedown'&&(o.by??'player')!=='player')return;if(stage)fight('violence');else hostile=Math.max(hostile,t+(k==='shot'&&!o.suppressed?20:3))});
 bus.on('enemy:questioned',({enemy})=>{const d=districtAt(enemy.pos,true),q=note(d);if(q)paper(d,'What he told you')});
 bus.on('city:fortSabotaged',({district:d})=>{if(note(d))paper(d,'From the desk')});
 function reset(){for(const e of [...men.keys()]){men.delete(e);if(e.script===hands)e.script=null}stage='';place=null;hostile=-1e9;warned.clear();cleared.clear();asked.clear();shut();hush();hold=0;t=0;said=0}
 bus.on('reset',()=>{reset();g.weapons?.dress?.(worn)});bus.on('state',({state})=>{if(state!=='playing')shut()});
 return {
  meet,dressed,get worn(){return worn},get has(){return !!outfit},get stage(){return stage},get asking(){return !!ask},get active(){return !!stage||!!ask},men,rules,ground,question:()=>ask&&{...ask.o},
  // nobody looks twice at a soldier who walks like one
  passes:e=>worn&&dressed()&&!e.mastGuard&&!e.hotelGuard&&!e.pressGuard,
  notes:()=>DISTRICTS.map(d=>[d,rules.notes(d)]).filter(q=>q[1].length),
  // for tests and the console
  dress(on=true){outfit??={from:'rifleman',d:district()};wear(on)},
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;t+=dt;if(mouth&&!able(mouth.e))hush();key(dt);question(dt);
   if(!stage)return;
   for(const e of [...men.keys()])if(!able(e))free(e,false);
   if(!men.size)return end();
   if(!quiet())return fight('trouble');
   if(!unarmed()&&seen())return fight('a gun in his hand');
   if(!place.inside(p.pos.x,p.pos.z)){
    warned.set(place.key,t+TIMES.back);left+=dt;
    if(left>1.2)end('leave');return
   }
   left=0;const e=nearest(),d=flat(e);
   if(stage==='shout'){
    if(t-since>TIMES.shout||d<TIMES.near){stage='aim';since=t;say(e,'aim');g.ui?.toast?.('They are aiming at you · Walk out','warn');bus.emit('city:trespass',{stage,site:place.key,enemy:e.id})}
   }else if(t-since>TIMES.aim&&!retreating(e)||t-since>1&&d<TIMES.close)fight('did not leave')
  },
  snapshot:()=>({...rules.snapshot(),outfit,worn}),
  restore(s){rules.restore(s);outfit=s?.outfit&&typeof s.outfit==='object'?{from:String(s.outfit.from),d:String(s.outfit.d)}:null;worn=!!s?.worn&&!!outfit}
 };
 // on his way out counts as listening, for as long as a walk across the yard takes
 function retreating(e){
  if(t-since>TIMES.aim+16)return false;
  const v=p.vel;return !!v&&Math.hypot(v.x,v.z)>.6&&v.x*(p.pos.x-e.pos.x)+v.z*(p.pos.z-e.pos.z)>0
 }
}

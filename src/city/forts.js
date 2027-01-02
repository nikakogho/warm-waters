import {fortRound} from './occupation-variants.js';
import {struck} from '../weapons/strike.js';
import {Vector3} from 'three';
import {yawTo} from '../ai/types.js';
import {beginMuster} from './muster.js';

// The road transport owns replacements. Missing soldiers stay missing, even
// if a whole district streams out. Surrender is a separate, protected state.
const sitespec={
 depot:['Supply depot','Spoil the waybills','heavy','rifleman'],
 radio:['Signals station','Cut the uplink','rifleman','sniper'],
 barracks:['Garrison','Burn the call-up lists','heavy','sniper'],
 prison:['Detention yard','Seize the prison records','rifleman','rifleman'],
 fuel:['Fuel yard','Close the fuel main','heavy','rifleman']
};
const vector=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)?new Vector3(...a):null;
const armorReceipt='barracks-orders';
const alive=hp=>hp!==0&&hp!==-1;
export function installForts(g){
 const {world,player:p,ai,bus}=g,layout=world.uptown?.forts;
 // A compact visit must carry the full-scale ledger back unchanged.
 if(!layout?.length){
  let archive;
  return {codes:0,sites:[],assignments:[],has:()=>false,offline:()=>false,restricted:()=>false,target:()=>null,
   snapshot:()=>archive,restore(s){archive=s}}
 }
 const data=new Map(),members=new Map(),assignments=[],sites=[];
 const active=()=>g.mission.id==='stairs'&&g.story.roaming;
 const save=()=>g.city.requestSave?.();
 let armorCodes=false;
 const tank=s=>s.id==='barracks'&&g.city.tank?.active;
 const tankHint=()=>armorCodes?'Use codes at the tank’s rear interlock':'Copy tank codes · Rear bunkhouse safe';
 let timer=0,near=null;
 for(const h of layout){
  const {id,district,x,z}=h,[label,action,front,rear]=sitespec[id];
  const site={id,district,x,z,label,sabotaged:false,captured:false,remaining:h.guards.length,total:h.guards.length,muted:false,quiet:true,musterUsed:false};
  const f={h,site,action,detail:[],ring:0,report:null,called:false};
  sites.push(site);data.set(id,f);
  const drop=h.drop||h.at(0,14);
  const roles=[front,'rifleman','officer','rifleman',rear,'rifleman','heavy','rifleman'];
  // Forward security at the main drive, a flanking watch on either gate,
  // and a walking sentry on the inner line. No shared perception changes.
  const posts=h.safe?[h.at(0,10),null,h.at(19,1.6),h.at(6,-5),h.at(18,6),
   h.at(-18,1.6),h.at(6,7),h.at(-10,6)]:[];
  if(h.safe)Object.defineProperty(site,'alarmRaised',{enumerable:true,get:()=>f.called});
  h.guards.forEach((pos,i)=>{
   const route=i===1?fortRound(h):h.safe&&i===3?[h.at(6,-5),pos]:[],to=route[0]||posts[i]||drop;
   const spec={id:'fort-'+id+'-'+i,type:roles[i],pos,patrol:route,yaw:yawTo(pos,to),district,fort:id,order:'fort-'+id,drop};
   const member={spec,hp:undefined};
   assignments.push(spec);members.set(spec.id,member);f.detail.push(member)
  })
 }
 const has=id=>!!data.get(id)?.site.captured;
 const offline=id=>!!data.get(id)?.site.sabotaged||has(id);
 const nearSite=(h,q,r)=>q.y>=0&&Math.abs(q.y-h.flag.y)<12&&(q.x-h.x)**2+(q.z-h.z)**2<r*r;
 function restricted(id,q){
  const f=data.get(id);
  if(!f||f.site.captured||!nearSite(f.h,q,36))return false;
  // Sight, facing, light and cover are evaluated by the normal perception
  // tick. Only an exposed weapon or trespass makes a civilian suspicious.
  const armed=g.weapons?.holstered===false&&!g.weapons.hidden&&p.mode==='walk'&&!p.binoculars&&!p.handsBusy;
  return armed||f.h.inside(q.x,q.z)
 }
 function mark(m,e){
  m.hp=e.yielded?-1:e.alive?e.health:0;
  m.tagged=e.alive&&e.tagged;m.armor=e.armor;
  m.at=e.alive&&e.state==='return'?(e.egress?.at||e.pos).toArray():undefined
 }
 function recount(f){
  f.site.remaining=f.site.captured?0:f.detail.reduce((n,m)=>n+Number(alive(m.hp)),0)
 }
 function tally(){
  for(const e of ai.enemies){
   const m=members.get(e.id);
   if(m)mark(m,e)
  }
  for(const f of data.values())recount(f)
 }
 function mute(f){
  if(f.site.muted||f.site.captured)return;
  if(f.report)bus.emit('city:radioCancel',{enemyId:f.report.spec.id,reason:'muted'});
  f.site.muted=true;f.h.mute(true);f.report=null;
  g.ui.toast(f.site.label+' · Alarm disabled','good');save()
 }
 function shatter(f){
  if(f.site.captured||f.site.broken)return;
  f.site.broken=true;f.h.smash?.(true);
  if(!f.site.muted)mute(f);else save();
  if(f.fix)g.ui.toast('Alarm box destroyed · Repairs impossible','good')
 }
 // A soldier actually disembarking from the relief truck can bring a
 // replacement wire. A destroyed panel cannot be fixed in the field.
 function destination(f,s){
  return {...s,pos:f.h.at(-12,1.9),patrol:[],yaw:f.h.yaw}
 }
 function unload(s,truck){
  const f=data.get(s.fort);
  const repair=f.site.muted&&!f.site.broken&&!f.fix&&!offline('radio');
  const e=ai.deployPost(repair?destination(f,s):s,truck);
  if(e&&repair){
   f.fix={id:s.id,left:8};
   bus.emit('city:repairDetail',{label:f.site.label,id:s.fort})
  }
  return e
 }
 function work(f,e,s){
  const r=f.fix;
  if(!e.alive||e.yielded){f.fix=null;return}
  if(e.state!=='post'||e.held||e.awareness>.15||e.chat||e.egress)return;
  if(f.site.muted&&!f.site.broken&&!offline('radio')&&e.pos.distanceToSquared(f.h.alarm)<2.5**2){
   if(ai.alert!=='calm'||g.city.resistance?.jammed?.(s.district)||g.city.subsurfaceHijack?.blackoutActive?.(s.district))return;
   if(!r.begun){
    r.begun=true;
    if(p.pos.distanceToSquared(e.pos)<60**2)g.ui.toast('Repairing the alarm · '+f.site.label,'warn')
   }
   e.faceYaw=f.h.yaw;e.crouch=true;
   if((r.left-=.45)>0)return;
   f.site.muted=false;f.called=false;f.h.mute(false);
   bus.emit('city:alarmRestored',{label:f.site.label,id:s.fort})
  }
  const old=e.home.clone();
  e.home.copy(s.pos);
  if(!ai.rotatePost(e,s.patrol)){e.home.copy(old);return}
  e.postYaw=s.yaw;f.fix=null;save()
 }
 function sabotage(f){
  const s=f.site;if(s.sabotaged||s.captured)return;
  s.sabotaged=true;f.h.sabotage(true);p.makeNoise(8,'metal');
  g.ui.toast(s.label+' · Sabotaged','good');
  bus.emit('city:fortSabotaged',{...s});save()
 }
 // Each captured ledger contains one usable order. The phones are on
 // their own local lines, independent of the alarm circuit and uplink.
 const codes=()=>Math.max(0,sites.reduce((n,s)=>n+Number(s.captured)-Number(s.musterUsed),0));
 // A borrowed coat can fool one ordinary guard on a quiet line. Separate
 // prompts keep a changing balance from spending a different resource.
 function canBluff(){
  if(codes()||!g.city.guestbook?.canCall?.())return false;
  for(const f of data.values())if(f.muster)return false;
  return true
 }
 function order(f,bluff){
  const s=f.site;
  if(ai.alert!=='calm'||g.city.occupation?.wanted||g.city.life?.alerted||f.report){
   g.ui.toast('They know you’re here · Lose the search first','warn');return
  }
  const candidates=[];
  for(const e of ai.enemies){
   const m=members.get(e.id);
   if(m?.spec.fort===s.id&&f.fix?.id!==e.id)candidates.push({e,spec:m.spec})
  }
  const job=beginMuster(g,f.h,candidates,bluff);
  if(!job){g.ui.toast(bluff?'No rifleman answered · Coat kept':'No sentry answered · Code kept','warn');return}
  if(bluff){
   if(!g.city.guestbook?.spendCoat?.()){job.cancel();return}
  }else s.musterUsed=true;
  f.muster=job;
  g.audio?.playAt?.('ui_confirm',f.h.phone,{volume:.55});
  g.ui.toast(bluff?'Coat spent · One rifleman sent to the far barrier':job.count===2?'Two sentries ordered to the far barrier':'One sentry ordered to the far barrier','good');
  save()
 }
 function copyCodes(f){
  if(armorCodes||f.site.captured)return;
  const unseen=f.site.quiet&&ai.alert==='calm'&&f.site.remaining===f.site.total;
  armorCodes=true;
  const xp=unseen?220:110;
  g.city.progression.award(armorReceipt,{district:'vera',xp,cash:unseen?70:25});
  g.audio?.play?.('ui_page');
  g.ui.toast('Tank codes copied · '+xp+' XP'+(unseen?' · Unseen':'') ,'good');
  if(tank(f.site))g.ui.subtitle?.('Tako','Rear interlock. I can order the crew out.',4);
  save()
 }
 function capture(f){
  const s=f.site;tally();
  if(s.captured||!s.sabotaged||s.remaining)return;
  if(tank(s)){g.ui.toast(tankHint(),'warn');return}
  if(ai.alert==='combat'||g.city.occupation?.wanted||g.city.life?.alerted){g.ui.toast('Break contact before raising the flag','warn');return}
  s.captured=s.muted=true;f.report=null;f.h.liberate(true);f.h.mute(true);
  g.city.progression.award('fort:'+s.id,{district:s.district,xp:s.quiet?450:300,cash:105,rep:3,influence:18});
  g.ui.toast(s.label+' secured'+(s.quiet?' · Undetected bonus':''),'good');
  bus.emit('city:fortCaptured',{...s});
  if(sites.some(q=>!q.captured&&!q.musterUsed))g.ui.toast('Duty code recovered · Use a blue phone at another yard','good');
  save()
 }
 bus.on('reset',()=>{
  near=null;timer=0;
  for(const f of data.values()){
   const {site:s,h}=f;
   const add=(key,text,hold,enabled,use)=>{
    const pos=h[key].clone();pos.y-=1;
    p.addInteractable({id:'fort-'+s.id+'-'+key,kind:'fort',once:false,pos,radius:2.35,text,hold,girth:key==='flag'?.35:0,
     enabled:()=>active()&&!s.captured&&enabled()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&nearSite(h,p.pos,32),onUse:()=>use(f)})
   };
   if(h.phone){
    const pos=h.phone.clone();pos.y-=1;
    const c=Math.cos(h.yaw),v=Math.sin(h.yaw);
    for(const bluff of [false,true]){
     const enabled=()=>{
      const dx=p.pos.x-pos.x,dz=p.pos.z-pos.z;
      return active()&&!s.captured&&!s.musterUsed&&!f.muster&&s.remaining>0&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&
       dx*dx+dz*dz<=1.9**2&&dx*v+dz*c>0&&nearSite(h,p.pos,32)&&(bluff?canBluff():codes()>0)
     };
     p.addInteractable({id:'fort-'+s.id+(bluff?'-bluff':'-phone'),kind:'fort',once:false,pos,radius:1.9,
      text:bluff?'Bluff one sentry · Spend one army coat':'Call sentries away · Spend one duty code',hold:bluff?2:1.5,
      enabled,onUse(){if(enabled())order(f,bluff)}})
    }
   }
   if(h.safe){
    const pos=h.safe.clone();pos.y-=1;
    const enabled=()=>active()&&!armorCodes&&!s.captured&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&
     p.pos.distanceToSquared(pos)<=1.65**2&&
     (p.pos.x-pos.x)*Math.sin(h.yaw)+(p.pos.z-pos.z)*Math.cos(h.yaw)<-.08;
    p.addInteractable({id:'fort-barracks-safe',kind:'fort',pos,once:false,radius:1.65,hold:2.1,
     text:'Copy tank codes · Disable at rear interlock',enabled,onUse:()=>{if(enabled())copyCodes(f)}})
   }
   add('alarm','Cut the alarm wire',1.25,()=>!s.muted,mute);
   add('console',f.action,1.8,()=>!s.sabotaged,sabotage);
   add('flag','Raise the flag',2.5,()=>s.sabotaged&&!s.remaining&&!tank(s),capture)
  }
 });
 for(const key of ['enemy:killed','enemy:surrender'])bus.on(key,({enemy:e})=>{
  const m=members.get(e?.id);if(!m)return;
  mark(m,e);recount(data.get(m.spec.fort));save()
 });
 // The observer has to stay up for the length of the call. A cut wire,
 // a jammed frequency or the loss of the operator can interrupt a report.
 bus.on('ai:sighting',({enemyId,id})=>{
  const m=members.get(enemyId||id);if(!m)return;
  const f=data.get(m.spec.fort);f.site.quiet=false;
  if(f.site.muted||f.called||f.report||f.site.captured)return;
  call(f,m,'Guard calling for help')
 });
 function call(f,m,message){
  f.report=m;f.ring=3.5;
  bus.emit('city:radioStart',{enemyId:m.spec.id,label:f.site.label,duration:f.ring});
  g.ui.toast(f.site.label+' · '+message,'warn')
 }
 function alarm(f,dt){
  if(!f.report)return;
  const e=ai.enemies.find(e=>e.id===f.report.spec.id);
  if(!e?.alive||e.held||e.yielded){
   const prevId=f.report.spec.id;
   f.report=null;
   bus.emit('city:radioCancel',{enemyId:prevId,reason:'interrupted'});
   // Simultaneous sightings are edge-triggered. A second sentry who kept
   // eyes on the player won't emit another sighting until contact breaks.
   // Only the garrison has a backup operator. No inherited call progress.
   if(f.site.id==='barracks'){
    const next=ai.enemies.find(q=>q.alive&&!q.held&&!q.yielded&&!q.asleep&&q.sees>0&&members.get(q.id)?.spec.fort===f.site.id);
    if(next)call(f,members.get(next.id),'Another sentry is calling for help')
   }
   return
  }
  if((f.ring-=dt)>0)return;
  f.report=null;
  bus.emit('city:radioEnd',{enemyId:e.id});
  if(offline('radio')||g.city.resistance?.jammed?.(f.site.district)||g.city.subsurfaceHijack?.blackoutActive?.(f.site.district)||g.city.compoundGenerators?.powerOff?.('fort',f.site.id)){
   g.ui.toast('No reply on the guard channel','good');return
  }
  f.called=true;
  ai.challengePost(e.id,f.h.alarm);
  bus.emit('city:fortAlarm',{id:f.site.id,district:f.site.district,pos:f.h.alarm.clone()});
  g.ui.toast('Alarm sent · '+f.site.label,'warn')
 }
 // Real impact points only. Ground and walls elsewhere cannot trip the box.
 bus.on('player:strike',s=>{
  if(!active())return;
  for(const f of data.values()){
   const a=f.h.alarm;
   if(f.site.captured||f.site.broken||!struck(s,a)||!g.physics.lineOfSight(s.from,a.clone().lerp(s.from,.2)))continue;
   s.hit=true;g.weapons.ball.slashed(a.clone(),s.dir)
  }
 });
 bus.on('impact',({point,surface,by})=>{
  if(point&&active()&&by!=='rock'&&surface==='metal')for(const f of data.values())if(point.distanceToSquared(f.h.alarm)<.42**2)shatter(f)
 });
 bus.on('explosion',({pos,radius})=>{
  if(!pos||!active())return;
  for(const f of data.values()){
   const a=f.h.alarm,d=pos.distanceTo(a);
   if(d<Math.min(4,radius)&&(d<.7||g.physics.lineOfSight(pos,a.clone().lerp(pos,.65/d))))shatter(f)
  }
 });
 function stream(f){
  const d=p.pos.distanceToSquared(f.h.flag);
  for(const m of f.detail){
   const {spec:s}=m;
   const e=ai.enemies.find(e=>e.id===s.id);
   if(e){
    if(f.fix?.id===s.id)work(f,e,s);
    mark(m,e);
    if(f.fix?.id!==s.id&&e.alive&&e.state!=='return'&&!e.egress&&d>235**2&&e.pos.distanceToSquared(p.pos)>200**2&&!e.tagged&&!g.physics.lineOfSight(p.eye(),e.eye))ai.withdrawPost(e);
    continue
   }
   if(!alive(m.hp)||d>185**2&&!m.at&&f.fix?.id!==s.id)continue;
   const at=vector(m.at);
   const a=ai.placePost(f.fix?.id===s.id?destination(f,s):s,at&&at.distanceToSquared(s.pos)<360**2?at:null);
   if(!a)continue;
   a.fortGuard=s.fort;
   if(m.hp>0)a.health=Math.min(a.maxHealth,m.hp);
   if(Number.isFinite(m.armor))a.armor=Math.max(0,Math.min(a.armor,m.armor));
   if(m.tagged){a.tagged=true;p.tagged.push(a);a.actor.highlight?.(true)}
  }
  recount(f)
 }
 function target(){
  if(!near||near.site.captured)return null;
  const {h,site:s,action}=near;
  if(h.safe&&!armorCodes&&p.pos.distanceToSquared(h.safe)<8**2)
   return {x:h.safe.x,z:h.safe.z,label:'Optional · Copy the tank codes'};
  if(tank(s)){
   const rear=armorCodes&&g.city.tank.interlock;
   if(s.sabotaged&&!s.remaining){
    const q=armorCodes?rear||h.at(9,10.45):h.safe;
    return {x:q.x,z:q.z,label:tankHint()}
   }
   if(rear&&p.mode==='walk'&&p.pos.distanceToSquared(rear)<8**2)
    return {x:rear.x,z:rear.z,label:'Optional · Use tank codes at rear interlock'}
  }
  const {x,z}=!s.sabotaged?h.console:h.flag;
  const label=!s.sabotaged?action:s.remaining?'Clear the yard · '+s.remaining+' left':'Raise the flag';
  return {x,z,label}
 }
 return {
  sites,assignments,has,offline,restricted,target,unload,
  get codes(){return codes()},get armorCodes(){return armorCodes},
  health:id=>members.get(id)?.hp,
  casualty(id,hp){
   const m=members.get(id);if(!m)return;
   m.hp=hp;m.at=m.armor=undefined;m.tagged=false;recount(data.get(m.spec.fort))
  },
  update(dt){
   if(dt<=0||!active())return;
   for(const f of data.values()){
    if(f.report)alarm(f,dt);
    if(f.muster&&!f.muster.update(dt))f.muster=null
   }
   if((timer-=dt)>0)return;
   timer=.45;
   let visit=null;
   for(const f of data.values()){
    if(f.site.captured)continue;
    stream(f);
    if(nearSite(f.h,p.pos,31)){
     visit=f;
     // A pin at the geometric centre would hide the actual objective and can
     // lie on the other side of a fence. Hand over to the local bearing.
     const pin=g.city.pin;
     if(pin?.label===f.site.label&&pin.x===f.h.x&&pin.z===f.h.z){g.city.pin=null;g.city.footpath=null}
    }
    else if(p.pos.distanceToSquared(f.h.flag)>100**2&&ai.alert==='calm')f.called=false
   }
   if(visit&&visit!==near){
    const hint=!visit.site.musterUsed&&codes()?'Blue phone · Draw sentries away':
     !visit.site.musterUsed&&canBluff()?'Blue phone · Spend the coat to bluff one sentry':'Scout the red alarm with binoculars';
    if(visit.h.safe)g.ui.toast('Garrison · '+(!armorCodes?'Rear fence gap leads to tank codes':tank(visit.site)?tankHint():hint),'warn');
    else g.ui.toast(visit.site.label+' · Restricted · '+hint,'warn')
   }
   near=visit
  },
  snapshot(){
   tally();
   const out={};
   for(const {site:s,detail,fix} of data.values())out[s.id]={musterUsed:s.musterUsed,broken:!!s.broken,fix:fix?{id:fix.id,left:fix.left}:undefined,captured:s.captured,sabotaged:s.sabotaged,muted:s.muted,quiet:s.quiet,
    guards:detail.map(({hp,tagged,armor,at})=>({hp,tagged,armor,at}))};
   if(out.barracks)out.barracks.armorCodes=armorCodes;
   return out
  },
  restore(state){
   armorCodes=!!state?.barracks?.armorCodes||!!g.city.progression?.claimed?.(armorReceipt);
   near=null;timer=0;
   for(const f of data.values()){
    const {site:s,h,detail}=f,q=state?.[s.id];
    s.captured=!!q?.captured||!!g.city.progression?.claimed?.('fort:'+s.id);
    f.muster?.cancel();f.muster=null;
    s.musterUsed=!!q?.musterUsed;
    s.broken=!!q?.broken;
    s.muted=s.captured||s.broken||!!q?.muted;s.sabotaged=s.captured||!!q?.sabotaged;s.quiet=q?.quiet!==false;
   if(f.report)bus.emit('city:radioCancel',{enemyId:f.report.spec.id,reason:'muted'});
   f.report=null;f.called=false;
    h.liberate(s.captured);h.sabotage(s.sabotaged);h.mute(s.muted);h.smash?.(s.broken);
    detail.forEach((m,i)=>{
     const a=q?.guards?.[i];
     m.hp=s.captured?-1:Number.isFinite(a?.hp)&&a.hp>=-1?a.hp:undefined;
     m.armor=a?.armor;m.tagged=!!a?.tagged;m.at=a?.at
    });
    const job=q?.fix;
    f.fix=job&&s.muted&&!s.captured&&detail.some(m=>m.spec.id===job.id&&alive(m.hp))?
     {id:job.id,left:Math.max(.45,Math.min(8,Number(job.left)||8))}:null;
    recount(f)
   }
  }
 }
}

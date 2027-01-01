import {alarmName,goalIcon,lookReminder,urgentHud,waveNotice} from './objective-layout.js';
import {convoyScope} from '../city/convoy-optics.js';
// In-mission HUD. Every setter is cached (see dom.js) so an unchanged frame touches no DOM.
import{h,ka,text,cls,xf,op,clamp,rem}from'./dom.js';import{icon,ARCH}from'./ornament.js';
import {createGuide,weaponHint} from './guide.js';
import{createReticle}from'./reticle.js';import{createMarkers}from'./markers.js';import{createMap}from'./map.js';
const SEG=5;
export async function createHud(ctx,ui){
 const root=h('div',{class:'hud','aria-hidden':'true'});ui.append(root);
 const vig=h('div',{class:'vig'}),flash=h('div',{class:'hurt'});root.append(vig,flash);
 // Optics overlays sit under the readouts
 const scan=convoyScope(),vehicleNote=h('small',{class:'convoy-readout'});
 const range=h('b'),mag=h('span'),bino=h('div',{class:'optic bino',html:`<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet"><path fill="#0b0807" fill-rule="evenodd" d="M-2000-1000H3600V1900H-2000ZM800 170A372 372 0 1 0 800 730A372 372 0 1 0 800 170Z"/><path d="M800 170A372 372 0 1 0 800 730A372 372 0 1 0 800 170Z" fill="none" stroke="#0b0807" stroke-width="26" opacity=".45"/><g stroke="#f4ead8" stroke-width="2" opacity=".85"><path d="M640 450h120M840 450h120M800 370v50M800 480v110"/><path d="M680 440v20M720 443v14M880 443v14M920 440v20M790 510h20M785 540h30M790 570h20"/></g></svg>`}),
  read=h('div',{class:'range'},range,mag,vehicleNote),ring=h('div',{class:'tagring',html:'<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="p" cx="20" cy="20" r="17" pathLength="100"/></svg>'}),ringP=ring.querySelector('.p'),
  scope=h('div',{class:'optic scope',html:`<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet"><path fill="#0b0807" fill-rule="evenodd" d="M-2000-1000H3600V1900H-2000ZM800 60A390 390 0 1 0 800 840A390 390 0 1 0 800 60Z"/><circle cx="800" cy="450" r="380" fill="none" stroke="#0b0807" stroke-width="26" opacity=".5"/><g stroke="#120c0a" stroke-width="7"><path d="M420 450H620M980 450H1180M800 640V830"/></g><g stroke="#120c0a" stroke-width="2"><path d="M620 450H784M816 450H980M800 270V434M800 466V640"/><path d="M788 500h24M784 540h32M788 580h24M784 620h32M700 440v20M900 440v20"/></g><path d="M792 460L800 446L808 460" fill="none" stroke="#d1402b" stroke-width="3"/></svg>`});
 root.append(bino,scope,ring,read);
 const reticle=createReticle(ctx,root),markers=createMarkers(ctx,root),map=await createMap(ctx,root);
 // Status under the compass
 const alarms=h('div',{class:'alarms'}),word=h('span'),status=h('div',{class:'status'},word);root.append(alarms,status);const A=[];
 // Health
 const segs=Array.from({length:SEG},()=>{const f=h('i',{class:'fill'}),e=h('span',{class:'hp',html:`<svg viewBox="0 0 20 31"><path d="${ARCH}"/></svg>`});e.append(f);return{e,f}}),kit=h('b'),kitE=h('span',{class:'kit',html:icon('medkit')}),hid=h('div',{class:'hidden',html:icon('grass')}),healbar=h('i'),heal=h('div',{class:'healbar'},healbar);kitE.append(kit,h('kbd',{},'H'));hid.append(h('span',{},'Hidden'));
 const vitals=h('div',{class:'vitals'},hid,h('div',{class:'segs'},segs.map(s=>s.e),kitE),heal);root.append(vitals);
 // Weapon
 const wn=h('span',{class:'wname'}),wk=ka('','wka'),mg=h('b',{class:'mag'}),rs=h('span',{class:'res'}),rel=h('span',{class:'rel'}),slots=h('div',{class:'slots'}),mk=(ic,k)=>{const n=h('b'),e=h('span',{class:'thr',html:icon(ic)});e.append(n,h('kbd',{},k));return{e,n}},rock=mk('rock','T'),gren=mk('grenade','G'),mine=mk('grenade','X');mine.e.querySelector('svg').innerHTML='<path d="M3 15a9 4 0 0 1 18 0v2a9 3.500 0 0 1-18 0z"/><path d="M8 9.500a4 1.800 0 0 1 8 0v1.200H8zM11.200 3h1.600v4h-1.600z"/>';const SL=[];
 const arms=h('div',{class:'arms'},h('div',{class:'throws'},rock.e,gren.e,mine.e),h('div',{class:'wline'},wk,wn),h('div',{class:'aline'},rel,mg,rs),slots);root.append(arms);
 // Objectives
 const pending=h('small',{class:'save-pending',hidden:true}),olist=h('ul'),head=h('b',{},'Orders'),orders=h('div',{class:'orders-hud'},h('header',{},ka('დავალება'),head,h('kbd',{},'Tab')),olist,pending);root.append(orders);const OB=[];let expand=false,oFresh=0,oSig='',saveWait=0;
 // Prompt
 const pk=h('kbd'),pt=h('span'),pb=h('i'),prompt=h('div',{class:'prompt'},pk,pt,h('div',{class:'hold'},pb));root.append(prompt);let want=null,wantP=0,wantHold=false,notice=false,pk0='',asked=null;
 const guide=createGuide(ctx,root);
 let fallbackSeconds=0;
 const hint=h('div',{class:'lockhint'});root.append(hint);
 let u=16,rangeT=0,hurt=0,alarmOn=0,reinf=0,emptyT=0;const {bus}=ctx,eye=new ctx.THREE.Vector3(),dir=new ctx.THREE.Vector3();
 bus.on('player:damaged',e=>{hurt=clamp(.35+(e.amount||8)/40,.35,.9)});bus.on('weapon:empty',()=>{emptyT=.35});
 let source='';
 bus.on('alarm:triggered',e=>{alarmOn=9;source=alarmName(e.id);ringing.add(e.id)});
 bus.on('alarm:disabled',e=>{
  ringing.delete(e.id);
  const name=alarmName(e.id),list=ctx.world?.markers?.alarms;
  if(!name||!list?.length)return;
  const cut=list.filter(a=>a.id===e.id||ctx.ai?.alarmDisabled?.(a.id)).length;
  ctx.ui?.toast?.(name+' cut · '+cut+'/'+list.length,'good')
 });
 bus.on('reinforcements',()=>{reinf=8;source=''});
 const ringing=new Set();
 function health(P){const v=clamp(P.health/(P.maxHealth||100),0,1)*SEG,low=P.lowHealth===true||v/SEG<=.3;for(let i=0;i<SEG;i++){const f=clamp(v-i,0,1);xf(segs[i].f,`scaleY(${f.toFixed(2)})`);cls(segs[i].e,'part',f>0&&f<1)}cls(vitals,'low',low&&P.alive);
  text(kit,String(P.medkits??0));cls(kitE,'none',!(P.medkits>0));
  cls(kitE,'needed',low&&P.alive&&P.medkits>0&&!P.healing&&(P.mode==='walk'||P.ski?.calm));
  cls(hid,'on',P.hidden);const hl=typeof P.healing==='number'?P.healing:0;cls(heal,'on',hl>0);if(hl>0)xf(healbar,`scaleX(${hl.toFixed(2)})`)}
 function weapon(W,P,dt){const c=W.current;emptyT-=dt;
  // The driver has a dashboard, and the mounted gun has its own belt counter.
  const hidden=!c||P.mode==='drive'&&(W.holstered||!ctx.vehicles?.driver?.gunOut);
  cls(arms,'gone',hidden);if(hidden)return;
  const smoke=c.id==='crossbow'&&ctx.city?.smokeBolt;text(wn,W.holstered?'[0] Draw weapon':smoke?.armed?'Smoke bolt':c.name||'');text(wk,W.holstered?'':smoke?.stocked&&smoke.available?(smoke.armed?'[9] Remove smoke':'[9] Fit smoke'):c.ka||'');text(mg,String(c.mag??0));text(rs,'/ '+(c.reserve??0));const low=!c.mag||(c.magSize>2&&c.mag<=c.magSize*.25);cls(mg,'low',low);cls(mg,'empty',emptyT>0);
  text(rel,weaponHint(ctx,W,P,c));text(rock.n,String(P.rocks??0));cls(rock.e,'none',!(P.rocks>0));const gn=W.grenades??0;text(gren.n,String(gn));cls(gren.e,'none',!(gn>0));cls(gren.e,'mol',W.throwable==='molotov');text(mine.n,String(P.mines??0));cls(mine.e,'none',!(P.mines>0));
  // one box per number key; pips show the weapons owned in each group
  const S=W.slots||[],G=W.groups||S.map(s=>[s.id]);let n=4;for(let i=4;i<G.length;i++)if(S.some(s=>G[i].includes(s.id)))n=i+1;for(let i=0;i<Math.max(n,SL.length);i++){if(!SL[i]){const e=SL[i]=h('i',{style:'position:relative'},String(i+1));e.pips=(G[i]||[]).map(()=>h('u',{style:`position:absolute;bottom:.1rem;width:.25rem;height:.25rem;border-radius:50%;background:currentColor;opacity:0`}));e.append(...e.pips);slots.append(e)}
   const own=S.filter(s=>G[i]?.includes(s.id)),k=own.findIndex(s=>s.id===c.id);cls(SL[i],'has',own.length);cls(SL[i],'cur',k>=0);op(SL[i],i<n?1:0);const row=SL[i];
   if(row.count!==own.length){
    row.count=own.length;
    row.pips.forEach((pip,j)=>pip.style.left='calc(50% + '+((j-(row.count-1)*.5)*.45-.125)+'rem)')
   }
   for(let j=0;j<row.pips.length;j++)op(row.pips[j],own.length<2||j>=own.length?0:j===k?1:.4)}}
 function objectives(dt){
  // The campaign uses its own transfer save. Let short quiet saves
  // finish without flashing a second notice in the corner.
  saveWait=!ctx.city&&ctx.story?.checkpoint?.pending?saveWait+dt:0;
  const waiting=saveWait>=2;
  if(pending.hidden===waiting)pending.hidden=!waiting;
  if(waiting)text(pending,ctx.ai?.alert!=='calm'?'Checkpoint pending · Break contact':
   ctx.player.mode==='drive'?'Checkpoint pending · Get out safely':'Checkpoint pending · Find cover');
  const L=ctx.story?.objectives||[];let sig='';for(const o of L)sig+=o.id+o.state+o.text+';';if(sig!==oSig){oSig=sig;oFresh=9;for(let i=0;i<L.length;i++){const o=L[i];let m=OB[i];if(!m){const t=h('span'),d=h('small');const glyph=h('i');m=OB[i]={e:h('li',{},glyph,h('div',{},t,d)),t,d,glyph};olist.append(m.e)}const symbol=goalIcon(o.id);if(symbol!==m.symbol){m.symbol=symbol;m.glyph.innerHTML=icon(symbol)}text(m.t,o.text);text(m.d,o.optional?'Optional':'');cls(m.e,'done',o.state==='done');cls(m.e,'failed',o.state==='failed');cls(m.e,'opt',o.optional);cls(m.e,'off',o.state==='hidden');m.on=o.state==='active'}for(let i=L.length;i<OB.length;i++)cls(OB[i].e,'off',true)}
  oFresh-=dt;const main=L.findIndex(o=>o.state==='active'&&!o.optional),far=ctx.city&&main>=0&&L[main].pos&&Math.hypot(L[main].pos.x-ctx.player.pos.x,L[main].pos.z-ctx.player.pos.z)>140,show=expand||(!far&&oFresh>0);for(let i=0;i<L.length;i++)cls(OB[i].e,'fold',!(expand||i===main||(show&&L[i].state==='active')));cls(orders,'open',expand);cls(orders,'none',!L.length)}
 function alert(dt,eta){const al=ctx.ai?.alert||'calm',list=ctx.world?.markers?.alarms||[];alarmOn-=dt;reinf-=dt;
  for(let i=0;i<list.length;i++){const a=list[i];let m=A[i];if(!m){m=A[i]={e:h('span',{class:'alarm'}),st:''};alarms.append(m.e)}const st=ctx.ai?.alarmDisabled?.(a.id)?'cut':ringing.has(a.id)||ctx.ai?.alarmRang===a.id?'ring':'live';if(m.st!==st){m.st=st;m.e.innerHTML=icon(st==='cut'?'bellcut':'bell');m.e.className='alarm '+st}}
  let t='',k='';if(typeof eta==='number'&&eta>0){t=waveNotice(source,eta);k='bad'}else if(reinf>0){t='Reinforcements arriving';k='bad'}else if(alarmOn>0){t=source?source+' sounding':'Alarm sounding';k='bad'}else if(al==='combat'){t='Spotted';k='bad'}else if(ctx.ai?.alarmRaised&&al!=='calm'){t='They are hunting you';k='bad'}else if(al==='suspicious'){t='Soldiers suspicious';k='warn'}if(t)text(word,t);cls(status,'on',t);cls(status,'bad',k==='bad');cls(status,'warn',k==='warn')}
 function optics(P,W,dt){const b=!!P.binoculars,s=!!(W.scope&&W.aiming)&&!b;cls(bino,'on',b);cls(scope,'on',s);cls(read,'on',b);const tp=P.tagProgress||0;cls(ring,'on',b&&tp>0&&tp<1);if(tp>0)ringP.style.strokeDashoffset=(100-tp*100).toFixed(0);
  if(b){rangeT-=dt;if(rangeT<=0){rangeT=.15;ctx.camera.getWorldPosition(eye);ctx.camera.getWorldDirection(dir);const wall=ctx.physics.raycast(eye,dir,600),hull=scan(ctx,eye,dir,wall?.distance??600),order=ctx.city?.deadLetter?.scan?.(eye,dir,hull?.distance??wall?.distance??600)??hull,
   fuel=ctx.city?.fuelDrums?.scan?.(eye,dir,order?.distance??wall?.distance??600)??order,tank=ctx.city?.tank?.scan?.(eye,dir,fuel?.distance??wall?.distance??600)??fuel,
   intel=ctx.city?.war?.scan?.(eye,dir,tank?.distance??wall?.distance??600)??tank,seat=P.seatedTags?.focus,r=seat&&(intel?.target===seat.vehicle||seat.distance<=(intel?.distance??wall?.distance??Infinity))?seat:intel||wall;
   guide.observe(intel?.target);
   const label=intel?.label||'';
   text(vehicleNote,r===seat&&seat?(seat.tagged?'✓ ':'')+seat.label+(label?' · '+label:''):label);text(range,r?Math.round(r.distance)+' m':'– m');text(mag,'×'+(+(P.binocZoom||P.zoom||4)).toFixed(1).replace('.0',''))}}return b?1:s?2:0}
 const o={root,map,ask(t){asked=t||null},prompt(t,p,opt){want=t||null;wantP=p;notice=!!opt?.notice;wantHold=!!opt?.hold||p!=null},
  fit(){u=rem();reticle.fit();markers.fit(u);map.fit(u)},
  reset(){saveWait=0;pending.hidden=true;guide.reset();reticle.reset();ringing.clear();source='';alarmOn=reinf=hurt=0;expand=false;oSig='';map.toggle(false);want=null;cls(orders,'notes',ctx.mission?.notes);text(head,ctx.mission?.notes?'Notes':'Orders')},
  update(dt,rawDt){const on=ctx.state==='playing';cls(root,'on',on);if(!on){want=null;return}
   const P=ctx.player,W=ctx.weapons||{},I=ctx.input;if(I.pressed('map'))map.toggle();if(I.pressed('objectives')){expand=!expand;ctx.audio?.play?.('ui_page')}
   const eta=ctx.ai?.reinforcementsIn,ov=optics(P,W,dt);cls(root,'optics',ov);cls(root,'mapped',map.open);cls(ui,'map-open',map.open);health(P);weapon(W,P,dt);objectives(dt);alert(dt,eta);reticle.update(dt,ov);markers.update(expand,ov);map.update(rawDt);
   const hp=clamp(P.health/(P.maxHealth||100),0,1),lo=clamp((.4-hp)/.4,0,1);op(vig,lo*(.72+.2*Math.sin(ctx.time*5)));hurt=Math.max(0,hurt-dt*1.8);op(flash,hurt);
   if(!want&&asked){want=asked;wantP=null;wantHold=false}
   const covered=map.open||expand||W.aiming||ctx.ui?.coversGuide||urgentHud(ctx.ai?.alert,eta,alarmOn,reinf,hurt);
   const reading=!!want||covered;
   if(want){if(pk0!==want){pk0=want;const m=/^\[([^\]]+)\]\s*(.*)$/.exec(want);text(pk,m?m[1]:'E');text(pt,m?m[2]:want)}cls(prompt,'holds',wantHold);cls(prompt,'notice',notice);xf(pb,`scaleX(${clamp(wantP||0,0,1).toFixed(2)})`)}cls(prompt,'on',!!want&&!map.open);want=null;notice=false;
   // Fallback already supports looking. Teach it once, then clear the
   // road and binoculars. Keep the click prompt when input is unavailable.
   if(I.locked||!I.fallback)fallbackSeconds=0;
   else if(!map.open)fallbackSeconds+=rawDt??dt;
   const reminder=lookReminder(ctx,fallbackSeconds,reading);cls(hint,'on',!!reminder);if(reminder)text(hint,reminder);
   guide.update(dt,covered||!!reminder,reading)}};
 return o}

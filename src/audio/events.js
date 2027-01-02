// Everything the game says on the bus, turned into sound.
import {def} from './registry.js';
import {buf,env,norm} from './dsp.js';
def('bullet_snap',{db:-7,ref:2,max:22,roll:1.4,cap:3,prio:8,send:.25},r=>{
 const n=.075,x=buf(n),sr=x.length/n;
 for(let i=0;i<x.length;i++){
  const t=i/sr,crack=t<.008?Math.sin(t*3900)*(1-t/.008)*1.8:0;
  const whip=(Math.random()*2-1)*Math.exp(-t*58);
  x[i]=Math.tanh((crack+whip)*1.6)
 }
 return norm(env(x,t=>t<.001?t/.001:Math.exp(-t*42)),.92)
});
const SURF=new Set(['stone','brick','wood','metal','dirt','grass','water','glass','plaster']);
const surf=s=>SURF.has(s)?s:s==='snow'?'dirt':'stone',rnd=(a,b)=>a+Math.random()*(b-a);
export function gunName(w){w=String(w?.id||w||'').toLowerCase();return/cross|arbal|bow/.test(w)?'crossbow':/launch|rocket/.test(w)?'launcher':/pist|makar|\bpm\b|nagan|revol|tt/.test(w)?'pistol':/shot|toz|pump|izh/.test(w)?'shotgun':/snip|svd|mosin|scout|marks|carb/.test(w)?'sniper':/lmg|pkm|rpk|heavy|machine/.test(w)?'lmg':/smg|uzi|ppsh|bizon/.test(w)?'smg':'ak'}
const BARK=[[/pain|hit|hurt/,'vox_pain'],[/death|die/,'vox_death'],[/calm|idle|chat|bore|joke|talk|smok|radio/,'vox_mumble'],[/clear|relax|nothing|giveup|give_up|return|stand/,'vox_relief'],[/susp|hear|heard|what|investig|noise|curious|lost|search|look|body/,'vox_notice'],[/./,'vox_alert']];
export function bind(ctx,A){const{bus}=ctx,E=()=>A.engine,play=(n,o)=>A.play(n,o),at=(n,p,o)=>A.playAt(n,p,o),on=(t,f)=>bus.on(t,d=>{if(A.engine?.on)f(d||{})});
 const S={voice:new Map(),steps:new Map(),alarms:new Map(),reload:[],heart:0,conv:null,convT:0,level:'calm',radio:null,fires:[],zip:null,manual:false,combatT:0,hush:0,air:false};
 const head=e=>{const p=e?.pos;return p?{x:p.x,y:p.y+1.6,z:p.z}:null};
 const vox=(e,n,gap=.7,o={})=>{const p=head(e);if(!p)return;const t=E().ac.currentTime,k=e.id??e;if(t<(S.voice.get(k)||0))return;S.voice.set(k,t+gap);const h=String(k).split('').reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);return at(n,p,{pitch:.9+(Math.abs(h)%100)/100*.2,...o})};
 const HUSH=22; // seconds without music after a fight
 // No music in a fight, for a while after it, or while the loudspeakers play something (broadcast). The 'combat' mood in score.js waits for a real fight score.
 const mood=()=>{if(S.manual)return;const s=ctx.state;A.setMood(s==='menu'||s==='loading'?'menu':s==='intro'?'calm':s==='outro'||s==='complete'?'victory':s==='dead'?'none':S.level==='combat'||S.hush>0||S.air?'none':S.level==='suspicious'&&!A.cleared?'tense':'calm')};
 A.refreshMood=mood;A.fx=S;
 bus.on('state',({state,prev})=>{if(state!=='paused'&&prev!=='paused')S.manual=false;if(!A.engine?.on)return;if(state==='paused'||prev==='paused'){A.pause(state==='paused');if(state==='paused')return}if(state==='menu')A.quiet();mood()});
 bus.on('reset',()=>{A.cleared=false;S.hush=0;S.air=false;S.manual=false;A.quiet();S.voice.clear();S.steps.clear();S.conv=null;S.level='calm';if(A.engine?.on)mood()});
 bus.on('settings',()=>A.applySettings());
 bus.on('alert',({level})=>{if(S.level==='combat'||level==='combat')S.hush=HUSH;S.level=level});
 for(const[n,v]of[['start',true],['end',false]])bus.on('broadcast:'+n,()=>{S.air=v;S.manual=false;if(!v)S.hush=HUSH;mood()});
 on('alert',({level,prev})=>{S.manual=false;if(A.cleared&&level!=='combat')return;if(level==='combat'){S.combatT=0;play('sting_detect');A.mixer.duck(.45,.5)}else if(level==='suspicious'&&prev!=='combat')play('sting_suspicious');else if(level==='calm'&&prev)play('sting_clear');mood()});
 on('outpost:cleared',()=>{A.cleared=true;S.manual=false;play('sting_cleared',{delay:.5});A.mixer.duck(.6,2);for(const id of [...S.alarms.keys()])alarm(id,null);mood()});
 // --- gunfire: near layer, far layer by distance, and the speed of sound
 on('shot',d=>{const g=gunName(d.weapon||(d.enemy?.type==='heavy'?'lmg':d.enemy?.type==='sniper'?'sniper':d.enemy?.type==='officer'?'pistol':'')),mine=d.by==='player',quiet=d.suppressed||g==='crossbow',near=g==='crossbow'?'shot_crossbow':`shot_${g}${quiet?'_sup':''}`;
  // A heavier report using the existing unsuppressed bank. Spent cases
  // stay in the cylinder, so no loose brass sound after each shot.
  const revolver=(d.weapon?.id??d.weapon)==='revolver';
  if(mine){cancel();if(/carb/.test(String(d.weapon))){play('bolt',{delay:.42,volume:.9})}play(near,revolver?{pitch:.8,volume:1.2,send:1.12}:{send:quiet?.6:1});if(!revolver&&g!=='crossbow'&&g!=='launcher')at('casing',{x:E().ear.x+rnd(-.7,.9),y:E().ear.y-1.4,z:E().ear.z+rnd(-.7,.9)},{delay:rnd(.4,.6)+(g==='sniper'||g==='shotgun'?.35:0),occlude:false});if(!quiet){A.mixer.duck(.3,.12);A.ambience.startle()}return}
  if(!d.pos)return;const r=E().ear.distanceTo(d.pos),delay=r>25?r/343:0,k=Math.max(0,Math.min(1,(r-40)/70));if(k<1)at(near,d.pos,{volume:Math.cos(k*Math.PI/2),delay});if(k>0&&!quiet)at(`shot_${g}_far`,d.pos,{volume:Math.sin(k*Math.PI/2),delay,occlude:false});if(!quiet)A.ambience.startle();});
 on('nearmiss',({pos,distance=1,from})=>{if(!pos)return;const delay=from?E().ear.distanceTo(from)/750:0;at('whiz',pos,{delay,pitch:rnd(.85,1.2),volume:1/(1+distance*.3),occlude:false});if(distance<1.9)at('bullet_snap',pos,{delay,pitch:rnd(.92,1.15),volume:Math.min(1,1.15-distance*.45),occlude:false})});
 on('explosion',({pos,radius=6})=>{if(!pos)return;const r=E().ear.distanceTo(pos),delay=r/343,k=Math.max(0,Math.min(1,(r-35)/90)),v=Math.min(1.3,.75+radius/20);if(k<1)at('explosion',pos,{volume:v*Math.cos(k*Math.PI/2),delay});if(k>0)at('explosion_far',pos,{volume:v*Math.sin(k*Math.PI/2),delay,occlude:false});A.mixer.duck(.65,.9);A.ambience.startle();if(r<radius*1.6+3){play('ear_ring',{delay:delay+.12});A.deafen(1-r/(radius*1.6+3))}});
 const burn=(pos,seconds)=>{const t=E().ac.currentTime;if(!pos||t-(S.burnT??-9)<.3)return;S.burnT=t;at('molotov_smash',pos);const h=at('fire',pos,{fade:.6});if(h.live)S.fires.push({h,t:seconds-1})};
 on('molotov',({pos,seconds=8})=>burn(pos,seconds));
 on('impact',({point,surface,by,vehicleDetail})=>{
  if(!point||vehicleDetail)return;
  if(by==='rock')return at('rock_hit',point);
  const s=surface==='car'?'metal':surface==='flesh'?'flesh':surf(surface),distance=E().ear.distanceTo(point);
  if(distance<50)at('impact_'+s,point,{delay:Math.min(.12,distance/700)})
 });
 // --- weapons in hand
 const cancel=()=>{for(const h of S.reload)h.stop?.(.03);S.reload=[]};
 // Click times follow the reload animations in weapons/defs.js (fractions of the duration; the carbine is loaded round by round).
 on('weapon:reload',d=>{cancel();const id=d.id||ctx.weapons?.current?.id||'',g=gunName(id),L=+(d.duration||d.time)||2.2,q=(n,t,o)=>S.reload.push(play(n,{delay:t,...o}));q('cloth',.02);
  if(g==='crossbow'){q('crossbow_draw',L*.14);q('shell_in',L*.76)}
  else if(/carb/.test(id)){q('bolt',.28);const n=Math.max(1,Math.round((L-1.15)/.52));for(let i=0;i<Math.min(n,8);i++)q('shell_in',.55+i*.52+.26);q('bolt',L-.55,{pitch:1.06})}
  else if(id==='revolver')q('dry',.16,{pitch:.83}); // closure and rounds follow real events so early fire can interrupt.
  else if(g==='shotgun'){} // shell by shell, see weapon:shell and weapon:pump: the player may break off at any time
  else if(g==='launcher'){q('rocket_in',L*.52);q('mag_in',L*.7,{pitch:.7})}
  else{const e=d.empty;q('mag_out',L*(e?.14:.19));q('cloth',L*.36);q('mag_in',L*(e?.47:.62));if(e)q('bolt',L*.7,{pitch:g==='pistol'?1.25:1})}});
 on('weapon:cylinder',({id,open})=>{if(id==='revolver'&&open===false)play('dry',{pitch:1.17,volume:1.2})});
 on('weapon:shell',({id})=>{if(id==='revolver')play('shell_in',{pitch:1.32,volume:.8});else if(gunName(id)==='shotgun')play('shell_in')});on('weapon:pump',()=>play('pump'));on('weapon:attach',()=>play('mag_in',{pitch:1.25,delay:.1}));
 on('weapon:empty',()=>play('dry'));on('weapon:switch',()=>{cancel();play('weapon_switch')});
 on('weapon:hit',({part,killed})=>play(killed?'hit_kill':part==='head'?'hit_head':'hit'));
 on('grenade:thrown',({pos,by})=>{if(pos&&by!=='player')at('grenade_pin',pos);else play('throw')});
 // --- the player's body
 on('player:step',({surface,speed=3,crouched,pos,climb})=>{if(climb)return play(surface==='metal'?'rung':'climb');if(surface==='snow')return;const v=crouched?.32:Math.max(.5,Math.min(1.5,speed/4.2));play('step_'+surf(surface),{volume:v*.8,pitch:rnd(.95,1.05)*(crouched?.93:1)});if(speed>5&&Math.random()<.6)play('cloth',{volume:.8})});
 on('player:jump',()=>{play('jump');if(Math.random()<.4)play('vox_effort',{volume:.35,pitch:1.55})});
 on('player:land',({speed=5,surface})=>{const v=Math.max(.25,Math.min(1.4,speed/9));play('land',{volume:v});if(surface!=='snow')play('step_'+surf(surface),{volume:v})});
 on('player:slide',()=>{play('cloth',{volume:2,pitch:.8});play('step_dirt',{volume:1.3,pitch:.7})});on('player:mantle',()=>{play('cloth',{volume:1.6});play('climb',{volume:.8});play('vox_effort',{volume:.4,pitch:1.5})});
 on('player:zip',({on})=>{S.zip?.stop?.(.15);S.zip=on?play('zipline'):null;if(!on)play('land',{volume:.6})});
 // --- things that break, doors kicked in, men who give up: layered from the sounds above
 const O={occlude:false},spill=(n,p,k,v,lo,hi)=>{for(let i=0;i<k;i++)at(n,p,{...O,volume:v*rnd(.35,.8),pitch:rnd(lo,hi),delay:.07+i*.07+rnd(0,.07)})};
 on('object:break',({kind,material,pos})=>{if(!pos)return;const big=kind==='crate'||kind==='door';
  if(material==='wood'){at('door_wood',pos,{...O,volume:big?3.2:2,pitch:big?.85:1.25});at('impact_wood',pos,{...O,volume:1.5,pitch:.7});spill('impact_wood',pos,big?6:3,.6,.8,1.5)}
  else if(material==='clay'){at('impact_brick',pos,{...O,volume:1.4,pitch:.8});spill('impact_plaster',pos,5,.8,.9,1.5)}
  else{at('impact_glass',pos,{...O,volume:kind==='lamp'?1.4:1,pitch:material==='ceramic'?.7:rnd(.95,1.2)});spill('impact_glass',pos,3,.4,material==='ceramic'?.8:1.3,material==='ceramic'?1.1:1.9)}});
 on('object:crack',({material,pos})=>pos&&at(material==='wood'?'impact_wood':'impact_brick',pos,{...O,volume:.8,pitch:.75}));
 on('door:kick',({pos})=>{if(!pos)return;at('impact_wood',pos,{...O,volume:2.2,pitch:.5});at('door_wood',pos,{...O,volume:4,pitch:.75,delay:.03})});
 on('enemy:disarmed',({pos,quiet})=>{if(!pos||quiet)return;at('impact_metal',pos,{...O,volume:.5,pitch:.7,delay:.35});at('impact_wood',pos,{...O,volume:.5,pitch:.8,delay:.42})});
 on('enemy:surrender',({enemy})=>vox(enemy,'vox_relief',2));on('enemy:tied',({pos})=>{if(pos)for(let i=0;i<3;i++)at('cloth',pos,{...O,volume:2,pitch:.8+i*.12,delay:i*.22})});
 on('enemy:freed',({enemy,pos})=>{const q=pos||enemy?.pos;if(q)at('cloth',q,{volume:2})});on('enemy:slip',({pos})=>pos&&at('cloth',pos,{volume:2,pitch:1.2}));
 on('player:melee',({hit,kind})=>{play('melee_swing',{pitch:kind==='kick'?.7:1});if(hit&&kind!=='kick')play('melee_hit',{delay:.08})});
 on('player:struggle',({phase,enemy})=>{if(phase==='push')return play('cloth',{volume:1.1,pitch:rnd(.85,1.1)});if(phase==='start'){play('melee_hit',{volume:.7});return vox(enemy,'vox_pain',.6)}play('melee_hit',{pitch:phase==='win'?1.05:.85});if(phase==='win')vox(enemy,'vox_pain',.9)});
 on('player:takedown',({enemy})=>{if(enemy?.pos)S.voice.set(enemy.id??enemy,E().ac.currentTime+3);play('takedown')});
 on('player:damaged',({amount=10})=>{play('hurt',{volume:Math.min(1.3,.6+amount/40)});if(amount>14&&Math.random()<.5)play('vox_pain',{volume:.28,pitch:1.5});A.mixer.duck(.25,.3)});
 on('player:heal',()=>play('heal'));on('player:healed',()=>{S.heart=0});on('player:died',()=>{cancel();play('sting_death',{delay:.15});play('body_fall',{delay:.35});A.quiet(false)});
 // --- enemies
 on('enemy:hit',({enemy,point,weapon})=>{at(weapon==='melee'?'melee_hit':'impact_flesh',point||head(enemy),{occlude:false});if(enemy?.alive!==false&&enemy?.health>0)vox(enemy,'vox_pain',.9)});
 on('enemy:killed',({enemy,stealth,weapon,part})=>{if(!enemy?.pos)return;S.voice.delete(enemy.id??enemy);const silent=stealth&&/takedown|melee|knife/.test(String(weapon));if(!silent&&part!=='head')vox(enemy,'vox_death',9);if(!silent)at('body_fall',enemy.pos,{delay:.45})});
 on('enemy:alert',({enemy,level})=>vox(enemy,level==='combat'?'vox_alert':level==='suspicious'?'vox_notice':'vox_relief',1.4));
 on('enemy:bark',({enemy,kind=''})=>{for(const[r,n]of BARK)if(r.test(kind||'x'))return vox(enemy,n,1.2)});
 on('enemy:tagged',()=>play('tag'));
 on('conversation',({enemies,on})=>{S.conv=on&&enemies?.length?enemies:null;S.convT=.3});
 // --- world
 const alarm=(id,pos)=>{const a=S.alarms.get(id);if(pos){if(a)return;const p={x:pos.x,y:pos.y+3,z:pos.z};S.alarms.set(id,{h:at('siren',p,{fade:1.2,pitch:1+S.alarms.size*.035}),p,t:0})}else if(a){a.h.stop?.(.35);S.alarms.delete(id);at('siren_down',a.p)}};
 on('alarm:triggered',({id,pos})=>{pos=pos||ctx.world?.markers?.alarms?.find(a=>a.id===id)?.pos;if(pos)alarm(id,pos)});
 on('alarm:disabled',({id})=>{const p=ctx.world?.markers?.alarms?.find(a=>a.id===id)?.pos;if(p)at('wire_cut',p,{occlude:false});alarm(id,null)});
 on('captive:freed',({id})=>{const p=ctx.world?.markers?.cages?.find(a=>a.id===id)?.pos;p?at('cage_open',p,{occlude:false}):play('cage_open')});
 on('interact',({kind,pos})=>{if(kind==='flag'){play('sting_cleared',{delay:.2});S.manual=true;A.setMood('victory')}});
 on('pickup',({kind=''})=>play(/ammo/.test(kind)?'pickup_ammo':/med/.test(kind)?'pickup_medkit':/intel/.test(kind)?'pickup_intel':'pickup'));
 on('objective',({state})=>state==='done'?play('objective',{delay:.25}):state==='failed'&&play('objective_fail',{delay:.2}));
 on('noise',({pos,kind})=>{if(kind==='fire')burn(pos,8.5)});
 on('dialogue',({speaker='',text='',seconds,channel,radio})=>{const L=seconds||Math.max(1.5,text.length*.06);if(channel!=='bark'&&channel!=='overheard')A.mixer.duck(channel==='radio'||channel==='pa'?.45:.3,L);if(radio||channel==='radio'&&!/^tako$/i.test(speaker)||!channel&&/radio/i.test(speaker+text)||channel==='pa'){const pitch=channel==='pa'?.7:1;S.radio?.stop?.(.05);S.radioOff?.stop?.(.02);play('radio_on',{pitch});S.radio=play('radio_bed',{fade:.05,pitch});S.radioT=L;S.radioOff=play('radio_off',{delay:L,pitch})}});
 const groundV=new ctx.THREE.Vector3(),down=new ctx.THREE.Vector3(0,-1,0);
 return{S,clear(){cancel();S.radio?.stop?.(.05);S.radio=null;S.zip=null;S.alarms.clear();S.fires=[]},
  update(dt){const e=E(),t=e.ac.currentTime,P=ctx.player;
   if(S.radio&&(S.radioT-=dt)<0){S.radio.stop(.05);S.radio=null}
   for(let i=S.fires.length;i--;){const f=S.fires[i];if((f.t-=dt)<0){f.h.stop(1.2);S.fires.splice(i,1)}}
   for(const a of S.alarms.values()){a.t+=dt;if(a.t>14&&!a.low){a.low=true;a.h.setVolume?.(.5)}}   // step back once the point is made
   if(ctx.state!=='playing')return;
   if(S.hush>0&&S.level!=='combat'&&!S.air&&(S.hush-=dt)<=0)mood();
   const h=P?.health/(P?.maxHealth||100);if(P?.alive&&h<.35){if((S.heart-=dt)<0){S.heart=.62+h*1.1;play('heartbeat',{volume:.55+1.3*(.35-h)})}}A.health=P?.alive&&h<.35?h/.35:1;
   const L=ctx.ai?.enemies||[];let near=0;for(const n of L){if(!n.alive||!n.pos)continue;const d=e.ear.distanceTo(n.pos);if(n.state==='combat'||n.awareness>=1)near+=d<60?1:.4;const s=S.steps.get(n.id)||S.steps.set(n.id,{x:n.pos.x,z:n.pos.z,a:0}).get(n.id),m=Math.hypot(n.pos.x-s.x,n.pos.z-s.z);s.x=n.pos.x;s.z=n.pos.z;if(m>2){s.a=0;continue}s.a+=m;const sp=dt>0?m/dt:0,stride=sp>3?1.25:.78;
    if(s.a>stride){s.a=0;if(d<30){let k='stone';try{groundV.copy(n.pos);groundV.y+=.5;k=surf(ctx.physics?.raycast?.(groundV,down,1.4)?.surface)}catch{}at('step_'+k,n.pos,{volume:(sp>3?3.4:2.4)*(n.type==='heavy'?1.35:1),pitch:n.type==='heavy'?.82:rnd(.92,1.04)})}}}
   if(A.music)A.music.intensity+=(Math.min(1,near/5)-A.music.intensity)*Math.min(1,dt);
   if(S.conv&&!ctx.voice?.live&&(S.convT-=dt)<0){const q=S.conv.filter(x=>x.alive);if(q.length){S.ci=((S.ci||0)+1)%q.length;vox(q[S.ci],'vox_mumble',.1);S.convT=rnd(1.6,2.8)}}}}
}

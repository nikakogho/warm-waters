// The scripted player of test-district-play.mjs. It runs in the page and touches the game through g.input only: keys, mouse, nothing else.
// What it reads: its own state, the walk graph, the prompt on the screen, the places on the map, and where the soldiers stand (as after a
// long look through the binoculars; it shoots only at those in plain sight). Limits: it turns at most TURN rad/s and needs REACT s for a new face.
export function district(route){
 const g=window.__game,{THREE,player:P,input:I,physics,ai,nav,world:W}=g,H=1/30,TURN=8,REACT=.25;
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),r1=n=>Math.round(n*10)/10,flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const draw=g.render,O=g.city?.warOutposts,F=g.city?.forts,L={t0:g.time,events:[],faults:[],shots:0,hurt:0,kills:0,healed:0,said:[]};
 let ticks=0,wall=performance.now(),limit=Infinity;
 g.render=()=>{};g.hold=true;
 const time=()=>r1(g.time-L.t0),at=()=>P.pos.toArray().map(r1);
 const ammo=()=>Object.fromEntries(g.weapons.slots.map(s=>[s.id,s.mag+s.reserve]));
 const note=(what,o={})=>{const e={t:time(),what,pos:at(),hp:Math.round(P.health),...o};L.events.push(e);console.log('@',JSON.stringify(e))};
 const fault=(what,o={})=>{L.faults.push({t:time(),what,pos:at(),...o});console.log('@ FAULT',what,JSON.stringify({pos:at(),...o}))};
 const off=[];
 const on=(k,f)=>off.push(g.bus.on(k,f));
 on('player:damaged',e=>{L.hurt+=e.amount});on('shot',e=>{if(e.by==='player')L.shots++});
 on('enemy:killed',e=>{L.kills++;note('killed',{id:e.enemy?.id,by:e.by,weapon:e.weapon})});
 on('player:died',e=>note('died',{type:e?.type,from:e?.enemy?.id||e?.by||null,d:e?.from&&r1(P.pos.distanceTo(e.from))}));
 const toast=g.ui.toast;g.ui.toast=(t,...a)=>{L.said.push([time(),t]);console.log('@   "'+t+'"');return toast?.call(g.ui,t,...a)};
 class Stop extends Error{}
 const alive=()=>P.alive&&g.state==='playing';
 async function tick(n=1){
  for(let k=0;k<n;k++){
   const w0=performance.now();g.step(H*.5,H);const took=performance.now()-w0;
   if(took>250){L.slow=(L.slow||0)+1;if(L.slow<=12)fault('the game stood still',{ms:Math.round(took)})}
   if(!alive()){if(g.state==='outro'||g.state==='complete')return;throw new Stop(P.alive?g.state==='dead'?'dead':g.state:'dead')}
   if(++ticks%45===0){await new Promise(r=>setTimeout(r));if(performance.now()-wall>limit)throw new Stop('time')}
  }
 }
 let seenAt=-1,idle=0;
 async function turnOver(where){
  if(performance.now()-wall>limit)throw new Stop('time');
  if(g.time!==seenAt){seenAt=g.time;idle=0;return}
  if(++idle===20)fault('bot loop without a step',{where});
  await tick(6)
 }
 const wait=async(t,until)=>{for(let k=0;k<t/H;k++){await tick();if(until?.())return true}return false};
 async function frame(label){
  g.render=draw;for(let k=0;k<4;k++)draw.call(g,1/30);await new Promise(r=>setTimeout(r,150));
  await window.frameShot(label);g.render=()=>{}
 }
 // ---- eyes and hands
 function turn(yaw,pitch=0){
  const base=g.settings.fov||75,z=Math.tan(g.camera.fov*Math.PI/360)/Math.tan(base*Math.PI/360),aiming=g.weapons.aiming&&!P.binoculars;
  const s=.0022*(g.settings.sensitivity??1)*(z<.98?z*(g.settings.aimSensitivity??1)*.95:1)*(aiming&&z>.98?.75:1);
  let y=wrap(yaw-P.yaw),p=pitch-P.pitch;const off=Math.hypot(y,p),k=Math.min(1,TURN*H/(off||1));
  I.look(-y*k/s,-p*k/s*(g.settings.invertY?-1:1));return off
 }
 const face=q=>{const e=P.eye();return turn(Math.atan2(-(q.x-e.x),-(q.z-e.z)),Math.atan2(q.y-e.y,Math.hypot(q.x-e.x,q.z-e.z)))};
 const los=(a,b)=>physics.lineOfSight(a,b)&&!g.city?.steam?.blocks?.(a,b);
 const foe=e=>e.alive&&!e.yielded&&!e.tied&&!e.disarmed;
 const hot=e=>/combat|alarm/.test(e.state);
 const mark=e=>{const h=e.eye;return los(P.eye(),h)?h.clone():los(P.eye(),e.pos.clone().setY(e.pos.y+1.1))?e.pos.clone().setY(e.pos.y+1.1):null};
 const inSight=(range=95)=>ai.enemies.filter(e=>foe(e)&&e.pos.distanceTo(P.pos)<range&&mark(e));
 const threats=()=>inSight().filter(e=>hot(e)&&!(shy.get(e.id)>g.time)&&(e.sees>0||e.pos.distanceTo(P.pos)<45));
 const release=()=>{for(const a of ['forward','back','left','right','sprint','aim','fire','interact','jump'])I.set(a,false)};
 const crouch=async on=>{if(!!P.crouched!==on){I.tap('crouch');await tick(8)}};
 const holster=async on=>{if(g.city&&!!g.weapons.holstered!==on){I.tap('holster');await wait(.7)}};
 const pick=async id=>{
  if(g.weapons.holstered)await holster(false);
  const s=g.weapons.slots.find(s=>s.id===id);if(!s||!s.mag&&!s.reserve)return false;if(g.weapons.current.id===id)return true;
  for(let k=0;k<4&&g.weapons.current.id!==id;k++){I.tap('slot'+(g.weapons.groups.findIndex(q=>q.includes(id))+1));await wait(1)}
  return g.weapons.current.id===id
 };
 // ---- feet
 // one straight leg. false: it is blocked
 async function leg(q,{r=.45,run=false,stop}={}){
  let best=1e9,still=0,tries=0;const from=at();
  I.set('forward',true);
  try{for(;;){
   const d=flat(q,P.pos);if(d<=r)return true;
   if(stop?.())return 'stopped';
   turn(Math.atan2(P.pos.x-q.x,P.pos.z-q.z),0);I.set('sprint',run&&d>2);await tick();
   if(P.mode!=='walk'){await tick();continue}
   if(d<best-.05){best=d;still=0}else if((still+=H)>1.1){
    if(++tries>4){L.last={from,to:[r1(q.x),r1(q.y),r1(q.z)],left:r1(d)};return false}
    if(tries%2)I.tap('jump');else{const s=tries===2?'left':'right';I.set(s,true);await wait(.55);I.set(s,false)}
    still=0;best=1e9
   }
  }}finally{I.set('forward',false);I.set('sprint',false)}
 }
 // no way on the navigation: is he in a hole, and do his legs get him out? Every heading, running and jumping, as a player would try.
 let holes=0,home=null;
 async function climbOut(q){
  await wait(1.2,()=>P.grounded);if(nav.path(P.pos,q,{maxNodes:60000}))return true;
  if(home&&nav.path(P.pos,home,{maxNodes:60000}))return false;
  if(++holes>3)return false;
  const n=nav.nearest(P.pos,3),from=P.pos.clone(),tried=[];note('off the navigation',{to:[r1(q.x),r1(q.y),r1(q.z)],nearest:n&&[r1(n.x),r1(n.y),r1(n.z)],mode:P.mode,rescues:P._?.move?.rescues?.length});await frame('hole-'+holes);
  for(let k=0;k<16;k++){const a=k*Math.PI/8;for(let i=0;i<12;i++){turn(a);await tick()}I.set('forward',true);I.set('sprint',true);for(let j=0;j<3;j++){I.tap('jump');await wait(.7)}I.set('forward',false);I.set('sprint',false);
   tried.push([k,r1(flat(P.pos,from)),r1(P.pos.y-from.y)]);if(nav.path(P.pos,q,{maxNodes:60000})){note('out of the hole',{after:k+1,from:from.toArray().map(r1)});return true}}
  fault('caught in a hole',{from:from.toArray().map(r1),tried});return false
 }
 async function walk(q,{r=.6,run=false,stop,budget=60000}={}){
  if(run)await crouch(false);
  for(let n=0;n<3;n++){
   await turnOver('walk');
   if(flat(q,P.pos)<=r&&Math.abs((q.y??P.pos.y)-P.pos.y)<2)return true;
   const path=nav.path(P.pos,q,{maxNodes:budget});
   if(!path){if(await climbOut(q))continue;fault('no path',{to:[r1(q.x),r1(q.y),r1(q.z)]});return false}
   home=P.pos.clone();
   let ok=true;for(const k of path.slice(1)){ok=await leg(k,{r:.5,run,stop});if(ok!==true)break}
   if(ok==='stopped')return ok;
   if(ok&&flat(q,P.pos)>r)ok=await leg(q,{r,run,stop});
   if(ok==='stopped')return ok;if(ok)return true;
   if(n===2)fault('stuck on the way',{to:[r1(q.x),r1(q.y),r1(q.z)],leg:L.last})
  }
  return false
 }
 // ---- fighting
 const shy=new Map();
 // what his hands are doing, for the times nothing comes out of the barrel
 let mute=0;const hands=()=>{const w=g.weapons,op=q=>{const n=document.querySelector('.optic.'+q);return n?n.className+' '+getComputedStyle(n).opacity:null};return {gun:w.current.id,mag:w.current.mag,holstered:w.holstered,hidden:w.hidden,aiming:w.aiming,scope:!!w.scope,reloading:!!w.reloading,binoculars:!!P.binoculars,busy:!!P.handsBusy,carrying:!!P.carrying,mode:P.mode,sprinting:!!P.sprinting,crouched:!!P.crouched,healing:P.healing,mask:op('scope')}};
 async function shoot(e,quiet){const s0=L.shots,t0=g.time,r=await shootAt(e,quiet);
  if(L.shots===s0&&!quiet&&++mute<=10)note('no shot',{r,s:r1(g.time-t0),d:r1(e.pos.distanceTo(P.pos)),aim:!!mark(e),threats:threats().length,spent:spent(),...hands()});return r}
 async function shootAt(e,quiet){
  const start=g.time,hp0=e.health,s0=L.shots;let held=0,p0=e.pos.clone(),v=V(0,0,0),lost=0,fired=0;
  const d0=e.pos.distanceTo(P.pos);
  if(quiet){if(!(d0<45&&await pick('crossbow'))&&!(d0<24&&await pick('pistol')))return 'none'}
  else if(!(d0>20&&await pick('carbine'))&&!await pick('ak')&&!await pick('pistol')&&!await pick('carbine')&&!await pick('crossbow'))return 'none';
  I.set('aim',true);
  try{for(let k=0;g.time-start<(quiet?6:9);k++){
   if(!foe(e))return 'down';
   const m=mark(e);if(!m){if((lost+=H)>.7)return 'lost'}else lost=0;
   if(!quiet&&!spent()&&P.health<(!P.medkits?24:threats().length>1?68:46))return 'hurt';
   if(quiet&&threats().length)return 'seen';
   if(!quiet&&L.shots-s0>12&&e.health===hp0){shy.set(e.id,g.time+5);return 'lost'}
   const w=g.weapons.current;if(!w.mag){I.set('fire',false);if(!w.reserve)return 'empty';if(!g.weapons.reloading)I.tap('reload');await tick();if(!quiet&&threats().length)return 'reload';continue}
   if(k%6===0){v.copy(e.pos).sub(p0).multiplyScalar(1/(6*H));p0.copy(e.pos)}
   const d=P.pos.distanceTo(e.pos),q=(m||e.eye.clone()).clone();
   if(w.id==='crossbow'){q.addScaledVector(v,d/62);q.y+=Math.max(0,d-25)**2*.00091-(q.y>e.pos.y+1.3?.42:0)}
   else if(d>22&&w.id==='ak')q.y-=.28;
   const err=face(q),ready=g.weapons.aiming&&!g.weapons.reloading&&g.time-start>REACT+.3;
   const good=ready&&m&&err<Math.max(.004,.16/d);
   if(w.id==='ak'){if(good)held+=H;const burst=held>0&&held<.42;I.set('fire',burst&&good);if(held>=.42)held=-.3;else if(held<0)held+=H}
   else if(good&&k%5===0){I.tap('fire');fired++}
   await tick();
   if(w.id==='crossbow'&&fired){I.set('aim',false);await wait(.5);return foe(e)?'missed':'down'}
  }return 'long'}finally{I.set('fire',false);I.set('aim',false)}
 }
 const danger=()=>ai.enemies.filter(e=>foe(e)&&(hot(e)||/search|investigate|suspicious/.test(e.state))&&e.pos.distanceTo(P.pos)<110);
 // the nearest reachable place none of them can see
 function cover(from=danger(),max=30){
  let best=null,score=1e9;const eyes=from.map(e=>e.eye.clone());
  for(let r=2;r<=max;r+=r<10?1.5:4){
   for(let k=0;k<16;k++){
    const a=k*Math.PI/8+r,n=nav.nearest(V(P.pos.x+Math.cos(a)*r,P.pos.y,P.pos.z+Math.sin(a)*r),1);if(!n||Math.abs(n.y-P.pos.y)>3)continue;
    const c=V(n.x,n.y+1.35,n.z),open=eyes.filter(e=>physics.lineOfSight(e,c)).length;if(open)continue;
    const near=Math.min(99,...from.map(e=>flat(e.pos,n)));const s=r+(near<9?25:0);
    if(s<score){score=s;best=V(n.x,n.y,n.z)}
   }
   if(best&&score<r+4)break
  }
  return best
 }
 let hidden=-99;const spent=()=>g.time-hidden<5;
 async function hide(){
  if(spent()){await tick(6);return}hidden=g.time;
  const c=cover();
  if(c&&flat(c,P.pos)>.7){const path=nav.path(P.pos,c,{maxNodes:6000});if(path)for(const k of path.slice(1))if(await leg(k,{r:.5,run:true})!==true)break}
  await crouch(true)
 }
 async function mend(){
  const w=g.weapons.current;
  if(w.mag<w.magSize*.6&&w.reserve){I.tap('reload');await wait(3,()=>!g.weapons.reloading&&w.mag>w.magSize*.6||threats().length)}
  if(P.health<72&&P.medkits>0&&(!threats().length||P.health<46)){const had=P.medkits;I.tap('heal');await wait(2.2);if(P.medkits<had)L.healed++;note('dressed the wound',{left:P.medkits})}
 }
 // where one can see him, not too near, with somewhere to step back to
 function vantage(men,min,max){
  const out=[],m=men[0].pos,others=ai.enemies.filter(e=>foe(e)&&!men.includes(e)&&e.pos.distanceTo(m)<110);
  for(let r=min;r<=max;r+=4)for(let k=0;k<24;k++){
   const a=k*Math.PI/12+r*.1,n=nav.nearest(V(m.x+Math.cos(a)*r,m.y,m.z+Math.sin(a)*r),1);if(!n||Math.abs(n.y-m.y)>5)continue;
   const see=men.filter(e=>physics.lineOfSight(V(n.x,n.y+1.55,n.z),e.eye)).length;if(!see)continue;
   if(bad.some(b=>flat(b,n)<2))continue;
   out.push({p:V(n.x,n.y,n.z),s:flat(n,P.pos)+see*9+others.filter(e=>physics.lineOfSight(V(n.x,n.y+1.4,n.z),e.eye)).length*(wary?34:14)})
  }
  out.sort((a,b)=>a.s-b.s);for(const q of out.slice(0,14)){let near=false;for(let k=0;k<8&&!near;k++){const n=nav.nearest(V(q.p.x+Math.cos(k*.785)*3,q.p.y,q.p.z+Math.sin(k*.785)*3),1);near=!!n&&!physics.lineOfSight(V(n.x,n.y+1.3,n.z),men[0].eye)}if(!near)q.s+=22}
  out.sort((a,b)=>a.s-b.s);const d0=flat(m,P.pos);
  for(const q of out.slice(0,8)){const L=nav.path(P.pos,q.p,{maxNodes:20000});if(L&&!L.some(k=>flat(k,m)<Math.min(14,d0-3,min))&&!(wary&&L.some(k=>flat(k,P.pos)>6&&others.some(e=>Math.abs(e.pos.y-k.y)<8&&flat(e.pos,k)<15))))return q.p}
  return null
 }
 let bad=[],wary=false;
 // alone, near, not armoured
 const ease=(e,all)=>all.filter(q=>q!==e&&q.pos.distanceTo(e.pos)<26&&physics.lineOfSight(q.eye,e.eye)).length*26+(e.type==='heavy'?60:e.type==='sniper'?20:0)+e.pos.distanceTo(P.pos)*.6;
 // until nobody of men() is left. Quiet as long as nobody has noticed; then from cover to cover
 async function clear(men,left,{max=420}={}){
  const start=g.time;let calm=true,last=null,stuck=0,moved=g.time,hid=-99;bad=[];
  // unseen but too near to start: back to where the crossbow still carries, if there is such a place
  const close=men().sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0];
  if(close&&!threats().length&&close.pos.distanceTo(P.pos)<27){const q=vantage([close],30,42);note('steps back',{to:q&&q.toArray().map(r1)});if(q){await crouch(true);await walk(q,{r:.6,stop:()=>threats().length})}}
  let pass=0;while(left()>0){
   await turnOver('clear');
   if(g.time-start>max){for(const e of men())fault('soldier not reached',{id:e.id,at:e.pos.toArray().map(r1),state:e.state,far:r1(e.pos.distanceTo(P.pos)),path:!!nav.path(P.pos,e.pos)});return false}
   const t=threats();if(calm&&t.length){calm=false;note('they have seen me',{by:t.map(e=>e.id),d:r1(t[0].pos.distanceTo(P.pos))})}
   if(P.health<(P.medkits?68:24)&&(t.length?!spent():P.medkits)){await hide();await mend();await wait(P.medkits?2:7,()=>threats().length);continue}
   if(t.length>2&&!spent()&&g.time-hid>7){hid=g.time;await hide();await mend();await wait(1.5,()=>threats().length);continue}
   if(t.length){const e=t.sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0],r=await shoot(e,false);if(r==='hurt'||r==='reload'){await hide();await mend()}else if(r==='empty'||r==='none'){fault('no ammunition',{ammo:ammo()});return false}moved=g.time;continue}
   await mend();
   const list=men();
   if(!list.length){await wait(1);if(g.time-moved>45){fault('men counted but not in the street',{left:left()});moved=g.time;stuck++;if(stuck>3)return false}continue}
   const near=list.sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos)),vis=near.filter(e=>mark(e));
   if(ai.alert==='calm')calm=true;
   if(vis.length){
    // back turned and close: the knife. Otherwise the one the fewest others can see
    const e=vis.sort((a,b)=>(wary?ease(a,list)-ease(b,list):0)||friends(a,list)-friends(b,list)||a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0],d=e.pos.distanceTo(P.pos);
    if((e.asleep||Math.abs(wrap(Math.atan2(-(P.pos.x-e.pos.x),-(P.pos.z-e.pos.z))-e.yaw))>2)&&d<9&&calm){
     await crouch(true);await walk(e.pos,{r:1.5,stop:()=>!foe(e)||threats().length});
     for(let k=0;k<20&&!/akedown/.test(P.promptText||'')&&foe(e)&&!threats().length;k++){face(e.pos.clone().setY(e.pos.y+1));await tick(2)}
     if(/akedown/.test(P.promptText||'')){I.tap('melee');await wait(1.6);note('takedown',{id:e.id,ok:!e.alive});moved=g.time;continue}
    }
    if(wary&&calm&&ease(e,list)>=60&&list.length>4&&vis.length<list.length&&g.time-moved<12){}else if(d<(calm?42:75)){const r=await shoot(e,calm&&!hot(e));if(r==='none'){const q=await shoot(e,false);if(q==='none'||q==='empty'){fault('no ammunition',{ammo:ammo()});return false}if(q==='hurt'){await hide();await wait(7,()=>threats().length)}}else if(r==='hurt'){await hide();await wait(7,()=>threats().length)}moved=g.time;if(r==='missed')await wait(1.2);continue}
   }
   // nobody to be seen: to where one of them can be
   if(!calm&&ai.alert!=='calm'&&g.time-moved<9){await crouch(true);await wait(.5);continue}
   if(wary)near.sort((a,b)=>ease(a,list)-ease(b,list));
   const e=near[pass++%(wary?Math.min(4,near.length):1)],d=e.pos.distanceTo(P.pos),q=vantage([e],calm?18:9,calm?38:30)||vantage([e],5,16);
   await crouch(d<60);
   if(!q){const ok=await walk(e.pos,{r:3,stop:()=>threats().length||mark(e)&&e.pos.distanceTo(P.pos)<30});if(!ok){await wait(2);if(++stuck>5){fault('soldier out of reach',{id:e.id,at:e.pos.toArray().map(r1),state:e.state});return false}}moved=g.time;continue}
   const ok=await walk(q,{r:.6,run:d>90,stop:()=>threats().length||!foe(e)||mark(e)&&e.pos.distanceTo(P.pos)<32});
   if(ok===true&&!mark(e))bad.push(q);if(!ok)bad.push(q);moved=g.time;if(last===e.id&&bad.length>14)bad=[];last=e.id
  }
  note('nobody left',{seconds:r1(g.time-start),ammo:ammo()});return true
 }
 const friends=(e,all)=>all.filter(q=>q!==e&&!q.asleep&&q.pos.distanceTo(e.pos)<22&&Math.abs(wrap(Math.atan2(-(e.pos.x-q.pos.x),-(e.pos.z-q.pos.z))-q.yaw))<1.3&&physics.lineOfSight(q.eye,e.eye)).length;
 // whoever is still after him, on the way or after the fight
 async function defend(max=90){
  const s=g.time;while(g.time-s<max){await turnOver('defend');const t=threats();if(!t.length)return true;const r=await shoot(t[0],false);if(r==='empty'||r==='none')return false;if(r!=='down'){await hide();await mend();await wait(1.5,()=>threats().length)}}
  return false
 }
 // Long ways follow the gold line the map draws for a pin: the streets, on the pavement, never across a military yard.
 async function travel(q,o={}){
  const stop=()=>threats().length||o.stop?.();
  for(let n=0;n<14;n++){
   await turnOver('travel');
   let r=true;
   // short of the streets, if that way passes no post and almost nobody
   let short=null;
   if(flat(q,P.pos)<320){const L=nav.path(P.pos,q,{maxNodes:90000});if(L){let len=0;for(let i=1;i<L.length;i++)len+=flat(L[i-1],L[i]);
    const posts=[...W.uptown.forts.filter(f=>!F.sites.find(s=>s.id===f.id)?.captured).map(f=>({p:f,r:36})),...O.posts.filter(f=>!f.taken&&O.state(f.id)?.remaining).map(f=>({p:f.site,r:32}))].filter(o=>flat(o.p,q)>o.r+12),men=ai.enemies.filter(foe);
    if(len<flat(q,P.pos)*1.9&&!L.some(k=>posts.some(o=>flat(o.p,k)<o.r))&&men.filter(e=>L.some(k=>flat(e.pos,k)<18)).length<2)short=L}}
   if(!short&&flat(q,P.pos)>70&&route){
    const line=route(g,{x:q.x,z:q.z}),pts=[];let miss=0;let last=P.pos.clone();
    for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],d=flat(a,b);for(let s=18;s<=d+17;s+=18){const t=Math.min(1,s/(d||1)),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,nx=-(b.z-a.z)/(d||1),nz=(b.x-a.x)/(d||1);
     for(const w of a.y===undefined?[7.5,-7.5,5,-5,2.5,0]:[0]){const c=V(x+nx*w,0,z+nz*w);c.y=a.y===undefined?W.groundAt(c.x,c.z):a.y+(b.y-a.y)*t;const k=nav.nearest(c,1);if(k&&Math.abs(k.y-c.y)<1.2){pts.push(V(k.x,k.y,k.z));break}}}}
    if(!pts.length)fault('the map draws no line',{to:[r1(q.x),r1(q.z)]});
    for(const k of pts){if(flat(k,q)>flat(last,q)+60)continue;r=await walk(k,{r:3,run:true,stop});if(r==='stopped')break;if(!r&&++miss>3)break;if(r)miss=0;last=k}
   }
   if(r!=='stopped')r=await walk(q,{r:1,run:true,...o,stop});
   if(r==='stopped'&&threats().length){
    note('stopped on the way',{by:threats().map(e=>e.id)});await defend();await loot(P.pos.clone(),30);
    if(o.civil){await quiet(60);if(ai.alert==='calm')await holster(true)}continue
   }
   return r
  }
  return false
 }
 // Break contact: run to where few of them are and none can see, and let the search pass
 async function withdraw(){
  const all=ai.enemies.filter(e=>foe(e)&&e.pos.distanceTo(P.pos)<260),c=[];
  for(const r of [75,105,140])for(let k=0;k<16;k++){const a=k*Math.PI/8,x=P.pos.x+Math.cos(a)*r,z=P.pos.z+Math.sin(a)*r,q=nav.nearest(V(x,W.groundAt(x,z),z),2);if(!q)continue;
   const seen=all.filter(e=>flat(e.pos,q)<120&&physics.lineOfSight(e.eye,V(q.x,q.y+1.5,q.z))).length,near=all.filter(e=>flat(e.pos,q)<45).length,mid=V((q.x+P.pos.x)/2,0,(q.z+P.pos.z)/2),between=all.filter(e=>flat(e.pos,mid)<28).length;
   c.push({q,n:near*30+seen*25+between*20-r*.15})}
  c.sort((a,b)=>a.n-b.n);
  for(const w of c.slice(0,6)){if(!nav.path(P.pos,w.q,{maxNodes:60000}))continue;const from=P.pos.clone(),hp=Math.round(P.health);await walk(w.q,{r:2,run:true});await hide();await mend();note('broke contact',{ran:r1(flat(from,P.pos)),before:hp,alert:ai.alert});return true}
  return false
 }
 // the search over, no warrant: the only time the game saves
 async function quiet(max=150){
  const s=g.time;let shifts=0;
  while(g.time-s<max){
   await turnOver('quiet');
   if(ai.alert==='calm'&&!g.city.occupation.wanted&&!g.city.life?.alerted){if(g.city.save())return true;await wait(1);if(g.time-s>25&&shifts<3){shifts++;const c=cover(ai.enemies.filter(e=>foe(e)&&e.pos.distanceTo(P.pos)<60),40);if(c)await walk(c,{r:.6})}continue}
   if(shifts<1&&danger().length>1){shifts++;await withdraw();continue}
   if(threats().length){await defend();continue}
   if(shifts<1&&danger().length){shifts++;await hide()}
   await crouch(true);await wait(1,()=>threats().length)
  }
  return false
 }
 // stand by a thing and use it, the prompt decides. Ways: the walk graph, then every free spot round it
 async function use(q,want,{hold=3.2,reach=1.7,name='?'}={}){
  const target=V(q.x,q.y,q.z),read=async()=>{for(let k=0;k<14;k++){face(target);await tick(2);if(want.test(P.promptText||''))return true}return false};
  let ok=false,tried=[];
  const direct=nav.path(P.pos,target,{maxNodes:20000});
  if(direct){for(const k of direct.slice(1))if(await leg(k,{r:.35})!==true)break;if(flat(target,P.pos)>1.1)await leg(target,{r:1.05});ok=await read();tried.push(['path',r1(flat(target,P.pos)),P.promptText||null])}
  if(!ok){
   const spots=[];for(let r=.7;r<=reach;r+=.35)for(let k=0;k<12;k++){const a=k*Math.PI/6,x=target.x+Math.cos(a)*r,z=target.z+Math.sin(a)*r,n=nav.nearest(V(x,P.pos.y,z),1);if(n&&flat(n,target)<=reach+.3&&!spots.some(s=>flat(s,n)<.3))spots.push(V(n.x,n.y,n.z))}
   for(const s of spots.slice(0,10)){const L=nav.path(P.pos,s,{maxNodes:9000});if(!L)continue;let on=true;for(const k of L.slice(1))if(await leg(k,{r:.3})!==true){on=false;break}ok=await read();tried.push([on?'spot':'blocked',r1(flat(target,P.pos)),P.promptText||null]);if(ok)break}
  }
  if(!ok){fault('cannot use '+name,{thing:[r1(target.x),r1(target.y),r1(target.z)],tried});return false}
  if(tried.length>1)fault('reached '+name+' only by a detour',{thing:[r1(target.x),r1(target.y),r1(target.z)],tried});
  const text=P.promptText;I.set('interact',true);await wait(hold,()=>!want.test(P.promptText||'')||g.state==='outro');I.set('interact',false);await wait(.4);
  note('used '+name,{prompt:text,d:r1(flat(target,P.pos))});return true
 }
 // the guns of the fallen, as far as rounds are wanted
 async function loot(round,far=45){
  let n=0;const w=()=>P._.loot.items.filter(i=>i.done&&flat(i.pos,round)<far&&g.weapons.room(i.weapon)>12).sort((a,b)=>flat(a.pos,P.pos)-flat(b.pos,P.pos));
  for(let k=0;k<10;k++){const i=w()[0];if(!i||n>6||threats().length)break;const before=JSON.stringify(ammo());const ok=await walk(i.pos,{r:.7,stop:()=>threats().length});await wait(.3);
   if(JSON.stringify(ammo())===before){if(ok!=='stopped')fault('dropped gun not taken',{gun:i.weapon,n:i.n,at:i.pos.toArray().map(r1),left:r1(flat(i.pos,P.pos))});i.done=false;break}n++}
  if(n)note('ammunition from the ground',{guns:n,ammo:ammo()})
 }
 const inbound=id=>O.garrison(id).filter(m=>m.due).length;
 // ---- the stages
 async function outpost(id){
  const f=O.posts.find(f=>f.id===id),s=f.site;{const d=[...g.city.war.list('liberty'),...g.city.war.list('stairs')].filter(t=>t.id!==id&&t.x!==undefined).map(t=>t.id+' '+Math.round(flat(t,s))).sort((a,b)=>+a.split(' ')[1]-+b.split(' ')[1]).slice(0,4);note('neighbours',{metres:d})}if(f.taken){note('already taken');return true}
  const gate=s.P(0,17),men=()=>O.garrison(id).map(m=>m.e).filter(e=>e&&foe(e));
  const hint=g.city.target();note('on the way',{to:id,far:r1(flat(gate,P.pos)),hint:hint?.label,hintAway:hint&&r1(flat(hint,s))});
  await holster(true);const own=new Set(men()),near=s.P(-6,44);let n=nav.nearest(V(near.x,near.y,near.z),6);
  {const all=ai.enemies.filter(e=>foe(e)&&!own.has(e)&&flat(e.pos,s)<130),c=[];for(let k=0;k<24;k++){const a=k*Math.PI/12,x=s.x+Math.cos(a)*42,z=s.z+Math.sin(a)*42,q=nav.nearest(V(x,W.groundAt(x,z),z),1.5);if(q)c.push({q,n:all.filter(e=>physics.lineOfSight(e.eye,V(q.x,q.y+1.5,q.z))).length*20+flat(q,P.pos)*.4})}
   c.sort((a,b)=>a.n-b.n);const w=c.slice(0,8).find(w=>nav.path(P.pos,w.q,{maxNodes:60000}))||(flat(s,P.pos)>120&&c[0]);if(w)n=w.q;note('chosen side',{to:n&&[r1(n.x),r1(n.z)],others:all.length})}
  if(!O.state(id).remaining){note('already empty: straight to the lot');await travel(V(s.crate.x,s.crate.y,s.crate.z),{civil:true,r:3})}
  else if(await travel(n?V(n.x,n.y,n.z):gate,{civil:true,stop:()=>n&&flat(n,P.pos)<3})===false)fault('no way to '+id,{});
  await frame(id+'-approach');await wait(1);note('at the outpost',{state:O.state(id),men:men().map(e=>e.type+(e.asleep?' asleep':'')),far:r1(flat(s,P.pos))});
  if(!await clear(men,()=>O.state(id).remaining))return false;
  await frame(id+'-cleared');if(ai.alert!=='calm'){await withdraw();await quiet(120)}await travel(V(s.crate.x,s.crate.y,s.crate.z),{r:4});note('after the fight',{alert:ai.alert,state:O.state(id),after:danger().map(e=>e.id+' '+Math.round(e.pos.distanceTo(P.pos)))});await loot(s.pole);
  if(!f.loot)await use(s.crate.clone().setY(s.crate.y+.4),/ammunition and a dressing/i,{name:id+' chest',hold:.5});
  note('chest',{medkits:P.medkits,ammo:ammo()});
  for(let k=0;k<4&&!f.taken;k++){
   if(!O.state(id).remaining){await use(s.pole.clone().setY(s.pole.y+1.2),/change the flag/i,{name:id+' flag',hold:3.4,reach:1.9});if(f.taken)break;await quiet(60)}
   else await clear(men,()=>O.state(id).remaining)
  }
  if(f.taken){await wait(3);for(let k=0;k<20;k++){face(s.board);await tick()}await frame(id+'-taken')}else fault('flag not changed',{state:O.state(id),alert:ai.alert});
  return f.taken&&g.city.war.done(id)
 }
 async function fort(id){
  const h=W.uptown.forts.find(q=>q.id===id),s=F.sites.find(q=>q.id===id);if(s.captured){note('already taken');return true}
  const men=()=>ai.enemies.filter(e=>e.fortGuard===id&&foe(e)),out=h.at(-14,30),n=nav.nearest(out,8);
  note('on the way',{to:id,far:r1(flat(out,P.pos))});await holster(true);
  if(await travel(n?V(n.x,n.y,n.z):out,{civil:true,stop:()=>flat(h,P.pos)<48})===false)fault('no way to '+id,{});
  await frame(id+'-approach');note('at the base',{men:men().map(e=>e.type),left:s.remaining,hint:g.city.target()?.label});
  if(!await clear(men,()=>s.remaining))return false;
  await frame(id+'-cleared');await defend();await loot(h.flag,60);
  for(let k=0;k<4&&!s.captured;k++){
   if(s.remaining){await clear(men,()=>s.remaining);continue}
   if(!s.sabotaged)await use(h.console,/waybills|uplink|call-up|records|fuel main/i,{name:id+' console',hold:2.6});
   note('hint',{label:g.city.target()?.label});
   await use(h.flag,/raise the flag/i,{name:id+' flag',hold:3.4});if(!s.captured)await quiet(90)
  }
  if(s.captured){await wait(2);await frame(id+'-taken')}else fault('base flag not raised',{sabotaged:s.sabotaged,left:s.remaining,alert:ai.alert,wanted:g.city.occupation.wanted});
  return s.captured
 }
 // ---- the chapter of this district, a map of its own: lift, key, skis, valves, Gela, the slope, the Colonel, the door
 async function winter(){
  const S=g.story,Q=W.snow,ski=P.ski,B=ski.B,X=W.script,spot=Q.spot,ph=()=>S.phase,ground=([x,z])=>V(x,Q.ground(x,z),z);
  const airborne=()=>{for(const e of ai.enemies)if(e.alive&&!e.ghost&&!e.egress&&e.actor?.root.visible){const y=Q.ground(e.pos.x,e.pos.z),hit=physics.raycast(V(e.pos.x,e.pos.y+.6,e.pos.z),V(0,-1,0),3),gap=e.pos.y-(hit?hit.point.y:y);if(Math.abs(gap)>.45)fault('a man off the ground',{id:e.id,at:e.pos.toArray().map(r1),gap:r1(gap),state:e.state})}};
  const step=async(name,fn)=>{const t=time(),from=ph(),god=staged.includes(name.split(' ')[0]);P.godMode=god;if(god)console.log('@ STAGED section (god mode, keys as before):',name);try{await fn()}finally{P.godMode=false}airborne();note('winter: '+name,{phase:from+' > '+ph(),took:r1(time()-t),alert:ai.alert,living:ai.enemies.filter(foe).length});await frame('winter-'+name)};
  const keys=(...k)=>{for(const a of ['forward','back','left','right'])I.set(a,k.includes(a))};
  // only those who stand round the place he has to use
  const clearRound=async(q,r)=>{const men=()=>ai.enemies.filter(e=>foe(e)&&!e.script&&flat(e.pos,q)<r);if(men().length)await clear(men,()=>men().length,{max:240});await loot(q,r)};
  const down=async(top,done,max=200,mid)=>{const s=g.time;let shot=false;while(g.time-s<max&&!done(Q.along(P.pos.x,P.pos.z))){
    if(P.mode!=='ski'){keys();await tick();continue}
    if(mid&&!shot&&g.time-s>9){shot=true;await frame(mid)}
    const k=Q.along(P.pos.x,P.pos.z),v=P.speed,q=Q.at(Math.min(994,k.s+9+v*.8)),e=wrap(Math.atan2(-(q.x-P.pos.x),-(q.z-P.pos.z))-B.dir);
    keys(...(e>.06?['left']:e<-.06?['right']:[]),...(v>top?['back']:v<top*.9?['forward']:[]));await tick()}keys();return done(Q.along(P.pos.x,P.pos.z))};
  const glide=async([x,z],top=3,r=1.6)=>{for(let k=0;k<60/H;k++){const d=Math.hypot(x-P.pos.x,z-P.pos.z);if(d<r)break;const e=wrap(Math.atan2(-(x-P.pos.x),-(z-P.pos.z))-B.dir);keys(P.speed>Math.min(top,d*.7+.8)?'back':'forward',...(e>.08?['left']:e<-.08?['right']:[]));await tick()}keys('back');await wait(1);keys()};
  const skis=async on=>{for(let k=0;k<4&&(P.mode==='ski')!==on;k++){if(P.mode==='ski'){keys('back');await wait(6,()=>P.speed<.25);keys()}I.tap('skis');await wait(2.6)}return (P.mode==='ski')===on};
  const press=async(want,hold)=>{keys('back');await wait(.4);keys();const text=P.promptText;if(!want.test(text||''))fault('no prompt on skis',{want:String(want),text});I.set('interact',true);await wait(hold);I.set('interact',false);await wait(.3)};
  note('winter begins',{phase:ph(),men:ai.enemies.length,ammo:ammo(),mode:P.mode});
  if(ph()==='out'||ph()==='ride'){
   if(!X.beats.skis)await step('yard',async()=>{const q=ground(spot.rack);await clearRound(q,62);await walk(q,{r:1.4,stop:()=>threats().length});await defend();await use(q.setY(q.y+1),/skis/i,{name:'ski rack',hold:.4})});
   await step('lift',async()=>{await wait(3);const l=Q.lift.loadPos;for(let n=0;n<4&&P.mode!=='lift';n++){await glide([l.x+1.2,l.z],2.5,1);face(V(l.x,l.y+1,l.z));await wait(.4);note('at the lift',{prompt:P.promptText,mode:P.mode});I.tap('interact');await wait(18,()=>P.mode==='lift')}});
   if(P.mode==='lift')await step('top',async()=>{await wait(260,()=>P.mode!=='lift');await wait(2.5)});
  }
  if(ph()==='key'||ph()==='ride')await step('key',async()=>{await skis(false);const q=ground(spot.panel);await clearRound(q,48);await use(q.setY(q.y+1),/firing key/i,{name:'key panel',hold:2.8})});
  if(ph()==='valve')await step('gas house',async()=>{
    // down in stretches: off the skis before each group of men, not into the middle of them
    const ahead=r=>ai.enemies.filter(e=>foe(e)&&!e.script&&e.pos.distanceTo(P.pos)<r).sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos));
    if(P.mode!=='ski'&&Q.along(P.pos.x,P.pos.z).s<30){const a=Q.at(16);await walk(V(a.x,Q.ground(a.x,a.z),a.z),{r:1.5})}
    for(let n=0;n<7&&Q.along(P.pos.x,P.pos.z).s<446&&ph()==='valve';n++){
     if(P.mode!=='ski'&&!await skis(true)){fault('skis do not go on',{prompt:P.promptText,mode:P.mode});break}
     await down(13,k=>k.s>450||P.health<70||ahead(58).some(e=>mark(e)));await skis(false);
     const k=Q.along(P.pos.x,P.pos.z);note('off the skis',{s:Math.round(k.s),clock:Math.round(X.beats.clock),near:ahead(70).map(e=>e.id+' '+Math.round(e.pos.distanceTo(P.pos)))});
     if(ahead(62).length)await clear(()=>ahead(70),()=>ahead(70).length,{max:70});await mend()
    }
    await frame('winter-gas-arrival');const q=ground(spot.feed);await clearRound(q,48);await mend();note('clock',{left:Math.round(X.beats.clock)});
    const at=k=>ground(spot[k]).setY(Q.ground(...spot[k])+1);
    if(!X.beats.feed)await use(at('feed'),/feed valve/i,{name:'feed valve',hold:5});if(!X.beats.vent)await use(at('vent'),/vent/i,{name:'vent',hold:5})});
  if(ph()==='gela')await step('Gela',async()=>{const q=X.rider.actor.root.position;await clearRound(q,30);await walk(V(q.x+2,q.y,q.z-1.2),{r:1});await skis(true);await glide([q.x,q.z],1.6,2);note('beside Gela',{prompt:P.promptText,d:r1(flat(q,P.pos)),checkpoint:S.checkpoint.memory?.why});await press(/./,1.2);note('Gela',{state:X.rider.state})});
  if(ph()==='gallery')await step('slope',async()=>{const ok=await down(12.5,k=>k.s>925,200,'winter-carry');note('at the bottom',{ok,s:Math.round(Q.along(P.pos.x,P.pos.z).s),falls:g.stats.falls,rider:X.rider.state,slide:X.slide.on});await glide([-286,175.5],5);note('at the plough',{prompt:P.promptText,mode:P.mode});await press(/./,1.2)});
  if(ph()==='lyutov')await step('Lyutov',async()=>{
   // the carbine from the cab, then out from behind the plough to where the Colonel can be seen
   if(!g.weapons.slots.some(s=>s.id==='carbine')){const c=ground([-286.6,175.2]);await use(c.setY(c.y+1),/carbine/i,{name:'carbine',hold:1,reach:2.4})}
   const e=X.finale.boss,see=n=>physics.lineOfSight(V(n.x,n.y+1.6,n.z),V(e.pos.x,e.pos.y+1.1,e.pos.z)),c=[];
   for(let r=1;r<13;r+=1)for(let k=0;k<20;k++){const a=k*Math.PI/10,n=nav.nearest(V(P.pos.x+Math.cos(a)*r,P.pos.y,P.pos.z+Math.sin(a)*r),1);if(n&&see(n))c.push(V(n.x,n.y,n.z))}
   c.sort((a,b)=>flat(a,P.pos)-flat(b,P.pos));let went=null;for(const n of c.slice(0,6))if(await walk(n,{r:.3})){await crouch(false);if(mark(e)){went=n;break}}
   note('sees him',{from:went&&went.toArray().map(r1),spots:c.length,step:X.finale.step,guns:g.weapons.slots.map(s=>s.id)});if(!went)fault('no place with a view of the Colonel',{spots:c.length});
   await wait(60,()=>X.finale.step!=='speech');await wait(1);note('the order',{step:X.finale.step,d:r1(e.pos.distanceTo(P.pos)),clear:!!mark(e),prompt:P.promptText,mode:P.mode});await frame('winter-order');if(staged.includes('late')){await wait(30,()=>X.finale.step==='fight');note('let the order run out',{step:X.finale.step});return}for(let n=0;n<4&&e.alive&&!/silence|dig/.test(X.finale.step);n++){await pick('carbine')||await pick('pistol');I.set('aim',true);await wait(.6);for(let k=0;k<30;k++){face(e.eye.clone().setY(e.eye.y-.3));await tick()}I.tap('fire');await wait(.4);I.set('aim',false);if(X.finale.step==='fight')await defend()}});
  if(ph()==='lyutov'&&X.finale.step==='fight')await step('fight',async()=>{const men=()=>X.finale.step!=='fight'?[]:[...X.finale.section,X.finale.driver,X.finale.boss].filter(e=>e&&foe(e));await clear(men,()=>men().length,{max:85});note('after the fight',{step:X.finale.step,plough:r1(X.finale.progress*100),alive:[...X.finale.section,X.finale.driver,X.finale.boss,...X.finale.row].filter(e=>e.alive).map(e=>e.id)})});
  if(ph()==='dig'||X.finale.step==='silence')await step('door',async()=>{await wait(9,()=>ph()==='dig');await wait(20);airborne();await frame('winter-dig');note('they dig',{row:X.finale.row.map(e=>e.job),prompt:P.promptText});const q=ground(spot.door);await use(q.setY(q.y+1),/dig/i,{name:'door',hold:6,reach:2.8})});
  for(let k=0;k<120/H&&g.state==='outro';k++){g.step(H*.5,H);if(k%60===0)await new Promise(r=>setTimeout(r))}
  P.godMode=false;await frame('winter-result');note('results',{screen:document.getElementById('ui').innerText.replace(/\s+/g,' ').slice(0,420)});note('winter over',{state:g.state,phase:ph()});return g.state==='complete'
 }
 // PLACED: set down 55 to 85 m from a target, where the fewest soldiers see him. Said in the output; everything after it is played
 function place(id){
  const q=O.posts.find(f=>f.id===id)?.site||W.uptown.forts.find(f=>f.id===id)||g.city.chapters.locations[0],c=[];if(flat(q,P.pos)<120)return null;
  for(const r of [55,70,85])for(let k=0;k<24;k++){const a=k*Math.PI/12,x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r,n=nav.nearest(V(x,W.groundAt(x,z),z),1.5);if(!n||Math.abs(n.y-W.groundAt(n.x,n.z))>.6)continue;
   const men=ai.enemies.filter(foe);c.push({n,s:men.filter(e=>flat(e.pos,n)<30).length*30+men.filter(e=>flat(e.pos,n)<90&&physics.lineOfSight(e.eye,V(n.x,n.y+1.5,n.z))).length*25})}
  c.sort((a,b)=>a.s-b.s);for(const w of c.slice(0,12)){if(!nav.path(w.n,q,{maxNodes:40000}))continue;const far=r1(flat(q,P.pos));P.teleport(V(w.n.x,w.n.y+.05,w.n.z));return {to:[r1(w.n.x),r1(w.n.z)],away:r1(flat(q,w.n)),before:far}}
  return null
 }
 // ---- The Stairs, in the city page, from its start to free roam
 const S=g.story,obj=id=>S.objectives.find(o=>o.id===id),M=()=>W.markers;
 const airborne=()=>{for(const e of ai.enemies)if(e.alive&&!e.ghost&&!e.egress&&e.actor?.root.visible&&e.pos.distanceTo(P.pos)<200){const hit=physics.raycast(V(e.pos.x,e.pos.y+.6,e.pos.z),V(0,-1,0),4),gap=hit?e.pos.y-hit.point.y:9;if(Math.abs(gap)>.45)fault('a man off the ground',{id:e.id,at:e.pos.toArray().map(r1),gap:r1(gap),state:e.state})}};
 let tale='stairs';
 const section=async(name,fn)=>{const t=time(),from=S.phase,god=staged.includes(name);P.godMode=god;if(god)console.log('@ STAGED section (god mode, keys as before):',name);try{await fn()}finally{P.godMode=false}airborne();
  note(tale+': '+name,{phase:from+' > '+S.phase,took:r1(time()-t),alert:ai.alert,living:ai.enemies.filter(e=>e.alive&&!e.streetPost).length,objective:S.objectives.filter(o=>o.state==='active'&&!o.optional).map(o=>o.text),marks:S.objectives.filter(o=>o.state==='active'&&!o.optional).map(o=>o.pos&&o.pos.toArray().map(r1)),ammo:ammo()});await frame(tale+'-'+name.replace(/ /g,'-'))};
 // to a place, stopping for whoever can be seen on the way and dealing with him first
 async function advance(q,{r=1,done}={}){
  for(let n=0;n<16;n++){
   await turnOver('advance');if(done?.())return true;
   const ahead=range=>ai.enemies.filter(e=>foe(e)&&e.pos.distanceTo(P.pos)<range),given=(L.given||=new Set());
   const seen=()=>ahead(48).some(e=>!given.has(e.id)&&mark(e));
   await crouch(ahead(60).length>0);
   const ok=await walk(q,{r,stop:()=>threats().length||done?.()||seen()});
   if(ok===true||done?.())return true;
   if(ok==='stopped'){const group=()=>ahead(52).filter(e=>mark(e)||hot(e)||danger().includes(e));note('soldiers ahead',{by:ahead(52).filter(mark).map(e=>e.id+' '+Math.round(e.pos.distanceTo(P.pos)))});
    const c=await clear(group,()=>group().length,{max:60});if(!c)for(const e of group())L.given.add(e.id);await mend();if(!threats().length)await loot(P.pos.clone(),25);continue}
   return false
  }
  return false
 }
 const stand=(x,z,y=W.groundAt(x,z),d=3)=>{const n=nav.nearest(V(x,y,z),d);return n?V(n.x,n.y,n.z):V(x,y,z)};
 async function climb(k,up=true){
  const from=up?k.bottom:k.top,wall=V(k.bottom.x-k.normal.x*.4,0,k.bottom.z-k.normal.z*.4);
  if(!await advance(stand(from.x,from.z,from.y,1.2),{r:.5}))return false;
  for(let n=0;n<20;n++){face(wall.setY(P.pos.y+(up?1.5:.4)));await tick(2)}
  const text=P.promptText;if(!/Climb/.test(text||'')){fault('no prompt at the ladder',{prompt:text,end:up?'bottom':'top',ladder:k.bottom.toArray().map(r1),alert:ai.alert});return false}
  I.tap('interact');await wait(.4);const was=P.mode;I.set(up?'forward':'back',true);await wait(20,()=>P.mode==='walk');I.set('forward',false);I.set('back',false);await wait(.4);
  const ok=was==='climb'&&Math.abs(P.pos.y-(up?k.top:k.bottom).y)<1.6;(ok?note:fault)('climbed',{prompt:text,up,ok});return ok
 }
 const roofTop=()=>P.pos.y>W.groundAt(P.pos.x,P.pos.z)+2.5;
 // down again, by the walk graph if it goes, otherwise by the nearest ladder
 async function off_(q){if(nav.path(P.pos,q,{maxNodes:90000}))return true;const c=[...M().climbs].filter(k=>nav.path(P.pos,stand(k.top.x,k.top.z,k.top.y,1.2),{maxNodes:20000})).sort((a,b)=>flat(a.top,P.pos)-flat(b.top,P.pos));for(const k of c)if(await climb(k,false))return true;fault('no way down',{to:q.toArray().map(r1),ladders:c.length});return false}
 // ---- The Baths, from the church to the meeting in Betlemi and into The Stairs
 async function baths(){
  tale='baths';wary=true;const m=M(),ph=()=>g.mission.id==='baths'?S.phase:'stairs',mine=()=>ai.enemies.filter(e=>foe(e)&&!e.streetPost&&!e.fortGuard&&!e.outpostGuard),mean=()=>g.mission.id==='baths';
  const lvl=[];on('alert',({level})=>{if(level==='calm'&&!lvl.length)return;lvl.push(level);const by=ai.enemies.filter(e=>e.alive&&(hot(e)||e.awareness>.3)).sort((a,b)=>b.awareness-a.awareness)[0];note('alert '+level,{by:by&&by.id,d:by&&r1(by.pos.distanceTo(P.pos)),mode:P.mode})});
  on('alarm:triggered',e=>note('alarm rings',{id:e.id,by:e.enemy?.id}));on('reinforcements',()=>note('reinforcements come'));on('captive:freed',e=>note('freed',{id:e.id}));
  let heard='';on('dialogue',d=>{if(d.speaker==='Tako'&&/whispering|Wait|Now/.test(d.text)){heard=d.text;note('Tako',{text:d.text})}});
  const ready=m.ziplines.find(z=>Math.hypot(z.from.x+120.6,z.from.z-17.6)<3);
  note('baths begin',{mission:g.mission.id,phase:S.phase,roaming:S.roaming,men:mine().length,streets:ai.enemies.filter(e=>e.streetPost).length,ammo:ammo(),medkits:P.medkits,holstered:g.weapons.holstered,objectives:S.objectives.map(o=>o.text),cut:m.alarms.filter(a=>ai.alarmDisabled(a.id)).map(a=>a.id),rescued:S.rescued,target:g.city.target()?.label});
  if(mean()&&!S.roaming){
   if(ph()==='scout')await section('scout',async()=>{await frame('baths-start');const s0=P.pos.clone(),c=[];
    for(let r=0;r<26;r+=2)for(let k=0;k<14;k++){const a=k*Math.PI/7,n=nav.nearest(V(s0.x+Math.cos(a)*r,s0.y,s0.z+Math.sin(a)*r),1);if(!n||c.some(q=>flat(q.p,n)<1.5))continue;const o=V(n.x,n.y+1.62,n.z);c.push({p:V(n.x,n.y,n.z),n:mine().filter(e=>e.pos.distanceTo(o)<200&&physics.lineOfSight(o,e.eye)).length})}
    c.sort((a,b)=>b.n-a.n);note('places to look from',{here:mine().filter(mark).map(e=>e.id),best:c.slice(0,3).map(q=>[q.p.toArray().map(r1),q.n])});
    for(const q of [{p:s0},...c.slice(0,5)]){if(ph()!=='scout')break;if(!await walk(q.p,{r:.7}))continue;await crouch(false);I.tap('binoculars');await wait(.6);
     for(const e of mine().filter(e=>!e.tagged&&mark(e))){if(ph()!=='scout')break;await wait(3,()=>{face(e.eye.clone().setY(e.eye.y-.4));return e.tagged||ph()!=='scout'})}
     note('looked over',{binoculars:!!P.binoculars,tagged:ai.enemies.filter(e=>e.tagged).map(e=>e.id),text:obj('scout')?.text});if(P.binoculars){if(ph()==='scout')await frame('baths-binoculars');I.tap('binoculars');await wait(.4)}}
   });
   if(ready&&flat(ready.from,P.pos)<60&&P.pos.y>ready.from.y-5)await section('cable',async()=>{
    await walk(stand(ready.from.x,ready.from.z,ready.from.y-2.2,2),{r:.8});heard='';let turns=0;const t0=g.time;for(let k=0;k<20;k++){face(ready.to);await tick()}
    note('at the board',{prompt:P.promptText,talking:S.talking});await frame('baths-board');
    const ok=await wait(75,()=>/Now/.test(heard));const e=ai.enemies.find(e=>e.id==='north1'),st=ai.enemies.find(e=>e.id==='street1');(ok?note:fault)('the cue',{waited:r1(g.time-t0),said:heard,prompt:P.promptText,landing:e&&[e.state,r1(e.speed||0)],street:st&&[st.state,r1(st.pos.distanceTo(ready.to))]});
    await wait(.5);const n=lvl.length;for(let k=0;k<4;k++){face(ready.to);await tick()}I.tap('interact');await wait(.6);const was=P.mode;await wait(2.5);await frame('baths-cable');await wait(30,()=>P.mode!=='zip');await wait(1);
    note('landed',{was,alert:ai.alert,changes:lvl.slice(n),near:mine().filter(e=>e.pos.distanceTo(P.pos)<45).map(e=>e.id+' '+Math.round(e.pos.distanceTo(P.pos))+' '+e.state+' '+r1(e.awareness||0))});L.rode=n});
   if(ph()==='descend')await section('descend',async()=>{await wait(1,()=>ph()!=='descend');if(ph()==='descend')await advance(stand(m.flag.pos.x-30,m.flag.pos.z,m.flag.pos.y,6),{r:4,done:()=>ph()!=='descend'})});
   const wire=async id=>{const a=m.alarms.find(a=>a.id===id);if(!a||ai.alarmDisabled(id))return;await advance(stand(a.pos.x,a.pos.z,a.pos.y,2),{r:1.6});if(threats().length)await defend();await use(V(a.pos.x,a.pos.y+1.1,a.pos.z),/alarm wire/i,{name:id,hold:3})};
   const lock=async id=>{const c=m.cages.find(c=>c.id===id);if(!c||S.rescued.includes(id))return;await advance(stand(c.pos.x,c.pos.z,c.pos.y,2),{r:1.8});if(threats().length)await defend();const n=lvl.length;await use(V(c.pos.x,c.pos.y+1.1,c.pos.z),/free /i,{name:'lock '+id,hold:3,reach:2.2});await wait(1.5);if(L.rode!==undefined&&id==='c2')note('Zaira is out',{noticedSinceTheCue:lvl.slice(L.rode)});await frame('baths-freed-'+id)};
   if(ph()==='clear'){
    if(!S.rescued.includes('c2')||!ai.alarmDisabled('alarmNorth'))await section('north',async()=>{await lock('c2');await wire('alarmNorth')});
    if(ph()==='clear')await section('clear',async()=>{
     for(let n=0;n<6&&ph()==='clear';n++){const near=()=>mine();const ok=await clear(near,()=>ph()==='clear'?1:0,{max:200});await mend();if(!threats().length)await loot(P.pos.clone(),60);
      if(ai.alert==='calm'&&S.rescued.length<3)for(const id of ['c0','c1'])if(!mine().some(e=>flat(e.pos,m.cages.find(c=>c.id===id).pos)<30))await lock(id);
      if(ai.alert==='calm'&&!mine().some(e=>flat(e.pos,m.alarms.find(a=>a.id==='alarmSouth').pos)<35))await wire('alarmSouth');
      note('still there',{text:obj('clear')?.text,ok,left:mine().map(e=>e.id+' '+e.pos.toArray().map(Math.round).join()+' '+e.state),pending:ai.reinforcementsPending})}});
   }
   if(ph()==='flag')await section('flag',async()=>{await loot(P.pos.clone(),70);for(const id of ['c2','c0','c1'])await lock(id);
    await advance(stand(m.flag.pos.x,m.flag.pos.z,m.flag.pos.y,3),{r:2});note('at the flag',{mark:obj('flag')?.pos?.toArray().map(r1),clear:S.cleared});await use(V(m.flag.pos.x,m.flag.pos.y+1.2,m.flag.pos.z),/raise the flag/i,{name:'the flag',hold:4.5,reach:2.2});await wait(2,()=>S.roaming);await wait(3)});
   if(!S.roaming)return false;
  }
  if(mean()){
   const t=g.city.meetup;note('free quarter',{target:g.city.target()?.label,pos:[t.x,t.z],far:r1(flat(t,P.pos)),rescued:S.rescued,objectives:S.objectives.map(o=>o.id+' '+o.state)});
   await section('way to Betlemi',async()=>{await quiet(60);await holster(true);const q=stand(t.x,t.z,W.groundAt(t.x,t.z),3);
    for(let n=0;n<3&&flat(t,P.pos)>3;n++)await travel(q,{civil:true,r:2.4});await wait(1.5);note('at the meeting',{d:r1(flat(t,P.pos)),prompt:g.city.target()?.prompt,label:g.city.target()?.label,alert:ai.alert,wanted:g.city.occupation?.wanted,compass:document.querySelector('[data-city-compass]')?.textContent})});
   await section('meeting',async()=>{if(ai.alert!=='calm'||g.city.occupation?.wanted)await quiet(120);if(flat(t,P.pos)>3)await walk(stand(t.x,t.z,W.groundAt(t.x,t.z),3),{r:1.5});await wait(1);
    const before={pos:at(),yaw:r1(P.yaw),ammo:ammo(),medkits:P.medkits,mines:P.mines,hp:Math.round(P.health),rocks:P.rocks,throwables:{...g.weapons.throwables},guns:g.weapons.slots.map(s=>s.id),clock:r1(g.city.weather.hour),level:g.city.skills?.level};
    for(let k=0;k<20;k++){face(V(t.x+1.65,P.pos.y+1.4,t.z));await tick()}await frame('baths-contact');const text=g.city.target()?.prompt;I.set('interact',true);await wait(2.2,()=>!mean());I.set('interact',false);await wait(.5);
    const after={pos:at(),yaw:r1(P.yaw),ammo:ammo(),medkits:P.medkits,mines:P.mines,hp:Math.round(P.health),rocks:P.rocks,throwables:{...g.weapons.throwables},guns:g.weapons.slots.map(s=>s.id),clock:r1(g.city.weather.hour),level:g.city.skills?.level};
    note('handed over',{prompt:text,before,after,mission:g.mission.id});if(mean())fault('the meeting does not start The Stairs',{prompt:text,alert:ai.alert,mode:P.mode,wanted:g.city.occupation?.wanted})});
  }
  if(mean())return false;
  await wait(4);note('The Stairs',{mission:g.mission.id,phase:S.phase,roaming:S.roaming,objectives:S.objectives.map(o=>o.id+' '+o.state+' '+o.text),mark:obj('roof')?.pos?.toArray().map(r1),target:g.city.target()?.label||null,men:mine().length,cages:W.markers.cages?.length,baths:{flag:W.markers.flag?.pos.toArray().map(r1)},screen:document.getElementById('ui').innerText.replace(/\s+/g,' ').slice(0,400)});
  return true
 }
 // the first two steps of The Stairs with what he brought from The Baths
 async function roof(){L.until='power';await stairs();return S.phase==='power'}
 async function stairs(){
  tale='stairs';
  const m=M(),ph=()=>S.phase;note('stairs begin',{phase:ph(),mission:g.mission.id,roaming:S.roaming,men:ai.enemies.filter(e=>!e.streetPost).length,streets:ai.enemies.filter(e=>e.streetPost).length,force:g.city.war.force('stairs'),ammo:ammo(),holstered:g.weapons.holstered,target:g.city.target()?.label});
  await frame('stairs-start');
  if(ph()==='roof')await section('roof',async()=>{const k=m.climbs.find(k=>Math.hypot(k.bottom.x+379.8,k.bottom.z+63.1)<1);if(!roofTop())await climb(k);
   if(ph()==='roof')await walk(stand(-377,-70,48),{r:2});await wait(2,()=>ph()!=='roof')});
  if(ph()==='scout')await section('scout',async()=>{
   const spots=[[P.pos.x,P.pos.z],[-388,-67],[-391,-72],[-380,-73.6],[-370,-70]];
   for(const [x,z] of spots){if(ph()!=='scout')break;await crouch(true);if(!await walk(stand(x,z,48),{r:.8,stop:()=>threats().length}))continue;await crouch(false);
    I.tap('binoculars');await wait(.5);const tan=()=>P.binoculars;
    const list=ai.enemies.filter(e=>foe(e)&&!e.streetPost&&!e.tagged&&e.pos.distanceTo(P.pos)<200).sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos));
    for(const e of list){if(ph()!=='scout'||threats().length)break;if(!mark(e))continue;await wait(2.4,()=>{face(e.eye.clone().setY(e.eye.y-.4));return e.tagged||ph()!=='scout'})}
    note('looked over',{binoculars:!!tan(),tagged:ai.enemies.filter(e=>e.tagged).map(e=>e.id),text:obj('scout')?.text});if(P.binoculars){if(ph()==='scout')await frame('stairs-binoculars');I.tap('binoculars');await wait(.4)}
    if(threats().length)await defend()}
  });
  if(L.until===ph()){await wait(8);return true}
  if(ph()==='power')await section('power',async()=>{const q=m.generator.pos;await off_(q);const near=stand(q.x,q.z,q.y,2);await advance(near,{r:3});if(W.power.on)await use(V(q.x,q.y+1,q.z),/generator/i,{name:'generator',hold:4});note('the lights',{on:W.power.on})});
  if(ph()==='radios')await section('radios',async()=>{
   for(let n=0;n<8&&ph()==='radios';n++){const left=m.radios.filter(r=>!P._.interact.used.has('radio:'+r.id)).sort((a,b)=>(a.id==='exchange')-(b.id==='exchange')||flat(a.pos,P.pos)-flat(b.pos,P.pos)),r=left[0];if(!r)break;
    await off_(r.pos);await advance(stand(r.pos.x,r.pos.z,r.pos.y,2),{r:2});if(threats().length)await defend();await use(V(r.pos.x,r.pos.y+.6,r.pos.z),/radio/i,{name:'radio '+r.id,hold:2.5});note('radios left',{text:obj('radios')?.text,phase:ph()});await frame('stairs-radio-'+r.id);await mend()}});
  if(ph()==='out')await section('out',async()=>{
   const z=m.ziplines.find(z=>Math.hypot(z.from.x+334,z.from.z+20.5)<2);
   if(z&&flat(z.from,P.pos)<90){await advance(stand(z.from.x,z.from.z,W.groundAt(z.from.x,z.from.z),2),{r:.8});for(let k=0;k<20;k++){face(z.to);await tick(2)}const text=P.promptText;
    if(/cable/i.test(text||'')){I.tap('interact');await wait(.6);const was=P.mode;await wait(2);await frame('stairs-cable');await wait(25,()=>P.mode==='walk');await wait(.8);note('rode the cable',{prompt:text,was,roof:roofTop()})}else fault('no prompt at the cable',{prompt:text,d:r1(flat(z.from,P.pos))})}
   const e=m.extraction.pos;note('the way out',{marked:obj('out')?.pos?.toArray().map(r1),exit:e.toArray().map(r1)});await off_(e);await advance(stand(e.x,e.z,e.y,2),{r:2,done:()=>S.roaming});await wait(3,()=>S.roaming)});
  await wait(1.5);note('free roam',{roaming:S.roaming,state:g.state,target:g.city.target()?.label,prompt:P.promptText,next:g.city.chapters?.nextId,objectives:S.objectives.map(o=>o.id+' '+o.state),screen:document.getElementById('ui').innerText.replace(/\s+/g,' ').slice(0,360)});
  if(S.roaming){await defend();await wait(4);await frame('stairs-free')}return !!S.roaming
 }
 let staged=[];
 async function run(kind,id,ms,gods=[]){staged=gods;
  // after a page load the weapons wait for two drawn frames before they answer a key; without a picture he would go unarmed
  g.render=draw;for(let k=0;k<4;k++){draw.call(g,1/60);g.step(H*.5,H)}g.render=()=>{};
  limit=ms;wall=performance.now();L.t0=g.time;release();let ok=false,why='';
  const start={hp:Math.round(P.health),medkits:P.medkits,ammo:ammo(),pos:at()};
  try{await tick(4);ok=await ({outpost,fort,bus,winter,stairs,baths,roof}[kind])(id);if(ok&&g.city&&kind!=='bus'){const kept=await quiet();note('saved',{kept});if(!kept)fault('no quiet moment to save in',{alert:ai.alert,wanted:g.city.occupation.wanted,alerted:g.city.life?.alerted})}}
  catch(e){why=e.message;if(why==='time'&&g.city&&P.alive){release();console.log('@ out of time, saved here:',g.city.save(),JSON.stringify(at()),S.phase)}if(!(e instanceof Stop))fault('bot error '+e.stack.slice(0,300))}
  release();try{if(why!=='dead'&&!L.leave)await frame(id+'-end');else if(why==='dead'){for(let k=0;k<4/H;k++)g.step(H*.5,H);await frame(id+'-dead')}}catch(e){console.log('@ no picture',e.message)}
  return {kind,id,ok,why,start,end:{hp:Math.round(P.health),medkits:P.medkits,ammo:ammo(),pos:at()},seconds:time(),shots:L.shots,hurt:Math.round(L.hurt),kills:L.kills,healed:L.healed,faults:L.faults,events:L.events,said:L.said,errors:g.errors,
   war:g.city?.war.progress('liberty')}
 }
 // to the bus and through its door, with the game's own prompt
 async function bus(){
  const t=g.city.chapters.locations[0];note('to the bus',{hint:g.city.target()?.label,next:g.city.chapters.nextId,force:g.city.war.force('winter')});
  await holster(true);await travel(V(t.x,W.groundAt(t.x,t.z),t.z),{civil:true,r:2.2});await frame('bus');await quiet();
  await use(V(t.x,W.groundAt(t.x,t.z)+1,t.z),/Second Winter/i,{name:'bus',hold:1.6});note('held E',{prompt:P.promptText});
  L.leave=true;return true
 }
 return window.__bot={run,place,L,at,note,tick,wait,walk,use,frame,clear,quiet,travel,ammo,off:()=>{off.forEach(f=>f());g.ui.toast=toast;g.render=draw}}
}

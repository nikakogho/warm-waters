// Headless simulated players, run inside the page by bots.mjs. The sim replaces the player and the bullets' last metre;
// perception, tactics, tokens and accuracy are the real ai code. Mirrors the player team's health / noise / visibility rules.
const cl=(v,a,b)=>v<a?a:v>b?b:v,mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,med=a=>a.length?[...a].sort((x,y)=>x-y)[a.length>>1]:null,r1=x=>x==null?null:+x.toFixed(1);
export function setup(g){const T=g.THREE,p=g.player,S={hp:100,alive:true,since:9,med:2,healT:0,mode:'',t:0,stride:0,path:null,pi:0,speed:0,taken:0,hits:0,gun:30,gunT:0,aimT:0,strafe:1,strafeT:0,lock:0,deaths:0,brain:null,expo:0},V=()=>new T.Vector3(),eye=V(),chest=V(),a=V(),b=V();
 let seed=1;Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};S.seed=n=>{seed=n*7919};
 g.render=()=>{};const los=(x,y)=>g.physics.lineOfSight(x,y),E=()=>g.ai.enemies,ey=()=>p.eye();S.los=los;
 p.eye=()=>eye.set(p.pos.x,p.pos.y+(p.crouched?1.02:1.62),p.pos.z).clone();
 p.damage=(n,info={})=>{if(!S.alive)return;S.hp-=n;S.taken+=n;S.hits++;S.since=0;p.health=S.hp;g.bus.emit('player:damaged',{amount:n,health:S.hp,...info});if(S.hp<=0){S.alive=p.alive=false;g.bus.emit('player:died',{});g.setState('dead')}};
 const ray=new T.Ray(),c0=V(),c1=V(),q0=V(),q1=V();
 if(!g.weapons.isReal)g.weapons.enemyFire=(o,d,{damage=8}={})=>{g.bus.emit('shot',{by:'enemy',pos:o,loudness:60});ray.set(o,d);c0.copy(p.pos).y+=.4;c1.copy(p.pos).y+=p.crouched?.95:1.5;if(ray.distanceSqToSegment(c0,c1,q0,q1)<.16){const w=g.physics.raycast(o,d,200);if(!w||w.distance>o.distanceTo(q1)-.3)p.damage(damage,{from:o})}};
 if(!g.weapons.isReal)g.weapons.explode=(pos,r,dmg,i={})=>{g.bus.emit('explosion',{pos,radius:r,by:i.by});g.ai.explosion(pos,r,dmg);a.copy(p.pos).y+=1;const d=a.distanceTo(pos);if(d<r&&los(b.copy(pos).setY(pos.y+.3),a))p.damage(dmg*(1-d/r*.85),{from:pos})};
 S.go=(to,sp,cr=false)=>{S.path=g.nav.path(p.pos,to);S.pi=1;S.speed=sp;p.crouched=cr;S.goal=to.clone();return !!S.path};S.stop=()=>{S.path=null};
 S.shootAt=(e,dt,skill=1)=>{const d=e.pos.distanceTo(p.pos);S.gunT-=dt;if(S.reload>0||S.gunT>0)return;S.gunT=.1;S.burst=(S.burst||0)+1;if(S.burst>5){S.burst=0;S.gunT=.45}S.gun--;if(S.gun<=0){S.reload=2.4;S.gun=30}g.bus.emit('shot',{by:'player',pos:ey(),loudness:70});
  const chance=cl(.5*skill/(1+(d/32)**2)*(p.vel.length()>1?.65:1),0,.8);if(Math.random()<chance)g.ai.damage(e,{amount:34,part:Math.random()<.12?'head':Math.random()<.2?'legs':'body',dir:a.subVectors(e.pos,p.pos).normalize().clone(),weapon:'ak',by:'player'})};
 let foli=false,ft=0;
 p.update=dt=>{if(g.state!=='playing'||!S.alive||!(dt>0))return;S.t+=dt;S.since+=dt;if(S.reload>0)S.reload-=dt;
  const next=Math.min(100,Math.ceil((S.hp+1e-6)/25)*25);if(S.since>5&&S.hp<next)S.hp=Math.min(next,S.hp+7*g.difficulty.playerRegen*dt);
  if(S.healT>0){S.healT-=dt;if(S.healT<=0)S.hp=Math.min(100,S.hp+65)}p.health=S.hp;p.height=p.crouched?1.2:1.75;
  const bx=p.pos.x,bz=p.pos.z;if(S.lock>0)S.lock-=dt;else{S.brain?.(dt);if(S.path&&S.healT<=0){let left=S.speed*dt;while(left>0&&S.path){const w=S.path[S.pi];if(!w){S.path=null;break}a.subVectors(w,p.pos);a.y=0;const d=a.length();if(d<=left+.05){p.pos.copy(w);left-=d;if(++S.pi>=S.path.length)S.path=null}else{p.pos.addScaledVector(a,left/d);p.pos.y+=(w.y-p.pos.y)*left/d;left=0}}}}
  p.vel.set((p.pos.x-bx)/dt,0,(p.pos.z-bz)/dt);const sp=Math.min(8,p.vel.length());if(sp>7.9)p.vel.set(0,0,0);
  if(sp>.4){S.stride+=sp*dt;const st=p.crouched?1.35:sp>6?2.55:1.75;if(S.stride>st){S.stride=0;g.ai.noise(p.pos.clone(),p.crouched?(sp>1.6?2.2:1.2):sp>6?14:sp>3.4?6:3.2,'step')}}p.noise=sp>.4?(p.crouched?.07:.3):0;
  if((ft-=dt)<0){ft=.12;foli=(g.world.markers.hideZones||[]).some(z=>p.pos.x>z.min.x&&p.pos.x<z.max.x&&p.pos.z>z.min.z&&p.pos.z<z.max.z&&p.pos.y>z.min.y-1&&p.pos.y<z.max.y+.3)}
  let v=(p.crouched?.5:1)*(.85+cl(sp/7.3,0,1)*.35);if(foli)v*=p.crouched?(sp<.3?.12:.25):.65;p.visibility+=(cl(v,.03,1)-p.visibility)*Math.min(1,dt*6);p.hidden=foli&&p.crouched&&sp<2.4;
  if(E().some(e=>e.alive&&e.sees>0))S.expo+=dt};
 S.start=(diff,at,spawns,sd)=>{S.seed(sd);if(spawns)g.world.markers.enemySpawns=spawns;Object.assign(S,{hp:100,alive:true,since:9,med:2,healT:0,t:0,path:null,taken:0,hits:0,gun:30,gunT:0,reload:0,pinned:0,tries:0,aimAt:null,pistT:.45,lock:0,expo:0,mode:'',brain:null});g.state='playing';g.startMission(diff,{skipIntro:true});p.pos.copy(at);p.vel.set(0,0,0);p.alive=true;p.crouched=false;p.health=100;p.visibility=1;p.hidden=false};
 return S}
// open ground: a player spot with n enemy spots at distance R, all in sight of each other and of the player
export function field(g,R,n=3){const A=g.ai.debug,N=g.nav.nodes,V=g.THREE.Vector3,up=(p,h)=>new V(p.x,p.y+h,p.z);for(let k=0;k<6000;k++){const m=N[Math.random()*N.length|0];if(m.blocked||A.paths.comp[m.id]!==A.paths.main)continue;const p=new V(m.x,m.y,m.z),base=Math.random()*6.28,E=[];
   for(const o of n===1?[0]:[-.22,0,.22].slice(0,n)){const q=new V(p.x+Math.cos(base+o)*R,p.y,p.z+Math.sin(base+o)*R),s=A.paths.snap(q,new V(),2);if(!s||s.distanceTo(q)>2.5||Math.abs(s.y-p.y)>2.5||!g.physics.lineOfSight(up(p,1),up(s,1.6))||!g.physics.lineOfSight(up(p,1.6),up(s,1)))break;E.push(s)}
   if(E.length===n){let ok=true;for(const s of[-3,3]){const q=new V(p.x-Math.sin(base)*s,p.y,p.z+Math.cos(base)*s);if(!A.paths.ok(q.x,q.y,q.z)||!g.physics.lineOfSight(up(q,1.2),up(E[0],1.6)))ok=false}if(ok)return{p,E,base}}}return null}
const yawTo=(a,b)=>Math.atan2(-(b.x-a.x),-(b.z-a.z));
export function detect(g,S,diff,R,{crouch=false,walk=false,off=0,n=12,type='rifleman'}={}){const out=[],sus=[];for(let k=0;k<n;k++){S.seed(k+1);const f=field(g,R,1);if(!f)continue;const y=yawTo(f.E[0],f.p)+off;S.start(diff,f.p,[{id:'e',pos:f.E[0],yaw:y,type,patrol:[]}],k+1);const e=g.ai.enemies[0];g.player.crouched=crouch;let s=null;let dir=1;
   S.brain=dt=>{if(e.state==='post'){e.faceYaw=y;e.lookT=99;e.wait=99;e.chatCd=99}if(walk){const sp=crouch?2.2:4.3;const q=g.player.pos;q.x-=Math.sin(f.base)*sp*dt*dir;q.z+=Math.cos(f.base)*sp*dt*dir;if(Math.abs((q.x-f.p.x)*-Math.sin(f.base)+(q.z-f.p.z)*Math.cos(f.base))>2.5)dir*=-1;}if(s===null&&e.state!=='post')s=S.t};
   g.step(1.05);const t0=S.t;s=null;let t=null;for(let i=0;i<100;i++){g.step(.2);if(e.state==='combat'){t=S.t-t0;break}}out.push(t??99);sus.push(s?s-t0:99)}
 return{suspicious:r1(med(sus)),combat:med(out)===99?'>20':r1(med(out)),seen:out.filter(x=>x<99).length+'/'+out.length}}
// stand in the open in front of three riflemen who have just spotted you
export function ttk(g,S,diff,R,{strafe=0,crouch=false,n=16,types=['rifleman','rifleman','rifleman']}={}){const out=[],ex=[],first=[];for(let k=0;k<n;k++){S.seed(k+100);const f=field(g,R,types.length);if(!f)continue;S.start(diff,f.p,f.E.map((s,i)=>({id:'e'+i,pos:s,yaw:yawTo(s,f.p),type:types[i],patrol:[]})),k+100);g.player.crouched=crouch;let dir=1,fh=null;
   S.brain=dt=>{if(fh===null&&S.hits)fh=S.t;if(strafe){const q=g.player.pos;q.x-=Math.sin(f.base)*strafe*dt*dir;q.z+=Math.cos(f.base)*strafe*dt*dir;if(Math.abs((q.x-f.p.x)*-Math.sin(f.base)+(q.z-f.p.z)*Math.cos(f.base))>2.5)dir*=-1}};
   g.step(1.05);for(const e of g.ai.enemies)e.awareness=1;const t0=S.t;S.expo=0;for(let i=0;i<300&&S.alive;i++)g.step(.2);out.push(S.alive?60:S.t-t0);ex.push(S.expo);first.push((fh??60)-t0)}
 return{death:r1(med(out)),exposure:r1(med(ex)),firstHit:r1(med(first)),range:[r1(Math.min(...out)),r1(Math.max(...out))]}}
// ---- whole mission bots
function hideFrom(g,S,L){const A=g.ai.debug,p=g.player,V=g.THREE.Vector3;let best=null,bs=1e9;for(let i=0;i<14;i++){const q=A.paths.near(p.pos,16,new V()),e=q.clone();e.y+=1.2;if(L.some(x=>S.los(x.eye,e)))continue;const s=q.distanceTo(p.pos)-Math.min(...L.map(x=>x.pos.distanceTo(q)),25)*.25;if(s<bs){bs=s;best=q}}return best}
export function brawl(g,S){const p=g.player,A=g.ai.debug;let think=0,cur=null,react=0;return dt=>{const live=g.ai.enemies.filter(e=>e.alive);if(!live.length){S.stop();return}
  const e0=p.eye(),vis=live.filter(e=>e.eye.distanceTo(e0)<65&&S.los(e0,e.eye)),seers=vis.filter(e=>e.sees>0);think-=dt;
  if(S.mode==='cover'){if(!S.path&&S.healT<=0){p.crouched=true;if(S.hp<40&&S.med>0){S.med--;S.healT=1.7}else if(vis.length){if(think<0&&(S.tries=(S.tries||0)+1)<3){think=.8;const q=hideFrom(g,S,vis);if(q){p.crouched=false;S.go(q,7)}}else{S.mode='';S.tries=0;S.pinned=S.t+4}}
     else if(S.hp<62&&S.med>0){S.med--;S.healT=1.7}else if((S.reload||0)<=0&&(S.hp>=62||S.med<=0&&S.since>8)){S.mode='';p.crouched=false}}
    if(S.path||!vis.length||S.healT>0)return}
  if((S.hp<48||(seers.length>=3&&S.hp<75)||((S.reload||0)>1.5&&seers.length>1))&&S.mode!=='cover'&&seers.length&&!(S.pinned>S.t)){const q=hideFrom(g,S,seers);if(q){S.mode='cover';S.go(q,7);return}}
  if(vis.length){const t=vis.sort((a,b)=>a.pos.distanceTo(p.pos)-b.pos.distanceTo(p.pos))[0];if(t!==cur){cur=t;react=.4}react-=dt;if(S.path&&S.mode!=='str')S.stop();
    if(!S.path&&think<0){think=1.2;S.mode='str';const q=A.paths.near(p.pos,3.5,new g.THREE.Vector3());S.go(q,3)}if(react<=0)S.shootAt(t,dt,g.botSkill||1);return}
  if(!S.path||think<0){think=2.5;S.mode='';const t=live.sort((a,b)=>a.pos.distanceTo(p.pos)-b.pos.distanceTo(p.pos))[0];if(!S.go(t.pos,4.3)){const q=A.paths.near(t.pos,4,new g.THREE.Vector3());S.go(q,4.3)}}}}
// A patient player: knows where tagged soldiers look, moves only when the next few metres are unwatched, waits for patrols to turn away.
export function sneak(g,S){const p=g.player,A=g.ai.debug,V=g.THREE.Vector3,fight=brawl(g,S),h=new V();let think=0,wait=0,bolt=0,hid=false,tgt=null,nerve=0,held=0;const bad=new Map();
 const wd=a=>{while(a>Math.PI)a-=6.2832;while(a<-Math.PI)a+=6.2832;return Math.abs(a)};
 const danger=(q,cr,live)=>{let D=0;for(const e of live){const d=e.eye.distanceTo(q);if(d>(cr?42:70))continue;const a=wd(yawTo(e.pos,q)-e.yaw);if(a>1.35)continue;h.copy(q);h.y+=cr?.9:1.4;if(!S.los(e.eye,h))continue;const x=1-d/(cr?42:70);D+=(.1+1.8*x**2.2)*(cr?.6:1)*(a<.6?1:.35)}return D};
 const quiet=(to,live)=>{const a=A.paths.node(p.pos),b=A.paths.node(to);if(!a||!b)return null;const G=new Map([[a.id,0]]),F=new Map(),done=new Set(),dc=new Map(),H=[[0,a]],cost=n=>{const k=(n.x>>1)*4096+(n.z>>1);let c=dc.get(k);if(c===undefined){c=0;q0.set(n.x,n.y+.9,n.z);for(const e of live){const d=e.eye.distanceTo(q0);if(d>40)continue;const ang=wd(yawTo(e.pos,q0)-e.yaw);if(!S.los(e.eye,q0))continue;const x=1-d/42;c+=(.1+1.6*x**2)*(ang<1?1:ang<1.7?.6:.22)}dc.set(k,c)}return c};
  let k=0;while(H.length&&k++<9000){let i=0;const n=H[0][1],l=H.pop();if(H.length){for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(l[0]<=H[c][0])break;H[i]=H[c];i=c}H[i]=l}if(done.has(n.id))continue;done.add(n.id);
   if(n===b){const L=[];for(let q=n;q;q=F.get(q.id))L.push(new V(q.x,q.y,q.z));return L.reverse()}
   for(const[m,c]of n.nb){const t=G.get(n.id)+c*(1+22*cost(m));if(t<(G.get(m.id)??1e9)){G.set(m.id,t);F.set(m.id,n);let j=H.push(0)-1;const f=t+Math.hypot(m.x-b.x,m.z-b.z);while(j){const pp=(j-1)>>1;if(H[pp][0]<=f)break;H[j]=H[pp];j=pp}H[j]=[f,m]}}}return null},q0=new V();
 return dt=>{const live=g.ai.enemies.filter(e=>e.alive);if(!live.length){S.stop();return}bolt-=dt;think-=dt;if(A.level==='combat'){tgt=null;return fight(dt)}S.mode='';
  const t=g.ai.takedownTarget(p.pos,tgt?yawTo(p.pos,tgt.pos):0);if(t){g.ai.takedown(t);S.lock=.95;S.stop();think=0;tgt=null;nerve=0;return}
  const e0=p.eye(),watch=live.filter(e=>e.awareness>.25&&e.rate>0);
  // silent bolt at a lone, still, unaware target
  if(bolt<=0&&!S.aimAt?.alive){const c=live.find(e=>e.type!=='heavy'&&(e.speed<.3||e.eye.distanceTo(e0)<14)&&e.eye.distanceTo(e0)<32&&S.los(e0,e.eye)&&!live.some(q=>q!==e&&q.pos.distanceTo(e.pos)<24&&S.los(q.eye,e.eye)));if(c){S.aimAt=c;S.aimT=c.awareness>.3?.6:.9;hid=false}}
  if(S.aimAt?.alive){S.stop();p.crouched=true;S.aimT-=dt;if(!S.los(e0,S.aimAt.eye))S.aimAt=null;else if(S.aimT<=0){const e=S.aimAt;S.aimAt=null;bolt=3;g.bus.emit('shot',{by:'player',pos:e0,loudness:6,suppressed:true});if(Math.random()<.8)g.ai.damage(e,{amount:120,part:Math.random()<.7?'head':'body',dir:new V(0,0,1),weapon:'crossbow',by:'player'});else g.ai.noise(e.pos.clone().add(new V(1.5,0,1)),6,'bolt')}return}
  // caught at close range: suppressed pistol before he can shout
  const pt=watch.find(e=>e.type!=='heavy'&&e.eye.distanceTo(e0)<18&&S.los(e0,e.eye));if(pt){S.stop();S.pistT=(S.pistT??.45)-dt;if(S.pistT<=0){S.pistT=.33;g.bus.emit('shot',{by:'player',pos:e0,loudness:8,suppressed:true});if(Math.random()<.65)g.ai.damage(pt,{amount:36,part:Math.random()<.4?'head':'body',dir:new V(0,0,1),weapon:'pistol',by:'player'})}return}S.pistT=.45;
  if(watch.length&&!hid){const q=hideFrom(g,S,watch);if(q){hid=true;wait=5+Math.random()*5;const c=watch[0].awareness<.75&&watch[0].pos.distanceTo(p.pos)>14;S.go(q,c?2.4:6.5,c);if(tgt)bad.set(tgt,S.t+20);return}}
  if(hid){if(S.path)return;p.crouched=true;wait-=dt;if(wait>0||(A.level!=="calm"&&wait>-45))return;hid=false;think=0}
  if(think>0&&S.path&&held<=0)return;
  if(held>0){held-=dt;if(held>0)return}
  think=.35;const al=(g.world.markers.alarms||[]).filter(a=>!g.ai.alarmDisabled(a.id)&&!g.ai.alarmRaised).sort((a,b)=>a.pos.distanceTo(p.pos)-b.pos.distanceTo(p.pos))[0];
  if(al&&al.pos.distanceTo(p.pos)<2.5){S.lock=2;g.ai.disableAlarm(al.id);nerve=0;return}
  let best=null,bs=1e9;for(const e of live){const crowd=live.filter(q=>q!==e&&q.pos.distanceTo(e.pos)<16&&S.los(q.eye,e.eye)).length,s=e.pos.distanceTo(p.pos)+crowd*16-(e===tgt?8:0)+((bad.get(e)||0)>S.t?40:0);if(s<bs){bs=s;best=e}}tgt=best;
  const to=al&&al.pos.distanceTo(p.pos)<bs?al.pos:best.pos.clone().add(new V(Math.sin(best.yaw)*1.1,0,Math.cos(best.yaw)*1.1)),near=Math.min(...live.map(e=>e.pos.distanceTo(p.pos))),cr=near<48,sp=cr?(near<5?2.7:2.2):4.3;
  // route: A* where watched ground is expensive, refreshed every few seconds or when the target changes
  const key=to===al?.pos?al.id:best.id;if(!S.path||S.key!==key||S.t>S.planT){S.planT=S.t+3.5;S.key=key;const r=quiet(to,live)||(S.go(to,sp,cr)&&S.path);if(!r)return;S.path=r;S.pi=1}S.speed=sp;p.crouched=cr;
  // look before stepping: where will I be in a second and a half
  let left=sp*1.5;const q=p.pos.clone();for(let i=1;i<S.path.length&&left>0;i++){const d=q.distanceTo(S.path[i]);q.lerp(S.path[i],Math.min(1,left/(d||1)));left-=d}
  const here=danger(p.pos,true,live),there=danger(q,cr,live);if(there>.06+nerve&&there>here){S.speed=0;p.crouched=true;held=.5;nerve+=.004;if(nerve>.25&&tgt)bad.set(tgt,S.t+25)}else nerve=Math.max(0,nerve-.002)}}
export function mission(g,S,diff,kind,n,cap=600){const R=[];const sp=g.world.markers.enemySpawns,P=g.world.markers.playerSpawn.pos;let det=0;g.bus.on('alert',a=>{if(a.level==='combat')det++});let clear=false;g.bus.on('outpost:cleared',()=>{clear=true});
 for(let k=0;k<n;k++){det=0;clear=false;S.start(diff,P,sp,k+500);S.brain=(kind==='stealth'?sneak:brawl)(g,S);let first=null;while(S.alive&&!clear&&S.t<cap){g.step(.5);if(first===null&&det)first=S.t}const s=g.ai.debug.stats;
  R.push({res:clear?'clear':S.alive?'timeout':'dead',t:S.t,det,first,taken:S.taken,stealth:g.stats.stealthKills||0,kills:g.stats.kills,alarm:g.ai.alarmRaised,ms:s.ms,worst:s.worst,stuck:s.stuck,left:g.ai.enemies.filter(e=>e.alive).map(e=>e.type+':'+e.state+':'+e.pos.toArray().map(Math.round))})}
 const ok=R.filter(r=>r.res==='clear');return{n,cleared:ok.length,died:R.filter(r=>r.res==='dead').length,timeout:R.filter(r=>r.res==='timeout').length,time:r1(med(ok.map(r=>r.t))),deathAt:r1(med(R.filter(r=>r.res==='dead').map(r=>r.t))),detections:r1(mean(R.map(r=>r.det))),firstDetected:r1(med(R.filter(r=>r.first).map(r=>r.first))),undetected:R.filter(r=>!r.det).length,damageTaken:r1(mean(R.map(r=>r.taken))),kills:r1(mean(R.map(r=>r.kills))),stealthKills:r1(mean(R.map(r=>r.stealth))),alarms:R.filter(r=>r.alarm).length,aiMs:+mean(R.map(r=>r.ms)).toFixed(3),worstMs:r1(Math.max(...R.map(r=>r.worst))),stuck:r1(mean(R.map(r=>r.stuck))),left:R.filter(r=>r.res==='timeout').map(r=>r.left)}}

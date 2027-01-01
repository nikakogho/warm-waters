// One careful man with the crossbow, run inside the page by test-war-outposts.mjs (window.__t holds its helpers).
// He knows what a player could find out: where he can stand unseen or see one man alone. Movement, aim, shots, sight and hearing are the game's own.
// Only the start is staged: the hour, and a reachable place 26 to 52 m away that nobody at the post can see, or else the one fewest look towards.
export const quietBot=(id,level,keep,at=1.5)=>{
 const {g,P,I,H,V,O,post,step,go,arrive,begin,use,shot,shots,aim,ai}=__t;begin(at);P.godMode=level!=='rebel';
 const s=post(id).site,o={id,layout:s.layout,log:[]},flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),wrap=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
 const garrison=()=>O.garrison(id).map(m=>m.e).filter(e=>e?.alive&&!e.yielded);
 let men=arrive(id,s.P(0,34));o.men=men.map(e=>e.type+(e.asleep?' asleep':''));
 const sees=(x,z,h,e)=>g.physics.lineOfSight(V(x,H(x,z)+h,z),e.eye),nodes=[];
 for(let r=9;r<=74;r+=r<45?2.5:5)for(let k=0;k<48;k++){const a=k*Math.PI/24,x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;if(!Number.isFinite(H(x,z)))continue;const n=g.nav.nearest(V(x,H(x,z),z),1.2);if(n&&Math.abs(n.y-H(n.x,n.z))<.6&&!nodes.some(q=>flat(q,n)<1))nodes.push(V(n.x,n.y,n.z))}
 const q0=s.quiet[0],gate=V(q0.x,H(q0.x,q0.z),q0.z),length=L=>L?L.slice(1).reduce((d,k,i)=>d+flat(L[i],k),0):1e9;
 // the quiet side first, then whatever is nearest to it on foot
 // how much of a walk lies in front of open eyes: man-metres, nearer counts more
 const faces=(e,q)=>!e.asleep&&wrap(Math.atan2(e.pos.x-q.x,e.pos.z-q.z)-e.yaw)<1.15;
 const exposure=(L,all)=>{let c=0;for(let i=1;i<L.length;i++){const d=flat(L[i-1],L[i]),n=Math.max(1,Math.ceil(d/2.5));for(let k=1;k<=n;k++){const t=k/n,x=L[i-1].x+(L[i].x-L[i-1].x)*t,z=L[i-1].z+(L[i].z-L[i-1].z)*t;for(const e of all){const far=Math.hypot(x-e.pos.x,z-e.pos.z);if(far<45&&faces(e,{x,z})&&sees(x,z,1.05,e))c+=d/n*Math.min(3,20/far)}}}return c};
 const through=L=>{for(let i=1;i<L.length;i++)for(let t=0;t<=1;t+=.1)if(Math.hypot(L[i-1].x+(L[i].x-L[i-1].x)*t-s.x,L[i-1].z+(L[i].z-L[i-1].z)*t-s.z)<11)return true;return false};
 const seers=n=>men.filter(e=>sees(n.x,n.z,1.6,e));
 const start=nodes.filter(n=>flat(n,s)>26).map(n=>({n,c:seers(n).length*20+seers(n).filter(e=>faces(e,n)).length*60+flat(n,gate)})).sort((a,b)=>a.c-b.c).find(({n})=>length(g.nav.path(n,gate))<130)?.n;
 if(!start){o.fail='no unseen place to start from';o.errors=g.errors;return {o,shots}}
 P.teleport(start.clone().setY(start.y+.05));step(.4);o.start=+flat(start,s).toFixed(0);
 const t0=g.time;let worst='calm';const off=g.bus.on('ai:sighting',e=>{o.seen=(o.seen||0)+1;(o.by??=[]).push([e.enemyId?.slice(-1),+(g.time-t0).toFixed(0),+P.pos.distanceTo(s.pole).toFixed(0)])});
 g.weapons.select('crossbow');if(g.weapons.holstered)I.tap('holster');step(1);if(!P.crouched)I.tap('crouch');step(.3);
 const struck=[];const off2=g.bus.on('noise',e=>{if(e.kind==='impact')struck.push(e.pos)});
 const note=()=>{if(ai.alert!=='calm')worst=ai.alert},busy=()=>!P.alive||g.time-t0>900;
 const walk=(q,r=.6)=>{for(let n=0;n<5&&!busy();n++){if(flat(q,P.pos)<=r)return true;const L=(g.nav.path(P.pos,V(q.x,H(q.x,q.z),q.z))||[P.pos,q]).slice(1);let ok=true;
   for(const [m,k] of [...L,q].entries()){if(!go(k,m===L.length?r:.55,Math.ceil(90+flat(k,P.pos)*55))){I.tap('jump');I.set('forward',true);step(.5);I.set('forward',false);ok=false;break}note()}
   if(ok)return true}return false};
 const hit=e=>{const hp=e.health;for(let n=0;n<2&&e.alive&&P.alive&&(!n||ai.alert==='calm'&&still(e,.2));n++){struck.length=0;const was=e.pos.clone();I.set('aim',true);const point=()=>{const t=target(P.eye(),e);if(t)aim(t.p.x,t.p.y+Math.max(0,t.d-25)**2*.0009,t.p.z);return t};let t=null;for(let i=0;i<9;i++){t=point();step(.1)}t=point();if(!t){I.set('aim',false);step(.3);break}I.set('fire',true);step(.06);I.set('fire',false);step(.35);I.set('aim',false);step(e.alive?2.8:.6);if(e.alive){const q=struck[0],dir=e.eye.clone().sub(P.eye()),len=dir.length(),w=g.physics.shot(P.eye(),dir.normalize(),len);(o.misses??=[]).push({who:e.id.slice(-1),d:+len.toFixed(1),moved:+e.pos.distanceTo(was).toFixed(1),part:t.part,stop:q?[+q.distanceTo(P.eye()).toFixed(1),+(q.y-e.eye.y).toFixed(2)]:null,line:w?[+w.distance.toFixed(1),w.surface,w.part]:null,hp:e.health})}if(e.health<hp)n=Math.min(n,0)}step(1);note();return !e.alive};
 // who else would see him fall: awake, near and looking that way
 const witnesses=(e,all)=>all.filter(q=>q!==e&&!q.asleep&&q.pos.distanceTo(e.pos)<18&&(q.pos.distanceTo(e.pos)<3||wrap(Math.atan2(q.pos.x-e.pos.x,q.pos.z-e.pos.z)-q.yaw)<1.3)&&g.physics.lineOfSight(q.eye,e.eye)).length;
 // where a bolt from here would really strike this man: the head if it shows, else the middle of whatever shows
 const target=(from,e)=>{const got=[],dx=e.pos.x-from.x,dz=e.pos.z-from.z,l=Math.hypot(dx,dz)||1;
  for(let y=.15;y<=1.85;y+=.1)for(let w=-.9;w<=.9;w+=.1){const k=V(e.pos.x-dz/l*w,e.pos.y+y,e.pos.z+dx/l*w),dir=k.clone().sub(from),far=dir.length()+1;dir.normalize();const h=ai.raycast(from,dir,far);if(!h||h.enemy!==e)continue;const b=g.physics.raycast(from,dir,h.distance);if(b)continue;got.push({p:from.clone().addScaledVector(dir,h.distance),part:h.part,d:h.distance})}
  const head=got.filter(q=>q.part==='head'),set=head.length>2?head:got.filter(q=>q.part==='body').length>2?got.filter(q=>q.part==='body'):[];if(!set.length)return null;
  const mid=set.reduce((a,q)=>a.add(q.p),V(0,0,0)).multiplyScalar(1/set.length);return set.sort((a,b)=>a.p.distanceTo(mid)-b.p.distanceTo(mid))[0]};
 const line=(from,e)=>!!target(from,e);
 const still=(e,t=.4)=>{const a=e.pos.clone();step(t);return a.distanceTo(e.pos)<.04};
 // out of everybody's sight until it is quiet again, as long as a patient man would sit
 const hide=()=>{men=garrison();let calm=0,moves=0,near=()=>ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(P.pos)<75);
  const go2=()=>{const all=near();let opts=[];for(const n of nodes){const d=flat(n,P.pos);if(d>55||d<4&&moves||flat(n,s)<24||all.some(e=>sees(n.x,n.z,1.15,e)||flat(e.pos,n)<14))continue;opts.push({n,c:d-Math.min(30,flat(n,s)-24)*.8})}
   opts.sort((a,b)=>a.c-b.c);let best=null;for(const q of opts.slice(0,25)){const L=g.nav.path(P.pos,q.n);if(!L||length(L)>90||through(L)&&flat(P.pos,s)>12)continue;q.c+=exposure(L,all)*2;if(!best||q.c<best.c)best=q}
   moves++;if(best)walk(best.n,.6);return !!best};
  const ok=go2();for(let i=0;i<240&&!busy()&&calm<5;i++){step(.5);note();calm=ai.alert==='calm'?calm+.5:0;if(i%3===2&&moves<9&&near().some(e=>flat(e.pos,P.pos)<11||flat(e.pos,P.pos)<40&&faces(e,P.pos)&&g.physics.lineOfSight(P.eye(),e.eye)))go2()}
  o.log.push(['hid',ok,moves,ai.alert,+(g.time-t0).toFixed(0)])};
 const bad=new Map(),spoilt=(n,e)=>(bad.get(e)||[]).some(b=>flat(b,n)<3);
 for(let turn=0;turn<40&&!busy();turn++){
  men=garrison();if(!men.length)break;
  const opts=[];for(const n of nodes){const d=flat(n,s);if(d>38)continue;const v=men.filter(e=>sees(n.x,n.z,1.15,e));if(!v.length)continue;for(const e of v){if(spoilt(n,e))continue;const facing=v.filter(q=>faces(q,n)).length;opts.push({n,e,c:v.length*4+facing*6+witnesses(e,men)*7+flat(n,P.pos)*.12+Math.abs(d-26)*.35})}}
  opts.sort((a,b)=>a.c-b.c);let t=null;for(const q of opts.slice(0,40)){if(!line(V(q.n.x,H(q.n.x,q.n.z)+1.15,q.n.z),q.e))continue;const L=g.nav.path(P.pos,q.n);if(length(L)>=140||through(L)&&flat(q.n,s)>13)continue;const x=exposure(L,men);if(x>18)continue;q.c+=x*1.5;if(!t||q.c<t.c)t=q}
  if(!t){ // nobody left in a line from outside: in by the back
   let way=true;for(const q of s.quiet.slice(0,-1))way=walk(q,.6)&&way;const end=s.quiet.at(-1);I.set('forward',true);for(let n=0;n<8&&flat(end,P.pos)>.6;n++){aim(end.x,P.eye().y-.3,end.z);I.tap('jump');for(let i=0;i<36&&flat(end,P.pos)>.6;i++){aim(end.x,P.eye().y-.3,end.z);step(1/60)}}I.set('forward',false);
   o.log.push(['back way',way&&s.inside(P.pos.x,P.pos.z)]);
   for(const e of garrison()){if(busy())break;if(g.physics.lineOfSight(P.eye(),e.eye)&&(!e.asleep||P.pos.distanceTo(e.pos)>7)){o.log.push(['bolt inside',e.id.slice(-1),hit(e)]);continue}
    walk(e.pos,1.15);aim(e.pos.x,e.pos.y+.9,e.pos.z);step(.15);const t=P.promptText;I.tap('melee');step(3.2);o.log.push(['takedown',e.id.slice(-1),!e.alive,t]);if(e.alive)hit(e)}
   if(garrison().length&&turn>34)break;turn+=4;continue}
  const there=walk(t.n,.5);step(.3);const {e}=t,mark=()=>{const l=bad.get(e)||[];l.push(t.n);bad.set(e,l)};
  if(!there){mark();o.log.push(['no way',+flat(t.n,P.pos).toFixed(1)]);continue}
  let ready=false;for(let i=0;i<50&&!busy();i++){note();if(ai.alert==='combat')break;if(still(e)&&line(P.eye(),e)&&!witnesses(e,garrison())){ready=true;break}}
  if(!ready){mark();if(ai.alert!=='calm')hide();continue}
  const down=hit(e);o.log.push(['bolt',e.id.slice(-1),down,+P.pos.distanceTo(e.pos).toFixed(0),+(g.time-t0).toFixed(0)]);if(!down)mark();if(ai.alert!=='calm')hide()}
 off?.();off2?.();o.bolts=g.weapons.current?.reserve;o.alive=P.alive;o.left=garrison().length;o.worst=worst;o.seconds=+(g.time-t0).toFixed(0);o.wanted=!!g.city.occupation.wanted;o.called=O.state(id).called;o.health=Math.round(P.health);
 if(P.alive&&!o.left){for(let i=0;i<240&&ai.alert!=='calm';i++)step(.5);if(s.before)o.before=s.before(walk);walk(s.front[0],.7);walk(s.front[1],.5);walk(s.P(s.plan.pole[0]-Math.sign(s.plan.pole[0]),s.plan.pole[1]-.6),.5);aim(s.pole.x,s.pole.y+1.2,s.pole.z);step(.4);o.prompt=P.promptText;o.pole=[+flat(P.pos,s.pole).toFixed(1),ai.alert,O.state(id),P._.interact.current?.id];use(2.8)}
 o.done=s.done?s.done():g.city.war.done(id);step(3);shot('silent-'+id);
 if(keep){walk(s.crate,1.2);aim(s.crate.x,s.crate.y+.4,s.crate.z);step(.3);o.chest=P.promptText;P.medkits=0;use(.3);o.got=P.medkits;o.saved=O.snapshot().posts;o.kept=g.city.save()}
 o.minutes=+((g.time-t0)/60).toFixed(1);o.errors=g.errors;return {o,shots}};

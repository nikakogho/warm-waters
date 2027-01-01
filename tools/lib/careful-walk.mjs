// Opt-in navigation probe, serialized into the page. It reads patrol routes,
// positions and awareness including hidden actors. A pass proves mechanical
// feasibility only, not the availability of those cues to a human player.
export const carefulWalk=(g,{wait,aim,check,local,at,note})=>{
 const p=g.player,i=g.input,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const RANGE={rifleman:70,officer:75,heavy:60,sniper:130};
 const guards=()=>g.ai.enemies.filter(e=>e.alive&&!e.asleep&&!e.yielded&&!e.held&&e.pos.distanceTo(p.pos)<80);
 const eyeAt=q=>q.clone().setY(q.y+(p.eye().y-p.pos.y)),low=q=>q.clone().setY(q.y+(p.eye().y-p.pos.y)*.68);
 // how fast this man would notice somebody at q now; the shape of ai/perception.js, a little wider and farther to be on the safe side
 function sight(e,q){
  const to=eyeAt(q),d=e.eye.distanceTo(to),vis=p.visibility??1,lit=p.lit??-1;
  const dark=lit>=0&&lit<.55?((p.crouched?9:14)+48*lit)*(e.type==='sniper'?1.6:1):1e9;
  const range=Math.min(RANGE[e.type]*(.28+.72*vis),dark)*1.08;
  if(d>=range)return 0;
  const off=Math.abs(wrap(Math.atan2(e.eye.x-to.x,e.eye.z-to.z)-e.yaw));
  if(off>1.38)return 0;
  const chest=g.physics.lineOfSight(e.eye,low(q)),head=g.physics.lineOfSight(e.eye,to);
  if(!chest&&!head)return 0;
  const x=1-d/range,focus=off<.6?1:.5;
  return (.05+1.35*x**2.2)*(.12+.88*vis)*focus
 }
 const worst=q=>{let best=[0,null];for(const e of guards()){const r=sight(e,q);if(r>best[0])best=[r,e]}return best};
 const blade=()=>guards().reduce((a,e)=>Math.max(a,e.awareness),0);
 const trail=[],flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function toward(q){aim(q,1.2);i.set('forward',true)}
 function back(){
  const hidden=()=>[...trail].reverse().filter(q=>worst(q)[0]<.01).sort((a,b)=>flat(a,p.pos)-flat(b,p.pos))[0];
  const to=hidden();if(!to)return false;
  let k=trail.indexOf(trail.reduce((a,b)=>flat(a,p.pos)<=flat(b,p.pos)?a:b));const end=trail.indexOf(to),s=Math.sign(end-k)||1;
  for(;;k+=s){const q=trail[k];toward(q);wait(4,()=>{toward(q);return flat(p.pos,q)<.3||!p.alive});if(k===end||!p.alive)break}
  i.set('forward',false);wait(.1);return true
 }
 // look: metres ahead that must be clear before he leaves a hidden place
 function go(x,z,r=.32,{patience=150,ahead=4,calm=false,strict=false}={}){
  const goal=at(x,z),t0=g.time;let stood=null,last=null;
  for(;;){
   check(p.alive&&p.mode==='walk','Stopped on the way to '+[x,z]);
   const d=flat(goal,p.pos);
   if(calm&&g.ai.alert!=='calm'){i.set('forward',false);return false}
   if(d<=r)break;
   const dir=goal.clone().sub(p.pos).setY(0).normalize(),here=worst(p.pos),next=[.8,1.6,2.4,3.2,ahead].map(k=>worst(p.pos.clone().addScaledVector(dir,Math.min(k,d)))).reduce((a,b)=>b[0]>a[0]?b:a);
   const b=blade();
   if(strict&&g.time-t0>=patience&&here[0]<.02&&next[0]>.04){i.set('forward',false);note('gave-up',{by:next[1]?.id,seconds:patience});return false}
   if(here[0]<.02&&(next[0]>.04||b>.12)&&g.time-t0<patience){
    i.set('forward',false);stood??={t:g.time,by:(next[1]||here[1])?.id};aim(goal,1.2);wait(.2);continue
   }
   if(b>.22&&here[0]>.02&&g.time-t0<patience){
    i.set('forward',false);note('back',{by:here[1]?.id,blade:+b.toFixed(2),from:local(p.pos)});
    if(back()){wait(1);continue}
   }
   if(stood){if(g.time-stood.t>1)note('waited',{by:stood.by,seconds:+(g.time-stood.t).toFixed(1),place:local(p.pos)});stood=null}
   if(!trail.length||flat(trail.at(-1),p.pos)>.4)trail.push(p.pos.clone());if(trail.length>90)trail.shift();
   if(last&&g.time-last.t>3){check(flat(last.q,p.pos)>.25,'Blocked going to '+[x,z]+' at '+local(p.pos));last=null}
   last??={t:g.time,q:p.pos.clone()};
   toward(goal);wait(d<.45?1/30:.1)
  }
  i.set('forward',false);wait(.16);return true
 }
 // Waits at a place for a moment he can see coming. Leaves it while somebody could see him there, and comes back.
 function stay(x,z,cue,seconds){
  const t0=g.time;
  while(g.time-t0<seconds){
   check(p.alive&&p.mode==='walk','Stopped while waiting at '+[x,z]);
   if(flat(at(x,z),p.pos)>.6){go(x,z,.32,{patience:seconds});continue}
   if(worst(p.pos)[0]>.15||blade()>.18){note('step-back',{by:worst(p.pos)[1]?.id,blade:+blade().toFixed(2)});if(back()){wait(1.5);continue}}
   if(cue())return true;
   wait(1/30)
  }
  return false
 }
 // The nearest place to a point where a man cannot see him from anywhere on his round, with few others able to
 function ambush(e,near,box){
  const eyes=[],R=e.route?.length?e.route:[e.pos],up=e.eye.y-e.pos.y,all=guards().filter(q=>q!==e);
  for(let k=0;k<R.length;k++){const a=R[k],b=R[(k+1)%R.length];for(let t=0;t<=1;t+=.1)eyes.push(a.clone().lerp(b,t).setY(e.pos.y+up))}
  const others=all.map(q=>{const R=q.route?.length>1?q.route:[q.pos],L=[];for(let k=0;k<R.length;k++)for(let t=0;t<1;t+=.2)L.push(R[k].clone().lerp(R[(k+1)%R.length],t).setY(q.pos.y+q.eye.y-q.pos.y));return {id:q.id,L}}),free=[];
  for(let x=box[0];x<=box[1];x+=.8)for(let z=box[2];z<=box[3];z+=.8){
   const n=g.nav.nearest(at(x,z),.6);if(!n||Math.abs(n.y-at(x,z).y)>.4)continue;
   const v=at(x,z).set(n.x,n.y,n.z),to=v.clone().setY(n.y+1.1),[X,Z]=local(v);
   if(free.some(f=>Math.hypot(f.x-X,f.z-Z)<.5)||g.physics.bvh.closestPointToPoint(to.clone().setY(n.y+.8),{}).distance<.45)continue;
   if(eyes.some(k=>g.physics.lineOfSight(k,to)))continue;
   if(!g.nav.path(p.pos,v))continue;
   const seen={};for(const q of others)for(const k of q.L){const d=k.distanceTo(to);if(d<30&&d<(seen[q.id]??99)&&g.physics.lineOfSight(k,to))seen[q.id]=+d.toFixed(1)}
   free.push({x:X,z:Z,seen,c:flat(v,near)+Object.values(seen).reduce((c,d)=>c+14*(1-d/30),0)})
  }
  return free.sort((a,b)=>a.c-b.c)
 }
 // whose round or post looks down on something lying here, and from how near
 function overlooked(q){
  const to=q.clone().setY(q.y+.35),out={};
  for(const e of guards()){
   const R=e.route?.length>1?e.route:[e.pos,e.pos];
   for(let k=0;k<R.length;k++)for(let t=0;t<1;t+=.1){const v=R[k].clone().lerp(R[(k+1)%R.length],t);v.y+=e.eye.y-e.pos.y;const d=v.distanceTo(to);if(d<24&&g.physics.lineOfSight(v,to))out[e.id]=Math.min(out[e.id]??99,+d.toFixed(1))}
  }
  return out
 }
 return {go,stay,ambush,overlooked,worst,blade,sight,guards}
};

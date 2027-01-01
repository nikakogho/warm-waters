// The scenes of the garrison's day. Each is a short script (a generator) for one to six soldiers: `yield 3` waits three seconds,
// `yield ()=>...` until something is true. A script stops while one of its men looks at something and goes on afterwards; a shot
// or a missing man ends it for good, and what is left is a couple of ordinary soldiers. army-routine.js decides what is on.
import {Vector3} from 'three';
import {yawTo,d2,wrap} from '../ai/types.js';
import {districtAt} from './occupation.js';
import {locationsFor} from './shop-sites.js';
import {crowdOf} from './pedestrians.js';
import {streetDoors,doorPlaces} from './street-door.js';
import {calm} from './routine-men.js';

const ROW=1.9,pick=l=>l[Math.random()*l.length|0],rnd=(a,b)=>a+Math.random()*(b-a);
export const LINES={
 smoke:['Two weeks, they said. That was in spring.','My feet are asleep. The rest of me is jealous.','You are holding it like a schoolboy.','He writes that the river froze. Here they sell cherries.'],
 eat:['Buckwheat. Again buckwheat.','The old woman upstairs sent bread. I didn’t ask her to.','Eat slowly. After this it’s the wall again until dark.'],
 board:['You throw like a customs officer.','Double four. I am never lending you money again.','The old man in the yard showed me. He won eleven times.'],
 phone:['Yes, Mama. Yes, I’m eating.','No, it’s quiet here. It’s warm. They have roses.','Tell him the bicycle is his. No. Tell him I said so.'],
 sleep:['Let him sleep. He had the night.','If the lieutenant comes, cough.'],
 watch:['That one has been past twice. Write it down.','They look through you. Like a window.','She has the same coat as my mother.','Look at him. New shoes. Ask him where from.'],
 relief:['Смена. (Relief.) Anything?','Nothing. A dog. Then the same dog.','Go and eat. There’s soup.'],
 truck:['It started this morning. It won’t tomorrow.','Don’t lean on that. It comes off.'],
 boxes:['Careful. That one says glass.','Six more. Then we say it was ten.','Who signs for this? Not me.'],
 squad:['Левой! (Left!) Левой!','Подтянись! (Close up!)','Не растягиваться! (Keep it tight!)'],
 stop:['Стой. Документы. (Stop. Papers.)','Вы. Документы. (You. Papers.)','Минуту. Документы, пожалуйста. (One minute. Papers, please.)'],
 read:['Where are you going?','You live on this street? Which number?','The photograph is old.','This stamp. Who gave you this stamp?'],
 go:['Проходите. (Move along.)','All right. Go.','Next time carry it on top.'],
 bag:['Open the bag.','What’s in there? Show me.'],
 keep:['These stay with me.','Smoking is bad for you.'],
 kind:['My grandfather was born two streets from here. Go home, it’s late for you.','Put this inside your coat. The next ones are not like me.','Sorry. They count how many we stop.'],
 wait:['Over there. By the wall. Wait.','Stand there until I say.'],
 clear:['They know nothing about you. Lucky. Go.','Свободен. (You can go.)'],
 paid:['Keep the rest, please.','Two loaves. And how do you say thank you?','Smells like home. How much?'],
 unpaid:['The brigade pays at the end of the month.','Write it down. Granit. Two Ts if you like.'],
 owner:['Which month?','God go with you. Quickly.','He counted it out. Every coin.','That was for the school.']
};

export function routineScenes(g,{places,men,kit,day}){
 const u=g.world.uptown,p=g.player,V=(x=0,y=0,z=0)=>new Vector3(x,y,z),H=g.world.groundAt;
 const dist=q=>Math.hypot(q.x-p.pos.x,q.z-p.pos.z),head=V();
 let quiet=0,clock=0;const said=new Map();
 // ---- words: only close by, never over somebody else's
 function say(who,list,secs=3.2,speaker='Soldier'){
  const at=who.pos||who;if(quiet>clock||dist(at)>15||g.story?.talking||g.ai.alert!=='calm')return;
  let l=pick(list);if(l===said.get(list))l=list[(list.indexOf(l)+1)%list.length];said.set(list,l);quiet=clock+secs+1.2;
  g.ui?.subtitle?.(speaker,l,secs);g.audio?.playAt?.('vox_mumble',{x:at.x,y:(at.y||0)+1.6,z:at.z},{volume:.8})
 }
 const talk=(s,list,every=16)=>{if((s.talk=(s.talk??rnd(1,5))-s.dt)>0)return;s.talk=rnd(every*.7,every*1.6);const e=pick(s.men.filter(calm));if(e)say(e,list)};
 // ---- a scene
 function begin(kind,site,r,n){if(places.reserved(site,r))return null;const l=day.take('routine',{x:site.x,z:site.z,r,men:n});return l&&{kind,site,lease:l,men:[],props:[],held:[],wait:0,t:0,dt:0,x:site.x,z:site.z,life:260,over:false,broken:false}}
 function man(s,type,at,yaw,act){
  const y=at.y??places.floor(at.x,at.z,H(at.x,at.z),.6);if(y===null)return null;
  const e=men.place(type,at.x,y,at.z,yaw,act);if(e){e.litter=s.props;s.men.push(e)}return e
 }
 const spot=(w,a,b)=>{const c=w.at(a,b),y=places.floor(c.x,c.z,w.y,.5);return V(c.x,y??w.y,c.z)};
 const put=(s,kind,q,yaw,up=0)=>{const m=kit.put(kind,q.x,q.y+up,q.z,yaw);s.props.push(m);return m};
 const facing=(w,turn=0)=>w.yaw+turn;

 // ---- where: out of his sight, rather in front of him than behind
 function ahead(q){const v=scenes.trend.length()>.7?head.copy(scenes.trend).normalize():g.camera.getWorldDirection(head).setY(0).normalize();return ((q.x-p.pos.x)*v.x+(q.z-p.pos.z)*v.z)/(dist(q)||1)}
 const hidden=(q,r=1.5,h=1.7)=>day.unseen({x:q.x,y:q.y??H(q.x,q.z),z:q.z},r,scenes.far(),h);
 // the street he is in: what happens round the corner he never sees
 const mine=()=>{let b=null,bd=26;for(const m of places.list){if(m.d>60)break;const d=dist(m);if(d<bd){bd=d;b=m}}return b?.st};
 // under way he only meets what lies before him, in his own street or round the next corner
 const onWay=(q,own=mine())=>{if(!(scenes.trend.length()>.7))return true;if(ahead(q)<.1)return false;return !own||dist(q)<85||q.st===own||!q.st&&places.list.some(m=>m.st===own&&d2(m,q)<9)};
 // marks of the street round him, best first
 function around(fit,lo,hi,tries=60){
  const l=[],own=mine();
  for(const m of places.list){if(m.d>hi+40)break;const d=dist(m);if(d<lo||d>hi||places.reserved(m)||!fit(m)||!day.occupied(m)||scenes.lost(m))continue;if(!onWay(m,own))continue;const f=ahead(m);l.push([(f>.5?1.2:f)+(m.st===own?.9:0)-d/hi*.5+Math.random()*.6,m])}
  return l.sort((a,b)=>b[0]-a[0]).slice(0,tries).map(q=>q[1])
 }
 const clearOf=q=>!scenes.files().some(f=>f.st===q.st&&f.side===q.side&&q.s>Math.min(f.from,f.to)-4&&q.s<Math.max(f.from,f.to)+4);
 function wall(deep=0){for(const m of around(m=>m.wall&&m.wall.deep>=deep&&clearOf(m),34,232))if(hidden(m.wall,3))return m.wall;return null}

 // ---- standing about
 const loaf=(n,build,o={})=>({men:n,start(){const w=wall(o.deep);if(!w)return null;const s=begin('',w,4,n);if(s)build(s,w);return s}});
 const seat=(s,w,a,b,turn=0)=>{const q=spot(w,a,b);put(s,'crate',q,w.yaw+turn);return q};
 const kinds={
  smoke:loaf(2,(s,w)=>{
   const a=spot(w,-.5,.34),b=spot(w,.5,1.2);
   man(s,'rifleman',a,w.yaw,{clip:'rtSmokeLean',hold:{R:'smoke'}});man(s,'rifleman',b,w.yaw+2.6,{look:a,clip:'rtTalk'});
   s.gen=function*(){for(;;){yield rnd(9,15);men.tell(s.men[1],{look:a,clip:'rtSmoke',hold:{R:'smoke'}});yield rnd(10,18);men.tell(s.men[1],{look:a,clip:'rtTalk'})}};s.each=()=>talk(s,LINES.smoke)
  }),
  eat:loaf(2,(s,w)=>{
   for(const e of [-1,1]){const q=seat(s,w,e*.62,.62,-e*.3);man(s,'rifleman',q,w.yaw-e*.3,{clip:'rtEat',sit:.43,hold:{L:'tin',R:'spoon'}})}
   s.each=()=>talk(s,LINES.eat,20)
  }),
  board:loaf(3,(s,w)=>{
   const c=spot(w,0,1.02),t=w.yaw+Math.PI/2;put(s,'table',c,w.yaw);put(s,'board',c,w.yaw+Math.PI/2,.528);
   for(const e of [-1,1]){const q=seat(s,w,e*.86,1.02,Math.PI/2);man(s,'rifleman',q,0,{look:c,clip:'rtPlay',sit:.43})}
   man(s,'rifleman',spot(w,.12,.36),w.yaw,{look:c,clip:'rtFold'});s.each=()=>talk(s,LINES.board,14)
  },{deep:3.2}),
  phone:loaf(1,(s,w)=>{
   const a=spot(w,-1.2,1.05),b=spot(w,1.2,.95);man(s,'rifleman',a,w.yaw,{clip:'rtPhone',hold:{R:'phone'}});
   s.gen=function*(){const e=s.men[0];for(let i=0;;i++){yield rnd(5,10);men.tell(e,{to:i%2?a:b,yaw:w.yaw+rnd(-1.4,1.4),speed:.75,clip:'rtPhone',walk:'rtPhone',hold:{R:'phone'},carry:{R:'phone'}});yield()=>men.at(e)}};s.each=()=>talk(s,LINES.phone,13)
  }),
  sleep:loaf(2,(s,w)=>{
   const q=seat(s,w,-.5,.38);const e=man(s,'rifleman',q,w.yaw,{clip:'rtSleep',sit:.43});if(e)e.asleep=true;
   man(s,'rifleman',spot(w,.75,.95),w.yaw,{glance:.9});
   // ai.wake takes his duty away; he stays with his comrade
   s.each=()=>{if(e&&!e.asleep&&!e.duty&&e.alive){e.duty=men.duty;men.tell(e,{clip:'rtStand'})}talk(s,LINES.sleep,24)}
  }),
  watch:loaf(2,(s,w)=>{
   const b=Math.max(1.3,w.deep-1.15);man(s,'rifleman',spot(w,-.55,b),w.yaw,{clip:'rtFold',glance:.7});man(s,'rifleman',spot(w,.55,b),w.yaw,{glance:1});
   s.gen=function*(){const [a,c]=s.men;for(;;){yield rnd(8,14);men.tell(c,{look:a.pos,clip:'rtTalk'});yield rnd(3,5);men.tell(c,{yaw:w.yaw,glance:1});yield 3;c.actor?.play?.('point')}};s.each=()=>talk(s,LINES.watch,15)
  },{deep:3.4}),
  // the man at the wall waits for the one who takes over
  relief:{men:2,start(){
   const w=wall(3);if(!w)return null;let from=null;const m=w.mark;
   for(const step of ['next','prev'])for(let q=m,i=0;q&&i<11&&!from;q=q[step],i++)if(i>4&&q.wall&&hidden(q.wall))from=q.wall;
   const s=from&&begin('',w,6,2);if(!s)return null;
   const post=spot(w,0,.75),out=spot(from,0,1.2),a=man(s,'rifleman',post,w.yaw,{glance:1}),b=man(s,'rifleman',out,w.yaw,{glance:1});if(!a||!b)return s;
   const beside=spot(w,out.clone().sub(post).dot(V(w.tx,0,w.tz))>0?1.15:-1.15,.95);
   s.gen=function*(){
    while(dist(w)>85)yield 1;yield 3;men.tell(b,{to:beside,look:post,speed:1.45});yield()=>men.at(b);
    men.tell(a,{look:beside,glance:0});yield .6;b.actor?.play?.('salute');yield .5;a.actor?.play?.('salute');say(b,LINES.relief.slice(0,1),3);yield 3;say(a,LINES.relief.slice(1),3);men.tell(a,{look:beside,clip:'rtTalk'});yield 4;
    const away=out.clone().sub(post).setY(0).normalize();men.tell(a,{to:out.clone().addScaledVector(away,.1),yaw:w.yaw,walk:'rtSling',speed:1.35,clip:'rtStand'});yield 1.6;men.tell(b,{to:post,yaw:w.yaw,glance:1})
   };return s}},

  // ---- at a truck of theirs that stands at the kerb
  truck:{men:2,start(){
   const t=lorry(()=>true);if(!t)return null;const s=begin('',t,6,2);if(!s)return null;
   const a=t.at(.35,-4.28),b=t.at(.2,-5.45);man(s,'rifleman',a,t.back,{clip:'rtSmokeLean',hold:{R:'smoke'}});man(s,'rifleman',b,t.back+Math.PI,{look:a,clip:'rtTalk'});s.each=()=>talk(s,LINES.truck.concat(LINES.smoke));return s}},
  boxes:{men:2,start(){
   let w=null;const t=lorry(q=>w=places.list.filter(m=>m.wall&&m.side===q.side&&clearOf(m)&&d2(m.wall,q.at(0,-4.4))<15).sort((a,b)=>d2(a.wall,q.at(0,-4.4))-d2(b.wall,q.at(0,-4.4)))[0]?.wall);
   if(!t||!w)return null;const s=begin('',t,10,2);if(!s)return null;
   const tail=t.at(.45,-4.45),wait=t.at(-.75,-4.3),c=man(s,'rifleman',tail,t.back+Math.PI,{look:t,clip:'rtStand'});man(s,'rifleman',wait,t.back,{clip:'rtSmokeLean',hold:{R:'smoke'}});
   const done=n=>{const [i,r]=n<3?[n-1,0]:n<5?[n-3.5,1]:[0,2],q=spot(w,i*.47,.25);return {q,up:.136+r*.275}};
   s.gen=function*(){
    for(let n=0;n<2;n++){const {q,up}=done(n);put(s,'box',q,w.yaw+(n-.5)*.1,up)}
    for(let n=2;n<6;n++){
     while(dist(t)>130)yield 1;men.tell(c,{look:t,clip:'rtTake'});yield 1.6;men.tell(c,{look:t,clip:'rtCarry',hold:{M:'box'}});yield .7;
     const {q,up}=done(n),to=spot(w,(n<3?n-1:n<5?n-3.5:0)*.47,.98);yield()=>!inWay(c,to);
     men.tell(c,{to,look:q,walk:'rtCarry',carry:{M:'box'},clip:'rtCarry',hold:{M:'box'},speed:1.1});yield()=>men.at(c);yield .3;
     men.tell(c,{look:q,clip:'rtSearch',hold:{M:'box'}});yield .55;kit.hold(c.actor,null);c.act.hold=null;put(s,'box',q,w.yaw+(n%3-1)*.09,up);yield .7;yield()=>!inWay(c,tail);
     men.tell(c,{to:tail,look:t,walk:'rtSling',clip:'rtStand',speed:1.35});yield()=>men.at(c)
    }
    men.tell(c,{look:s.men[1].pos,clip:'rtTalk'})
   };s.each=()=>talk(s,LINES.boxes);return s}},

  // ---- on the march
  squad:{men:6,start:()=>column('squad',6,1.45)},
  check:{men:2,start:()=>column('check',2,1.15)},
  shop:{men:2,start:shop}
 };
 // ---- trucks: local metres to the pavement side and forward
 function lorry(fit){
  const l=(u.army?.vehicles||[]).filter(q=>q.kind==='truck'&&dist(q)>34&&dist(q)<232&&day.occupied(q)&&!scenes.lost(q)&&onWay(q)).map(q=>[ahead(q)+Math.random()*.6,q]).sort((a,b)=>b[0]-a[0]);
  for(const [,q] of l.slice(0,4)){
   const f=[Math.sin(q.yaw),Math.cos(q.yaw)];let r=[f[1],-f[0]];if(u.distance&&u.distance(q.x+r[0]*3,q.z+r[1]*3)<u.distance(q.x-r[0]*3,q.z-r[1]*3))r=[-r[0],-r[1]];
   const t={x:q.x,z:q.z,y:q.y,side:q.side,back:Math.atan2(f[0],f[1]),at(a,b){const x=q.x+r[0]*a+f[0]*b,z=q.z+r[1]*a+f[1]*b;return V(x,places.floor(x,z,H(x,z),.4)??H(x,z),z)}};
   if(!hidden(t.at(0,-4.6),3)||g.vehicles?.cars?.some(c=>d2(c.body.pos,t.at(0,-5))<4)||[[.35,-4.28],[-.75,-4.4],[.2,-5.45]].some(([a,b])=>{const c=t.at(a,b);return places.floor(c.x,c.z,H(c.x,c.z),.3)===null})||!fit(t))continue;
   return t
  }
  return null
 }
 // somebody walks where he is about to cross the paving
 function inWay(e,to){let hit=false;crowdOf(g)?.near(e.pos,9,w=>{const q=w.actors[0].root.position,dx=to.x-e.pos.x,dz=to.z-e.pos.z,l=Math.hypot(dx,dz)||1,k=Math.max(0,Math.min(l,((q.x-e.pos.x)*dx+(q.z-e.pos.z)*dz)/l));if(Math.hypot(q.x-e.pos.x-dx/l*k,q.z-e.pos.z-dz/l*k)<1.8)hit=true});return hit}

 // ---- files along the paving
 function column(kind,n,speed){
  const seen=new Set(),paths=[];if(n<3)crowdOf(g)?.routes(p.pos,210,(...a)=>paths.push(a));
  for(const m of around(m=>m.run,40,225,70)){
   let r=places.stretch(m);if(!r||seen.has(r.st.id+r.side+r.from))continue;
   // two who look at papers keep to where people walk
   if(n<3){const w=trodden(m,r,paths);if(!w)continue;r={...r,...w}}
   if(r.to-r.from<(n>2?66:22))continue;
   const rows=n/2,dir=towards(r,m.s),room=dir>0?m.s-r.from:r.to-m.s;if(room<rows*ROW)continue;
   const q=k=>places.point(r.st,r.side,m.s-dir*k*ROW,r.st.files[0]);if(![0,rows-1].every(k=>hidden(q(k),1.5)))continue;if(meets(r,null)){seen.add(r.st.id+r.side+r.from);continue}
   const c=q(0),s=begin(kind,{x:c.x,z:c.z},kind==='squad'?9:6,n);if(!s)continue;
   const f=s.file={...r,dir,s:m.s,moving:true,speed,rows};s.life=kind==='squad'?130:300;   // six men hold the whole share, not for long
   for(let i=0;i<n;i++){
    const row=i>>1,lane=r.st.files[i%2],a=places.point(r.st,r.side,m.s-dir*row*ROW,lane),b=places.point(r.st,r.side,m.s-dir*row*ROW+dir,lane);
    const e=man(s,kind==='squad'&&!i?'officer':'rifleman',a,Math.atan2(a.x-b.x,a.z-b.z));if(e)enlist(f,e,row,lane)
   }
   s.gen=kind==='squad'?()=>drill(s):()=>beat(s);s.frame=dt=>walk(s,dt);return s
  }
  return null
 }
 // the part of a stretch, round this mark, along which somebody has his way
 function trodden(m,r,paths){
  let from=1e9,to=-1e9;
  for(const [ax,az,bx,bz] of paths){
   const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,on=(x,z)=>{const k=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));return (ax+dx*k-x)**2+(az+dz*k-z)**2<9};
   if(!on(m.x,m.z))continue;
   for(const e of ['prev','next'])for(let q=m;q&&q.s>=r.from&&q.s<=r.to&&on(q.x,q.z);q=q[e]){from=Math.min(from,q.s);to=Math.max(to,q.s)}
  }
  return to>from?{from:Math.max(r.from,from-3),to:Math.min(r.to,to+3)}:null
 }
 // they come towards him where he can see them pass
 function towards(r,s){let best=1e9,at=s;for(let k=r.from;k<=r.to;k+=6){const c=places.point(r.st,r.side,k,r.st.files[0]),d=dist(c);if(d<best){best=d;at=k}}return at>s+3?1:at<s-3?-1:r.to-s>s-r.from?1:-1}
 const meets=(r,own)=>{for(const l of day.leases)if(l!==own&&(l.men||l.people)&&scenes.list.every(s=>s.lease!==l||s.file))for(let k=r.from;k<=r.to;k+=8){const c=places.point(r.st,r.side,k,r.st.files[0]);if(Math.hypot(c.x-l.x,c.z-l.z)<l.r+3)return true}return false};
 function enlist(f,e,row,lane){
  const tag=e.slotIn={get st(){return f.st},get side(){return f.side},get dir(){return f.dir},get moving(){return f.moving},get speed(){return f.speed},lane,row,slot:()=>f.s-f.dir*tag.row*ROW,face:null};
  e.ms=e.ms??tag.slot();e.act={file:tag,clip:''}
 }
 function walk(s,dt){
  const f=s.file,on=s.men.filter(e=>e.alive);if(!on.length)return;
  if(s.done&&(end(f)||barred(s)))f.moving=false;
  const inFile=on.filter(e=>e.act?.file),lag=Math.max(0,...inFile.map(e=>(e.act.file.slot()-e.ms)*f.dir));
  if(f.moving&&!s.disturbed&&lag<1.5)f.s+=f.dir*f.speed*dt*(lag>.8?.6:1);
  const lead=on[0];s.lease.move(lead.pos);s.x=lead.pos.x;s.z=lead.pos.z;
  // in step: every rig keeps the phase of the first
  const r0=lead.actor.rig;if(r0&&f.moving)for(const e of inFile){const r=e.actor.rig;if(r===r0||!(r.gait>.4))continue;let d=r0.phase-r.phase;d-=Math.round(d);r.phase=(r.phase+d*Math.min(1,dt*2.5)+1)%1}
  if((s.look=(s.look||0)-dt)<=0){s.look=.45;const a=places.point(f.st,f.side,f.s,f.lane??f.st.files[0]),b=places.point(f.st,f.side,f.s+f.dir,f.st.files[0]);if(f.moving)crowdOf(g)?.makeWay(lead.pos,{x:b.x-a.x,z:b.z-a.z},s.kind==='squad'?8:4)}
 }
 const end=f=>f.dir>0?f.s>f.to-3:f.s<f.from+3;
 // a car on the pavement, or another scene of the garrison
 function barred(s){
  const f=s.file,c=places.point(f.st,f.side,f.s+f.dir*4,f.st.files[0]);
  if(g.vehicles?.cars?.some(k=>Math.hypot(k.body.pos.x-c.x,k.body.pos.z-c.z)<3.4))return true;
  for(const l of day.leases)if(l!==s.lease&&(l.men||l.people)&&!scenes.list.some(q=>q.lease===l&&!q.file)&&Math.hypot(l.x-c.x,l.z-c.z)<l.r+7)return true;
  return !day.occupied(c)
 }
 function turn(s){
  const f=s.file;f.s-=f.dir*(f.rows-1)*ROW;f.dir=-f.dir;for(const e of s.men)if(e.slotIn)e.slotIn.row=f.rows-1-e.slotIn.row
 }
 function* drill(s){
  const f=s.file,o=s.men[0];
  for(;;){
   let t=rnd(5,9);
   while(!end(f)&&!barred(s)){yield .4;if((t-=.4)<0){t=rnd(11,19);say(o,LINES.squad,2.2)}}
   f.moving=false;if(s.men.every(e=>hidden(e.pos,.5))){s.over=true;return}
   yield 1.5;o.actor?.play?.('talk');yield rnd(6,11);turn(s);f.moving=true;yield 2
  }
 }

 // ---- papers, please
 function* beat(s){
  const f=s.file;let cool=1;
  for(;;){
   f.moving=true;
   while(!end(f)&&!barred(s)){
    yield .3;cool-=.3;
    if(cool<=0&&dist(s)<72){const w=stranger(s);if(w){s.stops=(s.stops||0)+1;yield* papers(s,w);s.life=Math.min(s.life,s.t+100);cool=day.wait(rnd(17,32));f.moving=true}}
   }
   // they leave when they have stopped somebody, or waited long enough for him
   f.moving=false;if((s.stops||s.t>110)&&s.men.every(e=>hidden(e.pos,.5))){s.over=true;return}
   yield rnd(5,9);turn(s)
  }
 }
 function stranger(s){
  const c=crowdOf(g),lead=s.men[0],f=s.file;let best=null,bd=1e9;if(!c||!calm(lead))return null;
  c.near(lead.pos,12,w=>{
   if(w.held||w.cross||w.fear||w.shaken||w.watch&&!w.wait||w.checked>clock)return;const q=w.actors[0].root.position,d=q.distanceTo(lead.pos);
   if(d<2||d>=bd||Math.hypot(q.x-p.pos.x,q.z-p.pos.z)<1.6||places.near(q.x,q.z))return;bd=d;best=w});
  return best
 }
 function* papers(s,w){
  const f=s.file,h=crowdOf(g).hold(w);if(!h)return;
  s.held.push(h);w.checked=clock+240;f.moving=false;
  const [a,b]=s.men,m=w.actors[0].root.position.clone(),mid=w.pair?m.clone().add(w.actors[1].root.position).multiplyScalar(.5):m;
  // outwards from the road, and along the pavement towards the two
  const c0=places.point(f.st,f.side,a.ms,f.st.files[0]),c1=places.point(f.st,f.side,a.ms,f.st.files[1]),n=V(c1.x-c0.x,0,c1.z-c0.z).normalize(),t=V(-n.z,0,n.x);if(t.dot(V(a.pos.x-mid.x,0,a.pos.z-mid.z))<0)t.negate();
  const at=(x,y)=>{const x0=mid.x+t.x*x+n.x*y,z0=mid.z+t.z*x+n.z*y;return V(x0,places.floor(x0,z0,H(x0,z0),.4)??H(x0,z0),z0)};
  const front=at(1.12,w.pair?0:.12),side=at(2.7,1.35),yaw=yawTo(mid,front),way=Math.random(),what=way<.42?'go':way<.62?'bag':way<.8?'kind':'wait';
  h.set({yaw:yawTo(mid,a.pos)});a.actor?.play?.('point');say(a,LINES.stop,2.6);yield .9;
  men.tell(a,{to:front,look:mid,speed:1.5});men.tell(b,{to:side,yaw:yawTo(V(),n.clone().negate()),glance:1.1,speed:1.4});
  yield()=>men.at(a)||h.broken;if(h.broken||a.act.missed){release(s,h);return resume(s)}
  h.set({yaw});yield .5;h.set({clip:'rtGive'});men.tell(a,{look:mid,clip:'rtTake'});yield 1.3;
  h.set({clip:'idle'});men.tell(a,{look:mid,clip:'rtRead',hold:{M:'papers'}});yield 2.4;say(a,LINES.read,3);yield rnd(2.5,5);
  if(what==='bag'){
   say(a,LINES.bag,2.4);a.actor?.play?.('point');men.tell(a,{look:mid,hold:{L:'slip'},clip:''});yield 1.4;h.set({clip:'rtOpen'});yield .7;men.tell(a,{look:mid,clip:'rtSearch',hold:{L:'slip'}});yield rnd(2.6,4);
   if(Math.random()<.55){men.tell(a,{look:mid,clip:'rtPocket',hold:{R:'pack'}});say(a,LINES.keep,2.6);s.kept=(s.kept||0)+1;yield 1.7}
   h.set({clip:'idle'})
  }else if(what==='wait'){
   const out=n.x*w.dz-n.z*w.dx>0?1:-1;say(a,LINES.wait,2.8);a.actor?.play?.('point');yield .8;h.set({aside:out*(w.pair?1.5:2.1)});yield()=>!h.moving||h.broken;h.set({yaw:yawTo(V(),n.clone().negate()),clip:'rtFold'});
   men.tell(a,{look:mid,clip:'rtRadio',hold:{R:'slip'}});yield rnd(6,10);men.tell(a,{look:mid,clip:'rtStand',hold:{R:'slip'}});yield rnd(3,7);say(a,LINES.clear,2.8);h.set({clip:'idle',aside:0});yield()=>!h.moving||h.broken;h.set({yaw})
  }else if(what==='kind'){
   men.tell(a,{look:mid,clip:'rtTalk',hold:{L:'slip'}});say(a,LINES.kind,4);yield 3.6
  }
  men.tell(a,{look:mid,clip:'rtTake',hold:{R:'slip'}});h.set({clip:'rtGive'});yield 1.1;h.set({clip:'idle'});men.tell(a,{look:mid,clip:''});
  if(what==='kind')a.actor?.play?.('salute');else{a.actor?.play?.('point');if(what!=='wait')say(a,LINES.go,2.2)}
  yield .7;release(s,h);yield 2.2;return resume(s)
 }
 // back into the file from wherever they stand
 function resume(s){const f=s.file;for(const e of s.men){let d=1e9;for(let k=f.from;k<=f.to;k+=1){const c=places.point(f.st,f.side,k,e.slotIn.lane),q=Math.hypot(c.x-e.pos.x,c.z-e.pos.z);if(q<d){d=q;e.ms=k}}e.act={file:e.slotIn,clip:''}}f.s=f.dir>0?Math.max(...s.men.map(e=>e.ms)):Math.min(...s.men.map(e=>e.ms))}
 function release(s,h,why){
  const i=s.held.indexOf(h);if(i>=0)s.held.splice(i,1);
  if(!h.w)return;
  if(why==='run')return h.run(s.men[0]?.pos||p.pos);
  // Keep only the IDs, never references into the retiring patrol.
  const w=h.w;
  h.end(why?s.men[0].pos:null);
  if(s.kind==='check')w.inspectors={ids:s.men.map(e=>e.id),until:g.time+w.cool}
 }

 // ---- into a shop, and out again with something
 function shop(){
  const rooms=locationsFor(u).filter(q=>q.id==='bread'||q.id==='med'||q.id==='car').map(q=>({x:q.x,z:q.z,yaw:q.yaw,room:q,trade:q.id==='bread'?'bakery':q.id==='med'?'med':'car'}));
  const doors=doorPlaces(u).filter(q=>q.shop&&!q.scanned),l=[];
  const eat=scenes.hour()<11;
  for(const q of [...rooms,...doors]){const d=dist(q);if(d<26||d>190||!day.occupied(q)||scenes.lost(q)||places.near(q.x,q.z)&&!q.room||!onWay(q))continue;const trade=q.trade??tradeOf(q);l.push([ahead(q)+Math.random()*.7+(q.room?.9:0)+(eat&&trade==='bakery'?.6:0)-Math.abs(d-90)/160,{...q,trade}])}
  for(const [,q] of l.sort((a,b)=>b[0]-a[0]).slice(0,5)){
   const n=[Math.sin(q.yaw),Math.cos(q.yaw)],out=(m,e=0)=>{const x=q.x+n[0]*m+n[1]*e,z=q.z+n[1]*m-n[0]*e;return V(x,places.floor(x,z,H(x,z),.4)??H(x,z),z)};
   const edge=q.room?4.5:1.5,stand=out(edge),smoke=out(q.room?3.7:.85,q.room?1.9:1.75);
   if([stand,smoke].some(c=>places.floor(c.x,c.z,H(c.x,c.z),.4)===null))continue;
   // they come from round a corner, or from far down the same pavement
   // on this side: nobody goes for bread across the traffic
   const door=places.list.reduce((b,m)=>!b||d2(m,q)<d2(b,q)?m:b,null),from=places.list.filter(m=>m.wall&&m.st===door.st&&m.side===door.side&&d2(m,q)<100&&d2(m,q)>14).sort((a,b)=>d2(a,q)-d2(b,q)).find(m=>hidden(m.wall,2))?.wall;if(!from)continue;
   const s=begin('shop',{x:q.x,z:q.z},7,2);if(!s)continue;
   s.shop=q;s.out=()=>[out(.35),stand];const a=man(s,'rifleman',spot(from,-.55,.9),from.yaw,{clip:'rtTalk'}),b=man(s,'rifleman',spot(from,.55,.9),from.yaw,{clip:'rtSmoke',hold:{R:'smoke'}});if(!a||!b)return s;
   s.from=from;s.life=330;s.gen=()=>errand(s,{a,b,q,out,stand,smoke,edge});return s
  }
  return null
 }
 function tradeOf(q){let b=null,bd=36;for(const k of places.doors){const d=(k.x-q.x)**2+(k.z-q.z)**2;if(d<bd){bd=d;b=k}}return b?.trade??'cafe'}
 const GOODS={bakery:['bread','rtHug','L'],flowers:['flowers','rtFlowers','R'],wine:['bottle','rtSling','R'],cafe:['bag','rtSling','R'],books:['bag','rtSling','R'],tailor:['bag','rtSling','R'],med:['bag','rtSling','R'],car:['bag','rtSling','R']};
 function* errand(s,{a,b,q,out,stand,smoke,edge}){
  while(dist(q)>105)yield 1;yield rnd(0,2);
  men.tell(a,{to:stand,yaw:q.yaw,speed:1.4});men.tell(b,{to:smoke,yaw:q.yaw+Math.PI,speed:1.35,clip:'rtSmoke',walk:'rtSling',hold:{R:'smoke'}});
  yield()=>men.at(a);const [thing,how,hand]=GOODS[q.trade]||GOODS.cafe,paid=Math.random()<.6;let door=null,inside=false;
  if(q.room){
   const busy=()=>{const x=p.pos.x-q.x,z=p.pos.z-q.z,f=x*Math.sin(q.yaw)+z*Math.cos(q.yaw);return f>-.5&&f<3.4&&Math.hypot(x,z)<4.6};
   for(let i=0;i<8&&busy();i++)yield 3;
   if(!busy()){
    inside=true;men.tell(a,{to:out(1.05,.75),look:out(-.8),speed:1.15,clip:'rtTake'});yield()=>men.at(a);const clerk=[...(g.actors.list||[])].find(k=>k.root.visible&&d2(k.root.position,out(-.79))<.4);
    yield 1;clerk?.play?.('talk');for(let i=0;i<4&&!busy();i++)yield 1.6;
    // he does not keep the counter from anybody
    clerk?.play?.('rtGive');men.tell(a,{look:out(-.8),clip:'rtStand',hold:{[hand]:thing}});say(a,paid?LINES.paid:LINES.unpaid,3);yield 1.2;clerk?.play?.('idle');say(out(-.8),paid?LINES.owner.slice(1,3):LINES.owner.slice(0,1),3,'Shopkeeper');
    men.tell(a,{to:stand,look:smoke,walk:how,carry:{[hand]:thing},clip:how,hold:{[hand]:thing},speed:1.2});yield()=>men.at(a)
   }
  }else{
   door=s.door=streetDoors(g).take(q);
   if(door){
    const dark=out(-1.5),step=out(.35);dark.y=step.y;door.open(.9);yield .8;pass(a,[step,dark],1.15,true);yield()=>!a.script||a.inside;
    // the shop swallows him; while he is in there nobody can meet him in the doorway
    yield .4;door.close(.9);yield rnd(6,12);door.open(.8);yield .8;
    a.act={...a.act,at:true,to:stand.clone(),clip:how,walk:how,yaw:q.yaw+Math.PI,look:null,hold:{[hand]:thing},carry:{[hand]:thing}};kit.hold(a.actor,{[hand]:thing});a.actor?.play?.(how);
    pass(a,[step,stand],1.15);yield()=>!a.script;inside=true;
    if(dist(q)<60){yield* keeper(s,out,q,paid)}else yield 1;
    door.close(.9)
   }
  }
  if(inside){
   const near=smoke.clone().lerp(stand,.35);men.tell(a,{to:near,look:smoke,walk:how,carry:{[hand]:thing},clip:how,hold:{[hand]:thing}});yield()=>men.at(a);
   if(thing==='bread'){men.tell(b,{look:near,clip:'rtTake'});yield 1.4;men.tell(b,{look:near,clip:'rtBite',hold:{R:'piece'}});men.tell(a,{look:smoke,clip:'rtBite',hold:{L:'bread',R:'piece'}});say(b,['Still hot.','Give me the crust.'],2.4);yield rnd(9,14)}
   else{men.tell(b,{look:near,clip:'rtTalk'});yield rnd(4,7)}
  }
  // and home by the way they came
  const w=s.from,back=thing==='bread'?{walk:'rtHug',carry:{L:'bread'},clip:'rtHug',hold:{L:'bread'}}:{walk:how,carry:{[hand]:thing},clip:how,hold:{[hand]:thing}};
  men.tell(a,{to:spot(w,-.55,.9),yaw:w.yaw,speed:1.3,...inside?back:{}});men.tell(b,{to:spot(w,.55,.9),yaw:w.yaw,speed:1.3,walk:'rtSling',clip:'rtStand'});yield()=>men.at(a)&&men.at(b);s.over=true
 }
 // Through a painted door there is no floor to walk on: he is led over the doorstep. stay: he keeps standing in the dark behind it
 function pass(e,way,speed,stay=false){
  let i=0;e.ghost=true;e.inside=false;
  e.script=(q,dt)=>{
   const to=way[i];e.path=null;
   if(!to){
    e.actor.setMove(0);if(stay){e.inside=true;return true}
    e.script=null;e.ghost=false;e.gy=e.pos.y;e.home.copy(e.pos);return false
   }
   const dx=to.x-e.pos.x,dz=to.z-e.pos.z,l=Math.hypot(dx,dz),k=speed*dt;
   if(k>=l){e.pos.copy(to);i++}
   else{e.pos.x+=dx/l*k;e.pos.z+=dz/l*k;e.pos.y+=(to.y-e.pos.y)*k/l;e.yaw=wrap(e.yaw+Math.max(-6*dt,Math.min(6*dt,wrap(Math.atan2(-dx,-dz)-e.yaw))));e.actor.root.rotation.y=e.yaw}
   e.eye.set(e.pos.x,e.pos.y+1.64,e.pos.z);e.actor.setMove(speed);return true
  }
 }
 // the owner comes to the doorstep and looks after them
 let host=null;
 function* keeper(s,out,q,paid){
  host??=g.actors.spawn('civilian',{variant:4,id:'routine-keeper'});host.setWeaponVisible?.(false);host.root.visible=true;s.host=host;host.play?.('idle');
  const walk=function*(from,to){for(let k=0;k<1;){k=Math.min(1,k+s.dt*.75);const x=from.x+(to.x-from.x)*k,z=from.z+(to.z-from.z)*k;host.root.position.set(x,to.y*k+from.y*(1-k),z);host.root.rotation.y=Math.atan2(from.x-to.x,from.z-to.z);host.setMove?.(1);yield 0}host.setMove?.(0)};
  const a=out(-1.4),b=out(.42);a.y=b.y;host.rig?.resetStride?.();yield* walk(a,b);host.root.rotation.y=q.yaw+Math.PI;host.play?.(paid?'wave':'rtFold');say(b,paid?LINES.owner.slice(1,3):[LINES.owner[0],LINES.owner[3]],3,'Shopkeeper');say(s.men[0],paid?LINES.paid:LINES.unpaid,3);yield rnd(3.5,5);host.play?.('idle');yield* walk(b,a);host.root.visible=false;s.host=null
 }

 // ---- running, breaking off, clearing away
 function step(s,dt){
  s.t+=dt;s.dt=dt;if(s.broken)return;
  for(const e of s.men)men.tick(e);
  // a fight at the other end of the district is not theirs: only what these men know counts
  const out=s.men.find(e=>!e.alive||e.yielded||!g.ai.enemies.includes(e)||e.state==='combat'||e.state==='search'||e.state==='alarm');
  if(out){s.why=out.alive?out.state:'dead';return stop(s)}
  s.disturbed=s.men.some(e=>!calm(e)&&!e.script);
  if(s.disturbed){
   // he turned his head: whoever stood before him with his papers is not there any more
   if(s.held.length){for(const h of [...s.held])release(s,h,'slip');s.slipped=(s.slipped||0)+1;s.run=null}
   if(s.file)s.file.moving=false;s.wasOff=true;s.frame?.(dt);return
  }
  if(s.wasOff){s.wasOff=false;if(s.file){resume(s);s.file.moving=!s.done||!end(s.file);s.run=null}}
  s.frame?.(dt);s.each?.();
  if(!s.gen)return;
  s.run??=s.gen();
  if(typeof s.wait==='function'){if(!s.wait()&&(s.until-=dt)>0)return}else if((s.wait-=dt)>0)return;
  for(const h of [...s.held])if(h.broken)s.held.splice(s.held.indexOf(h),1);
  const r=s.run.next();if(r.done){s.gen=null;return}
  s.wait=r.value;s.until=75
 }
 // Somebody of them is gone already, or never came: the script needs all of them, so it ends here. Whoever is left stays at what he does
 function wind(s){
  if(s.done)return;s.done=true;s.gen=s.run=s.each=null;for(const h of [...s.held])release(s,h);
  if(s.host){s.host.root.visible=false;s.host=null}
 }
 // something happened: no more theatre
 function stop(s){
  if(s.broken)return;s.broken=true;s.over=true;s.gen=s.run=null;
  for(const h of [...s.held])release(s,h,'run');
  for(const e of s.men){const inside=e.script&&s.out;men.free(e);if(inside&&e.alive){s.door?.open(.25);pass(e,s.out(),3.3)}}   // whoever was in the shop comes running out
  if(s.host){s.host.root.visible=false;s.host=null}
 }
 // everything he could see of it is out of his sight, or never was there
 function clear(s,force=false){
  for(const h of [...s.held]){if(force){h.w=null}else release(s,h)}s.held.length=0;
  for(const m of s.props)kit.back(m);s.props.length=0;if(s.host){s.host.root.visible=false;s.host=null}
  if(s.door){s.door.end();s.door=null}for(const e of s.men){e.litter=null;kit.hold(e.actor,null)}s.lease.end()
 }
 const scenes={trend:V(),kinds,list:[],step,stop,wind,clear,hidden,tick(dt){clock+=dt},far:()=>g.player.binoculars||g.weapons?.aiming||(g.camera.zoom||1)>1.3?420:165,
  lost:()=>false,files:()=>scenes.list.filter(s=>s.file).map(s=>s.file),hour:()=>g.city.weather?.hour??12,busy:()=>quiet>clock,
  reset(){quiet=clock=0;said.clear();if(host){host.dispose?.();host=null}}};
 return scenes
}

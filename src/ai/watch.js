// Fixed jobs for soldiers: two men walking a timed round in opposite phase, a man at a camera monitor, sleepers, and what the men below do when the lights go out.
// Data, from the world's markers:
//  rounds: [{who:[id,id], path:[Vector3…], pause:8, speed:1.35, look:Vector3 (what they check at the first end)}]
//  watch:  {guard:id, seat:Vector3, yaw, hut:Vector3 (inside, for the man who comes to look), window:Vector3, alarm:id, cable:{pos}, rules:{…}}
//  power:  {switch:Vector3, sector:1}
// The cameras (world/cameras.js) only announce what they see; the man at the monitor turns that into consequences, so with him gone nothing happens.
import {Vector3} from 'three';
import {TYPES,rnd,wrap,yawTo,d2,d3} from './types.js';
import {go,halt} from './move.js';
import {remember} from './perception.js';
export const RULES={tell:4,again:30,noAnswer:90,cableNotice:10,repair:20,cameraNotice:8,cameraLook:15,missing:150,nobodyPasses:180,switchCheck:20};
const glance=(e,dt,base,spread)=>{e.lookT-=dt;if(e.lookT<=0){e.lookT=rnd(1.4,2.8);e.faceYaw=wrap(base+rnd(-spread,spread))}};
export function createWatch(ctx,cams){const{bus}=ctx,R=()=>({...RULES,...ctx.world.markers.watch?.rules}),byId=id=>ctx.ai.enemies.find(e=>e.id===id),later=[];let A,W,G,mon=null,walkers=[],S={},t=0;
 const calm=e=>e?.alive&&(e.state==='post'||e.state==='patrol'||e.state==='return'),at=(sec,fn)=>later.push({t:t+sec,fn});
 const log=(what,x={})=>{S.log.push({t:+t.toFixed(1),what,...x});bus.emit('watch',{...x,what})};
 // somebody is asked to look at a place: he behaves as after a noise there
 const send=(e,pos,why,look=0)=>{if(!calm(e))return false;e.stim.copy(pos);e.awareness=Math.max(e.awareness,.66);e.curious=true;e.calmT=0;e.lookFor=look;e.wary=true;log('sent',{who:e.id,why});return true};
 const nearest=(pos,L=walkers)=>L.filter(calm).sort((a,b)=>d3(a.pos,pos)-d3(b.pos,pos))[0];
 const watching=()=>calm(mon)&&S.job==='watch'&&mon.arrived&&d2(mon.pos,W.seat)<1.6&&cams.list.some(k=>k.live);
 // ---- the timed round. path[0] is the end that is checked; both ends have the same fixed pause, and the pair keeps to opposite ends
 const walk=(r,i)=>{const N=r.path.length-1,time=r.path.reduce((s,p,k)=>k?s+p.distanceTo(r.path[k-1]):0,0)/r.speed;return(A,e,dt)=>{const w=e.walk;
   if(e.path||e.waiting){e.faceYaw=null;if(w.i>0&&w.i<N&&d2(e.pos,e.route[w.i])<1.1){w.i+=w.dir;e.ri=w.i;go(A,e,e.route[w.i],r.speed)}return}
   if(w.going){w.going=false;if(w.i===0||w.i===N){w.hold=r.pause;w.dir=w.i?-1:1;w.end=w.i;w.at=t;e.baseYaw=w.i===0&&r.look?yawTo(e.pos,r.look):e.yaw;e.lookT=.2;const q=byId(r.who[1-i]);
      // wait for the other to arrive at the far end, so they never bunch up after an interruption
      if(calm(q)&&q.walk&&q.walk.dir!==w.dir*-1||q?.walk?.going&&calm(q)){let left=d2(q.pos,q.route[q.walk.i]);for(let k=q.walk.i;k>0&&k<N;k+=q.walk.dir)left+=q.route[k].distanceTo(q.route[k+q.walk.dir]);if(q.walk.going)w.hold+=Math.min(45,left/r.speed)}
      if(w.i===0)visit(e)}}
   if(w.hold>0){w.hold-=dt;glance(e,dt,e.baseYaw,w.i===0?.5:1.1);return}
   w.i+=w.dir;e.ri=w.i;w.going=true;go(A,e,e.route[w.i],r.speed)}};
 // the broken hasp is noticed on the second visit
 const visit=e=>{if(!S.hasp)return;if(++S.visits<2)return;if(S.found)return;S.found=true;log('hasp',{who:e.id});bus.emit('hatch:found',{enemy:e});A.bark(e,'suspicious',true);for(const q of walkers)if(calm(q)){q.wary=true;q.duty=stand(G[0].look,q===e?0:1)}for(const q of A.enemies)if(A.apart(q.pos,e.pos))q.wary=true};
 const stand=(p,k)=>{const s=A.paths.snap(new Vector3(p.x+2.4+k*1.3,p.y,p.z-1.5+k*3))||p.clone();return(A,e,dt)=>{if(e.path||e.waiting){e.faceYaw=null;return}if(d2(e.pos,s)>1){go(A,e,s,1.8);return}glance(e,dt,yawTo(e.pos,p),1)}};
 // ---- the man at the monitor
 const job=(A,e,dt)=>{if(e.path||e.waiting){e.faceYaw=null;return}
  if(S.job==='watch'){if(d2(e.pos,W.seat)>.7){go(A,e,W.seat,1.4);return}e.faceYaw=W.yaw;return}
  if(S.job==='out'){if(d2(e.pos,S.goal)>1.3){go(A,e,S.goal,TYPES[e.type].walk*1.25);if(++S.tries>4){S.job='watch';S.goal=null}return}if(!S.there){S.there=t;S.until=t+S.stay;e.baseYaw=yawTo(e.pos,S.goal);e.lookT=.3;if(S.fix)e.actor.play?.('valve');log(S.fix?'repairing':'looking',{who:e.id})}if(S.fix)e.faceYaw=yawTo(e.pos,W.cable.pos);else glance(e,dt,e.baseYaw,2.4);
   if(t>=S.until){if(S.fix){cams.cut(false);log('mended')}S.job='watch';S.there=0;e.actor.play?.('idle')}return}};
 const out=(pos,stay,fix)=>{const p=A.paths.snap(pos)||pos.clone();Object.assign(S,{job:'out',goal:p,stay,fix,there:0,tries:0});log(fix?'to the cable':'goes out')};
 const seen=({camera,what,pos,body})=>{if(!A||!W||!watching())return;const r=R();if(what==='player'&&t-S.seenAt<r.tell)return; // two cameras at once, or while he is still reaching for the radio, are one sighting
  if(body)body.onCamera=true;const again=what==='body'||t-S.seenAt<r.again;S.seenAt=t;log(again?'second look':'first look',{camera:camera.id,seen:what});
  at(r.tell,()=>{if(!calm(mon)||S.job!=='watch')return;if(again){const al=(ctx.world.markers.alarms||[]).find(a=>a.id===W.alarm);if(al&&!A.off.has(al.id)){for(const q of A.enemies)if(!A.apart(q.pos,pos))remember(A,q,pos,3);A.search.center.copy(pos);log('alarm');A.raise(al,mon)}}else{A.bark(mon,'radio',true);const q=nearest(pos);if(q)send(q,pos,'camera')}})};
 bus.on('camera:seen',seen);
 bus.on('camera:dead',({pos,camera})=>{if(!W)return;const was=watching();at(R().cameraNotice,()=>{if(!was||!calm(mon)||S.job!=='watch')return;A.bark(mon,'radio',true);const q=nearest(pos);if(q)send(q,pos,'camera dead',R().cameraLook)})});
 bus.on('camera:cut',()=>{if(!W)return;log('cable cut');at(R().cableNotice,()=>{if(calm(mon)&&S.job==='watch'&&cams.list.some(k=>k.cut))out(W.cable.pos,R().repair,true)})});
 bus.on('hatch:broken',()=>{S.hasp=true;S.visits=0});
 // ---- darkness below: torches come out after 2 to 4 s, men look round their rooms in pairs, one goes to the switch, once
 const below=e=>G.power&&ctx.world.sector?.(e.pos)===G.power.sector;
 bus.on('power:cut',({by})=>{if(!G?.power)return;let n=0;for(const e of A.enemies)if(e.alive&&!e.asleep&&below(e)){const k=n++;at(rnd(2,4),()=>{if(e.alive&&!e.asleep){ctx.torch?.give(e,true);A.bark(e,k%2?'suspicious':'search')}});at(rnd(5,8)+k,()=>{if(!calm(e)||e.type==='officer'||S.lit)return;const L=[e.home.clone()];for(let i=0;i<3;i++)L.push(A.paths.near(e.home,9,new Vector3()));e.route=L;e.ri=0;e.rounds=true;A.enter(e,'patrol')})}
  at(R().switchCheck,()=>{if(S.lit!==false||S.sent)return;const L=A.enemies.filter(e=>below(e)&&!e.asleep&&e.type!=='officer'),q=nearest(G.power.switch,L);if(!q)return;S.sent=true;const goal=A.paths.snap(G.power.switch)||G.power.switch;log('to the switch',{who:q.id});let there=0;q.duty=(A,e,dt)=>{if(S.lit!==false){e.duty=null;return false}if(e.path||e.waiting){e.faceYaw=null;return}if(d2(e.pos,goal)>1.2){go(A,e,goal,1.7);return}if(!there){there=t;e.actor.play?.('valve')}e.faceYaw=yawTo(e.pos,G.power.switch);if(t-there>4){e.duty=null;e.actor.play?.('idle');log('power back');bus.emit('power:switch',{on:true,by:'guard'})}}})});
 bus.on('power:on',()=>{for(const e of A?.enemies||[])if(e.alive&&e.torch&&!e.keepTorch)at(rnd(2,6),()=>ctx.torch?.give(e,false))});
 return{get state(){return S},get log(){return S.log},watching,send,
  // the soldiers have just been set up again: hand out the jobs
  reset(){t=0;later.length=0;const M=ctx.world.markers;A=ctx.ai.debug;G=M.rounds||[];G.power=M.power;W=M.watch;S={job:'watch',log:[],seenAt:-99,hasp:false,visits:0,found:false,passed:0,lit:true,sent:false,there:0};mon=W?byId(W.guard):null;walkers=[];
   for(const r of G)r.who.forEach((id,i)=>{const e=byId(id);if(!e)return;walkers.push(e);const far=i?r.path.length-1:0;e.route=r.path.map(p=>A.paths.snap(p)||p.clone());e.walk={i:far,dir:i?-1:1,hold:r.pause,going:false,end:far,at:0};e.ri=far;e.gait=1;e.chatCd=1e9;e.pos.copy(e.route[far]);e.gy=e.pos.y;e.home.copy(e.pos);e.baseYaw=e.postYaw;A.enter(e,'patrol');e.duty=walk(r,i)});
   if(mon){mon.duty=job;mon.chatCd=1e9;mon.job='monitor'}
   for(const s of M.enemySpawns){const e=byId(s.id);if(!e)continue;if(s.asleep){e.asleep=true;e.chatCd=1e9;e.duty=()=>{};e.actor.play?.('sit')}if(s.torch){e.keepTorch=true;ctx.torch?.give(e,true)}}},
  update(dt){if(!A||!(dt>0))return;t+=dt;for(let i=later.length-1;i>=0;i--)if(t>=later[i].t){const j=later.splice(i,1)[0];j.fn()}S.lit=ctx.world.powered?.()??true;
   if(!W)return;const r=R(),dead=mon&&!mon.alive;if(dead&&!S.deadAt){S.deadAt=t;log('monitor gone')}
   for(const e of walkers)if(calm(e)&&d2(e.pos,W.window)<5){if(t-S.passed>20)log('passes',{who:e.id});S.passed=t;if(dead&&!S.hutSent&&t-S.deadAt>r.noAnswer){S.hutSent=true;send(e,W.hut,'no answer')}}
   // one of the pair stops turning up
   const gone=walkers.filter(e=>!e.alive),left=walkers.filter(calm);if(gone.length&&!S.goneAt)S.goneAt=t;if(gone.length===1&&left.length&&!S.missed&&t-S.goneAt>r.missing){S.missed=true;const e=left[0],p=e.route[1+(Math.random()*(e.route.length-2)|0)];send(e,p,'partner missing',8)}
   if(calm(mon)&&S.job==='watch'&&walkers.length&&t-S.passed>r.nobodyPasses&&!S.wentOut){S.wentOut=true;out(G[0].path[Math.max(1,G[0].path.length-3)],12,false)}}}}

// The garrison's working day in the real city: every kind of scene plays once before the player and is photographed, then five minutes
// of walking through the occupied avenue count what one meets, and a freed district has none of it.
// node --no-warnings tools/gpu.mjs tools/test-army-routine.mjs [kinds, by comma | walk] [story|rebel|partisan]      Pictures: shots/routine/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const all=['smoke','eat','board','phone','sleep','watch','relief','truck','boxes','squad','check','shop'],arg=process.argv[2],diff=process.argv[3]||'rebel',kinds=!arg?all:arg==='walk'?[]:arg.split(',');
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff='+diff,tag:'routine',args:['--ww-hidden','--mute-audio']});
const tools=()=>{const g=__game,V=(...a)=>new g.THREE.Vector3(...a),P=g.player,u=g.world.uptown,R=g.city.armyRoutine,H=g.world.groundAt;
 const real=g.render,step=(t,d=1/30)=>{g.render=()=>{};g.step(t,d);g.render=real},at=(x,z,y)=>P.teleport(V(x,(y??H(x,z))+.05,z));
 const place=(road,s,off=10.9)=>{const [x,z]=u.along(road,s,off),[a,b]=u.along(road,s+6,off);at(x,z);P.yaw=Math.atan2(-(a-x),-(b-z));P.pitch=0};
 const face=(q,h=1.05)=>{const e=P.eye(),x=q.x-e.x,y=q.y+h-e.y,z=q.z-e.z;P.yaw=Math.atan2(-x,-z);P.pitch=Math.atan2(y,Math.hypot(x,z))};
 const sees=(q,r,h=1.3)=>{const e=P.eye(),x=q.x-e.x,z=q.z-e.z,d=Math.hypot(x,z);return d<r&&(x*-Math.sin(P.yaw)+z*-Math.cos(P.yaw))/d>.6&&g.physics.lineOfSight(e,V(q.x,q.y+h,q.z))};
 const cv=document.createElement('canvas');cv.width=1280;cv.height=720;const c=cv.getContext('2d');
 const shot=(k=1)=>{g.step(1/60,1/60);for(let i=0;i<8;i++)g.render(1/60);const e=g.renderer.domElement,w=e.width/k,h=e.height/k;c.drawImage(e,(e.width-w)/2,(e.height-h)/2,w,h,0,0,1280,720);return cv.toDataURL('image/jpeg',.9).split(',')[1]};
 // somewhere on the road side of the scene with a clear view of its men
 const stand=(s,far=5,turn=.5)=>{const men=s.men.filter(e=>e.alive&&!e.inside),m=men.reduce((v,e)=>v.add(e.pos),V()).divideScalar(men.length);let best=null,bd=-1;
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2,q=V(m.x+Math.cos(a)*far,0,m.z+Math.sin(a)*far),d=u.distance(q.x,q.z);q.y=H(q.x,q.z);if(Math.abs(q.y-m.y)>1||g.physics.depenetrate(q.clone(),.34,1.75).wall)continue;
   const n=men.filter(e=>g.physics.lineOfSight(q.clone().setY(q.y+1.62),e.pos.clone().setY(e.pos.y+1.1))).length;const k=n*3-Math.abs(d-6)*.12+Math.cos(a+turn)*.3;if(k>bd){bd=k;best=q}}
  if(best){at(best.x,best.z,best.y);face(m)}return m};
 return {g,V,P,u,R,step,place,face,sees,shot,stand,at}};
const start=()=>{const g=__game;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush();if(!g.weapons.holstered)g.input.tap('holster');g.city.weather.advance((13-g.city.weather.hour+24)%24);g.player.godMode=true;g.step(1);return g.errors};
fs.mkdirSync('shots/routine',{recursive:true});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});await p.evaluate(`window.__tools=(${tools})();0`);console.log('start',await p.evaluate(start));
for(const kind of kinds){
 const {pics,...r}=await p.evaluate(kind=>{const {g,P,u,R,step,place,face,shot,stand}=__tools,o={kind,pics:[],notes:[]},main=u.roads[0];
  R.quiet=true;g.bus.emit('reset');g.city.weather.advance((13-g.city.weather.hour+24)%24);let s=null;const spots=[1400,1960,1150,1560,1720,2100,1000];
  for(let i=0;i<14&&!s;i++){place(main,spots[i%7],i&1?-10.9:10.9);step(4);s=R.play(kind)}
  if(!s)return {...o,none:true};
  o.men=s.men.length;o.dist=Math.round(Math.hypot(s.x-P.pos.x,s.z-P.pos.z));o.where=[Math.round(s.x),Math.round(s.z)];
  const snap=(far,turn,k=far<7?1.8:1)=>{if(!s.men.some(e=>e.alive&&!e.inside))return;stand(s,far,turn);step(.4);const m=s.men.filter(e=>e.alive&&!e.inside).reduce((v,e)=>v.add(e.pos),g.THREE?new g.THREE.Vector3():0).divideScalar(s.men.filter(e=>!e.inside).length||1);face(m);o.pics.push(shot(k));
   o.notes.push(s.men.map(e=>[e.state,e.act?.clip??'',e.act?.at,+(e.pos.y-g.world.groundAt(e.pos.x,e.pos.z)).toFixed(2),+u.distance(e.pos.x,e.pos.z).toFixed(1),!!g.physics.depenetrate(e.pos.clone(),.25,1.7).wall].join(' ')))};
  stand(s,14);
  if(kind==='squad'){step(7);snap(6,.5,1.3);step(3);snap(9,2,1.6);step(3);snap(25,2)}
  else if(kind==='check'){let n=0;for(let t=0,again=0;t<260&&n<5;t+=.5){step(.5);if(!s.men.length||!R.list.includes(s)){if(again++>3)break;s=null;for(let i=0;i<14&&!s;i++){place(main,spots[i%7],i&1?-10.9:10.9);step(4);s=R.play(kind)}if(!s)break;stand(s,14);continue}const m=s.men[0],d=P.pos.distanceTo(m.pos);if(!s.held.length&&d>18)stand(s,13);const c=s.held[0]?.clip,k=s.men[0].act?.clip;if(s.held.length&&k&&s.men[0].act.at&&!(o.seen??=[]).includes(k+c)&&['rtRead','rtSearch','rtTake','rtRadio','rtTalk','rtPocket'].includes(k)){o.seen.push(k+c);step(.6);if(s.held.length){snap(4.2,n);n++}}}o.kept=s?.kept;if(!s){s={men:[]}}}
  else if(kind==='shop'){let last='';for(let t=0;t<110&&o.pics.length<5;t+=.4){step(.4);const a=s.men[0];if(!a)break;const k=(a.script?a.inside?'in':'door':a.act?.at?a.act.clip||'':'walk')+(s.host?' host':'');if(k!==last){last=k;(o.path??=[]).push(k+' '+t.toFixed(0));if(k!=='walk'&&t>3&&k!=='in')snap(6,1)}if(P.pos.distanceTo(a.pos)>16)stand(s,8)}o.room=!!s.shop.room;o.trade=s.shop.trade}
  else if(kind==='boxes'){for(const t of [7,3,5,9]){step(t);snap(6,t)}}
  else if(kind==='relief'){for(let t=0;t<60&&o.pics.length<3;t+=.4){step(.4);const b=s.men[1];if(b.act?.at&&t>4&&o.pics.length<1||o.pics.length&&t%4<.3)snap(5.5,1)}}
  else{step(3);snap(4.2,.5);step(4);snap(5.5,2.2);step(3);snap(24,.5)}
  o.broken=s.broken;o.disturbed=!!s.disturbed;o.ms=+R.ms.toFixed(3);o.errors=g.errors.slice(0,3);
  // away from it: everything goes
  s.t=1e9;s.over=true;place(main,s.z>-900?2400:300);step(6);o.left=[R.list.length,R.kit.out];return o},kind);
 pics.forEach((d,i)=>fs.writeFileSync(`shots/routine/${kind}-${i+1}.jpg`,Buffer.from(d,'base64')));console.log(JSON.stringify(r));
 assert.ok(!r.none,kind+' found no place');assert.deepEqual(r.errors,[]);assert.deepEqual(r.left,[0,0],kind+' left something');assert.ok(!r.broken,kind+' broke off')
}
if(!arg||arg==='walk'){
 const r=await p.evaluate(()=>{const {g,P,u,R,step,place,face,sees}=__tools,o={met:[],kinds:[],ms:[]},main=u.roads[0];R.quiet=true;g.bus.emit('reset');place(main,1010);step(6);R.quiet=false;const met=new Map;let s=1010,dir=1,top=0,t0=0;
  for(let t=0;t<300;t+=.25){s+=dir*4.3*.25;if(s>2150)dir=-1;const [x,z]=u.along(main,s,10.9),[a,b]=u.along(main,s+dir*6,10.9);P.teleport(P.pos.clone().set(x,g.world.groundAt(x,z)+.03,z));P.vel.set((a-x)/6*1.6,0,(b-z)/6*1.6);P.yaw=Math.atan2(-(a-x),-(b-z))+Math.sin(t*.4)*.5;step(.25);
   const n=R.list.reduce((k,q)=>k+q.men.length,0);top=Math.max(top,n);o.ms.push(R.ms);
   for(const q of R.list){if(!q.log){q.log=1;o.kinds.push(q.kind+'@'+Math.round(t)+' '+Math.round((q.x-P.pos.x)*-Math.sin(P.yaw)+(q.z-P.pos.z)*-Math.cos(P.yaw))+'/'+Math.round(Math.hypot(q.x-P.pos.x,q.z-P.pos.z)))}if(!met.has(q)&&q.men.some(e=>sees(e.pos,70)))met.set(q,q.kind+'@'+Math.round(t)+' '+Math.round(Math.hypot(q.x-P.pos.x,q.z-P.pos.z))+'m')}}
  o.met=[...met.values()];o.top=top;o.often=g.city.armyDay.often;o.limit=g.city.armyDay.limit.men;o.ms=[+(o.ms.reduce((a,b)=>a+b)/o.ms.length).toFixed(3),+Math.max(...o.ms).toFixed(3)];
  for(const k of ['mission:rustaveli','relay:1'])g.city.progression.award(k,{});place(main,1010);step(3);const free=!g.city.armyDay.occupied(P.pos);step(40,1/20);o.freed=[free,R.list.filter(q=>!q.broken&&!g.city.armyDay.occupied(q)).length];o.errors=g.errors.slice(0,3);return o});
 console.log('walk',JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.ok(r.met.length>=4,'too little to see');assert.ok(r.top<=9);assert.deepEqual(r.freed,[true,0])
}
console.log('ARMY ROUTINE OK')
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,1500));process.exitCode=1}finally{await close()}

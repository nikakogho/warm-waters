// One district from full occupation to freed, in the real city: how many soldiers, army cars and scenes are around the player on the same
// walk after each step, what a frame costs, and a save in the middle. node tools/gpu.mjs tools/test-district-war.mjs [district]
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const D=process.argv[2]||'rustaveli',level=process.argv[3]||'rebel';fs.mkdirSync('shots/war',{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff='+level,tag:'ward',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const tools=()=>{const g=__game,P=g.player,u=g.world.uptown,V=(...a)=>new g.THREE.Vector3(...a),real=g.render;
 const step=(t,d=1/30)=>{g.render=()=>{};g.step(t,d);g.render=real};
 const at=(line,s,off)=>{const [x,z]=u.along(line,s,off),[a,b]=u.along(line,s+6,off);P.teleport(V(x,g.world.groundAt(x,z)+.05,z));P.yaw=Math.atan2(-(a-x),-(b-z));P.pitch=.02;g.city.occupation.restore(null)};
 // the same walk every time: ten stops, half a minute at each
 const walk=D=>{const stops=[];for(const l of u.lines){const n=l.slice(1).reduce((a,b,k)=>a+Math.hypot(b[0]-l[k][0],b[1]-l[k][1]),0);for(let s=60;s<n-30;s+=60){const [x,z]=u.along(l,s);if(g.city.war.list(D).length&&(window.__at??=null,true)&&__district({x,z})===D)stops.push([l,s,u.roads.includes(l)?10.9:5.9])}}
  const pick=Array.from({length:10},(_,i)=>stops[Math.floor((i+.5)*stops.length/10)]),men=[],cars=[],ms=[];
  for(const q of pick){at(...q);step(22,1/20);let m=0,c=0;for(let i=0;i<4;i++){step(2,1/20);m+=g.ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(P.pos)<150).length;c+=g.city.life.traffic.filter(a=>(a.i<2||a.army)&&!a.captured&&a.mesh.visible&&a.mesh.position.distanceTo(P.pos)<200).length}
   men.push(m/4);cars.push(c/4);const t=performance.now();for(let i=0;i<30;i++)g.step(1/60,1/60);ms.push((performance.now()-t)/30)}
  const avg=l=>+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(1);return {men:avg(men),most:Math.max(...men),cars:avg(cars),ms:avg(ms),worst:+Math.max(...ms).toFixed(1),density:+g.city.war.density(D).toFixed(2),force:+g.city.war.force(({stairs:'cups',liberty:'winter',rustaveli:'rustaveli',vera:'vera',mast:'mast'})[D]).toFixed(2),state:g.city.territories.status(D).state,often:+g.city.armyDay.often.toFixed(2),limit:g.city.armyDay.limit.men}};
 return {g,P,V,step,at,walk}};
try{await ready();await p.evaluate(async t=>{window.__district=(await import('./src/city/occupation.js')).districtAt;window.__district=(f=>q=>f(q,true))(window.__district);window.__tools=eval('('+t+')')},tools.toString());
 const a=await p.evaluate(D=>{const {g,P,step,walk}=__tools(),W=g.city.war,o={};for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);step(.65);g.story.hush();P.godMode=true;step(1);if(!g.weapons.holstered)g.input.tap('holster');
  g.city.weather.advance((13-g.city.weather.hour+24)%24);o.start=walk(D);
  const L=W.list(D),win=t=>g.city.progression.award((t.kind==='base'?'fort:':'war:')+t.id,{});
  for(const t of L.filter(t=>t.kind==='outpost').slice(0,Math.ceil(L.filter(t=>t.kind==='outpost').length/2)))win(t);o.half=walk(D);
  for(const t of L)win(t);o.last=walk(D);P.teleport(P.pos);o.saved=g.city.save();o.other=Object.fromEntries(['stairs','liberty','rustaveli','vera','mast'].map(d=>[d,+W.density(d).toFixed(2)]));o.errors=g.errors;return o},D);
 console.log(JSON.stringify(a,null,1));
 await p.reload();await ready();await p.evaluate(async t=>{window.__district=(await import('./src/city/occupation.js')).districtAt;window.__district=(f=>q=>f(q,true))(window.__district);window.__tools=eval('('+t+')')},tools.toString());
 const b=await p.evaluate(D=>{const {g,P,step,walk}=__tools(),W=g.city.war,o={left:W.left(D),free:W.free(D)};step(1);P.godMode=true;W.win(D);step(2);if(!g.weapons.holstered)g.input.tap('holster');o.freed=walk(D);o.errors=g.errors;return o},D);
 console.log(JSON.stringify(b,null,1));
 assert.deepEqual([...a.errors,...b.errors],[]);assert.ok(a.saved);assert.equal(b.free,false,'saved');assert.equal(b.left,0);
 assert.ok(a.start.men>a.half.men&&a.half.men>a.last.men&&a.last.men>b.freed.men,'thins out');assert.equal(b.freed.state,'liberated')
}finally{await close()}

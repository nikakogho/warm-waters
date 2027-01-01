// An unarmed civilian walks onto army ground, and a man in a stolen uniform answers at the gate. Real guards, real keys, damage on.
// node --no-warnings tools/gpu.mjs tools/test-trespass.mjs [civil,stay,uniform,wrong,strip]      pictures: shots/trespass/
import {open} from './lib/open.mjs';import {tools} from './lib/post-page.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const parts=(process.argv[2]||'civil,stay,uniform,wrong,strip').split(',');fs.mkdirSync('shots/trespass',{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'trespass',args:['--ww-hidden','--mute-audio']});let failed=false;
const scene=(part,kind)=>{const T=window.__t,{g,P,V,H,I,step,aim,begin,shot,shots,ai}=T,c=g.city,Z=c.trespass,o={part,kind,log:[]};begin(13);
 const u=g.world.uptown,site=kind==='post'?c.warOutposts.posts.find(q=>q.id==='liberty-outpost-1').site:kind==='fort'?u.forts.find(f=>f.id==='depot'):kind==='base'?c.bases.sites.find(s=>s.district==='liberty'):c.prisons.sites.find(s=>s.district==='liberty');
 const at=(m,n)=>kind==='post'?site.P(m,n):site.at(m,n),pole=kind==='post'?site.P(0,0):null;
 const mine=()=>ai.enemies.filter(e=>e.alive&&(kind==='post'?e.outpostGuard===site.id:kind==='fort'?e.fortGuard===site.id:kind==='base'?e.baseGuard===site.id:e.prisonGuard===site.id));
 const put=q=>P.teleport(V(q.x,H(q.x,q.z)+.05,q.z));
 const far=u.roads.flat().map(([x,z])=>[x,z,Math.hypot(x-site.x,z-site.z)]).filter(r=>r[2]>95).sort((a,b)=>a[2]-b[2])[0];put({x:far[0],z:far[1]});for(let i=0;i<8;i++){P.yaw+=1.3;step(.45,1/30)}
 const ev=[],t0=g.time;for(const k of ['city:trespass','ai:sighting','city:fortAlarm','city:sentryQuestion','city:sentryAnswer','city:uniform'])g.bus.on(k,e=>ev.push([+(g.time-t0).toFixed(1),k,e.stage??e.kind??e.enemyId??e.id,e.why??e.ok??'']));
 const snap=n=>{const q=[...Z.men.keys()][0]||mine().sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0];if(q)aim(q.pos.x,q.pos.y+1.2,q.pos.z);shot(part+'-'+kind+'-'+n)};
 if(part==='uniform'||part==='wrong')Z.dress(true);
 // to a guard who is awake and on the ground, in front of him, inside the ground he keeps
 const guard=()=>mine().filter(e=>!e.asleep&&e.type!=='sniper');
 const inside=q=>site.inside(q.x,q.z);let e=null,spot=null;
 const L=guard();o.guards=L.length;o.men0=mine().map(e=>[e.type,+(e.pos.y-H(e.pos.x,e.pos.z)).toFixed(1),inside(e.pos),+Math.hypot(e.pos.x-site.x,e.pos.z-site.z).toFixed(0)]);
 for(const d of [8,7,6.2,9.5]){for(const q of L){const s=V(q.pos.x-Math.sin(q.yaw)*d,0,q.pos.z-Math.cos(q.yaw)*d),n=g.nav.nearest(V(s.x,H(s.x,s.z),s.z),.8);if(!n||!inside(n))continue;const eye=V(n.x,n.y+1.6,n.z);if(!g.physics.lineOfSight(q.eye,eye))continue;e=q;spot=n;break}if(e)break}
 if(!e){o.fail='no guard to walk up to';return {o,shots}}
 put(spot);aim(e.pos.x,e.pos.y+1.5,e.pos.z);if(!g.weapons.holstered)I.tap('holster');step(.05);
 const until=(f,s)=>{for(let i=0;i<s*30;i++){step(1/30,1/30);if(f())return +(g.time-t0).toFixed(1)}return null},hp=P.health;
 if(part==='civil'||part==='stay'){
  o.shout=until(()=>Z.stage,14);o.stage=Z.stage;o.alert=ai.alert;step(1);snap('shout');
  o.aim=until(()=>Z.stage==='aim'||ai.alert==='combat',12);step(.6);snap('aim');o.men=Z.men.size;o.hpAtAim=P.health;
  if(part==='civil'){ // turn round and walk off, by the shortest way out of the ground
   const nodes=[];for(let r=4;r<75;r+=3)for(let k=0;k<32;k++){const x=P.pos.x+Math.cos(k*Math.PI/16)*r,z=P.pos.z+Math.sin(k*Math.PI/16)*r;if(!inside({x,z}))nodes.push([r,x,z])}
   let way=null;for(const [,x,z] of nodes){const n=g.nav.nearest(V(x,H(x,z),z),1);if(!n||inside(n))continue;const q=g.nav.path(P.pos,n);if(q&&(!way||q.length<1e3)){way=q;break}}
   o.way=way?.length;for(const k of way?.slice(1)||[])if(!T.go(k,.5,400))break;const out=way?.at(-1);if(out){const dx=out.x-site.x,dz=out.z-site.z,l=Math.hypot(dx,dz);T.go({x:out.x+dx/l*3,z:out.z+dz/l*3},.6,200)}
   step(2.5);o.out=!inside(P.pos);o.end=Z.stage;step(8);o.calm=ai.alert;o.hurt=hp-P.health;o.wanted=!!c.occupation.wanted;o.states=mine().map(q=>q.state)
  }else{o.fight=until(()=>ai.alert==='combat',30);step(6);o.hurt=hp-P.health;o.alert2=ai.alert}
 }else if(part==='strip'){
  // nobody else about: he is taken by hand, then K is held over him
  for(const q of ai.enemies)if(q!==e)q.script=()=>true;ai.kill(e,{by:'player',weapon:'takedown',takedown:true,stealth:true});step(1.5);const b=ai.debug.bodies.find(q=>q.enemy===e);
  const n=g.nav.nearest(b.pos,1.5);put(n);aim(b.pos.x,b.pos.y,b.pos.z);step(.3);shot('strip-'+kind+'-before');I.set('uniform',true);step(3.4);I.set('uniform',false);step(.2);o.worn=Z.worn;o.notes=Z.notes();I.tap('holster');step(1);g.weapons.select?.('ak');step(1);shot('strip-'+kind+'-worn');
  I.set('uniform',true);step(1.9);I.set('uniform',false);step(.2);o.off=!Z.worn&&Z.has;o.second=!!ai.debug.bodies.find(q=>q.enemy===e)?.enemy.stripped
 }else{
  P.teleport(P.pos.clone());const f=V(e.pos.x-Math.sin(e.yaw)*3.4,0,e.pos.z-Math.cos(e.yaw)*3.4),n=g.nav.nearest(V(f.x,H(f.x,f.z),f.z),1);if(n)put(n);aim(e.pos.x,e.pos.y+1.5,e.pos.z);
  o.asked=until(()=>Z.asking,30);o.alertAsk=ai.alert;const q=Z.question();o.ask=q&&[q.ask,q.options];snap('ask');o.answers=[];
  for(let i=0;i<4&&Z.asking;i++){const q=Z.question(),k=part==='uniform'?q.right:(q.right+1)%3;I.tap('slot'+(k+1));step(.1);o.answers.push(k===q.right)}
  o.holstered=g.weapons.holstered;step(.5);snap('answered');
  if(part==='uniform'){step(12);o.calm=ai.alert;o.worn=Z.worn;o.again=Z.asking;o.hurt=hp-P.health}
  else{o.stage=Z.stage;o.worn=Z.worn;o.fight=until(()=>ai.alert==='combat',30)}
 }
 o.events=ev.slice(0,14);o.errors=g.errors;return {o,shots}};
try{let first=true;
 for(const part of parts)for(const kind of part==='civil'?['post','fort','base','prison']:part==='strip'?['post']:part==='stay'?['post','base']:['post','fort']){
  if(process.argv[3]&&process.argv[3]!==kind)continue;if(!first)await p.reload();first=false;await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});await p.evaluate(`window.__t=(${tools})();0`);
  const {o,shots}=await p.evaluate(`(${scene})(...${JSON.stringify([part,kind])})`);for(const [k,v] of Object.entries(shots))fs.writeFileSync(`shots/trespass/${k}.jpg`,Buffer.from(v,'base64'));console.log(JSON.stringify(o));
  try{assert.deepEqual(o.errors??[],[]);assert.ok(!o.fail,o.fail);
   if(part==='civil')assert.ok(o.shout&&o.alert!=='combat'&&o.aim&&o.out&&!o.end&&o.hurt===0&&o.calm!=='combat'&&!o.wanted);
   if(part==='stay')assert.ok(o.shout&&o.hpAtAim===100&&o.fight>o.aim);
   if(part==='uniform')assert.ok(o.asked&&o.calm==='calm'&&o.worn&&!o.again&&o.hurt===0&&o.holstered);
   if(part==='wrong')assert.ok(o.asked&&!o.worn&&o.stage==='aim'&&o.fight);
   if(part==='strip')assert.ok(o.worn&&o.notes.length===1&&o.off&&o.second);console.log('ok',part,kind)
  }catch(e){failed=true;console.log('FAILED',part,kind,e.message.slice(0,200))}
 }
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}

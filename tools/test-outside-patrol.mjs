// A base and a prison ring their alarm: the patrol from outside comes, from out of sight, round the entrance, never through the wall.
// node --no-warnings tools/gpu.mjs tools/test-outside-patrol.mjs [district]      pictures: shots/outside-patrol/
import {open} from './lib/open.mjs';import {tools} from './lib/post-page.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
fs.mkdirSync('shots/outside-patrol',{recursive:true});const only=process.argv[2];
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'outside',args:['--ww-hidden','--mute-audio']});let failed=false,first=true;
const run=(kind,d)=>{const T=window.__t,{g,P,V,H,step,aim,begin,shot,shots,ai}=T,c=g.city;begin(13);P.debugInvulnerable=true;
 const s=(kind==='base'?c.bases:c.prisons).sites.find(s=>s.district===d),o={kind,d};
 // the player hides beside the wall inside, where the garrison is awake
 const q=s.at(kind==='base'?-40:-23,kind==='base'?30:20),n=g.nav.nearest(V(q.x,s.y,q.z),6);P.teleport(V(n.x,n.y+.05,n.z));step(2);aim(s.gate.x,s.y+1.5,s.gate.z);
 const ev=[],t0=g.time;g.bus.on('city:fortAlarm',e=>ev.push([+(g.time-t0).toFixed(1),e.id]));const team=()=>ai.enemies.filter(e=>e.cordon);
 const e=ai.enemies.find(e=>e.alive&&(kind==='base'?e.baseGuard:e.prisonGuard)===s.id&&e.type!=='sniper');if(!e)return {o:{...o,fail:'nobody there'},shots};
 e.mem.pos.copy(P.pos);e.mem.known=true;e.mem.t=ai.debug.t;g.bus.emit('ai:sighting',{enemyId:e.id,target:P.eye().toArray(),source:'sight'});
 for(let i=0;i<40*30&&!team().length;i++){P.health=P.maxHealth;step(1/30,1/30)}
 o.came=team().length?+(g.time-t0).toFixed(1):null;o.alarm=ev;o.heat=c.occupation.heat;if(!o.came)return {o,shots};
 o.start=team().map(e=>({from:+e.pos.distanceTo(P.pos).toFixed(0),inside:s.inside(e.pos.x,e.pos.z,1)}));o.crossed=0;o.near=99;
 const mid=s.at(0,kind==='base'?64:40);
 for(let i=0;i<70*30;i++){P.health=P.maxHealth;step(1/30,1/30);for(const e of team()){if(e.state==='search'&&s.inside(e.pos.x,e.pos.z,0))o.crossed++;o.near=Math.min(o.near,Math.hypot(e.pos.x-mid.x,e.pos.z-mid.z))}}
 o.near=+o.near.toFixed(1);o.states=team().map(e=>e.state);
 const cam=s.at(12,kind==='base'?92:68),m=team()[0];P.teleport(V(cam.x,H(cam.x,cam.z)+.05,cam.z));aim(mid.x,H(mid.x,mid.z)+1.4,mid.z);step(.3);shot(kind+'-'+d);o.errors=g.errors;return {o,shots}};
try{for(const [k,d] of [['base','liberty'],['prison','liberty'],['base','vera'],['prison','stairs']]){if(only&&d!==only)continue;
 if(!first)await p.reload();first=false;await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});await p.evaluate(`window.__t=(${tools})();0`);
 const {o,shots}=await p.evaluate(`(${run})(${JSON.stringify(k)},${JSON.stringify(d)})`);for(const [n,v] of Object.entries(shots))fs.writeFileSync(`shots/outside-patrol/${n}.jpg`,Buffer.from(v,'base64'));console.log(JSON.stringify(o));
 try{assert.ok(!o.fail,o.fail);assert.ok(o.alarm.length&&o.came>o.alarm[0][0]+7);assert.ok(o.start.every(q=>q.from>=24&&!q.inside));assert.equal(o.crossed,0);assert.ok(o.near<32,'nearest '+o.near);assert.deepEqual(o.errors,[]);console.log('ok',k,d)}catch(e){failed=true;console.log('FAILED',k,d,e.message.slice(0,200))}}
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}

// The alarms in the game: whole, cut, shot, slashed with the real knife key, by day and night, and after a save is loaded.
// node tools/gpu.mjs tools/test-alarm-art.mjs      writes shots/alarm-live.jpg
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'alarm',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const r=await p.evaluate(async()=>{const g=__game,C=g.camera,q=g.city.weather,P=g.player,W=g.weapons;for(let i=0;i<6;i++)g.step(.03,.03);
 const {DEFS}=await import('./src/weapons/defs.js');
 const cv=document.createElement('canvas');cv.width=2400;cv.height=1500;const c=cv.getContext('2d');let n=0;const info={};
 const V=C.position.constructor,see=(from,to,fov)=>{C.position.copy(from);C.lookAt(to);C.fov=fov;C.updateProjectionMatrix();C.updateMatrixWorld();const hid=C.children.filter(m=>!m.isLight&&m.visible);for(const m of hid)m.visible=false;for(let i=0;i<6;i++){g.world.update(.016,.016);g.render(1/60);C.position.copy(from);C.lookAt(to);C.updateMatrixWorld()}g.render(1/60);c.drawImage(g.renderer.domElement,n%4*600,(n>>2)*500,600,500);n++;for(const m of hid)m.visible=true};
 const off=(p,yaw,x,y,z)=>new V(p.x+x*Math.cos(yaw)+z*Math.sin(yaw),p.y+y,p.z-x*Math.sin(yaw)+z*Math.cos(yaw));
 const near=pos=>{let u=null;g.scene.traverse(o=>{if(o.name==='alarm'&&!u){const w=o.getWorldPosition(new V());if(Math.hypot(w.x-pos.x,w.z-pos.z)<.9)u=o}});return u};
 const state=pos=>{const u=near(pos);if(!u)return null;let lamp=0,led=false;u.traverse(o=>{if(o.name==='alarm-lamp')lamp=o.material.emissiveIntensity;if(o.name==='alarm-led')led=o.visible});return {whole:u.children[0].visible,wreck:u.children[1].visible,lamp,led}};
 const noon=h=>{q.advance((h-q.hour+24)%24);g.step(.03,.03)};
 const slash=(stand,at)=>{g.input.clear();P.teleport(stand);const e=stand;P.yaw=Math.atan2(-(at.x-e.x),-(at.z-e.z));P.pitch=0;g.step(.1,1/60);g.input.tap('melee');g.step(.6,1/60);info.stood=[P.pos.distanceTo(stand),g.state,P.mode]};
 for(const e of g.ai.enemies)e.held=true;
 const [A,B,D]=g.world.markers.alarms,m=g.world.uptown.mast.equipment.alarms,f=g.world.uptown.forts[0];noon(12);
 info.live=state(A.pos);see(off(A.pos,A.yaw,.5,1.6,1),off(A.pos,A.yaw,0,1.35,-.4),50);
 g.ai.disableAlarm(A.id);g.world.update(.016,.016);info.cut=state(A.pos);see(off(A.pos,A.yaw,1.6,1.7,3.4),off(A.pos,A.yaw,0,2.4,-.5),70);
 // shot with a real bullet, though its wire is cut already
 const o=off(A.pos,A.yaw,0,1.35,.6),d=new V(-Math.sin(A.yaw),0,-Math.cos(A.yaw));W.ball.fire(DEFS.pistol,o,d,o);g.world.update(.016,.016);info.shot=state(A.pos);
 see(off(A.pos,A.yaw,.5,1.6,1),off(A.pos,A.yaw,0,1.3,-.4),55);see(off(A.pos,A.yaw,1.6,1.7,3.4),off(A.pos,A.yaw,0,2.4,-.5),70);
 // the knife, live box
 const st=off(B.pos,B.yaw,0,.05,.75);slash(st,off(B.pos,B.yaw,0,0,-.4));info.knife=state(B.pos);info.knifeCut=g.ai.alarmDisabled(B.id);see(off(B.pos,B.yaw,.6,1.6,1.1),off(B.pos,B.yaw,0,1.3,-.4),55);
 // the yard and Mtatsminda answer only in free roam
 for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush();info.roaming=g.story.roaming;
 const y=f.at(-12,.5);info.yardLive=state(y);see(f.at(-10.6,3.6,1.7),f.at(-12,.6,1.1),50);
 slash(f.at(-12,2,.05),f.alarm);info.yardPanel=f.alarm.toArray();info.yard=state(y);info.yardStood=info.stood;see(f.at(-10.8,3.2,1.6),f.at(-12,.6,1),55);
 const mp=m[0];slash(off(mp.pos,mp.yaw,0,.05,.75),mp.panel);info.mast=state(mp.pos);see(off(mp.pos,mp.yaw,.6,1.6,1.4),off(mp.pos,mp.yaw,0,1.3,-.4),60);
 noon(23);g.world.update(.016,.016);see(off(D.pos,D.yaw,1.6,1.7,3.4),off(D.pos,D.yaw,0,2.4,-.5),70);see(off(B.pos,B.yaw,1.6,1.7,3.4),off(B.pos,B.yaw,0,2.4,-.5),70);see(f.at(-10.6,3.6,1.7),f.at(-12,.6,1.1),50);
 // loading: wrecks stay wrecks, the third stays whole
 const s=JSON.parse(JSON.stringify(g.story.checkpoint.snapshot('test')));info.saved=[s.alarmsCut,s.alarmsBroken];
 g.world.reset();info.reset=state(A.pos);for(const id of s.alarmsBroken)g.world.breakAlarm(id);g.world.update(.016,.016);info.loaded=[A,B,D].map(a=>state(a.pos)?.wreck);
 return {i:cv.toDataURL('image/jpeg',.9).split(',')[1],e:g.errors,info}});
fs.writeFileSync('shots/alarm-live.jpg',Buffer.from(r.i,'base64'));console.log(JSON.stringify(r.e),JSON.stringify(r.info,null,1));
const {info}=r,dark=s=>s.lamp===0&&!s.led;
assert.equal(r.e.length,0);assert.ok(info.live.lamp>0&&info.live.led&&info.live.whole);assert.ok(info.cut.whole&&dark(info.cut));
for(const k of ['shot','knife','yard','mast'])assert.ok(info[k].wreck&&!info[k].whole&&dark(info[k]),k);
assert.ok(info.knifeCut);assert.equal(info.saved[1].length,2);assert.ok(info.reset.whole);assert.deepEqual(info.loaded,[true,true,false])}
catch(e){console.log('FAILED',String(e.message||e).slice(0,1500));process.exitCode=1}finally{await close()}

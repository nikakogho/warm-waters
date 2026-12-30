// The depots in the real city with the real player: every kind once quietly and once loudly, then the same game loaded again.
// node --no-warnings tools/gpu.mjs tools/test-war-depots.mjs      Pictures: shots/depots/*.jpg
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'depots',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const tools=()=>{const g=__game,V=(...a)=>new g.THREE.Vector3(...a),P=g.player,I=g.input,D=g.city.warDepots,W=g.city.war,pics={};
 const real=g.render,step=(t,d=1/30)=>{g.render=()=>{};g.step(t,d);g.render=real},S=id=>D.sites.find(s=>s.id===id);
 const face=q=>{const e=P.eye();P.yaw=Math.atan2(e.x-q.x,e.z-q.z);P.pitch=Math.atan2(q.y-e.y,Math.hypot(e.x-q.x,e.z-q.z))};
 const stand=(s,m,n,q)=>{const a=s.at(m,n);P.teleport(V(a.x,g.world.groundAt(a.x,a.z)+.04,a.z));step(.1);if(q)face(q)};
 // from the street, so that the men have come on duty before he is there
 const come=s=>{const l=g.world.uptown.lines[s.line],a=[-55,55].map(k=>g.world.uptown.along(l,s.s+k,0)).find(([x,z])=>Math.hypot(x-s.x,z-s.z)>40);P.teleport(V(a[0],g.world.groundAt(...a)+.05,a[1]));P.yaw=Math.atan2(s.x-a[0],s.z-a[1]);step(3);if(Math.hypot(P.pos.x-a[0],P.pos.z-a[1])>3)throw Error('not on the street at '+s.id);return D.guards.roster.filter(m=>m.site===s&&D.guards.placed.get(m.id)?.alive).length};
 const shot=(name,s,m,n,M,N,up=1.2,lift=0)=>{const a=s.at(m,n),b=s.at(M,N),aim=()=>{P.teleport(V(a.x,g.world.groundAt(a.x,a.z)+.05+lift,a.z));face(V(b.x,b.y+up,b.z))};
  aim();g.step(1/60,1/60);aim();for(let k=0;k<8;k++)g.render(1/60);const c=document.createElement('canvas');c.width=1280;c.height=720;c.getContext('2d').drawImage(g.renderer.domElement,0,0,1280,720);pics[name]=c.toDataURL('image/jpeg',.88).split(',')[1]};
 const press=(t=.1)=>{I.set('interact',true);step(t);I.set('interact',false);step(.15)};
 // real rounds at a point until something is true
 const fire=(q,until)=>{g.weapons.give('ak');g.weapons.select('ak');step(1);if(g.weapons.holstered)I.tap('holster');step(1.2);let n=0;for(;n<14&&!until();n++){face(q);I.set('fire',true);step(.08);I.set('fire',false);step(.25)}return n};
 const calm=()=>{for(const e of [...g.ai.enemies])if(e.alive&&e.depotGuard&&e.pos.distanceTo(P.pos)<60)g.ai.damage(e,{amount:999,part:'head',point:e.eye.clone(),dir:V(0,0,1),weapon:'test',by:'test'});if(!g.weapons.holstered)I.tap('holster');step(1);g.city.occupation?.restore?.(null)};
 return {g,V,P,I,D,W,S,step,face,stand,come,shot,press,fire,calm,pics,hour:h=>g.city.weather.advance((h-g.city.weather.hour+24)%24)}};
const write=pics=>{fs.mkdirSync('shots/depots',{recursive:true});for(const [k,d] of Object.entries(pics))fs.writeFileSync('shots/depots/'+k+'.jpg',Buffer.from(d,'base64'))};
try{await ready();await p.evaluate(`window.__tools=${tools}`);
const r=await p.evaluate(()=>{const g=__game;if(g.errors.length)return {errors:g.errors,pics:{}};
 for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush();if(!g.weapons.holstered)g.input.tap('holster');
 const K=__tools(),{V,P,I,D,W,S,step,face,stand,come,shot,press,fire,calm,pics,hour}=K,o={men:{},prompt:{}};P.godMode=true;hour(13);step(1);
 const run=(name,f)=>{try{o[name]=f()}catch(e){o[name]='ERROR '+String(e.stack).slice(0,400)}};
 const cost=()=>{const t=performance.now();for(let i=0;i<400;i++)D.update(1/6e4);return +((performance.now()-t)/400).toFixed(4)};
 // 1. a dump, with its own charge
 run('charge',()=>{const s=S('stairs-supply');o.men.supply=come(s);o.costNear=cost();shot('supply-street',s,-5,17,0,-1);shot('supply-close',s,5,6.5,.4,-1.5);
  const st=D.state(s.id);stand(s,6.1,-1.9,s.charge.clone().setY(s.charge.y+.8));step(.2);o.prompt.charge=P.promptText;press();const got=st.charge;
  stand(s,s.plan.stack[0]-.7,-.55,s.fuse.clone().setY(s.fuse.y+.8));step(.2);o.prompt.set=P.promptText;press(2);const set=st.charge,left=st.fuse;
  stand(s,-9,Math.abs(s.o)+3,s.stack);step(17);const early=W.done(s.id);step(5);shot('supply-burning',s,4,13,0,-1,1.8);step(8);shot('supply-smoke',s,-16,22,0,-1,4);return {got,set,left:Math.round(left),early,done:W.done(s.id),men:D.guards.roster.filter(m=>m.site===s).length}});
 calm();
 // 2. another one: a round into a drum
 run('drum',()=>{const s=S('mast-supply');come(s);shot('supply-night-before',s,-4,14,1,-1);const f=s.fuel[1];stand(s,-3.4,5.2,f.pos);const n=fire(f.pos.clone().setY(f.pos.y+.6),()=>D.state(s.id).d1||D.state(s.id).burnt);step(4);return {n,done:W.done(s.id)}});
 calm();
 // 3. the mast: up the ladder, hand on the transmitter
 run('climb',()=>{const s=S('stairs-tower');o.men.tower=come(s);shot('tower-street',s,-7,17,0,0,4.5);shot('tower-close',s,3.2,7,-.4,-.5,3);const c=s.climb;P.teleport(c.bottom.clone().setY(c.bottom.y+.05));step(.2);face(c.top.clone().setY(P.eye().y));step(.1);o.prompt.ladder=P.promptText;I.tap('interact');step(.5);const mode=P.mode;
  I.set('forward',true);for(let i=0;i<60&&P.mode==='climb';i++)step(.25);I.set('forward',false);step(.6);for(const e of g.ai.enemies)if(e.depotGuard)(o.alert??=[]).push(e.state);const up=P.pos.y-c.bottom.y;face(s.radio.clone().setY(s.radio.y+.9));step(.2);o.prompt.radio=P.promptText;
  for(let k=0;k<6;k++)g.render(1/60);const cv=document.createElement('canvas');cv.width=1280;cv.height=720;cv.getContext('2d').drawImage(g.renderer.domElement,0,0,1280,720);pics['tower-top']=cv.toDataURL('image/jpeg',.88).split(',')[1];
  press(2.4);step(1);return {mode,up:+up.toFixed(1),done:W.done(s.id),lamp:s.bulb[0].visible}});
 calm();
 // 4. the cable: somebody comes to look; 5. the generator goes up
 run('generator',()=>{const s=S('mast-tower');come(s);hour(22);step(.3);for(let i=0;i<60&&!s.bulb[0].visible;i++)step(.05);shot('tower-night',s,-5,12,0,0,4.5);hour(13);const f=s.fuel[0];stand(s,2.6,7,f.pos);const n=fire(f.pos.clone(),()=>D.state(s.id).gen);step(3);shot('tower-after',s,3.5,7.5,.4,-.5,2.5);return {n,done:W.done(s.id)}});
 calm();
 // 6. the keys off his belt, everybody home
 run('keys',()=>{const s=S('liberty-lockup');o.men.lockup=come(s);step(1);const people=[...D.people.groups.get(s.id).list];const before=g.ai.alert;const e=D.guards.placed.get(s.keyman),st=D.state(s.id);
  // the others look the other way: the hand on the belt is what is tried here
  for(const q of [...g.ai.enemies])if(q!==e&&q.alive&&q.pos.distanceTo(P.pos)<90){q.asleep=true;q.awareness=0}e.awareness=0;I.set('crouch',true);step(.2);
  for(let i=0;i<90&&!st.key;i++){const x=e.pos.x+Math.sin(e.yaw)*.95,z=e.pos.z+Math.cos(e.yaw)*.95;P.teleport(V(x,g.world.groundAt(x,z)+.03,z));face(e.pos.clone().setY(e.pos.y+1));if(i===3)o.prompt.belt=P.promptText;I.set('interact',true);step(1/15)}
  I.set('interact',false);I.set('crouch',false);step(.2);const key=st.key,quiet=g.ai.alert;shot('lockup-street',s,-4,17,0,-1);shot('lockup-close',s,2,3.4,-3,-2);
  hour(22);step(.3);shot('lockup-night',s,2.5,6,-2,-2);hour(13);
  const d=s.door;P.teleport(V(d.x,d.y+.05,d.z));const w=s.at(s.plan.door[0],0);P.teleport(V(w.x,w.y+.05,w.z));step(.1);face(s.lock);step(.15);o.prompt.door=P.promptText;press(1.1);
  const done=W.done(s.id);stand(s,4,8,s.door);step(3.2);shot('lockup-out',s,6,8.5,0,1);const out=people.filter(c=>c.state!=='held').length;step(40);return {people:people.length,key,before,after:e.state,quiet,done,out,left:people.filter(c=>!c.gone&&Math.hypot(c.pos.x-s.x,c.pos.z-s.z)<12).length,stuck:people.filter(c=>!c.gone&&!c.path).length}});
 calm();
 run('cable',()=>{const s=S('liberty-tower');come(s);const b=s.at(s.plan.box[0],s.plan.box[1]+1);P.teleport(V(b.x,b.y+.05,b.z));step(.1);face(s.box.clone().setY(s.box.y+1.2));step(.1);o.prompt.cable=P.promptText;press(1.8);const done=W.done(s.id);step(1.5);return {done,looks:g.ai.enemies.filter(e=>e.depotGuard===s.id&&e.alive&&!/^(post|patrol)$/.test(e.state)).length}});
 calm();
 // 7. a shot lock
 run('lock',()=>{const s=S('rustaveli-lockup');come(s);stand(s,s.plan.door[0]+.6,2.6,s.lock);const n=fire(s.lock.clone(),()=>D.state(s.id).open);step(1);return {n,done:W.done(s.id)}});
 calm();
 // 8. tyres while they sleep; the game is saved after the first truck
 run('tyres',()=>{const s=S('liberty-reserve');o.men.reserve=come(s);shot('reserve-street',s,-3,17,0,-1);shot('reserve-tent',s,4.6,4.6,3.6,-2,.8);const sl=g.ai.enemies.filter(e=>e.depotGuard===s.id&&e.bunk);
  stand(s,s.plan.tyre[0][0]+.35,2.3,s.tyres[0]);step(.2);o.prompt.tyre=P.promptText;I.set('crouch',true);press(2.6);I.set('crouch',false);return {sleepers:sl.length,asleep:sl.filter(e=>e.asleep).length,trucks:[...D.state(s.id).trucks],done:W.done(s.id)}});
 run('truck',()=>{const s=S('rustaveli-reserve');calm();come(s);shot('reserve-close',s,-2,9,-1,0);const sl=g.ai.enemies.filter(e=>e.depotGuard===s.id&&e.bunk),f=s.fuel[1];stand(s,1.05,3.6,f.pos);const n=fire(f.pos.clone(),()=>D.state(s.id).trucks[1]===2);step(5);shot('reserve-after',s,2,10,-2,0);return {n,sleepers:sl.length,asleep:sl.filter(e=>e.asleep).length,trucks:[...D.state(s.id).trucks],done:W.done(s.id)}});
 calm();const h=g.world.uptown.along(g.world.uptown.lines[0],2700,0);P.teleport(V(h[0],g.world.groundAt(...h)+.05,h[1]));step(2);o.nearFar=D.sites.filter(s=>s.near).length;o.costFar=cost();
 {const s=S('stairs-supply');stand(s,0,16);step(2);shot('supply-after',s,4.5,6.5,.4,-1.5)}
 for(let i=0;i<30&&!(o.saved=g.city.save());i++){const h=g.world.uptown.along(g.world.uptown.lines[0],2700,0);P.teleport(V(h[0],g.world.groundAt(...h)+.05,h[1]));for(const e of [...g.ai.enemies])if(e.alive&&!/^(post|patrol)$/.test(e.state))g.ai.damage(e,{amount:999,part:'head',point:e.eye.clone(),dir:V(0,0,1),weapon:'test',by:'test'});step(4)}o.level=g.ai.alert;o.errors=g.errors;o.pics=pics;return o});
write(r.pics);delete r.pics;console.log(JSON.stringify(r,null,1));assert.deepEqual(r.errors,[]);
assert.deepEqual([r.charge.got,r.charge.set,r.charge.early,r.charge.done],['held','set',false,true]);assert.ok(r.drum.done);
assert.ok(r.climb.mode==='climb'&&r.climb.up>7.5&&r.climb.done&&!r.climb.lamp,'climb');assert.ok(r.cable.done&&r.cable.looks>0,'cable');assert.ok(r.generator.done);
assert.ok(r.keys.key&&r.keys.done&&r.keys.out===r.keys.people&&!r.keys.left&&!r.keys.stuck&&r.keys.quiet==='calm','keys');assert.ok(r.lock.done);
assert.ok(r.tyres.sleepers>0&&r.tyres.asleep===r.tyres.sleepers&&!r.tyres.done,'tyres');assert.deepEqual(r.tyres.trucks,[1,0]);assert.ok(r.truck.done&&!r.truck.asleep,'truck');
for(const [k,n] of Object.entries({supply:3,tower:3,lockup:4,reserve:4}))assert.equal(r.men[k],n,k);assert.ok(r.costNear<.5&&r.costFar<.1);
await p.reload();await ready();await p.evaluate(`window.__tools=${tools}`);
const l=await p.evaluate(()=>{const K=__tools(),{g,P,D,W,S,step,come,stand,press,I}=K;step(2);const o={};P.godMode=true;for(const id of ['stairs-supply','stairs-tower','liberty-lockup'])o[id]=[W.done(id),come(S(id))];
 const s=S('liberty-reserve');come(s);o.half=[...D.state(s.id).trucks];stand(s,s.plan.tyre[1][0]+.35,2.3,s.tyres[1]);step(.2);press(2.6);o.reserve=[...D.state(s.id).trucks,W.done(s.id)];K.shot('reserve-flat',s,1.6,7,-2,0);o.pics=K.pics;o.errors=g.errors;return o});
write(l.pics);delete l.pics;console.log('loaded',JSON.stringify(l));assert.deepEqual(l.errors,[]);for(const k of ['stairs-supply','stairs-tower','liberty-lockup'])assert.deepEqual(l[k],[true,0],k);assert.deepEqual(l.half,[1,0]);assert.deepEqual(l.reserve,[1,1,true]);
console.log('WAR DEPOTS OK')
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,1500));process.exitCode=1}finally{await close()}

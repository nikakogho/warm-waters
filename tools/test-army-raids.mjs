// An arrest in the real city: it comes by itself, the door is broken in, somebody is led out and driven away while the player looks on;
// then the guards are taken down at the truck, on the walk, before anybody is led out, and with somebody taken from the pavement, and the
// people set free with [E]; the last time the truck is chased and stopped.
// node tools/gpu.mjs tools/test-army-raids.mjs      Pictures: shots/raids/*.jpg
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'raid',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const r=await p.evaluate(async()=>{const g=__game;if(g.errors.length)return {errors:g.errors};
 for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush();if(!g.weapons.holstered)g.input.tap('holster');
 g.city.weather.advance((13-g.city.weather.hour+24)%24);
 const V=(...a)=>new g.THREE.Vector3(...a),P=g.player,R=g.city.armyRaids,H=g.world.groundAt,o={runs:[]},pics={};P.godMode=true;
 let spent=0,frames=0,worst=0;const up=R.update;R.update=dt=>{const t=performance.now();up(dt);if(R.scene){const k=performance.now()-t;spent+=k;frames++;worst=Math.max(worst,k)}};
 const real=g.render,step=(t,d=1/30)=>{g.render=()=>{};for(let q=0;q<t;q+=d)g.step(d,d);g.render=real};
 const subs=[],st=g.ui.subtitle,ts=g.ui.toast;g.ui.subtitle=(a,b,...r)=>{subs.push(a+': '+b);return st(a,b,...r)};g.ui.toast=(a,...r)=>{subs.push('['+a+']');return ts(a,...r)};
 const cv=document.createElement('canvas');cv.width=1280;cv.height=720;const c=cv.getContext('2d');
 const look=at=>{const e=P.eye();P.yaw=Math.atan2(e.x-at.x,e.z-at.z);P.pitch=Math.atan2(at.y-e.y,Math.hypot(at.x-e.x,at.z-e.z))};
 const pic=(name,from,at)=>{if(pics[name])return;P.teleport(V(from.x,H(from.x,from.z)+.05,from.z));look(at);step(.1);look(at);g.step(1/60,1/60);for(let k=0;k<8;k++)g.render(1/60);c.drawImage(g.renderer.domElement,0,0,1280,720);pics[name]=cv.toDataURL('image/jpeg',.9).split(',')[1]};
 const behind=(t,m,side)=>{const q=t.mesh.position.clone().addScaledVector(t.dir,-m);q.x+=side*t.dir.z;q.z-=side*t.dir.x;return q},up1=(q,h)=>q.clone().setY(q.y+h);
 const sites=R.sites().filter(q=>g.city.armyDay.occupied(q)&&R.fits(q));o.sites=sites.length;
 // wait in the street until one comes by itself
 const wait=(district,street)=>{const s=sites.find(q=>q.district===district)||sites[0],a=R.spots(s).at(2.4,-58);P.teleport(V(a.x,(Number.isFinite(a.y)?a.y:s.y)+.05,a.z));look(V(s.x,s.y+1.5,s.z));let t=0;
  // a scene of the other kind is put away until the wanted one comes. Nobody is put on the pavement before his eyes: he looks away
  while(!g.city.armyDay.calm()&&t<200){step(1,1/20);t++}t=0;
  if(street!==undefined){P.yaw+=Math.PI;for(;t<90&&!R.scene;t++){if(!R.begin(s.id,street))step(1,1/20)}step(.5);look(V(s.x,s.y+1.5,s.z))}
  for(;t<700&&!R.scene;t++)step(1,1/20);return t};
 // a truck that finds an alarm in the street drives on, as it should: only then the same run is tried again, and it is noted
 const run=(name,district,each,street,again=0)=>{const waited=wait(district,street),s=R.scene,log=[],n0=subs.length;if(!s){o.runs.push({name,waited,why:R.why,tried:R.tried});return}
  let last='',t=0,seen=true;for(;t<260&&R.scene===s;t+=.2){step(.2);if(R.scene!==s)break;if(s.phase!==last){last=s.phase;log.push(last+'@'+t.toFixed(0))}if(each(s,t)===false)break}
  if(!s.men.some(m=>m.e)&&/^drive@0( over@\d+)?$/.test(log.join(' '))&&/^alarm/.test(R.why)&&again<3){(o.passed??=[]).push(name+': '+R.why);if(R.scene===s)R.finish();return run(name,district,each,street,again+1)}
  o.runs.push({name,waited,site:s.q.id,district:s.q.district,distance:Math.round(Math.hypot(s.q.x-P.pos.x,s.q.z-P.pos.z)),log:log.join(' '),people:s.people.map(c=>c.state+(c.gone?' gone':'')),over:R.scene!==s,subs:subs.slice(n0)})};
 run('watched','vera',(s,t)=>{const q=s.q,T=s.truck,tk=T.mesh.position,door=V(q.x,q.y+1.2,q.z);
  if(s.phase==='drive'&&tk.distanceTo(s.q.truck)<26&&T.speed>1)pic('1-truck-arrives',s.p.at(3.2,-9.5),up1(tk,1.6));
  if(s.phase==='out'&&s.men.filter(m=>m.e).length>2)pic('2-out',behind(T,10,2.2),up1(s.p.via,1.2));
  if(s.phase==='enter'&&s.t>.35)pic('3-door',s.p.at(4.2,-2.4),door);
  if(s.phase==='lead'&&s.people[0].i>0)pic('4-led-out',s.p.at(4.6,-3.4),up1(s.people[0].pos,1.1));
  if(s.phase==='lead'&&s.people[0].path&&s.people[0].i>1)pic('5-to-the-truck',behind(T,11,-3),up1(s.people[0].pos,1.1));
  if(s.phase==='board'&&s.men.filter(m=>m.in).length>1)pic('6-in-the-truck',behind(T,8.6,.6),up1(tk,1.7));
  if(s.phase==='away'&&T.speed>2)pic('7-away',behind(T,12,-1.4),up1(tk,1.7))});
 const hold=()=>{g.input.set('interact',true);step(1.5);g.input.clear();step(.2)};
 const xp=()=>g.city.progression.xp,down=s=>{for(const m of s.men)if(m.e?.alive)g.ai.takedown(m.e);step(1)};
 // stands two steps from the place, looks at it, and holds the key, with the guards and their rifles lying around him
 const free=(s,name,from,at,shot)=>{const was=xp();P.teleport(V(from.x,H(from.x,from.z)+.05,from.z));look(at);step(.4);const prompt=P.promptText;hold();shot?.();step(1);o[name]={prompt,people:s.people.map(c=>c.state),xp:xp()-was};return s.people[0]};
 const tail=(s,name)=>{const T=s.truck,q=behind(T,6.6,0);return free(s,name,q,up1(behind(T,4.75,0),.9))};
 run('at the truck','mast',s=>{if(s.phase!=='board'||s.done)return;s.done=true;down(s);const c=tail(s,'truck');pic('8-freed',behind(s.truck,9.5,-2.6),up1(c.pos,1))});
 run('on the walk','rustaveli',s=>{const c=s.people[0];if(s.phase!=='lead'||s.done||!(c.i>0))return;s.done=true;down(s);const d=V(c.pos.x-s.q.dx*1.7,c.pos.y,c.pos.z-s.q.dz*1.7);free(s,'walk',d,up1(c.pos,1),()=>pic('9-freed-on-the-walk',V(c.pos.x-s.q.dx*4.6,c.pos.y,c.pos.z-s.q.dz*4.6),up1(c.pos,.8)))},false);
 run('before the door','vera',s=>{if(s.phase==='knock'&&!s.done){s.done=true;o.before=xp();down(s)}
  if(s.phase==='thanks'&&s.k===3&&s.t>.6&&!s.shown){s.shown=true;const f=s.p.at(3.6,-1.6);pic('10-thanks-at-the-door',f,V(s.q.x,s.q.y+1.2,s.q.z));o.door={people:s.people.map(c=>c.state),xp:xp()-o.before}}},false);
 run('from the pavement','liberty',s=>{const c=s.people[0];o.pavement??={street:s.street};
  if(s.phase==='stop'&&s.t>5)pic('11-from-the-pavement',s.p.at(6,-4),up1(c.pos,1.1));
  if(s.phase==='lead'&&!s.done&&c.path&&s.t>1.5){s.done=true;down(s);free(s,'pavement',V(c.pos.x-s.q.dx*1.7,c.pos.y,c.pos.z-s.q.dz*1.7),up1(c.pos,1));o.pavement.street=s.street}},true);
 run('chased','rustaveli',s=>{if(s.phase==='away'&&!s.done&&s.t>1){s.done=true;const T=s.truck,b=behind(T,-15,-3);P.teleport(V(b.x,H(b.x,b.z)+.05,b.z));look(up1(T.mesh.position,1.5));g.city.life.damageTraffic(T,30,'player');step(4);for(let i=0;i<25&&s.men.some(m=>m.in);i++)step(1);
   const chase={phase:s.phase,men:s.men.map(m=>m.e?.state||(m.in?'in':'-')),speed:T.speed};down(s);tail(s,'chase');Object.assign(o.chase,chase)}});
 // far away for a while: nothing of it may stay
 const main=g.world.uptown.roads[0],m=main[Math.floor(main.length*.05)];P.teleport(V(m[0],H(m[0],m[1])+.05,m[1]));step(60,1/20);
 o.left={scene:!!R.scene&&R.scene.phase,men:g.ai.enemies.filter(e=>e.id.startsWith('raid-')).map(e=>e.id+' '+e.state+' '+e.alive+' '+Math.round(e.pos.distanceTo(P.pos))),doors:g.city.streetDoorKit?.busy,prisoners:g.city.life.raid.truck.prisoners};
 o.cost={mean:+(spent/frames).toFixed(3),worst:+worst.toFixed(2),frames};o.errors=g.errors;return {...o,pics}});
fs.mkdirSync('shots/raids',{recursive:true});for(const [k,d] of Object.entries(r.pics||{}))fs.writeFileSync('shots/raids/'+k+'.jpg',Buffer.from(d,'base64'));delete r.pics;console.log(JSON.stringify(r,null,1));
assert.deepEqual(r.errors,[]);assert.ok(r.sites>=12);for(const q of r.runs)assert.ok(q.log,q.name+': no raid came, '+q.why);
assert.ok(r.runs[0].over&&/lead.*board.*away/.test(r.runs[0].log),'watched');
for(const k of ['truck','walk','pavement','chase']){assert.match(r[k]?.prompt||'',/cut them loose/,k+' prompt');assert.ok(r[k].people.every(s=>/free|jump|gone/.test(s))&&r[k].xp>=60,k+' '+JSON.stringify(r[k]))}
assert.ok(r.pavement.street&&r.door?.xp>=60,'pavement, door');assert.equal(r.chase.speed,0);assert.ok(r.chase.men.every(m=>m!=='in'),'guards on the bench');
assert.deepEqual(r.left.men,[]);assert.equal(r.left.prisoners,0);assert.ok(r.cost.mean<.7);
console.log('ARMY RAIDS OK')
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,1500));process.exitCode=1}finally{await close()}

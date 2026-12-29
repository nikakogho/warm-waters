// The parked row in the real city: solid, stolen from the kerb, driven, saved and loaded, back in the row on a new game; and what it costs to draw.
// node tools/gpu.mjs tools/test-parked-cars.mjs
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'parked',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const {image,...r}=await p.evaluate(async()=>{const g=__game,V=(...a)=>new g.THREE.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,H=g.city.hijack,K=H.kerb,o={};if(g.errors.length)return {errors:g.errors};
 P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush();
 g.city.weather.advance((13-g.city.weather.hour+24)%24);for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
 const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q},book=g.city.progression;
 const cv=document.createElement('canvas');cv.width=1600;cv.height=900;const c=cv.getContext('2d');let shot=0;const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(g.renderer.domElement,shot%2*800,(shot>>1)*450,800,450);shot++};
 const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
 const q=K.row.filter(a=>a.z<-380&&a.z>-480).at(0),far=K.row.find(a=>Math.hypot(a.x-q.x,a.z-q.z)>200),wall=a=>g.physics.raycast(V(a.x+Math.cos(a.yaw)*4,a.y+.6,a.z-Math.sin(a.yaw)*4),V(-Math.cos(a.yaw),0,Math.sin(a.yaw)),6);
 const beside=(a,s=1)=>{const x=a.x+Math.cos(a.yaw)*1.9*s,z=a.z-Math.sin(a.yaw)*1.9*s;P.teleport(V(x,g.world.groundAt(x,z)+.05,z));step(.1);look(V(a.x,a.y+.8,a.z));step(.3)};
 o.solid=+wall(q)?.distance.toFixed(2);o.hides=!g.physics.lineOfSight(V(q.x+Math.cos(q.yaw)*4,q.y+.6,q.z-Math.sin(q.yaw)*4),V(q.x-Math.cos(q.yaw)*4,q.y+.6,q.z+Math.sin(q.yaw)*4));
 beside(q);o.prompt=P.promptText;pic();
 // walk at it: it stops him
 I.set('forward',true);step(1.5);I.set('forward',false);const a=P.pos.clone().sub(V(q.x,q.y,q.z)).setY(0);o.stopped=+Math.abs(a.x*Math.cos(q.yaw)-a.z*Math.sin(q.yaw)).toFixed(2);
 beside(q);const rep=book.rep,cars=S.cars.length;I.set('interact',true);step(.2);I.set('interact',false);step(.3);
 o.mine=S.mine?.id===q.id;o.cost=rep-book.rep;o.added=S.cars.length-cars;o.away=S.mine?+S.mine.body.pos.distanceTo(V(q.x,q.y,q.z)).toFixed(2):null;o.open=!wall(q)||wall(q).distance>5;pic();
 const facing=()=>{const f=S.mine.body.world(V(0,0,-1),V()).sub(S.mine.body.pos);return f.x*Math.sin(q.yaw)+f.z*Math.cos(q.yaw)};o.nose=+facing().toFixed(2);
 const k=S.mine,x0=k.body.pos.clone();I.set('forward',true);I.set('left',true);step(.9);I.set('left',false);step(1.6);I.set('forward',false);o.drove=+k.body.pos.distanceTo(x0).toFixed(1);I.set('jump',true);step(2);I.set('jump',false);S.driver.leave({force:true});step(.3);
 const snap=JSON.parse(JSON.stringify(H.snapshot())),at=k.body.pos.clone();H.restore(null);g.bus.emit('reset',{});step(.2);o.back=!K.gone.has(q.id)&&!!wall(q)&&!S.cars.some(b=>b.id===q.id);
 H.restore(snap);g.bus.emit('reset',{});step(.2);const k2=S.cars.find(b=>b.id===q.id);o.loaded=k2&&+k2.body.pos.distanceTo(at).toFixed(2);o.gone=K.gone.has(q.id);
 // at most three of them on the road
 for(const b of K.row.filter(b=>b!==q&&Math.hypot(b.x-q.x,b.z-q.z)>150).filter((b,i)=>i%30===0).slice(0,5)){beside(b);H.borrow(b);step(.2);S.driver.leave({force:true});step(.2)}
 o.most=S.cars.filter(b=>b.id.startsWith('parked-')).length;
 // drawing cost on the busiest stretch, with and without
 const n=K.row[Math.floor(K.row.length*.22)];beside(n,-1);const info=g.renderer.info,z=info.reset,meshes=[];g.scene.traverse(m=>m.name?.startsWith('Parked cars')&&meshes.push(m));
 const gl=g.renderer.getContext(),px=new Uint8Array(4),cost=on=>{const T=[];for(let i=0;i<50;i++){meshes.forEach(m=>m.layers.set(on?0:31));if(i===49){info.autoReset=false;z.call(info);info.reset=()=>{}}const t=performance.now();g.render(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);T.push(performance.now()-t)}const R=[info.render.calls,info.render.triangles];info.reset=z;info.autoReset=true;return [+T.sort((a,b)=>a-b)[25].toFixed(2),...R]};
 cost(true);o.off=cost(false);o.on=cost(true);pic();return {image:cv.toDataURL('image/jpeg',.9).split(',')[1],errors:g.errors,...o}});
console.log(JSON.stringify(r));if(image){fs.mkdirSync('shots/walk',{recursive:true});fs.writeFileSync('shots/walk/parked.jpg',Buffer.from(image,'base64'))}
assert.deepEqual(r.errors,[]);assert.ok(r.solid<4&&r.hides&&r.stopped>1);assert.match(r.prompt,/steal saloon/i);
assert.ok(r.mine&&r.added===1&&r.away<1&&r.open);assert.ok(r.drove>5);assert.ok(r.back&&r.gone&&r.loaded<.6);assert.ok(r.nose>.98);assert.ok(r.most<=3);console.log('PARKED CARS OK')
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,900));process.exitCode=1}finally{await close()}

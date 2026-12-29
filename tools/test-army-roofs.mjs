// The army's roofs in the running game: up to every post with the player's own keys, a silent takedown, a shot from the street, saving,
// and the avenue past manned posts on foot and in a car, with and without snipers.
// node --no-warnings tools/gpu.mjs tools/test-army-roofs.mjs [climb|fight|look|seen|rest|walk|drive] [post,post] [story|rebel|partisan] [routine off]     pictures: shots/roofs/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const [part='climb',names='',level='rebel',routine='on']=process.argv.slice(2);
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff='+level,tag:'roofs',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const tools=()=>{const g=__game,V=(...a)=>new g.THREE.Vector3(...a),P=g.player,I=g.input,W=g.world,u=W.uptown,roofs=g.city.armyRoofs,real=g.render;
 const step=(t,d=1/60)=>{g.render=()=>{};g.step(t,d);g.render=real},H=(x,z)=>W.groundAt(x,z);
 const aim=(x,y,z)=>{const e=P.eye();P.yaw=Math.atan2(-(x-e.x),-(z-e.z));P.pitch=Math.atan2(y-e.y,Math.hypot(x-e.x,z-e.z))};
 const shots={},shot=(name,draw)=>{for(let i=0;i<10;i++){W.update(.016,.016);g.render(1/60)}const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d');x.drawImage(g.renderer.domElement,0,0,1280,720);shots[name]=c.toDataURL('image/jpeg',.88).split(',')[1]};
 // the mission's own district is free by now: the check wants the army everywhere
 const begin=(hour=13,free=false)=>{if(!free)g.city.territories.liberated=()=>false;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);step(.65);g.story.hush();g.city.weather.advance((hour-g.city.weather.hour+24)%24);if(!g.weapons.holstered)I.tap('holster');step(.6)};
 // walks with W held, the mouse turned to the next corner
 const walk=(path,r=.3,each)=>{I.set('forward',true);let bad=null;for(const [x,z] of path){let left=1500;while(Math.hypot(x-P.pos.x,z-P.pos.z)>r){if(!left--){bad={to:[x,z],at:P.pos.toArray().map(v=>+v.toFixed(2)),mode:P.mode};break}P.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);P.pitch=0;step(1/60)}each?.();if(bad)break}I.set('forward',false);step(.2);return bad};
 // a way over the roof between the things on it
 const over=(q,a,b,hide=true)=>{const front=(x,z)=>{const X=x-q.pos.x,Z=z-q.pos.z,d=Math.hypot(X,Z);return d>.9&&(-Math.sin(q.yaw)*X-Math.cos(q.yaw)*Z)/d>.1};const m=P._.move.motor,S=.5,in_=(x,z)=>{let c=false;const L=q.poly;for(let i=0,j=L.length-1;i<L.length;j=i++){const [X,Z]=L[i],[A,B]=L[j];if((Z>z)!==(B>z)&&x<(A-X)*(z-Z)/(B-Z)+X)c=!c}return c};
  const seen=new Map([['0,0',null]]),L=[[0,0]];for(let n=0;n<L.length&&n<9000;n++){const [i,j]=L[n],x=a.x+i*S,z=a.z+j*S;if(Math.hypot(x-b.x,z-b.z)<.6){const out=[[b.x,b.z]];for(let k=i+','+j;k;k=seen.get(k)){const [s,t]=k.split(',').map(Number);out.unshift([a.x+s*S,a.z+t*S])}return out}
   for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+c)+','+(j+d),X=x+c*S,Z=z+d*S;if(seen.has(k)||!in_(X,Z)||hide&&front(X,Z)&&!front(x,z)||!m.fits(V(X,q.top+.03,Z),1.78))continue;seen.set(k,i+','+j);L.push([i+c,j+d])}}return hide?over(q,a,b,false):null};
 const man=q=>{g.city.occupation.restore(null);g.ai.reset();g.bus.emit('reset');roofs.clock=[0,140,280,420,560,700].find(t=>{roofs.clock=t;return roofs.manned(q.i)});// he comes from down the road, as everybody does: men are placed before one stands under the house
  const far=u.roads.flat().map(([x,z])=>[x,z,Math.hypot(x-q.pos.x,z-q.pos.z)]).filter(r=>r[2]>70&&r[2]<225&&Number.isFinite(H(r[0],r[1]))).sort((a,b)=>Math.abs(a[2]-130)-Math.abs(b[2]-130))[0];
  P.yaw=0;P.teleport(V(far[0],H(far[0],far[1])+.05,far[1]));for(let i=0;i<20&&!q.e;i++){P.yaw+=1.3;step(.4,1/30)}
  P.teleport(V(q.way.path[0][0],H(...q.way.path[0])+.05,q.way.path[0][1]));step(.4,1/30);return q.e};
 const climb=q=>{const w=q.way,k=W.markers.climbs.find(c=>c.roofPost===q.id);let [x,z]=w.path[0];P.teleport(V(x,H(x,z)+.05,z));step(.3);
  if(w.kind==='route'){const i=w.path.reduce((b,s,n)=>Math.hypot(s[0]-q.pos.x,s[1]-q.pos.z)<Math.hypot(w.path[b][0]-q.pos.x,w.path[b][1]-q.pos.z)?n:b,0);const bad=walk(w.path.slice(1,i+1));return bad&&{route:bad}}
  let bad=walk([...w.path.slice(1),...(k?[[k.bottom.x,k.bottom.z]]:[])]);if(bad)return bad;if(!k)return null;
  aim(k.rungs.first.x,P.eye().y,k.rungs.first.z);step(.5);const prompt=P.promptText;I.tap('interact');step(.2);if(P.mode!=='climb')return {prompt,at:P.pos.toArray()};
  I.set('forward',true);for(let i=0;i<900&&P.mode==='climb';i++)step(1/60);I.set('forward',false);step(.5);return P.mode==='walk'&&Math.abs(P.pos.y-q.top)<.1?null:{mode:P.mode,at:P.pos.toArray(),top:q.top}};
 return {g,V,P,I,W,u,H,roofs,step,aim,shot,shots,begin,walk,over,man,climb,ai:g.ai}};
const run=(fn,...a)=>p.evaluate(`(${fn})(...${JSON.stringify(a)})`);p.on('console',m=>/^@/.test(m.text())&&console.log(m.text()));
let failed=false;const save=s=>{fs.mkdirSync('shots/roofs',{recursive:true});for(const [k,v] of Object.entries(s||{}))fs.writeFileSync(`shots/roofs/${k}.jpg`,Buffer.from(v,'base64'))};
try{await ready();await p.evaluate(`window.__t=(${tools})();0`);const pick=names?names.split(','):null;
 if(part==='climb'){
  const r=await run(names=>{const {g,P,step,roofs,begin,climb,over,walk,man,shot,shots,aim}=__t;let t0=performance.now();const note=k=>{console.log('@',k,((performance.now()-t0)/1000).toFixed(1)+' s');t0=performance.now()};begin();note('begin');const out=[];P.godMode=true;const hp=P.health;
   for(const q of roofs.posts){if(names&&!names.includes(q.id))continue;const e=man(q);note(q.id+' manned');const row={id:q.id,manned:!!e,mate:!!q.mate};
    row.bad=climb(q);note(q.id+' up');row.up=+(P.pos.y-q.top).toFixed(2);
    if(!row.bad&&e){const f=[-Math.sin(q.yaw),-Math.cos(q.yaw)],L=over(q,P.pos,{x:e.pos.x-f[0]*1.3,z:e.pos.z-f[1]*1.3});if(!L)row.bad='no way over the roof';else{g.input.tap('crouch');step(.4);row.log=[];row.bad=walk(L,.35,()=>{for(const k of [q.e,q.mate])if(k&&(k.state!=='post'||k.awareness>.1)&&row.log.length<3)row.log.push([k.type,k.state,+(k.intruder||0).toFixed(1),+P.pos.distanceTo(k.pos).toFixed(1)+' m',k.away?'break':''].join(' '))});aim(e.pos.x,e.pos.y+1.2,e.pos.z);step(.3);row.behind=+P.pos.distanceTo(e.pos).toFixed(2);row.prompt=P.promptText;row.alert=g.ai.alert;row.state=e.state;row.mateState=q.mate?.state;row.feet=+(e.pos.y-q.top).toFixed(3);shot('back-'+q.id);if(P.crouched)g.input.tap('crouch');step(.3)}note(q.id+' behind')}
    out.push(row)}
   return {out,hurt:hp-P.health,errors:g.errors,shots}},pick);
  const {shots,...s}=r;save(shots);console.log(JSON.stringify(s).replace(/\},\{/g,'},\n{'));assert.deepEqual(r.errors,[]);assert.equal(r.hurt,0);
  for(const q of r.out){assert.ok(!q.bad,q.id+' '+JSON.stringify(q.bad));assert.ok(q.manned,q.id+' empty');assert.equal(q.state,'post',q.id+' noticed');assert.notEqual(q.alert,'combat',q.id);/* a comrade beside him may look round */assert.ok(Math.abs(q.feet)<.04,q.id+' feet');assert.match(q.prompt||'',/Takedown/i,q.id)}
 }
 if(part==='look'){
  const r=await run(names=>{const {g,V,P,H,step,roofs,begin,man,shot,shots,aim,u}=__t;begin();P.godMode=true;const out={};
   for(const q of roofs.posts){if(names&&!names.includes(q.id))continue;man(q);const w=q.way,[x,z]=w.path[0];
    if(w.kind!=='route'){P.teleport(V(x,H(x,z)+.05,z));aim(w.foot.x,w.foot.y+3.4,w.foot.z);step(.4);aim(w.foot.x,w.foot.y+3.4,w.foot.z);shot('way-'+q.id)}
    // from the far pavement, where the road is widest in front of him
    let best=null;for(const r of u.roads)for(let i=1;i<r.length;i++)for(let t=0;t<1;t+=.1){const X=r[i-1][0]+(r[i][0]-r[i-1][0])*t,Z=r[i-1][1]+(r[i][1]-r[i-1][1])*t,d=Math.hypot(X-q.pos.x,Z-q.pos.z);if(d>38&&d<70&&g.physics.lineOfSight(V(q.pos.x,q.top+1.5,q.pos.z),V(X,H(X,Z)+1.7,Z))){const s=Math.abs(d-48);if(!best||s<best[0])best=[s,X,Z,d]}}
    if(best){P.teleport(V(best[1],H(best[1],best[2])+.05,best[2]));aim(q.pos.x,q.top+.6,q.pos.z);step(.5);aim(q.pos.x,q.top+.6,q.pos.z);out[q.id]=[+best[3].toFixed(0),!!q.e?.alive,q.e?.actor.root.visible,q.e&&g.physics.lineOfSight(P.eye(),q.e.eye)];shot('street-'+q.id)}}
   // the cost: script of the posts per frame (the men themselves count with the other soldiers)
   const q=roofs.posts.find(q=>q.id==='metro');man(q);let ms=0,n=0,worst=0;const real=roofs.update;roofs.update=dt=>{const t=performance.now();real(dt);const d=performance.now()-t;ms+=d;n++;worst=Math.max(worst,d)};step(20);roofs.update=real;
   out.cost={ms:+(ms/n).toFixed(4),worst:+worst.toFixed(2),frames:n};
   // at night, and when the district is free again
   g.city.weather.advance((22.5-g.city.weather.hour+24)%24);for(const id of ['theatre','yard']){const q=roofs.posts.find(q=>q.id===id);man(q);const w=q.way,[x,z]=w.path[0];P.teleport(V(x,H(x,z)+.05,z));aim(w.foot.x,w.foot.y+3,w.foot.z);step(.6);aim(w.foot.x,w.foot.y+3,w.foot.z);shot('night-'+id)}
   g.city.weather.advance(14.5);g.city.territories.liberated=()=>true;const f=roofs.posts.find(q=>q.id==='garden');g.ai.reset();g.bus.emit('reset');P.teleport(V(f.pos.x+Math.sin(f.yaw)*4,f.top+.05,f.pos.z+Math.cos(f.yaw)*4));step(1);aim(f.flag.x,f.top+1.5,f.flag.z);step(.3);shot('free-garden');out.free=f.free;
   return {out,errors:g.errors,shots}},pick);save(r.shots);console.log(JSON.stringify(r.out),r.errors)
 }
 // Is he really on the screen? The pixels that change when his body is left out of the picture, near and at the end of his sight
 if(part==='seen'){
  const r=await run(names=>{const {g,V,P,H,W,step,roofs,begin,man,shots,aim,u}=__t;begin();P.godMode=true;const out={},gl=g.renderer.domElement,c=document.createElement('canvas');c.width=gl.width;c.height=gl.height;const x=c.getContext('2d',{willReadFrequently:true});
   for(const q of roofs.posts){if(names&&!names.includes(q.id))continue;man(q);const row=out[q.id]=[];
    for(const want of [48,120]){let best=null;for(const r of u.roads)for(let i=1;i<r.length;i++)for(let t=0;t<1;t+=.05)for(const o of [0,8,-8]){const L=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]),X=r[i-1][0]+(r[i][0]-r[i-1][0])*t+(r[i][1]-r[i-1][1])/L*o,Z=r[i-1][1]+(r[i][1]-r[i-1][1])*t-(r[i][0]-r[i-1][0])/L*o,d=Math.hypot(X-q.pos.x,Z-q.pos.z);if(d<130&&Number.isFinite(H(X,Z))&&g.physics.lineOfSight(V(q.pos.x,q.top+1.64,q.pos.z),V(X,H(X,Z)+1.7,Z))&&(!best||Math.abs(d-want)<best[0]))best=[Math.abs(d-want),X,Z,d]}
     if(!best||!q.e?.alive){row.push('none');continue}
     P.teleport(V(best[1],H(best[1],best[2])+.05,best[2]));step(.4);const e=q.e,look=()=>{g.camera.lookAt(e.pos.x,e.pos.y+1.3,e.pos.z);g.camera.updateMatrixWorld(true)};look();for(let i=0;i<8;i++){W.update(.016,.016);look();g.render(1/60)}
     // the picture shivers from frame to frame (its edges are smoothed over time): compare the mean of sixteen
     const grab=()=>{let sum;for(let k=0;k<16;k++){look();g.render(0);x.drawImage(gl,0,0);const a=e.eye.clone().project(g.camera),X=(a.x+1)/2*c.width,Y=(1-a.y)/2*c.height,q=x.getImageData(X-40|0,Y-40|0,80,100).data;sum??=new Float32Array(q.length);for(let i=0;i<q.length;i++)sum[i]+=q[i]/16}return sum},diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)n++;return n};
     grab();const a=grab(),b=grab();e.actor.root.visible=false;grab();const d=grab();e.actor.root.visible=true;
     row.push({m:+best[3].toFixed(0),pixels:diff(b,d),noise:diff(a,b)});
     const f=g.camera.fov;g.camera.fov=want===48?14:7;g.camera.updateProjectionMatrix();look();g.render(0);g.render(0);const k=document.createElement('canvas');k.width=960;k.height=540;k.getContext('2d').drawImage(gl,0,0,960,540);shots['zoom-'+q.id+'-'+want]=k.toDataURL('image/jpeg',.88).split(',')[1];g.camera.fov=f;g.camera.updateProjectionMatrix()}}
   return {out,size:[c.width,c.height],errors:g.errors,shots}},pick);save(r.shots);console.log(r.size,JSON.stringify(r.out).replace(/\],/g,'],\n'));assert.deepEqual(r.errors,[])
 }
 // his break: to the stool under the net, a smoke, and back behind the sandbags
 if(part==='rest'){
  const r=await run(names=>{const {g,V,P,step,roofs,begin,man,shot,shots,aim}=__t;begin();P.godMode=true;const out={};
   for(const q of roofs.posts){if(!(names||['metro','station']).includes(q.id))continue;const e=man(q),o=out[q.id]={};if(!e){o.empty=true;continue}
    P.teleport(V(q.pos.x+Math.sin(q.yaw)*5.5,q.top+.05,q.pos.z+Math.cos(q.yaw)*5.5));let t=0;for(;t<200&&!e.resting;t++)step(1,1/30);o.after=t;o.sits=!!e.resting;step(9.5,1/30);aim(e.pos.x,e.pos.y+.9,e.pos.z);step(.1,1/30);o.off=+Math.hypot(e.pos.x-q.rest.x,e.pos.z-q.rest.z).toFixed(2);o.feet=+(e.pos.y-q.top).toFixed(3);shot('rest-'+q.id);
    for(t=0;t<120&&(e.resting||e.away);t++)step(1,1/30);step(3,1/30);o.back=+Math.hypot(e.pos.x-q.pos.x,e.pos.z-q.pos.z).toFixed(2);o.state=e.state}
   return {out,errors:g.errors,shots}},pick);save(r.shots);console.log(JSON.stringify(r.out));assert.deepEqual(r.errors,[]);for(const o of Object.values(r.out))assert.ok(o.sits&&o.off<.9&&o.back<.5&&Math.abs(o.feet)<.04)
 }
 if(part==='fight'){
  const r=await run(()=>{const {g,V,P,I,H,step,roofs,begin,climb,over,walk,man,shot,shots,aim,ai,W}=__t,o={};begin();P.godMode=true;const by=id=>roofs.posts.find(q=>q.id===id);
   const body=e=>{const p=e.actor.rag.p;let lo=1e9,hi=-1e9;for(let i=0;i<15;i++){lo=Math.min(lo,p[i*3+1]);hi=Math.max(hi,p[i*3+1])}return [lo,hi,p[0],p[2]].map(v=>+v.toFixed(3))};
   // from behind, with F
   {const q=by('garden'),e=man(q),f=[-Math.sin(q.yaw),-Math.cos(q.yaw)];o.climb=climb(q);I.tap('crouch');step(.4);o.walk=walk(over(q,P.pos,{x:e.pos.x-f[0]*1.3,z:e.pos.z-f[1]*1.3})||[],.35);aim(e.pos.x,e.pos.y+1.2,e.pos.z);step(.2);o.prompt=P.promptText;I.tap('melee');step(3);
    o.down=!e.alive;o.quiet=[g.ai.alert,!!g.city.occupation.wanted];step(6);const a=body(e);step(5);const b=body(e);o.body={top:q.top,first:a,later:b,done:e.actor.rag.done};
    walk([[e.actor.rag.p[0]-f[0]*.9,e.actor.rag.p[2]-f[1]*.9]],.6);step(.5);o.loot=P.promptText;shot('body-garden');I.set('interact',true);I.tap('interact');step(1);I.set('interact',false);step(1.5);o.taken=[g.weapons.current?.id,g.weapons.current?.mag];
    if(!P.crouched)I.tap('crouch');step(.3);
    // he takes the empty post himself
    o.own=walk(over(q,P.pos,q.pos)||[[q.pos.x,q.pos.z]],.4);if(P.crouched)I.tap('crouch');step(.5);aim(...(t=>[t[0],H(...t)+1,t[1]])(__t.u.along(g.world.uptown.roads[0],2760,0)));step(.2);shot('own-garden');
    const s=roofs.snapshot();o.saved=s.men['roof-garden'];step(60,1/20);o.empty=!q.e;o.dead=e.id}
   // from the street
   {const q=by('station'),e=man(q);let best=null;for(const r of __t.u.roads)for(let i=1;i<r.length;i++)for(let t=0;t<1;t+=.1){const X=r[i-1][0]+(r[i][0]-r[i-1][0])*t,Z=r[i-1][1]+(r[i][1]-r[i-1][1])*t,d=Math.hypot(X-q.pos.x,Z-q.pos.z);if(d>30&&d<60&&g.physics.lineOfSight(V(q.pos.x,q.top+1.5,q.pos.z),V(X,H(X,Z)+1.7,Z))&&(!best||d<best[2]))best=[X,Z,d]}
    P.teleport(V(best[0],H(best[0],best[1])+.05,best[1]));step(.3);if(g.weapons.holstered)I.tap('holster');step(1.2);let n=0;
    for(;n<12&&e.alive;n++){aim(e.eye.x,e.eye.y-.25,e.eye.z);I.set('aim',true);step(.5);aim(e.eye.x,e.eye.y-.25,e.eye.z);I.set('fire',true);step(.12);I.set('fire',false);step(.4)}I.set('aim',false);step(8);
    o.shot={gun:g.weapons.current?.id,holstered:g.weapons.holstered,mag:g.weapons.current?.mag,eyes:g.physics.lineOfSight(P.eye(),e.eye),m:+best[2].toFixed(0),rounds:n,down:!e.alive,alert:g.ai.alert,top:q.top,body:e.actor.rag?body(e):null,health:+e.health.toFixed(0),state:e.state}}
   P.health=100;g.ai.reset();g.city.occupation.restore(null);step(2);o.kept=g.city.save();o.errors=g.errors;return {o,shots}});
  save(r.shots);const o=r.o;console.log(JSON.stringify(o));assert.deepEqual(o.errors,[]);assert.ok(!o.climb&&!o.walk&&o.down&&o.quiet[0]==='calm'&&!o.quiet[1],'takedown');
  const b=o.body;assert.ok(b.first[0]>b.top-.12&&b.later[0]>b.top-.12,'sinks');assert.ok(Math.hypot(b.first[2]-b.later[2],b.first[3]-b.later[3])<.05,'creeps');assert.ok(o.empty&&o.saved.hp===0);assert.ok(o.shot.down&&o.kept);
  await p.reload();await ready();await p.evaluate(`window.__t=(${tools})();0`);
  const l=await run(()=>{const {g,V,P,step,roofs}=__t;step(1);const s=roofs.snapshot().men;const q=roofs.posts.find(q=>q.id==='garden');P.teleport(V(q.way.path[0][0],q.way.foot.y+.1,q.way.path[0][1]));for(let i=0;i<12;i++){P.yaw+=1.3;step(.5,1/30)}return {men:s,here:!!q.e,errors:g.errors}});console.log('loaded',JSON.stringify(l));assert.equal(l.men['roof-garden']?.hp,0);assert.ok(!l.here);
 }
 if(part==='walk'||part==='drive'){
  const r=await run((part,names,routine)=>{const {g,V,P,I,H,u,step,roofs,begin}=__t;begin();P.godMode=true;const real=roofs.update,out={},S=g.vehicles;
   if(routine==='off')g.city.armyRoutine.update=()=>{};   // only the roofs differ between the two passes then
   const where=q=>{let b=[1e9];u.roads.forEach((r,k)=>{let s=0;for(let i=1;i<r.length;i++){const l=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);for(let t=0;t<l;t+=2){const d=Math.hypot(r[i-1][0]+(r[i][0]-r[i-1][0])*t/l-q.pos.x,r[i-1][1]+(r[i][1]-r[i-1][1])*t/l-q.pos.z);if(d<b[0])b=[d,k,s+t]}s+=l}});return b};
   const heard=[];for(const k of ['alert','enemy:alert','ai:sighting','city:heat'])g.bus.on(k,e=>heard.push([k,e.level??'',e.enemy?.id??e.enemyId??'']));g.bus.on('shot',e=>e.by==='enemy'&&heard.push(['enemy shot','','']));
   for(const on of [false,true]){const row=out[on?'with':'without']={metres:0,seconds:0,posts:0,sawHim:0,health:0,events:[],by:{}};
    for(const q of roofs.posts){if(names&&!names.includes(q.id))continue;const [,k,mid]=where(q),road=u.roads[k];roofs.update=on?real:()=>{};g.city.occupation.restore(null);g.ai.reset();g.bus.emit('reset');roofs.clock=[0,140,280,420,560,700].find(t=>{roofs.clock=t;return roofs.manned(q.i)});
     const reach=part==='walk'?75:150;let s=Math.max(12,mid-reach),off=part==='walk'?10.6:5.4;const at=(m,o=off)=>u.along(road,m,o),[x,z]=at(s),[a,b]=at(s+6);P.teleport(V(x,H(x,z)+.05,z));P.yaw=Math.atan2(x-a,z-b);step(1.5,1/30);heard.length=0;const hp=P.health;let car;
     if(part==='drive'){for(const t of g.city.life.traffic){t.captured=true;t.mesh.position.set(1e6,-1e4,1e6)}car=S.adopt({id:'roof-test',paint:'sedan',label:'Saloon',taken:true,pos:V(x,H(x,z)+.1,z),yaw:Math.atan2(x-a,z-b)});S.driver.enter(car);step(1.5,1/30)}
     let t=0,saw=0,still=0,was=P.pos.clone();const end=mid+reach;
     while(s<end&&t<90){
      if(part==='walk'){const [X,Z]=at(s+2.5);P.yaw=Math.atan2(P.pos.x-X,P.pos.z-Z);I.set('forward',true);step(1/15,1/30);while(Math.hypot(at(s+1)[0]-P.pos.x,at(s+1)[1]-P.pos.z)<Math.hypot(at(s)[0]-P.pos.x,at(s)[1]-P.pos.z)&&s<end)s+=.5;still=P.pos.distanceTo(was)<.1?still+1:0;was.copy(P.pos);if(still>12){s+=4;const [X,Z]=at(s);P.teleport(V(X,H(X,Z)+.05,Z));still=0;row.hops=(row.hops||0)+1}}
      else{const B=car.body;s=[...Array(41)].map((_,i)=>s-2+i*.25).map(m=>{const [X,Z]=at(m);return [Math.hypot(X-B.pos.x,Z-B.pos.z),m]}).sort((m,n)=>m[0]-n[0])[0][1];const [X,Z]=at(s+12),f=B.world(V(0,0,-1),V()).sub(B.pos),e=Math.atan2(f.x*(Z-B.pos.z)-f.z*(X-B.pos.x),f.x*(X-B.pos.x)+f.z*(Z-B.pos.z)),v=Math.hypot(B.vel.x,B.vel.z);I.set('left',e<-.03);I.set('right',e>.03);I.set('forward',v<9.5);I.set('back',v>11);step(1/30,1/30)}
      t+=part==='walk'?1/15:1/30;if(q.e?.alive&&g.physics.lineOfSight(q.e.eye,P.eye()))saw+=part==='walk'?1/15:1/30}
     for(const k of ['forward','back','left','right'])I.set(k,false);if(car){S.driver.leave({force:true});for(const t of g.city.life.traffic)t.captured=false}
     row.metres+=Math.round(s-Math.max(12,mid-reach));row.seconds+=Math.round(t);if(q.e)row.posts++;row.sawHim+=Math.round(saw);row.health+=hp-P.health;for(const h of heard)row.events.push(q.id+' '+h.join(' '));if(heard.length)row.by[q.id]=heard.length}}
   return {...out,errors:g.errors}},part,pick,routine);fs.writeFileSync(`shots/roofs-${part}-${level}.json`,JSON.stringify(r));console.log(level,JSON.stringify(r,null,1));assert.deepEqual(r.errors,[])
 }
 console.log('ARMY ROOFS OK',part)
}catch(e){failed=true;console.log('FAILED',String(e.stack||e).slice(0,1500));process.exitCode=1}finally{await close()}

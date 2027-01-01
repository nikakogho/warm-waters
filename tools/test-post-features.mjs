// The one thing of its own at each street post, in the running game (city/post-features.js): real soldiers, real paths, real prompts.
// node --no-warnings tools/gpu.mjs tools/test-post-features.mjs [all|play|look|save] [outpost,outpost]     pictures: shots/post-features/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';import sharp from 'sharp';
const [part='play',names='']=process.argv.slice(2),pick=names?names.split(','):null,dir='shots/post-features';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'pfeat',args:['--ww-hidden','--mute-audio']});
const run=(fn,a)=>p.evaluate(`(${fn})(${JSON.stringify(a??null)})`);let failed=false;
const tools=()=>{const g=__game,V=(...a)=>new g.THREE.Vector3(...a),P=g.player,I=g.input,W=g.world,u=W.uptown,O=g.city.warOutposts,F=g.city.postFeatures,real=g.render;
 const step=(t,d=1/60)=>{g.render=()=>{};g.step(t,d);g.render=real},H=(x,z)=>W.groundAt(x,z),post=id=>O.posts.find(f=>f.id===id),men=id=>O.garrison(id).map(m=>m.e).filter(e=>e?.alive);
 const hour=h=>{g.city.weather.advance((h-g.city.weather.hour+24)%24);step(.1)},aim=q=>{const e=P.eye();P.yaw=Math.atan2(-(q.x-e.x),-(q.z-e.z));P.pitch=Math.atan2(q.y-e.y,Math.hypot(q.x-e.x,q.z-e.z))};
 const to=q=>{P.teleport(V(q.x,(q.y===undefined?H(q.x,q.z):W.groundAt(q.x,q.z)-q.y>2?q.y:H(q.x,q.z))+.05,q.z));step(.3)};
 // from far off with the back turned, so that the men are there as in a real approach
 const arrive=(id,at)=>{g.ai.reset();g.bus.emit('reset');step(.3);g.story.hush();const s=post(id).site,far=u.roads.flat().map(([x,z])=>[x,z,Math.hypot(x-s.x,z-s.z)]).filter(r=>r[2]>95&&r[2]<170).sort((a,b)=>a[2]-b[2])[0];
  if(far){to({x:far[0],z:far[1]});for(let i=0;i<8;i++){P.yaw+=1.3;step(.45,1/30)}}to(at||s.P(0,17));step(2);return men(id)};
 const hold=t=>{I.set('interact',true);I.tap('interact');step(t);I.set('interact',false);step(.1)};
 for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);step(.65);g.story.hush();P.godMode=true;if(!g.weapons.holstered)I.tap('holster');step(.5);
 return {g,V,P,I,W,u,H,O,F,post,men,step,hour,aim,to,arrive,hold,F}};
const start=async()=>{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});await p.evaluate(`window.__t=(${tools})();0`)};
const POSTS=['liberty-outpost-1','liberty-outpost-2','liberty-outpost-3','rustaveli-outpost-1','rustaveli-outpost-2','rustaveli-outpost-3','rustaveli-outpost-4','vera-outpost-1','vera-outpost-2','mast-outpost-1','mast-outpost-2'];
// where the player stands to use it, and where he waits afterwards; metres in the lot
const STAND={'liberty-outpost-1':[7.4,-4.8],'liberty-outpost-2':[-.35,-4.5],'liberty-outpost-3':[-16,13],'rustaveli-outpost-1':[8.1,-1.7],'rustaveli-outpost-2':[-16,3.4],'rustaveli-outpost-3':[-3,32.6],'rustaveli-outpost-4':[8.5,.9],'vera-outpost-1':[8.6,-7.3],'vera-outpost-2':[4.9,-6.2],'mast-outpost-1':[-7.6,-6.7],'mast-outpost-2':[-9.4,8]};
const HIDE={'liberty-outpost-1':[12,-2.5],'liberty-outpost-2':[3,-17],'rustaveli-outpost-1':[10.5,3.6],'rustaveli-outpost-4':[22,-9],'vera-outpost-1':[14,-9],'vera-outpost-2':[14,-11],'mast-outpost-1':[-7.6,-9.5],'mast-outpost-2':[-20,7]};
try{await start();const ids=pick||POSTS;
 if(part==='play'||part==='all'){
  const out=[];
  for(const id of ids)for(const at of id==='rustaveli-outpost-2'?[13.05,1.2]:[13,1.3]){
   const o=await run(([id,at,stand,hide])=>{const {g,P,V,H,O,F,post,men,step,hour,aim,to,arrive,hold}=__t,s=post(id).site,q=F.list.find(q=>q.id===id),say=[],row={id,kind:q.kind,hour:at};hour(at);
    const all=arrive(id,s.P(0,hide&&hide[1]<0?-24:30));row.men=all.length;row.asleep=all.filter(e=>e.asleep).length;const seen=[],off=g.bus.on('ai:sighting',e=>seen.push(e.enemyId.slice(-1))),toast=g.ui.toast;g.ui.toast=(t,...a)=>{say.push(t);toast.call(g.ui,t,...a)};
    const from=new Map(all.map(e=>[e,e.pos.clone()]));
    const at2=s.P(...stand);
    if(q.kind==='meal'){to(at2)}
    else if(q.kind==='horn'){to(at2);aim(V(q.car.x,q.car.y+1.1,q.car.z));P.pitch-=.1;g.input.set('throwRock',true);step(.4);row.prompt=P.promptText;g.input.set('throwRock',false);step(1.2);if(q.state==='set'&&!q.calls){row.missed=true}}
    else{
     to(at2);aim(q.at.clone().setY((q.kind==='radio'?q.at.y:q.at.y+1)));step(.25);row.prompt=P.promptText;hold(1);
     if(q.kind==='radio'){to(s.P(-7,-13));step(.4);row.refused=P.promptText;to(s.P(-12,3));P.pitch=-.3;P.yaw=1;step(.3);row.put=P.promptText;g.input.tap('interact');step(.3);row.down=q.state}
     if(hide)to(s.P(...hide))
    }
    row.after=q.state;const went=new Map();let most=0,near=99,here=0,away=0,nap=0,longest=0,turned=0,napper=null;const states=new Set([q.state]);
    for(let i=0;i<360;i++){step(.5,1/30);states.add(q.state);
     const heads=q.kind==='horn'?/investigate|search|combat|alarm/:/suspicious|investigate|search|combat|alarm/,busy=men(id).filter(e=>e===q.man||heads.test(e.state));if(q.kind==='horn')turned=Math.max(turned,men(id).filter(e=>e.state==='suspicious').length);most=Math.max(most,busy.length);for(const e of busy)went.set(e.id.slice(-1),e);
     if(q.man&&q.foot){near=Math.min(near,Math.hypot(q.man.pos.x-q.foot.x,q.man.pos.z-q.foot.z));if(q.job?.phase==='stay'||q.man.phase==='look'&&q.man.state==='investigate')here+=.5}
     if(q.man){away+=.5;longest=Math.max(longest,q.man.pos.distanceTo(from.get(q.man)))}if(q.nap){napper=q.nap.e.id;if(q.nap.e.asleep)nap+=.5}
     if(!q.man&&!q.nap&&i>60&&q.state!=='off'&&(q.kind!=='meal'||here))break}
    // back in their places: who is not, how far off, and how long it takes them
    const off2=()=>men(id).filter(e=>!(e.route.length>1||Math.hypot(e.pos.x-e.home.x,e.pos.z-e.home.z)<3.5)).map(e=>[e.id.slice(-1),e.type,e.state,+Math.hypot(e.pos.x-e.home.x,e.pos.z-e.home.z).toFixed(1),!!e.path,went.has(e.id.slice(-1))||e.id===napper]);
    step(12,1/30);row.late=off2();for(row.settle=12;row.settle<60&&off2().length;row.settle++)step(1,1/30);row.stuck=off2();
    Object.assign(row,{went:[...went.keys()],most,near:+near.toFixed(1),here,away,far:+longest.toFixed(0),nap:nap||undefined,turned:turned||undefined,states:[...states],calls:q.calls,end:men(id).map(e=>e.state+(e.asleep?' asleep':'')),home:!row.stuck.length,alert:g.ai.alert,seen,say:say.filter(t=>!/Army post|Checkpoint/.test(t))});g.ui.toast=toast;off?.();return row},[id,at,STAND[id],HIDE[id]]);
   out.push(o);console.log(JSON.stringify(o))
  }
  const errors=await p.evaluate(()=>__game.errors);console.log('errors',errors);assert.deepEqual(errors,[]);
  for(const o of out){const w=o.id+' at '+o.hour+' ';assert.equal(o.most,o.kind==='clock'?0:1,w+'men at once');assert.ok(o.went.length<=1,w+'men in all');assert.ok(o.kind==='clock'?o.nap>60:o.near<4&&o.here>0,w+'did not get there');assert.equal(o.alert,'calm',w);assert.ok(o.home,w+'not back in his place')}
 }
 if(part==='save'||part==='all'){
  // reload in the middle of everything: all of it fresh, nobody gone, nothing left on
  const r=await run(ids=>{const {g,F,men,arrive,step,post}=__t,out=[];for(const id of ids){const q=F.list.find(q=>q.id===id);arrive(id);if(q.kind==='horn')q.hit=true;else if(q.kind!=='meal')F.use(id);step(4);const mid=q.state,n=men(id).length,doc=JSON.parse(JSON.stringify(g.city.warOutposts.snapshot()));g.city.warOutposts.restore(doc);g.ai.reset();g.bus.emit('reset');step(1);const again=arrive(id).length;out.push([id,mid,q.state,!!q.man,n,again])}return {out,errors:g.errors}},ids);
  for(const o of r.out)console.log(JSON.stringify(o));assert.deepEqual(r.errors,[]);for(const [id,mid,end,man,n,again] of r.out){assert.equal(end,'set',id);assert.ok(!man&&n===again,id)}
 }
 if(part==='look'||part==='all'){
  // camera and target in the lot, metres: before, set off, freed
  const V={'liberty-outpost-1':[[[9.4,-5,1.65],[6.9,-3.3,1]],[[-1,14.5,2],[-8.5,14,.4],12]],
   'liberty-outpost-2':[[[-1.4,-5.4,1.6],[-.2,-3.3,.9]],[[-9.4,6.4,1.7],[-12.4,3,.6],3]],
   'liberty-outpost-3':[[[-4.6,9,1.7],[-9,6.2,.9]],[[-4.6,4.2,1.8],[-10,6.8,1.1],1]],
   'rustaveli-outpost-1':[[[8.6,1.6,1.7],[7,-3.4,1.8]],[[10.6,5.5,1.9],[2,-1.5,1.6],3]],
   'rustaveli-outpost-2':[[[-9.6,9.6,1.7],[-12.6,6,.9]],[[-8.6,8.6,1.7],[-11.9,5.7,.9],3]],
   'rustaveli-outpost-3':[[[-1.4,34.2,1.7],[-3.2,31,1.4]],[[-2.4,3.4,2.1],[1.1,-.2,1.1],7]],
   'rustaveli-outpost-4':[[[9.6,2.2,1.65],[6.9,.6,1.25]],[[-23,6.4,1.8],[-29,10,.9],40]],
   'vera-outpost-1':[[[6,-7.9,1.5],[8.5,-5.8,.3]],[[-4.2,-8.4,1.7],[-7.9,-5.9,.8],10]],
   'vera-outpost-2':[[[5.6,-8.2,1.7],[3.2,-4.2,.6]],[[7.6,-8.2,1.7],[2,-4,1.2],12]],
   'mast-outpost-1':[[[-5.2,-7.6,1.7],[-8.4,-5.3,2.3]],[[.6,.9,2.1],[3.6,.9,.6],45]],
   'mast-outpost-2':[[[-6.6,11,1.7],[-8.6,8.2,1.1]],[[-5,11,1.7],[-7.6,8.4,1.1],9]]};
  fs.mkdirSync(dir,{recursive:true});
  for(const id of ids){const [a,b]=V[id];
   const shots=await run(([id,a,b])=>{const {g,P,V,H,O,F,W,post,men,step,hour,arrive,to}=__t,s=post(id).site,q=F.list.find(q=>q.id===id),out=[],real=g.render;
    const cam=([m,n,up],[k,l,h])=>{const c=s.P(m,n,up),t=s.P(k,l,h),hide=[];for(const o of g.camera.children)if(o.visible){o.visible=false;hide.push(o)}
     for(let i=0;i<16;i++){W.update(.016,.016);g.camera.position.copy(c);g.camera.lookAt(t);g.camera.updateMatrixWorld(true);g.render(1/60)}
     const k2=document.createElement('canvas');k2.width=960;k2.height=540;k2.getContext('2d').drawImage(g.renderer.domElement,0,0,960,540);out.push(k2.toDataURL('image/jpeg',.9).split(',')[1]);for(const o of hide)o.visible=true};
    const lamp=q.kind==='lamp';hour(lamp?1.5:13.05);arrive(id,s.P(0,30));to(s.P(a[0][0]*2.2,a[0][1]*2.2));if(q.kind==='meal')q.t=0;step(.5);cam(...a);
    if(q.kind==='meal')q.t=74;else if(q.kind==='horn')q.hit=true;else F.use(id);
    if(q.kind==='radio'){to(s.P(-12,3));P.yaw=1;step(.4);F.put(id);to(s.P(3,-22))}
    // the moment he is there, or so many seconds in
    let t=0;while(t<b[2]){step(.25,1/30);t+=.25}if(!/clock|smoke|lamp/.test(q.kind))for(let i=0;i<200&&!(q.job?.phase==='stay'||q.man?.phase==='look'&&q.man.state==='investigate')&&(q.man||q.state!=='set');i++)step(.25,1/30);if(q.kind==='horn'){for(let i=0;i<20&&!q.blink;i++)step(.05)}else step(.6,1/30);out.state=[q.state,q.job?.phase||q.man?.phase||''];cam(b[0],b[1]);const state=out.state;
    hour(lamp?1.5:13);for(const m of O.garrison(id)){m.hp=0;if(m.e){m.e.alive=false;m.e.actor.root.visible=false}}step(.6);O.capture(id);step(4,1/30);g.story.hush();cam(...(lamp?[[13,9,2.2],[-1,0,3.4]]:q.kind==='smoke'?[[6,-9.5,1.8],[2.4,-4,1]]:q.kind==='barrel'?[[9.4,3.4,1.7],[6.6,1,.7]]:q.kind==='horn'?[[-5.4,2,1.7],[-9.3,5.2,.9]]:q.kind==='meal'?[[-7.6,9.4,1.7],[-10.8,6,.8]]:q.kind==='list'?[[10,6.8,1.7],[7.2,4,.6]]:q.kind==='mail'?[[-6.4,12,1.7],[-7.4,8.4,1.2]]:a));return {out,state}},[id,a,b]);
   shots.out.forEach((s,i)=>fs.writeFileSync(`${dir}/${id}-${i}.jpg`,Buffer.from(s,'base64')));console.log(id,shots.state)
  }
  const errors=await p.evaluate(()=>__game.errors);console.log('errors',errors);assert.deepEqual(errors,[]);
  const all=POSTS.filter(id=>fs.existsSync(`${dir}/${id}-2.jpg`)),w=480,h=270,lab=22,svg=t=>Buffer.from(`<svg width="${w}" height="${lab}"><rect width="${w}" height="${lab}" fill="#111"/><text x="6" y="16" font-family="sans-serif" font-size="14" fill="#eee">${t}</text></svg>`);
  const items=[];for(const [i,id] of all.entries())for(let k=0;k<3;k++){const left=k*w,top=i*(h+lab);items.push({input:svg(id+' · '+['before','at work','post freed'][k]),left,top},{input:await sharp(`${dir}/${id}-${k}.jpg`).resize(w,h).toBuffer(),left,top:top+lab})}
  await sharp({create:{width:w*3,height:all.length*(h+lab),channels:3,background:'#111'}}).composite(items).jpeg({quality:86}).toFile(dir+'/contact-sheet.jpg')
 }
}catch(e){failed=true;console.error(e)}finally{await close()}
process.exit(failed?1:0);

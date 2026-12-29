// Matched, held daylight views. This measures static render cost, not traversal frame rates.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {execFileSync} from 'node:child_process';
const label=process.argv[2]||'after';
assert.match(label,/^[a-z0-9-]{1,32}$/);
const packaged=process.env.WW_PACKAGED==='1';
const build=packaged?fs.readFileSync('dist/Warm Water/version.txt','utf8').trim():execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()+' working tree';
const dir='shots/milestones',file=dir+'/skyline-'+label;
const switches=label==='control'?'&skyridge=0&skyblocks=0':label==='pilot'?'&skyblocks=pilot':'';
const page='?city=1&survey=1&mission=baths&auto=1&hold=1'+switches;
const {p,close}=await open({page,tag:'skyline',args:['--ww-hidden','--mute-audio']});
try{
 await Promise.race([
  p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:90000}),
  new Promise((_,reject)=>p.once('pageerror',reject))
 ]);
 const result=await p.evaluate(()=>{
  const g=window.__game;if(g.errors.length)return {errors:g.errors};
  const R=g.renderer,P=g.player,cam=g.camera,T=g.THREE,u=g.world.uptown;
  g.settings.quality='high';g.settings.renderScale=1;g.bus.emit('settings',g.settings);
  const w=1600,h=900;
  R.setPixelRatio(1);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();g.bus.emit('resize',{w,h});
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),gl=R.getContext(),px=new Uint8Array(4);
  canvas.width=w*2;canvas.height=h*3;
  const road=(s,v=8,i=0)=>u.along(u.roads[i],s,v);
  // Survey metres and absolute camera sights. Elevated positions are inspection views.
  const views=[
   ['square',road(790),1.65,[-780.51,28,-582.49]],
   ['square-roofs',road(809),46,[-600,16,-490]],
   ['hill',road(1200,0,1),25,[-780,20,-580]],
   ['sololaki',road(360),37,[-820,20,-600]],
   ['rustaveli',road(1430),1.65,[...road(1480,0)]],
   ['vera',road(2660),38,[-1600,25,-2250]]
  ];
  const stats=[];
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.5);
  for(const [i,[name,[x,z],dy,target]] of views.entries()){
   const y=g.world.groundAt(x,z),pos=new T.Vector3(x,y+dy,z);
   const aim=target.length===3?new T.Vector3(...target):new T.Vector3(target[0],y+5,target[1]);
   P.teleport(new T.Vector3(x,y+.06,z),Math.atan2(x-aim.x,z-aim.z));P.pitch=0;
   g.city.weather.restore({time:14});g.step(.45,1/30);g.city.weather.restore({time:14});
   cam.position.copy(pos);cam.lookAt(aim);cam.updateMatrixWorld();g.cine.post.cut=true;
   const render=()=>{g.render(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
   for(let j=0;j<12;j++)render();
   const times=[];
   for(let j=0;j<15;j++){const s=performance.now();render();times.push(performance.now()-s)}
   times.sort((a,b)=>a-b);
   const pass=g.cine.post.scenePass;
   stats.push({name,pos:cam.position.toArray(),aim:aim.toArray(),fov:cam.fov,calls:pass.calls,tris:pass.tris,
    ms:+times[7].toFixed(2),...R.info.memory});
   ctx.drawImage(R.domElement,i%2*w,Math.floor(i/2)*h,w,h)
  }
  // Recorded samples include one simulation step, render, streamed detail and a GPU
  // fence. This is an accelerated path test, not real-world frame pacing.
  const samples=[],calls=[],triangles=[],dist=[],aim=views[0][3];
  g.player.godMode=true;
  if(!g.weapons.holstered)g.input.tap('holster');
  g.step(.3);g.city.weather.restore({time:14});
  for(let i=-16;i<144;i++){
   const [x,z]=road(936-i),y=g.world.groundAt(x,z);
   P.teleport(new T.Vector3(x,y+.06,z),Math.atan2(x-aim[0],z-aim[2]));P.pitch=.12;
   const start=performance.now();
   g.step(.016,1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
   if(i>=0){
    samples.push(performance.now()-start);calls.push(g.cine.post.scenePass.calls);
    triangles.push(g.cine.post.scenePass.tris);dist.push(Math.hypot(P.pos.x-x,P.pos.z-z))
   }
  }
  const median=(values,q=.5)=>values.sort((a,b)=>a-b)[Math.floor((values.length-1)*q)];
  const approach={frames:samples.length,p50:+median(samples).toFixed(2),p95:+median(samples,.95).toFixed(2),
   calls:median(calls),tris:median(triangles),maxDrift:+Math.max(...dist).toFixed(3),state:g.state};
  const {count,tiles,bytes,triangles:faces,pilot,proxies}=u.skyblocks||{};
  const blocks=u.skyblocks?{count,tiles,bytes,triangles:faces,pilot,proxies}:null;
  return {errors:g.errors,stats,approach,blocks,ridge:!!u.ridge,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],image:canvas.toDataURL('image/jpeg',.95).split(',')[1]}
 });
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.size,[1600,900]);
 const {image,...data}=result;
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(file+'.jpg',Buffer.from(image,'base64'));
 fs.writeFileSync(file+'.json',JSON.stringify({build,...data},null,2));
 console.log({build,switches,blocks:data.blocks,ridge:data.ridge,approach:data.approach});
 if(label==='control'){assert.equal(data.blocks,null);assert.equal(data.ridge,false)}
 if(label==='pilot'||label==='after'){
  assert.equal(data.ridge,true,'Missing relief');
  assert.ok(data.blocks?.count>0,'Missing skyline geometry');
  assert.equal(data.blocks.pilot,label==='pilot')
 }
 assert.equal(data.approach.state,'playing');
 assert.ok(data.approach.maxDrift<1,'Route has unexpectedly left the road');
 console.table(data.stats.map(({name,calls,tris,ms})=>({name,calls,tris,ms})));
 if(label!=='before'&&fs.existsSync(dir+'/skyline-before.json')){
  const baseline=JSON.parse(fs.readFileSync(dir+'/skyline-before.json'));
  const pair=[];
  const before=dir+'/skyline-before.jpg';
  const preview=async(src,i)=>sharp(src).extract({left:i%2*1600,top:Math.floor(i/2)*900,width:1600,height:900})
   .resize(800,450).png().toBuffer();
  for(const [i,s] of data.stats.entries()){
   for(const k of ['name','pos','aim','fov'])assert.deepEqual(s[k],baseline.stats[i][k]);
   if(['pilot','after'].includes(label)){
    for(const [col,src] of [before,file+'.jpg'].entries()){
     pair.push({input:await preview(src,i),left:col*800,top:i*450})
    }
   }
  }
  if(pair.length)await sharp({create:{width:1600,height:2700,channels:3,background:'#000'}})
   .composite(pair).jpeg({quality:93}).toFile(file+'-pairs.jpg')
 }
}finally{await close()}

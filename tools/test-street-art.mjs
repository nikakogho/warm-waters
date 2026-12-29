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
const dir='shots/milestones',file=dir+'/street-art-'+label;

const page='?city=1&survey=1&mission=baths&auto=1&hold=1';
const {p,close}=await open({page,tag:'street-art',args:['--ww-hidden','--mute-audio']});
try{
 const light=label.startsWith('light-'),shaderLog=[];
 p.on('console',m=>{
  if(m.type()==='error'&&/shader|GLSL|VALIDATE_STATUS/i.test(m.text()))shaderLog.push(m.text().slice(0,2000))
 });
 await Promise.race([
  p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:90000}),
  new Promise((_,reject)=>p.once('pageerror',reject))
 ]);
 const result=await p.evaluate(light=>{
  const g=window.__game;if(g.errors.length)return {errors:g.errors};
  const R=g.renderer,P=g.player,cam=g.camera,T=g.THREE;
  g.settings.quality='high';g.settings.renderScale=1;g.bus.emit('settings',g.settings);
  const w=1600,h=900;
  R.setPixelRatio(1);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();g.bus.emit('resize',{w,h});
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),gl=R.getContext(),px=new Uint8Array(4);
  // Absolute XZ camera and aim, relative to the camera's ground height.
  const views=[
   ['west',[-869,-336],[-866,-328]],
   ['east',[-622,-362.5],[-618,-364]],
   ['liberty',[-831,-523],[-826,-517]],
   ['funicular',[-1451,-810],[-1455,-816]],
   ['rustaveli',[-1414,-1412],[-1409,-1418]],
   ['vera',[-1726,-1880.5],[-1730,-1884]],
   ['besiki-in',[-1131,-1247],[-1160,-1190]],
   ['besiki-out',[-1160,-1190],[-1131,-1247]],
   ['lermontovi-in',[-874,-337],[-914,-388]],
   ['lermontovi-out',[-914,-388],[-874,-337]]
  ];
  let fixed=views.length;
  // Extra inspections from just inside the arches. Their actual routes may change,
  // so only light comparisons require a match for these interior views.
  for(const {id,points} of g.world.uptown.courtyards??[]){
   for(const reverse of [false,true]){
    const [a,b]=reverse?[points.at(-1),points[0]]:[points[0],points.at(-1)];
    const v=a.clone().lerp(b,.33);
    views.push([id+(reverse?'-back':'-front'),[v.x,v.z],[b.x,b.z]])
   }
  }

  if(light){
   for(const i of [0,1,3,4]){
    const [name,eye,aim]=views[i];
    views.push([name+'-upper',eye,aim,7,7])
   }
   const u=g.world.uptown,road=(m,v)=>u.along(u.roads[0],m,v);
   views.push(['avenue',road(1430,8),road(1480,0),5],['canopy',[-829,-521],[-826,-517],9]);
   fixed=views.length
  }
  canvas.width=w*2;canvas.height=h*Math.ceil(views.length/2);
  // Revisit the first view after streaming settles to identify startup outliers.
  const repeat=views.length;
  views.push(['west-repeat',...views[0].slice(1)]);
  const stats=[];
  g.step(1);
  for(const [i,[name,[x,z],[ax,az],dy=1.7,eye=1.65]] of views.entries()){
   const y=g.world.groundAt(x,z),pos=new T.Vector3(x,y+eye,z);
   const aim=new T.Vector3(ax,y+dy,az);
   P.teleport(new T.Vector3(x,y+.06,z),Math.atan2(x-aim.x,z-aim.z));P.pitch=0;
   g.city.weather.restore({time:14});g.step(.45,1/30);g.city.weather.restore({time:14});
   cam.position.copy(pos);cam.lookAt(aim);cam.updateMatrixWorld();g.cine.post.cut=true;
   const render=()=>{g.render(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
   for(let j=0;j<12;j++)render();
   const times=[];
   for(let j=0;j<15;j++){const s=performance.now();render();times.push(performance.now()-s)}
   times.sort((a,b)=>a-b);
   const pass=g.cine.post.scenePass;
   stats.push({name,drift:+Math.hypot(P.pos.x-x,P.pos.z-z).toFixed(2),pos:cam.position.toArray(),aim:aim.toArray(),fov:cam.fov,calls:pass.calls,tris:pass.tris,
    ms:+times[7].toFixed(2),...R.info.memory});
   if(i!==repeat)ctx.drawImage(R.domElement,i%2*w,Math.floor(i/2)*h,w,h)
  }
  const badPrograms=R.info.programs.filter(s=>s.diagnostics?.runnable===false).map(s=>s.name);
  return {errors:g.errors,stats,fixed,badPrograms,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],image:canvas.toDataURL('image/jpeg',.95).split(',')[1]}
 },light);
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.size,[1600,900]);
 assert.deepEqual(shaderLog,[]);assert.deepEqual(result.badPrograms,[]);
 const {image,...data}=result;
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(file+'.jpg',Buffer.from(image,'base64'));
 fs.writeFileSync(file+'.json',JSON.stringify({build,...data},null,2));
 console.log(build);
 console.table(data.stats.map(({name,calls,tris,ms,drift})=>({name,calls,tris,ms,drift})));
 const old=dir+'/street-art-'+(light?'light-before':'before');
 if(file!==old&&fs.existsSync(old+'.json')){
  const baseline=JSON.parse(fs.readFileSync(old+'.json'));
  const pair=[];
  const preview=async(src,i)=>sharp(src+'.jpg').extract({left:i%2*1600,top:Math.floor(i/2)*900,width:1600,height:900})
   .resize(800,450).png().toBuffer();
  const reference=baseline.stats.slice(0,data.fixed);
  assert.equal(reference.length,data.fixed);
  const deltas=[];
  for(const [i,oldView] of reference.entries()){
   const s=data.stats[i];
   deltas.push({name:s.name,calls:s.calls-oldView.calls,tris:s.tris-oldView.tris,
    ms:+(s.ms-oldView.ms).toFixed(2)});
   for(const k of ['name','pos','aim','fov'])assert.deepEqual(s[k],oldView[k]);
   for(const [col,src] of [old,file].entries()){
    pair.push({input:await preview(src,i),left:col*800,top:i*450})
   }
  }
  console.table(deltas);
  await sharp({create:{width:1600,height:450*reference.length,channels:3,background:'#000'}})
   .composite(pair).jpeg({quality:93}).toFile(file+'-pairs.jpg')
 }
 for(const s of data.stats)assert.ok(s.drift<.5,s.name+' player displaced from camera');
}finally{await close()}

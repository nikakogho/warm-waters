// Run via node tools/gpu.mjs tools/test-depth-views.mjs depthA.
// Add --timing for 480 High frames, roof binoculars and per-pixel diagnostics.
// Staged Full-scale observations. Count candidate depth conflicts in
// static meshes, then sample the live result with and without transfer.
// Exclude points closer than 80m or separated by <10m. Different sampling
// grids, TAA jitter and thin surfaces make this an estimate, not exact.
// Batch times include CPU submission and readback and are diagnostic only.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const tag=process.argv[2]||'depthA';
assert.match(tag,/^[a-z0-9-]+$/i);
const dir='shots/benchmark/'+tag;
mkdirSync(dir);
const {app,p,close}=await open({page:'?mission=baths&city=1&survey=1&auto=1&hold=1',tag:'depth',args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 p.on('console',m=>{if(m.text().includes('batch-ms')||m.type()==='error')console.log(m.text().slice(0,500))});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:420000});
 const rows=[];
 await p.exposeFunction('saveDepth',({image,...data})=>{
  writeFileSync(dir+'/'+data.name+'.jpg',Buffer.from(image.split(',')[1],'base64'));
  rows.push(data);writeFileSync(dir+'/stats.json',JSON.stringify(rows,null,1));
  console.log(data.name,data.fov,data.bad,data.hit,data.before,data.behind)
 });
 const timing=await p.evaluate(async sustained=>{
  const g=__game,{THREE:T,camera:C,renderer:R,player:P,input:I,cine:{bg,post}}=g;
  if(!g.world.uptown?.survey||g.errors.length)throw Error(g.errors);
  for(let i=0;i<32;i++)g.step(1/30);
  g.ai.update=()=>{};
  const w=320,h=180,rt=new T.WebGLRenderTarget(w,h),eye=new T.PerspectiveCamera();
  const mats=[0,1,2].map(k=>new T.ShaderMaterial({side:T.DoubleSide,
   vertexShader:'varying float d;void main(){vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
   fragmentShader:'varying float d;void main(){float v=floor(d*4.);gl_FragColor=vec4(mod(v,256.),floor(v/256.),'+k+'.0,255.)/255.;}'}));
  function depths(scene,sky){
   const s=new T.Scene(),pix=new Uint8Array(w*h*4);
   scene.traverseVisible(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.material.depthWrite||o.material.transparent||o.material.alphaTest>0)return;
    if(sky&&!/^(survey-relief|far-|skyblocks|landmarks|survey-mast)/.test(o.name))return;
    if(!sky&&!o.name.startsWith('w:'))return;
    const m=new T.Mesh(o.geometry,mats[sky?(/far-city|skyblocks/.test(o.name)?1:2):0]);
    m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);s.add(m)
   });
   const prev=R.getRenderTarget(),clear=R.getClearColor(new T.Color()),a=R.getClearAlpha();
   R.setClearColor(0xffffff);R.setRenderTarget(rt);R.clear();R.render(s,eye);R.readRenderTargetPixels(rt,0,0,w,h,pix);
   R.setRenderTarget(prev);R.setClearColor(clear,a);return pix
  }
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{d:{value:null},nf:{value:new T.Vector2()}},depthWrite:false,depthTest:false,
   vertexShader:'varying vec2 v;void main(){gl_Position=vec4(position,1.);v=uv;}',
   fragmentShader:'uniform sampler2D d;uniform vec2 nf;varying vec2 v;void main(){float z=texture2D(d,v).x;float m=floor(4.*nf.x*nf.y/(nf.y-z*(nf.y-nf.x)));gl_FragColor=vec4(mod(m,256.),floor(m/256.),0.,255.)/255.;}'
  }));
  screen.frustumCulled=false;
  function actual(texture=post.depth,lens=C){
   const pix=new Uint8Array(w*h*4),prev=R.getRenderTarget();
   screen.material.uniforms.d.value=texture;
   screen.material.uniforms.nf.value.set(lens.near,lens.far);
   R.setRenderTarget(rt);R.render(screen,new T.Camera());R.readRenderTargetPixels(rt,0,0,w,h,pix);
   R.setRenderTarget(prev);return pix
  }
  async function shot(name){
   for(let i=0;i<4;i++)g.render(1/60);
   // Sample the exact same pixel before and after the depth transfer.
   // Independent low-resolution meshes miss thin edges and TAA jitter.
   let observed;
   const transfer=post.cityDepth;
   if(sustained&&transfer)post.cityDepth=(renderer,read,f,c,high)=>{
    observed=actual(read.depthTexture,f);
    transfer(renderer,read,f,c,high)
   };
   try{g.render(1/60)}finally{post.cityDepth=transfer}
   const residuals=[];
   const image=R.domElement.toDataURL('image/jpeg',.92);
   eye.copy(C,false);eye.near=.6;eye.far=16000;eye.updateProjectionMatrix();
   const near=depths(g.scene,false),far=depths(bg,true);
   const final=actual(),fn=post.cityDepth;
   let control;
   if(fn){
    post.cityDepth=null;
    try{g.render(1/60);control=actual()}finally{post.cityDepth=fn}
   }
   let bad=0,hit=0,terrain=0,behind=0,before=0;
   for(let i=0;i<near.length;i+=4){
    const n=(near[i]+256*near[i+1])/4,f=(far[i]+256*far[i+1])/4;
    if(n<C.far&&n>f+10&&f>=80){
     const z=(final[i]+256*final[i+1])/4;
     if(z>f+8){
      behind++;
      if(observed)residuals.push({x:i/4%w,y:Math.floor(i/4/w),near:n,proxy:f,source:(observed[i]+256*observed[i+1])/4,z})
     }
     if(control&&(control[i]+256*control[i+1])/4>f+8)before++
    }
    if(n<C.far&&n>f+5&&f>=4){bad++;if(far[i+2]===1)hit++;else terrain++}
   }
   await window.saveDepth({name,image,bad,hit,terrain,behind,before,residuals,pos:C.position.toArray(),rot:C.quaternion.toArray(),fov:C.fov,farFov:post.far.fov})
  }
  await shot('start');I.set('forward',true);g.step(.4);I.clear();await shot('walk');
  for(const [id,x,y,z,tx,ty,tz] of [
   ['baths',-105,61,54,19,11,-20],['ridge',-105,61,54,-450,65,-250],
   ['east',3,25,78,500,28,0],['west',-1346,86,-810,-1950,90,-760],
   ['north',-1346,86,-810,-1400,85,-1450],['south',-1346,86,-810,-940,45,-280],
   ['avenue',-1138,80,-1264,-800,45,-770],['park',-1800,220,-790,-820,15,-500]]){
   const from=new T.Vector3(x,y,z),to=new T.Vector3(tx,ty,tz);
   P.teleport(from.clone(),0);g.step(.45);
   for(const k of [0,1]){
    C.position.copy(from).lerp(to,k*.04);C.lookAt(to);C.fov=75;C.updateProjectionMatrix();
    await shot(id+k)
   }
  }
  if(post.cityDepth){
   const fn=post.cityDepth,gl=R.getContext();
   for(const [name,fov,q] of [['optics',28,'ultra'],['street',75,'high'],['dusk',75,'medium']]){
    if(name==='dusk')g.city.weather.advance((19-g.city.weather.hour+24)%24);
    g.settings.quality=q;g.bus.emit('settings',g.settings);
    const x=-1026,z=-1087,y=g.world.groundAt(x,z)+1.6;
    P.teleport(new T.Vector3(x,y-1.5,z),0);g.step(.6);
    C.position.set(x,y,z);C.lookAt(x+100,y+4,z);C.fov=fov;C.updateProjectionMatrix();
    for(const mode of [0,1]){
     post.cityDepth=mode?fn:null;post.cut=true;
     await shot(name+mode);
     const sync=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
     sync();const t=performance.now();
     for(let i=0;i<12;i++)g.render(1/60);
     sync();
     console.log('batch-ms',name,mode,(performance.now()-t)/12,gl.getError())
    }
   }
  }
  if(g.errors.length)throw Error(g.errors);
  if(!sustained)return;
  g.settings.quality='high';g.bus.emit('settings',g.settings);
  const q=g.world.uptown.walkups.find(s=>s.id===13094);
  const roof=q.path.at(-1),to=new T.Vector3(-940,45,-280);
  P.teleport(roof.clone().setY(roof.y+.09),Math.atan2(roof.x-to.x,roof.z-to.z));
  P.pitch=-.06;g.step(1.2);g.render(.016);
  const gl=R.getContext(),sky=bg.getObjectByName('far-city'),v=sky.geometry.attributes.position;
  // Use a fixed real facade edge. Choose a tall, roughly centred surface.
  const live=actual();
  let edge,score=Infinity,visible=false;
  for(let i=0;i<v.count-2;i+=3){
   const a=new T.Vector3().fromBufferAttribute(v,i).applyMatrix4(sky.matrixWorld);
   const d=C.position.distanceTo(a);
   if(d<140||d>700)continue;
   const p=a.clone().project(C);let s=Math.hypot(p.x,p.y);
   if(s>=score||p.z>1||p.z<0)continue;
   const b=new T.Vector3().fromBufferAttribute(v,i+2).applyMatrix4(sky.matrixWorld);
   if(a.distanceTo(b)<6||Math.abs(a.y-b.y)<4)continue;
   const mid=a.clone().lerp(b,.5),z=-mid.clone().applyMatrix4(C.matrixWorldInverse).z;
   const m=mid.project(C),k=4*(Math.floor((m.y+1)*h/2)*w+Math.floor((m.x+1)*w/2));
   const match=Math.abs((live[k]+256*live[k+1])/4-z)<z*.03;
   if(!match)s+=2;
   if(s<score){score=s;edge=[a,b];visible=match}
  }
  const lens=()=>{
   const size=cam=>{
    const [a,b]=edge.map(v=>v.clone().project(cam));
    return Math.hypot((a.x-b.x)*gl.drawingBufferWidth,(a.y-b.y)*gl.drawingBufferHeight)*.5
   };
   return {fov:C.fov,zoom:P.binoculars?P.binocZoom:1,near:size(C),far:size(post.far),
    degrees:edge[0].clone().sub(C.position).angleTo(edge[1].clone().sub(C.position))*180/Math.PI}
  };
  const snap=id=>window.saveDepth({name:id,image:R.domElement.toDataURL('image/jpeg',.92),fov:C.fov,farFov:post.far.fov});
  const normal=lens();await snap('roof');
  I.tap('binoculars');g.step(1);g.render(.016);const binoculars=lens();await snap('roof-binoculars');
  if(P.binoculars)I.tap('binoculars');
  g.step(1.6);
  const fn=post.cityDepth,blocks=[];
  const sync=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  for(const on of [0,1,1,0,1,0,0,1]){
   post.cityDepth=on?fn:null;
   for(let i=0;i<10;i++)g.render(1/60);
   sync();const t=performance.now();
   for(let i=0;i<60;i++)g.render(1/60);
   sync();blocks.push({on,ms:(performance.now()-t)/60});
   await new Promise(resolve=>setTimeout(resolve,5))
  }
  post.cityDepth=fn;
  return {normal,binoculars,edge,visible,blocks,samples:post.o.samples,dimensions:[gl.drawingBufferWidth,gl.drawingBufferHeight],error:gl.getError()}
 },process.argv.includes('--timing'));
 if(timing){
  writeFileSync(dir+'/timing.json',JSON.stringify(timing,null,1));console.log(timing);
  assert.equal(timing.error,0);
  assert.equal(timing.samples,4);
  const {normal,binoculars}=timing;
  assert.ok(binoculars.zoom>1);
  for(const lens of [normal,binoculars])assert.ok(Math.abs(lens.near-lens.far)<.01);
  assert.ok(Math.abs(binoculars.far/normal.far-binoculars.zoom)<.01);
  for(const r of rows.slice(0,18)){
   // The two metres of grade allowance and depth quantisation both
   // contribute at kilometre range. Re-test at the actual pixel.
   assert.ok(r.residuals.every(k=>k.z<=Math.max(k.source,80)+8),r.name+' failed same-pixel test')
  }
 }
 assert.ok(rows.every(r=>r.fov===r.farFov),'Sky and world lenses disagree');
 if(rows.length>18){
  const views=rows.slice(0,18),sum=k=>views.reduce((a,v)=>a+v[k],0);
  assert.ok(sum('before')>0&&sum('behind')<.1*sum('before'),'Depth conflicts persist')
 }
}finally{await close()}

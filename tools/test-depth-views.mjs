// Run via node tools/gpu.mjs tools/test-depth-views.mjs depthA.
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
 await p.evaluate(async()=>{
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
  function actual(){
   const pix=new Uint8Array(w*h*4),prev=R.getRenderTarget();
   screen.material.uniforms.d.value=post.depth;
   screen.material.uniforms.nf.value.set(C.near,C.far);
   R.setRenderTarget(rt);R.render(screen,new T.Camera());R.readRenderTargetPixels(rt,0,0,w,h,pix);
   R.setRenderTarget(prev);return pix
  }
  async function shot(name){
   for(let i=0;i<5;i++)g.render(1/60);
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
     if((final[i]+256*final[i+1])/4>f+8)behind++;
     if(control&&(control[i]+256*control[i+1])/4>f+8)before++
    }
    if(n<C.far&&n>f+5&&f>=4){bad++;if(far[i+2]===1)hit++;else terrain++}
   }
   await window.saveDepth({name,image,bad,hit,terrain,behind,before,pos:C.position.toArray(),rot:C.quaternion.toArray(),fov:C.fov,farFov:post.far.fov})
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
  if(g.errors.length)throw Error(g.errors)
 })
 assert.ok(rows.every(r=>r.fov===r.farFov),'Sky and world lenses disagree');
 if(rows.length>18){
  const views=rows.slice(0,18),sum=k=>views.reduce((a,v)=>a+v[k],0);
  assert.ok(sum('before')>0&&sum('behind')<.1*sum('before'),'Depth conflicts persist')
 }
}finally{await close()}

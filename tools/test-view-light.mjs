// node tools/gpu.mjs tools/test-view-light.mjs
// One isolated game. Freeze combat for paired lighting checks. Actual HUD,
// weather, weapons, shelter power and torch, no gameplay conclusions.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import sharp from 'sharp';
const dir='shots/milestones';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'view-light',args:['--ww-hidden','--mute-audio']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,W=g.weapons,ch=g.city.chapters,R=g.renderer;
  if(g.errors.length)throw Error(g.errors.join());
  const {underground:at}=await import('/src/city/shelter-geometry.js');
  const u=g.world.uptown,weather=g.city.weather;
  g.settings.quality='high';g.settings.renderScale=1;g.bus.emit('settings',g.settings);
  const active={value:true},orig=R.render;let paired=false;
  R.render=function(o,...args){
   const m=o.material;
   if(m?.fragmentShader?.includes('if(d<.04){gl_FragColor=vec4(1.,-lin')){
    m.uniforms.previewContact=active;paired=true;
    m.fragmentShader='uniform bool previewContact;\n'+m.fragmentShader.replace('if(d<.04){','if(previewContact&&d<.04){');
    m.needsUpdate=true
   }
   return orig.call(this,o,...args)
  };
  g.step(.35);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  ch.restore({done:['winter','cups']});
  g.ai.update=()=>{};
  g.step(5);
  function equip(id){
   if(W.holstered)I.tap('holster');
   if(!W.owns(id))W.give(id,50);
   W.select(id);g.step(1.25);
   if(W.holstered||W.current.id!==id)throw Error('Weapon '+W.current.id+' instead of '+id)
  }
  const spot=()=>{
   const [x,z]=u.along(u.roads[0],72,4),[a,b]=u.along(u.roads[0],124,4);
   P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.06,z),Math.atan2(x-a,z-b));P.pitch=-.08
  };
  const shelter=()=>{
   ch.restore({...ch.snapshot(),shelter:{running:true,bits:1,off:true}});
   P.teleport(at(-5.4,18.8,.05),Math.PI);P.pitch=-.1;g.step(.5);equip('ak');
   if(!ch.shelter.inside||!ch.shelter.snapshot().off)throw Error('Dark shelter not staged')
  };
  const gl=R.getContext(),pixel=new Uint8Array(4);
  const draw=()=>{g.cine.post.cut=true;g.cine.post.frame=0;g.render(0)};
  let latest;
  const M=W.vm.M;
  window.preview={
   stage(name){
    if(name==='day'){weather.restore({time:13});spot();equip('ak')}
    if(name==='night'){weather.restore({time:1});equip('pistol')}
    if(name==='dark'){weather.restore({time:12});shelter();g.torch.toggle(false,true)}
    if(name==='torch')g.torch.toggle(true,true);
    if(name==='exit'){g.torch.toggle(false,true);spot()}
    if(name==='aim')I.set('aim',true);
    g.step(.85);
    latest=[M.steel,M.poly,M.wood,M.brass,M.cloth,M.skin,M.glass].map(m=>[m,m.envMapIntensity,m.roughness]);
    for(let i=0;i<8;i++)draw();
    if(!paired)throw Error('Contact shader comparison inactive');
    return {name,weapon:W.current.id,inside:ch.shelter.inside,torch:g.torch?.on,env:M.steel.envMapIntensity,health:P.health}
   },
   show(on){
    active.value=on;
    W.vm.VM.vmSun.value=on&&ch.shelter.inside?0:1;
    latest.forEach(([m,e,r],i)=>{
     m.envMapIntensity=on?e:[.75,.75,.75,.75,.4,.45,.9][i];
     m.roughness=on?r:i===0?.85:i===1?.9:r
    });
    for(let i=0;i<4;i++)draw();
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    return g.cine.post.scenePass.calls
   },
   time(){
    const rows=[];
    for(const on of [false,true,true,false]){
     const calls=this.show(on),start=performance.now();
     for(let i=0;i<26;i++)draw();
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     rows.push({on,calls,ms:(performance.now()-start)/26})
    }
    return rows
   }
  }
 });
 const panels=[],detail=[];
 for(const [row,name] of ['day','night','dark','torch','exit','aim'].entries()){
  const q=await p.evaluate(n=>window.preview.stage(n),name);console.log(q);
  for(const on of [false,true]){
   await p.evaluate(v=>window.preview.show(v),on);
   const screen=await p.screenshot({timeout:20000});
   const base=sharp(screen).resize(1280,720);
   panels.push({input:await base.clone().resize(640,360).png().toBuffer(),left:+on*640,top:row*360});
   detail.push({input:await base.extract({left:512,top:375,width:660,height:345}).png().toBuffer(),left:+on*660,top:row*345})
  }
  if(name==='day'||name==='torch')console.log('paired',await p.evaluate(()=>window.preview.time()))
 }
 for(const [name,w,h,items] of [['game',640,360,panels],['grip',660,345,detail]]){
  await sharp({create:{width:w*2,height:h*6,channels:3,background:'#123'}}).composite(items).jpeg({quality:95}).toFile(dir+'/light-'+name+'.jpg')
 }
 console.log('quality checks',await p.evaluate(()=>{
  const g=window.__game;
  return ['low','medium','ultra','high'].map(quality=>{
   g.settings.quality=quality;g.bus.emit('settings',g.settings);g.step(.1);g.render(0);
   if(g.cine.post.quality!==quality||g.renderer.getContext().isContextLost())throw Error('Quality '+quality);
   return quality
  })
 }));
 assert.deepEqual(errors,[]);
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[])
}finally{await close()}

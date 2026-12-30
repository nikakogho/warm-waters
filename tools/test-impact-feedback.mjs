// Native renderer and production FX pool, isolated from moving props and postprocessing.
// All three hits share the same camera, light and background. Compare the ejecta
// outside the decal and use frames from the same burst to verify visible motion.
// node tools/gpu.mjs tools/test-impact-feedback.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const {app,p,close}=await open({page:'?gym=drive&auto=1&hold=1',tag:'impact-feedback',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const {image,...result}=await p.evaluate(()=>{
  const g=window.__game,T=g.THREE,fx=g.weapons.fx,r=g.renderer;
  const stage=new T.Scene(),eye=new T.PerspectiveCamera(45,r.domElement.width/r.domElement.height,.05,100);
  stage.background=new T.Color(0x283038);stage.add(new T.AmbientLight(0xffffff,2.5));
  const particles=g.scene.getObjectByName('weapon-particles'),marks=g.scene.getObjectByName('weapon-decals');
  stage.add(particles,marks);
  const centre=new T.Vector3(0,0,-3.5),normal=new T.Vector3(0,0,1);
  const size=384,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=size*3;canvas.height=size*2;
  const capture=(i,j)=>{
   r.setRenderTarget(null);r.render(stage,eye);
   const c=r.domElement,w=c.height*.55;
   ctx.drawImage(c,(c.width-w)/2,(c.height-w)/2,w,w,i*size,j*size,size,size);
   return ctx.getImageData(i*size,j*size,size,size).data
  };
  fx.clear();fx.update(0);const blank=capture(0,0);
  const measure=(a,b)=>{
   let changed=0,bright=0,red=0,blue=0;
   for(let n=0;n<a.length;n+=4){
    const x=n/4%size-size/2,y=Math.floor(n/4/size)-size/2;
    if(x*x+y*y<20*20)continue;
    if(Math.max(Math.abs(a[n]-b[n]),Math.abs(a[n+1]-b[n+1]),Math.abs(a[n+2]-b[n+2]))>10){
     changed++;red+=a[n];blue+=a[n+2];if(a[n]>215)bright++
    }
   }
   return {changed,bright,warmth:+((red-blue)/Math.max(1,changed)).toFixed(1)}
  };
  const shots=[],frames=[];
  for(const [i,name] of ['stone','wood','metal'].entries()){
   fx.clear();fx.impact(centre,normal,name);fx.update(.075);
   const a=capture(i,0);fx.update(.075);const b=capture(i,1);
   frames.push(a);
   shots.push({name,...measure(a,blank),motion:measure(b,a).changed,calls:r.info.render.calls})
  }
  const differences=frames.map((a,i)=>measure(a,frames[(i+1)%3]).changed);
  ctx.fillStyle='#fff';ctx.font='bold 18px sans-serif';
  for(const [i,s] of shots.entries())for(let j=0;j<2;j++)ctx.fillText(s.name+'   '+75*(j+1)+' ms',size*i+14,size*j+26);
  return {errors:g.errors,shots,differences,image:canvas.toDataURL('image/png').split(',')[1]}
 });
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/impact-feedback.png',Buffer.from(image,'base64'));
 console.log(result);assert.deepEqual(result.errors,[]);
 for(const shot of result.shots)assert.ok(shot.changed>20&&shot.motion>20,shot.name);
 assert.ok(result.differences.every(n=>n>30),'identical impacts')
}finally{await close()}

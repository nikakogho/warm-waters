// Drives a camera down every road of the big map and looks for skyline stand-ins that come too close.
// node tools/gpu.mjs tools/scan-backdrop.mjs [name] [step]
import fs from 'node:fs';
import {open} from './lib/open.mjs';
const [name='now',step='14']=process.argv.slice(2),dir='shots/backdrop';fs.mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'backdrop',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const r=await p.evaluate(step=>{
  const g=__game,T=g.THREE,W=g.world,C=g.camera,R=g.renderer,u=W.uptown,bg=g.cine.bg;
  for(let i=0;i<6;i++)g.step(.03,.03);
  const wide=64,high=36,rt=new T.WebGLRenderTarget(wide,high),px=new Uint8Array(wide*high*4),far=new T.PerspectiveCamera(75,wide/high,4,16000);far.rotation.order='YXZ';
  // the nearer a stand-in, the redder
  const close=new T.ShaderMaterial({side:2,vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(clamp(1.-distance(p,cameraPosition)/255.,0.,1.),0.,0.,1.);}'}),
   black=new T.MeshBasicMaterial({color:0,side:2});
  const shown=[];bg.traverse(o=>{if((o.isMesh||o.isPoints||o.isSprite)&&!/^(landmarks|far-city|skyblocks|survey-mast)/.test(o.name)&&o.visible){shown.push(o)}});
  const aspect=C.aspect,bad=[];let views=0;
  const test=(x,z,y,yaw)=>{
   C.position.set(x,y,z);C.rotation.set(.06,yaw,0);C.aspect=wide/high;C.updateProjectionMatrix();C.updateMatrixWorld();
   far.position.copy(C.position);far.quaternion.copy(C.quaternion);far.fov=C.fov;far.updateProjectionMatrix();far.updateMatrixWorld();
   for(const o of shown)o.visible=false;
   const fog=g.scene.fog,auto=R.autoClear,sm=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.autoClear=false;R.setRenderTarget(rt);R.setClearColor(0,1);R.clear();
   bg.overrideMaterial=close;R.render(bg,far);bg.overrideMaterial=null;R.clearDepth();g.scene.overrideMaterial=black;R.render(g.scene,C);g.scene.overrideMaterial=null;
   R.readRenderTargetPixels(rt,0,0,wide,high,px);R.setRenderTarget(null);R.autoClear=auto;R.shadowMap.autoUpdate=sm;for(const o of shown)o.visible=true;
   let n=0,d=999;for(let i=0;i<px.length;i+=4){const m=255-px[i];if(px[i]&&m<90){n++;d=Math.min(d,m)}}views++;
   return [n/(wide*high),d]};
  const lines=[...u.roads,...(u.lanes||[]).map(l=>l.points||l.line||l)];
  for(const line of lines){if(!Array.isArray(line)||!Array.isArray(line[0]))continue;let left=0;
   for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(;left<l;left+=step){const x=a[0]+(b[0]-a[0])*left/l,z=a[1]+(b[1]-a[1])*left/l,y=(u.ground(x,z)??W.groundAt(x,z))+1.5;if(!Number.isFinite(y))continue;
     W.update?.(.016,.016);
     for(let k=0;k<4;k++){const [s,d]=test(x,z,y,k*Math.PI/2);if(s>.02)bad.push({x:Math.round(x),z:Math.round(z),y,k,share:+s.toFixed(3),d})}}
    left-=l}}
  C.aspect=aspect;C.updateProjectionMatrix();bad.sort((a,b)=>b.share-a.share);
  return {views,errors:g.errors,bad}},+step);
 console.log(r.views+' views, '+r.bad.length+' with a stand-in nearer than 90 m on over 2% of the picture');
 console.log(r.bad.slice(0,30).map(b=>[b.x,b.z,'k'+b.k,b.share,b.d+'m'].join(' ')).join('\n'));
 fs.writeFileSync(`${dir}/${name}.json`,JSON.stringify(r));
 const pick=[];for(const [x,z,k] of [[-1026,-1087,3],[-1144,-929,3],[-1039,-1112,3],[-1020,-1060,3]])pick.push({x,z,y:null,k,share:0,d:0});for(const b of r.bad)if(pick.length<8&&pick.every(q=>Math.hypot(q.x-b.x,q.z-b.z)>45))pick.push(b);
 const png=await p.evaluate(async list=>{const g=__game,C=g.camera,c=document.createElement('canvas'),X=c.getContext('2d');c.width=2000;c.height=1128;X.font='16px sans-serif';
  list.forEach((b,i)=>{if(b.y===null)b.y=g.world.uptown.ground(b.x,b.z)+1.5;g.player.teleport(new g.THREE.Vector3(b.x,b.y-1.45,b.z));for(let j=0;j<12;j++){C.position.set(b.x,b.y,b.z);C.rotation.set(.06,b.k*Math.PI/2,0);C.updateMatrixWorld();g.world.update(.016,.016);g.render(1/60)}
   X.drawImage(g.renderer.domElement,i%4*500,(i>>2)*564,500,564*.66);X.fillStyle='#fff';X.fillText(`${b.x},${b.z} share ${b.share} ${b.d}m`,i%4*500+6,(i>>2)*564+18)});return c.toDataURL('image/jpeg',.88)},pick);
 fs.writeFileSync(`${dir}/${name}.jpg`,Buffer.from(png.split(',')[1],'base64'));
}catch(e){console.log('FAIL',e.message.slice(0,900));process.exitCode=1}finally{await close()}

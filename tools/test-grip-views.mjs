// node tools/gpu.mjs tools/test-grip-views.mjs [label]
// Negative X is the actor's left. All three views use the same pose.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const label=process.argv[2]||'dev';
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/grips/'+label;
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?mission=baths&hold=1&auto=1',tag:'grip-views',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(960,540));
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 await p.exposeFunction('saveView',(id,img)=>writeFileSync(dir+'/'+id+'.jpg',Buffer.from(img,'base64')));
 const result=await p.evaluate(async()=>{
  const g=window.__game,V=(...v)=>new g.THREE.Vector3(...v),cam=g.camera;
  g.hold=true;g.step(.2);g.camera.traverse(q=>{if(q!==cam&&!q.isLight)q.visible=false});
  const at=V(-43,g.world.groundAt(-43,14),14);
  const roles=['rebel','rifleman','sniper','heavy','officer','rebel','rebel'];
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),W=480,H=270;
  canvas.width=W*3;canvas.height=H*roles.length;
  const jpeg=c=>c.toDataURL('image/jpeg',.95).split(',')[1];
  const rows=[];
  for(const [i,type] of roles.entries()){
   const a=g.actors.spawn(type,{variant:i>=5?i-4:0});
   a.root.position.copy(at);a.root.rotation.y=0;
   a.rig.seed=.35;a.rig.t=1;
   a.aimAt(at.clone().add(V(0,1.52,-15)));a.play('aim');
   cam.position.copy(at).add(V(-1,1.6,-.65));cam.lookAt(at.clone().add(V(0,1.5,-.32)));
   cam.fov=29;cam.zoom=1;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   for(let j=0;j<42;j++)g.actors.update(1/30);
   const target=a.hand(true).lerp(a.hand(),.22);
   rows.push({key:a.key,gun:a.spec.gun,aim:a.rig.aimW});
   for(const [j,[name,x,y,z]] of [['left',-.76,.11,-.15],['right',.76,.11,-.15],['top',0,.83,.03]].entries()){
    cam.position.copy(target).add(V(x,y,z));cam.lookAt(target);cam.updateMatrixWorld(true);
    g.cine.post.cut=true;
    for(let k=0;k<4;k++)g.render(1/60);
    const image=g.renderer.domElement;
    // Draw before yielding, as the WebGL drawing buffer is transient.
    ctx.drawImage(image,j*W,i*H,W,H);
    const pixels=ctx.getImageData(j*W+W/2-16,i*H+H/2-16,32,32).data;
    if(!pixels.some((v,k)=>k%4!==3&&v>8))throw Error('Empty grip capture '+a.key+' '+name);
    await window.saveView(a.key+'-'+name,jpeg(image));
    ctx.fillStyle='#000a';ctx.fillRect(j*W,i*H,175,25);
    ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText(a.key+' · '+name,j*W+8,i*H+18)
   }
   a.dispose()
  }
  await window.saveView('sheet',jpeg(canvas));
  return {rows,errors:g.errors}
 });
 console.log(dir,result);
 assert.deepEqual(result.errors,[]);
 assert.ok(result.rows.every(r=>r.aim>.95&&r.gun));
 assert.equal(new Set(result.rows.map(r=>r.key)).size,7)
}finally{await close()}

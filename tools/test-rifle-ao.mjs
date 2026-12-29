// Compare the original unshaded material and the baked body in one frozen frame.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?mission=stairs&auto=1&hold=1',tag:'rifle-ao',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,{camera:c,THREE:{Vector3:V}}=g;
  g.step(.6,1/30);
  const foot=g.player.pos.clone(),draw=g.render;
  document.querySelector('#ui').style.display='none';
  c.children.forEach(o=>o.visible=false);
  // The camera looks back from the clear approach to the spawn point.
  const cameraDir=new V(-Math.sin(g.player.yaw),0,-Math.cos(g.player.yaw));
  const tangent=new V(cameraDir.z,0,-cameraDir.x);
  const guys=[0,1].map(i=>{
   const a=g.actors.spawn('rifleman',{variant:i});
   a.root.position.copy(foot).addScaledVector(tangent,i?.32:-.32);
   a.root.rotation.y=g.player.yaw+(i?.25:-.1);a.play('lower');return a
  });
  const photos={},stats={};
  for(const [name,d,y,fov] of [['kit',1.7,1.34,35],['face',1.09,1.58,31]]){
   c.position.copy(foot).addScaledVector(cameraDir,d);c.position.y+=y;
   c.lookAt(foot.clone().add(new V(0,y,0)));c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld();
   for(let n=0;n<8;n++)g.actors.update(.033);
   for(const enabled of [false,true]){
    for(const a of guys){
     const m=a.mesh.material[1];
     if(!m?.map)throw Error('Missing imported soldier');
     m.vertexColors=enabled;m.needsUpdate=true
    }
    for(let n=0;n<14;n++)draw(1/60);
    const {calls,tris}=g.cine.post.scenePass;
    const key=name+(enabled?'After':'Before'),r=g.renderer;
    photos[key]=r.domElement.toDataURL('image/jpeg',.96).split(',')[1];
    stats[key]=[calls,tris,r.info.memory.textures]
   }
  }
  return {photos,stats,errors:g.errors}
 });
 mkdirSync('shots/visual/rifle',{recursive:true});
 for(const [key,file] of Object.entries(result.photos))writeFileSync('shots/visual/rifle/'+key+'.jpg',Buffer.from(file,'base64'));
 console.log(result.stats);
 assert.deepEqual(result.errors,[]);
 assert.ok(result.stats.faceAfter[0]>0&&result.stats.faceAfter[1]>0);
 for(const key of ['kit','face'])assert.deepEqual(result.stats[key+'Before'],result.stats[key+'After'])
}finally{await close()}

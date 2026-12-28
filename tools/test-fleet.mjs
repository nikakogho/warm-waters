import {open} from './lib/open.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const dir=path.join(os.tmpdir(),'ww-gpu-lock'),pause=ms=>new Promise(r=>setTimeout(r,ms));
const t=Date.now();
while(true){try{fs.mkdirSync(dir);break}catch(e){if(e.code!=='EEXIST'||Date.now()-t>600000)throw e;await pause(1500)}}
try{
 const {app,p,close}=await open({page:'?mission=baths&hold=1',args:['--ww-hidden','--mute-audio'],tag:'fleet'});
 try{
  p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(800,500));
  await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:200});
  const report=await p.evaluate(async()=>{
   const g=window.__game,T=g.THREE,cam=g.camera,frames=[],V=(...v)=>new T.Vector3(...v);
   const {buildCar}=await import('/src/vehicles/model.js'),{Body}=await import('/src/vehicles/body.js'),{headlights}=await import('/src/cine/convoy.js');
   g.startMission('rebel',{skipIntro:true});g.step(.2);
   const gaps=[];
   for(const [x,z,ry,kind] of [[-10.9,4.6,.08,'apc'],[-13.9,-61.5,.05,'truck']]){
    const H=g.world.groundAt,s=Math.sin(ry),c=Math.cos(ry);
    const y=kind==='apc'?H(x,z):(H(x+s*2.4,z+c*2.4)+H(x-s*2.4,z-c*2.4))/2+.03;
    const {streetPose}=await import('/src/world/kit.js');
    const {base,along,across}=streetPose(H,x,z,ry,kind,y);
    for(const q of[-1,1])for(const v of kind==='apc'?[-2.17,-.75,.75,2.17]:[-2.3,-1.15,2.2]){
     const u=q*(kind==='apc'?1.22:1),px=x+c*u+s*v,pz=z-s*u+c*v;
     const ground=g.physics.raycastAll(V(px,y+1,pz),V(0,-1,0),5).filter(hit=>g.physics.surfaces[g.physics.surf[hit.faceIndex]]!=='metal')[0];
     gaps.push([kind,u,v,+(base+u*across+v*along-ground?.point.y).toFixed(3)])
    }
   }
   const snap=(name,x,z,offset,at=1.25,fov=55)=>{
    const ground=g.world.groundAt(x,z),pos=V(x,ground,z);
    g.player.teleport(pos.clone().add(V(...offset)));g.step(.05);
    cam.position.copy(pos).add(V(...offset));cam.lookAt(x,ground+at,z);cam.fov=fov;cam.updateProjectionMatrix();
    for(let i=0;i<12;i++)g.render(.016);
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;canvas.getContext('2d').drawImage(g.renderer.domElement,0,0,800,500);
    frames.push({name,data:canvas.toDataURL('image/jpeg',.91).split(',')[1]})
   };
   snap('carrier',-10.9,4.6,[3.68,2.77,5.16]);
   snap('rear',-10.9,4.6,[2.87,3.72,-5.9]);
   snap('truck',-13.9,-61.5,[-5.25,2.64,5.77]);
   const group=headlights();group.position.set(-35.89,-3.2,-263.8);group.rotation.y=Math.atan2(.865,-.5);g.scene.add(group);
   cam.position.set(-45,3,-243);cam.lookAt(-30,-1.5,-267);cam.fov=37;cam.updateProjectionMatrix();for(let i=0;i<8;i++)g.render(.016);
   const canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;canvas.getContext('2d').drawImage(g.renderer.domElement,0,0,800,500);
   frames.push({name:'bridge',data:canvas.toDataURL('image/jpeg',.91).split(',')[1]});
   const car=buildCar(g,'green'),b=new Body(g.physics),x=-9,z=11,y=g.world.groundAt(x,z);
   b.place(V(x,y+.62,z),0);for(let i=0;i<100;i++)b.step(1/120);
   g.scene.add(car.root);cam.position.copy(b.pos);car.sync(b,1);
   snap('scout',x,z,[-3.2,1.87,-3.17],.84);
   cam.position.copy(car.root.localToWorld(V(-.38,.9,.2)));cam.lookAt(cam.position.clone().add(V(0,-.09,-1)));cam.fov=75;cam.updateProjectionMatrix();for(let i=0;i<8;i++)g.render(.016);
   canvas.getContext('2d').drawImage(g.renderer.domElement,0,0,800,500);
   frames.push({name:'driver',data:canvas.toDataURL('image/jpeg',.91).split(',')[1]});
   car.burn(true);car.burn(false);car.sync(b,1);
   return {frames,gaps,errors:g.errors,cam:cam.position.toArray(),wheels:car.wheels.length,ground:b.wheels.filter(w=>w.ground).length,convoy:group.children.filter(x=>x.isMesh).length};
  });
  const {frames,...info}=report;console.log(info);
  for(const {name,data} of frames)fs.writeFileSync(path.join(os.tmpdir(),'ww-fleet-'+name+'.jpg'),Buffer.from(data,'base64'));
  assert.deepEqual(info.errors,[]);assert.ok(info.gaps.every(q=>q[3]<.015&&q[3]>-.1));assert.equal(info.wheels,4);assert.equal(info.ground,4);assert.equal(info.convoy,3);
 }finally{await close()}
}finally{fs.rmdirSync(dir)}

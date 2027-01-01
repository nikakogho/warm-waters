import {open} from './lib/open.mjs';
import {coupeReference} from './lib/coupe-reference.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
// Stage the mission car in an empty bay, then adopt it on the civilian chassis.
const [label='coupe',source]=process.argv.slice(2);
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/benchmark/'+label+'/';
fs.mkdirSync(dir,{recursive:true});
const version='premium';
 const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'coupe',args:['--ww-hidden','--mute-audio']});
 try{
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
  if(source)await p.exposeFunction('coupeReference',()=>coupeReference(source));
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
  await p.exposeFunction('coupeShot',(name,b)=>fs.writeFileSync(dir+version+'-'+name+'.jpg',Buffer.from(b,'base64')));
  const r=await p.evaluate(async()=>{
   const g=window.__game,P=g.player,S=g.vehicles,I=g.input,V=(...a)=>new g.THREE.Vector3(...a);
   const step=t=>{const draw=g.render;try{g.render=()=>{};g.step(t,1/60)}finally{g.render=draw}};
   const result={cameras:{}};
   const pic=async name=>{
    for(let i=0;i<8;i++)g.render(.016);
    result.cameras[name]=[...g.camera.position.toArray(),...g.camera.quaternion.toArray()];
    await window.coupeShot(name,g.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1])
   };
   P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
   for(const e of g.ai.enemies)if(e.actor?.root)e.actor.root.visible=false;
   g.ai.enemies.length=0;
   for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
   step(.65);g.story.hush();g.city.weather.advance((13-g.city.weather.hour+24)%24);
   if(!g.weapons.holstered)I.tap('holster');step(.65);
   const hotel=g.world.uptown.iveria,pt=hotel.parking[1],yaw=hotel.yaw+Math.PI,c=Math.cos(yaw),s=Math.sin(yaw);
   const {MMC_RED}=await import('/src/vehicles/mmc-paint.js');
   const {keyModels}=await import('/src/city/key-models.js');
   const {sport,suv}=keyModels(g);
   g.scene.add(sport.mesh);sport.mesh.position.copy(pt);sport.mesh.rotation.y=yaw;
   const at=(x,y,z)=>V(pt.x+c*x+s*z,pt.y+y,pt.z-s*x+c*z);
   const see=async(name,x,z,tx=0,ty=.74,tz=0)=>{
    const q=at(x,0,z);q.y=g.world.groundAt(q.x,q.z)+.05;P.teleport(q);step(.22);
    const d=at(tx,ty,tz).sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));step(.2);
    await pic(name)
   };
   await see('front',-3.4,4.1);await see('rear',-3.3,-4.0);await see('door',-1.88,.15,-.3,1,.21);
   await see('wheel',-1.83,1.91,-.7,.4,1.23);
   await see('grille',-.81,3.53,0,.5,1.92);
   await see('side',-5.3,0);await see('nose',0,4.85);await see('tail',0,-4.85);
   sport.sync(0,0,{wreck:true});await see('wreck',-3.4,4.1);
   sport.sync(0,0,{});await see('clear',-3.4,4.1);
   const near=sport.mesh.geometry;
   sport.sync(0,100**2,{});result.lod=sport.mesh.geometry!==near;await see('far-check',-3.4,4.1);
   const fov=g.camera.fov;
   try{g.camera.fov=30;sport.sync(0,100**2,{});result.zoomNear=sport.mesh.geometry===near}
   finally{g.camera.fov=fov}
   await see('zoom-detail',-2.57,2.97,-.4,.76,.94);
   sport.dispose();suv.dispose();
   const k=S.adopt({id:'key-sport',paint:'sedan',label:'Wedding car',taken:true,color:MMC_RED,pos:pt.clone(),yaw:yaw+Math.PI});
   result.style=k.view.style;result.steeringMaterial=k.view.rim.material===k.view.body.material;
   await see('adopted',-3.4,4.1);
   await see('adopted-side',-5.3,0);await see('adopted-rear',-3.3,-4);
   const geometry=k.view.body.geometry,health=k.health;
   S.damage(k,10);S.smash(k,0);await see('damaged',-3.4,4.1);
   result.damaged=k.health<health;
   S.overhaul(k);await see('repaired',-3.4,4.1);
   result.bodySame=k.view.body.geometry===geometry;
   result.repaired=!k.view.windows.panes[0].broken;
   P.yaw=yaw+Math.PI;P.pitch=0;result.enter=S.driver.enter(k);step(.75);
   result.mine=S.mine?.id;
   await pic('seat');const look=P.yaw;P.pitch=-.36;step(.2);await pic('dials');
   P.yaw=look-1.10;P.pitch=-.18;step(.2);await pic('passenger');
   P.yaw=look;P.pitch=0;step(.25);
   const from=k.body.pos.clone();I.set('forward',true);I.set('right',true);step(.49);I.set('right',false);step(.56);I.set('forward',false);
   result.drove=k.body.pos.distanceTo(from);
   await pic('drive');result.glass=S.smash(k,0);
   if(window.coupeReference){
    S.driver.leave({force:true});step(.2);k.view.root.visible=false;
    try{
     const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
     const bytes=Uint8Array.from(atob(await window.coupeReference()),c=>c.charCodeAt(0));
     const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'');
     const mount=new g.THREE.Group();mount.add(scene);mount.position.copy(at(0,0,.3145*.864));
     mount.rotation.y=yaw;mount.scale.setScalar(.864);g.scene.add(mount);
     mount.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
     await see('source-front',-3.4,4.1);await see('source-side',-5.3,0);await see('source-rear',-3.3,-4);
     await see('source-door',-1.88,.15,-.3,1,.21);await see('source-wheel',-1.83,1.91,-.7,.4,1.23);
     await see('source-grille',-.81,3.53,0,.5,1.92);await see('source-nose',0,4.85);await see('source-tail',0,-4.85);
     result.reference=true
    }catch(err){result.reference=String(err)}
   }
   return {...result,errors:g.errors.map(String)}
  });
  console.log(version,JSON.stringify({...r,cameras:Object.keys(r.cameras)}));fs.writeFileSync(dir+version+'.json',JSON.stringify(r,null,2));
  if(source)assert.equal(r.reference,true);
  assert.ok(r.damaged&&r.repaired&&r.bodySame&&r.zoomNear);
  assert.deepEqual(r.errors,[]);assert.equal(r.style,'coupe');assert.equal(r.steeringMaterial,true);assert.equal(r.mine,'key-sport');assert.ok(r.drove>1&&r.glass);
 }finally{await close()}

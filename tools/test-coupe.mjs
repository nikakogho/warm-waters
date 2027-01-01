import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
// Stage the mission car in an empty bay, then adopt it on the civilian chassis.
const dir='shots/asset-trials/vehicles/coupe/';
fs.mkdirSync(dir,{recursive:true});
const version='premium';
 const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'coupe',args:['--ww-hidden','--mute-audio']});
 try{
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
   sport.sync(0,100**2,{});await see('far-check',-3.4,4.1);
   sport.dispose();suv.dispose();
   const k=S.adopt({id:'key-sport',paint:'sedan',label:'Wedding car',taken:true,color:0xf1ead8,pos:pt.clone(),yaw:yaw+Math.PI});
   result.style=k.view.style;result.steeringMaterial=k.view.rim.material===k.view.body.material;
   await see('adopted',-3.4,4.1);
   P.yaw=yaw+Math.PI;P.pitch=0;result.enter=S.driver.enter(k);step(.75);
   result.mine=S.mine?.id;
   await pic('seat');const look=P.yaw;P.pitch=-.36;step(.2);await pic('dials');
   P.yaw=look-1.10;P.pitch=-.18;step(.2);await pic('passenger');
   P.yaw=look;P.pitch=0;step(.25);
   const from=k.body.pos.clone();I.set('forward',true);I.set('right',true);step(.49);I.set('right',false);step(.56);I.set('forward',false);
   result.drove=k.body.pos.distanceTo(from);
   await pic('drive');result.glass=S.smash(k,0);
   return {...result,errors:g.errors.map(String)}
  });
  console.log(version,JSON.stringify(r));fs.writeFileSync(dir+version+'.json',JSON.stringify(r,null,2));
  assert.deepEqual(r.errors,[]);assert.equal(r.style,'coupe');assert.equal(r.steeringMaterial,true);assert.equal(r.mine,'key-sport');assert.ok(r.drove>1&&r.glass);
 }finally{await close()}

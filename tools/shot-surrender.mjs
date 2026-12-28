// Four forced visual beats from the same soldier, with the real rig and loot.
// This tests the visible transitions separately from tests/surrender.js.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'yieldQA',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,A=g.ai.debug;
  const canvas=document.createElement('canvas'),view=g.renderer.domElement,w=420,h=450;
  canvas.width=w*4;canvas.height=h+34;
  const c=canvas.getContext('2d');c.fillStyle='#151b24';c.fillRect(0,0,canvas.width,canvas.height);c.font='16px system-ui';c.fillStyle='#f0f4f8';
  P.godMode=true;g.step(1.25,1/60);g.step(.1);
  const e=A.enemies.find(q=>q.type==='rifleman');
  const V=(x,y,z)=>new g.THREE.Vector3(x,y,z);
  const spot=V(-405,g.world.groundAt(-405,-257),-257);
  P.teleport(V(spot.x,spot.y+.03,spot.z+3),0);P.pitch=-.22;
  e.pos.set(spot.x,spot.y,spot.z);e.gy=spot.y;e.eye.copy(e.pos).y+=1.6;e.yaw=Math.PI;e.actor.root.rotation.y=e.yaw;
  e.actor.setMove(0,0,false);e.actor.play('aim');e.actor.aimAt(P.eye());e.path=null;e.pt=50;e.faceYaw=Math.PI;e.asleep=false;e.actor.root.visible=true;
  function shot(i,name,t){
   g.step(t,1/60);g.render(1/60);if(P.pos.distanceTo(spot)>4)throw Error('Bad camera placement '+P.pos.toArray());
   const crop=view.height*w/h;
   c.drawImage(view,(view.width-crop)/2,0,crop,view.height,i*w,0,w,h);
   c.fillText(name,i*w+12,h+23)
  }
  shot(0,'Before',.6);
  A.yields.yield(e);
  shot(1,'Letting go',.21);
  shot(2,'Surrendered',.72);
  A.yields.tie(e);
  shot(3,'Restrained',.65);
  return {png:canvas.toDataURL('image/png').split(',')[1],errors:g.errors}
 });
 if(result.errors.length)throw Error(result.errors.join('\n'));
 fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/surrender.png',Buffer.from(result.png,'base64'));
}finally{await close()}

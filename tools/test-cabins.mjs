// Van and light truck from the driver's seat with a passenger aboard, in the running game: ahead, beside, down, over the shoulder, on the move.
// node tools/gpu.mjs tools/test-cabins.mjs   -> shots/cabins-live.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?gym=drive&auto=1&hold=1',tag:'cabins',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={kinds:{}};if(g.errors.length)return {errors:g.errors};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);S.crew.blind=true;for(const e of g.ai.enemies)e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=720,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*4;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<6;i++)g.render(.016);c.drawImage(view,n%3*w,(n/3|0)*h,w,h);n++};
  const gy=(x,z)=>g.world.groundAt(x,z),man=g.actors.spawn('civilian',{look:'otarwell'});man.setWeaponVisible(false);man.play('idle');
  for(const [paint,x,z] of [['bus',-30,-10],['truck',20,0]]){
   const q=o.kinds[paint]={},k=S.adopt({id:'cab-'+paint,paint,pos:V(x,gy(x,z)+.1,z),yaw:0});P.teleport(V(x-2.2,gy(x-2.2,z)+.05,z));man.root.position.set(x+2.2,gy(x+2.2,z),z);step(.6);
   q.board=S.board(k,man,{who:'otar'});step(.3);q.enter=S.driver.enter(k);step(.6);
   const yaw=()=>Math.atan2(k.body.B.x,k.body.B.z),look=(a,b)=>{P.yaw=yaw()+a;P.pitch=b;step(1/60)};
   for(const [a,b] of [[0,-.08],[-1.3,-.3],[-1.0,-.75],[-2.2,-.3],[0,-.65]]){look(a,b);pic()}
   // soles on the floor, body between seat and roof
   const at=b=>k.view.root.worldToLocal(man.world(b,0,0,0,V()));q.hip=+(at(0).y+.62).toFixed(2);q.head=+(k.view.root.worldToLocal(man.head(V())).y+.62).toFixed(2);q.roof=k.body.kit.roof;
   look(0,-.08);I.set('forward',true);step(2);I.set('left',true);step(.6);P.pitch=-.35;P.yaw=yaw()-.9;step(1/60);pic();q.kmh=Math.round(k.body.fwd*3.6);
   I.set('left',false);I.set('forward',false);I.set('back',true);let m=0;while(k.body.fwd>.4&&m++<400)step(1/60);I.set('back',false);I.set('jump',true);step(.5);I.set('jump',false);q.out=S.alight(k);S.driver.leave({force:true});step(.3)
  }
  return {image:cv.toDataURL('image/jpeg',.9).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots',{recursive:true});fs.writeFileSync('shots/cabins-live.jpg',Buffer.from(image,'base64'))}console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);for(const [k,q] of Object.entries(r.kinds)){assert.ok(q.board&&q.out,k);assert.ok(q.kmh>10,k);assert.ok(q.head<q.roof-.15&&q.hip>1,k)}
}finally{await close()}

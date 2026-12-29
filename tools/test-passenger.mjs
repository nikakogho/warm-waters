// A companion rides along: saloon, compact, shuttle and motorcycle on the driving ground. Board, drive, brake, tilt, shoot, get out, wreck.
// node tools/gpu.mjs tools/test-passenger.mjs   pictures in shots/passenger/
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?gym=drive&auto=1&hold=1',tag:'passenger',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={kinds:{}};if(g.errors.length)return {errors:g.errors};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);S.crew.blind=true;for(const e of g.ai.enemies)e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q},hold=(a,on)=>I.set(a,on);
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*4;cv.height=h*4;const ctx=cv.getContext('2d');let shot=0;
  const put=()=>{ctx.drawImage(view,shot%4*w,(shot/4|0)*h,w,h);shot++},pic=()=>{for(let i=0;i<5;i++)g.render(.016);put()};
  const cam=new T.PerspectiveCamera(38,view.width/view.height,.05,300),orbit=(k,e,t)=>{g.render(.016);cam.position.copy(k.view.root.localToWorld(V(...e)));cam.lookAt(k.view.root.localToWorld(V(...t)));cam.updateMatrixWorld();g.renderer.setRenderTarget(null);g.renderer.render(g.scene,cam);put()};
  const gy=(x,z)=>g.world.groundAt(x,z),events=[];g.bus.on('vehicle:board',e=>events.push(['board',e.id,e.who]));g.bus.on('vehicle:alight',e=>events.push(['alight',e.id,e.why]));
  const man=g.actors.spawn('civilian',{look:'otarwell'});man.setWeaponVisible(false);man.play('idle');o.key=man.key;
  const hip=(k,seat)=>k.view.root.worldToLocal(man.world(0,0,0,0,V()));
  const kinds=[['sedan',-30,-10],['compact',-12,-10],['shuttle',20,0],['bike',0,30]];
  for(const [paint,x,z] of kinds){
   const q=o.kinds[paint]={},k=S.adopt({id:'ride-'+paint,paint,pos:V(x,gy(x,z)+.1,z),yaw:0});P.teleport(V(x-2,gy(x-2,z)+.05,z));man.root.position.set(x+2,gy(x+2,z),z);step(.6);
   if(paint==='bike'){q.early=S.canBoard(k,man);S.driver.enter(k);step(.3)}
   q.board=S.board(k,man,{who:'otar'});if(paint!=='bike'){step(.3);q.enter=S.driver.enter(k)}step(.5);
   q.again=S.canBoard(k,man);const rest=hip(k);let off=0,tilt=0;const watch=()=>{off=Math.max(off,hip(k).distanceTo(rest));tilt=Math.max(tilt,Math.acos(Math.min(1,k.body.U.y))*57.3)};
   const go=(n)=>{for(let i=0;i<n;i++){step(1/60);watch()}};
   if(paint==='bike')orbit(k,[2.4,.9,-1.6],[0,.4,.2]);else{const y=paint==='shuttle'?1.6:.6;orbit(k,[2.6,y+.35,-2.4+(paint==='shuttle'?-1.3:0)],[.3,y-.1,paint==='shuttle'?-1.5:0])}
   P.yaw=-1.15;P.pitch=-.2;step(1/60);if(paint==='bike'){P.yaw=0;P.pitch=-1}pic();P.yaw=0;P.pitch=-.08;
   hold('forward',true);go(110);q.kmh=Math.round(k.body.fwd*3.6);hold('left',true);go(35);pic();
   if(paint==='bike')orbit(k,[-2.2,.9,-2],[0,.4,.2]);
   q.jump=S.alight(k);q.moving=!!S.passenger(k);hold('left',false);hold('forward',false);hold('back',true);let n=0;while(k.body.fwd>.4&&n++<400)go(1);hold('back',false);hold('jump',true);go(30);hold('jump',false);
   q.off=+off.toFixed(3);q.tilt=+tilt.toFixed(1);
   if(paint==='sedan'){ // she fires past him: he goes down, comes up again
    const head=()=>k.view.root.worldToLocal(man.head(V())).y;q.up=+head().toFixed(2);const y=Math.atan2(k.body.B.x,k.body.B.z);P.yaw=y-1.3;P.pitch=0;let shots=0;const off2=g.bus.on('shot',e=>e.by==='player'&&shots++);hold('aim',true);step(.7);hold('fire',true);step(.1);hold('fire',false);q.low=+head().toFixed(2);pic();hold('aim',false);step(2.5);q.back=+head().toFixed(2);q.shots=shots;q.hull=k.health;if(typeof off2==='function')off2()}
   if(paint==='compact')S.driver.leave();else q.out=S.alight(k);step(.4);
   const m=man.root.position;q.aboard=!!S.passenger(k);q.out??=!q.aboard;q.stands=+(m.y-gy(m.x,m.z)).toFixed(2);q.away=+m.distanceTo(k.body.pos).toFixed(2);q.clear=!S.cars.some(c=>S.inside(m,c,.25));q.upright=man.root.rotation.x===0&&man.root.rotation.z===0;q.still=S.canBoard(k,man);
   if(paint==='compact'||paint==='bike'){g.render(.016);const s=V(m.x,m.y+1,m.z);cam.position.copy(s).add(V(3,1,-4));cam.lookAt(s);cam.updateMatrixWorld();g.renderer.setRenderTarget(null);g.renderer.render(g.scene,cam);put()}
   if(S.driver.car)S.driver.leave({force:true});step(.3)
  }
  // ways out he did not ask for, and the thrown rider
  const k=S.cars.find(c=>c.id==='ride-sedan'),b=S.cars.find(c=>c.id==='ride-bike'),near=c=>{const q=c.body.world(V(-1.6,0,.3),V());P.teleport(q.setY(gy(q.x,q.z)+.05));man.root.position.set(q.x+.5,q.y,q.z+3);step(.2)};
  near(b);S.driver.enter(b);step(.5);o.bikeAgain=S.board(b,man,{who:'otar'});b.body.vel.addScaledVector(b.body.B,-9);step(.1);S.driver.thrown(b,9);step(.2);o.thrown=events.at(-1)[2];
  near(k);S.board(k,man,{who:'otar'});step(.3);S.damage(k,9999,'enemy');step(.5);o.wreck=[events.at(-1)[2],!!S.passenger(k),+(man.root.position.y-gy(man.root.position.x,man.root.position.z)).toFixed(2),man.dead];
  const c=S.cars.find(c=>c.id==='ride-compact');near(c);S.board(c,man,{who:'otar'});S.reset();o.reset=events.at(-1)[2];
  o.same=[man.key,man.scale,['update','solve','ik'].some(n=>Object.hasOwn(man.rig,n))];o.events=events;
  return {image:cv.toDataURL('image/jpeg',.9).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots/passenger',{recursive:true});fs.writeFileSync('shots/passenger/live.jpg',Buffer.from(image,'base64'))}console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.match(r.key,/otarwell/);
 for(const [n,q] of Object.entries(r.kinds)){
  assert.ok(q.board,n+' board');assert.equal(q.again,'taken');assert.ok(q.kmh>12,n+' drives '+q.kmh);assert.ok(q.off<.06,n+' stays in the seat '+q.off);assert.ok(q.tilt>1,n+' tilt '+q.tilt);
  assert.equal(q.jump,false,n+' stays in while moving');assert.ok(q.moving);assert.ok(q.out&&!q.aboard,n+' out');assert.ok(Math.abs(q.stands)<.12,n+' on the ground '+q.stands);assert.ok(q.clear&&q.upright,n)}
 assert.equal(r.kinds.bike.early,'rider');const s=r.kinds.sedan;assert.ok(s.low<s.up-.2&&Math.abs(s.back-s.up)<.06);assert.ok(s.shots>0,'the pistol fires past him');
 assert.ok(r.bikeAgain);assert.equal(r.thrown,'thrown');assert.deepEqual([r.wreck[0],r.wreck[1],r.wreck[3]],['wreck',false,false]);assert.ok(Math.abs(r.wreck[2])<.12);assert.equal(r.reset,'reset');assert.equal(r.same[2],false)
}finally{await close()}

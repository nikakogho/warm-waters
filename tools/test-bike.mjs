// The motorcycle in the real city: rides whole streets, crashes, lies down, is lifted, shot, repaired, saved and destroyed.
// node tools/gpu.mjs tools/test-bike.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const kit=`const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,W=g.weapons,I=g.input,o={};
 const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
 const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*4;const ctx=cv.getContext('2d');let shot=0;
 const pic=()=>{for(let i=0;i<6;i++)g.render(.016);ctx.drawImage(view,shot%3*w,(shot/3|0)*h,w,h);shot++};
 const look=q=>{const c=q.clone().sub(P.eye());P.yaw=Math.atan2(-c.x,-c.z);P.pitch=Math.atan2(c.y,Math.hypot(c.x,c.z))};
 const press=(a,t=.05)=>{I.set(a,true);step(t);I.set(a,false);step(.3)};
 const done=()=>({image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o});`;
const ride=`const follow=(k,pts,vmax,T)=>{const B=k.body,r={dist:0,max:0,thrown:0,hits:[],minUp:1,off:0,air:0,t:0};let i=0,best=1e9;pts.forEach((p,j)=>{const d=(p.x-B.pos.x)**2+(p.z-B.pos.z)**2;if(d<best){best=d;i=j}});const oh=g.bus.on('vehicle:thrown',e=>{r.thrown++;r.hits.push('T'+e.speed.toFixed(1))});let stuck=0;const q=g.render;g.render=()=>{};
 for(let n=0;n<T*60;n++){const la=3.5+B.fwd*.55;while(i<pts.length-1&&Math.hypot(pts[i].x-B.pos.x,pts[i].z-B.pos.z)<la)i++;if(i>=pts.length-1)break;const p=pts[i],dx=p.x-B.pos.x,dz=p.z-B.pos.z,fx=-B.B.x,fz=-B.B.z;const e=Math.atan2(fx*dz-fz*dx,fx*dx+fz*dz); // right positive
  let far=pts[Math.min(pts.length-1,i+14)],e2=Math.atan2(fx*(far.z-B.pos.z)-fz*(far.x-B.pos.x),fx*(far.x-B.pos.x)+fz*(far.z-B.pos.z));const v=Math.min(vmax,Math.max(5,vmax*(1-Math.min(.8,Math.abs(e2)*1.1))));
  I.set('left',e<-.05);I.set('right',e>.05);I.set('forward',B.fwd<v);I.set('back',B.fwd>v+2);const x=B.pos.x,z=B.pos.z;g.step(1/60,1/60);r.t+=1/60;r.dist+=Math.hypot(B.pos.x-x,B.pos.z-z);r.max=Math.max(r.max,B.fwd*3.6);r.minUp=Math.min(r.minUp,B.U.y);if(!B.grounded)r.air++;
  if(S.driver.car!==k){step(1.5);if(!S.driver.enter(k)){r.lost=n;break}}
  stuck=Math.abs(B.fwd)<.5?stuck+1:0;if(stuck>150){r.stuck=[B.pos.x|0,B.pos.y|0,B.pos.z|0];break}}
 g.render=q;for(const a of ['left','right','forward','back'])I.set(a,false);for(const f of ['dist','max','t','minUp'])r[f]=+r[f].toFixed(2);r.end=i+'/'+pts.length;return r};
`;
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'bike',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(`(async()=>{${kit}${ride}
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const e of g.ai.enemies)e.actor.root.visible=false;g.ai.enemies.length=0;
  const gy=(x,z)=>g.world.groundAt(x,z),hold=(a,on)=>I.set(a,on);let k=null;o.streets=[];
  for(const l of g.world.uptown.lanes.slice(0,3)){const pts=[];for(let i=1;i<l.points.length;i++){const [a,b]=l.points[i-1],[c,d]=l.points[i],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/2));for(let j=0;j<n;j++)pts.push({x:a+(c-a)*j/n,z:b+(d-b)*j/n})}
   const a=pts[3],b=pts[6];if(S.driver.car)S.driver.leave({force:true});k=S.adopt({id:'moto',paint:'bike',pos:V(a.x,gy(a.x,a.z)+.1,a.z),yaw:Math.atan2(a.x-b.x,a.z-b.z)});P.teleport(k.body.world(V(-1.3,0,.6),V()));step(.5);S.driver.enter(k);step(.4);const f=follow(k,pts,18,40);o.streets.push([l.label,f.dist,f.max,f.thrown,f.minUp])}
  pic();hold('forward',true);hold('left',true);step(.6);pic();hold('left',false);
  // from outside: cruising, then full braking
  const cam=new T.PerspectiveCamera(36,view.width/view.height,.05,300),orbit=(e,t)=>{cam.position.copy(k.view.root.localToWorld(V(...e)));cam.lookAt(k.view.root.localToWorld(V(...t)));cam.updateMatrixWorld();g.renderer.setRenderTarget(null);g.renderer.render(g.scene,cam);ctx.drawImage(view,shot%3*w,(shot/3|0)*h,w,h);shot++};
  step(1.2);g.render(.016);orbit([-1.7,1.15,-1.5],[0,.45,-.2]);const nose=()=>+(Math.asin(-k.body.B.y)*57.3).toFixed(1);const slope=nose(),v0=k.body.fwd;hold('forward',false);hold('back',true);step(.35);o.dive=+(nose()-slope).toFixed(1);g.render(.016);orbit([-3.4,.3,0],[0,.1,0]);orbit([1.5,1.2,-1.3],[0,.45,-.2]);let t=.35;while(k.body.fwd>.6&&t<8){step(.05);t+=.05}hold('back',false);o.brake=[Math.round(v0*3.6),+t.toFixed(2)];
  P.pitch=-1.1;step(.05);pic();step(1.2);P.pitch=-1.05;P.yaw+=.35;step(.1);pic();P.pitch=-.08;
  const B=k.body,walls=[];for(let a=0;a<16;a++){const d=V(Math.cos(a*Math.PI/8),0,Math.sin(a*Math.PI/8)),q=g.physics.raycast(B.pos.clone().setY(B.pos.y+.4),d,60);if(q&&q.distance>9&&Math.abs(q.normal.y)<.2)walls.push([q.distance,d])}walls.sort((a,b)=>a[0]-b[0]);const d=walls[0][1],hurt=[],dm=P.damage;P.damage=n=>hurt.push(+n.toFixed(1));B.place(B.pos.clone(),Math.atan2(-d.x,-d.z));B.vel.copy(d).multiplyScalar(13);hold('forward',true);for(let i=0;i<150&&S.driver.car;i++)step(1/60);hold('forward',false);o.hurt=hurt.slice();step(4);
  P.damage=dm;o.lies=+B.U.y.toFixed(2);o.asleep=B.asleep;P.teleport(B.pos.clone().add(V(-1.6,0,1.4)));look(B.pos);step(.3);o.prompt=document.querySelector('#prompt,.prompt')?.textContent;pic();S.driver.enter(k);step(1.5);o.lifted=+B.U.y.toFixed(3);S.driver.leave({force:true});step(2.5);o.stand=+B.U.y.toFixed(3);
  const hit=(f,t)=>{const a=B.world(V(...f),V()),b=B.world(V(...t),V()),q=S.raycast(a,b.sub(a).normalize(),50);return q&&q.car===k?q.wheel??'body':null};
  o.hits=[hit([-4,-.28,-.7],[0,-.28,-.7]),hit([4,-.28,.7],[0,-.28,.7]),hit([-4,.2,-.1],[0,.2,-.1]),hit([-4,.95,0],[0,.95,0]),hit([.5,.1,5],[.5,.1,0])];
  S.puncture(k,2,1,'enemy');step(1.5);o.flat=B.wheels.map(w=>w.air);S.fixWheel(k,2);o.mended=B.wheels.map(w=>w.air);
  P.teleport(B.pos.clone().add(V(-1.3,0,0)));look(B.pos);step(.3);pic();
  const saved=g.world.snapshot();o.saved=JSON.stringify(saved.vehicles||null).includes('moto');k.health=320;k.burning=false;const was=k.health;g.bus.emit('explosion',{pos:B.world(V(4.3,0,0),V()),radius:4,by:'player'});step(4);o.blast=[Math.round(was-k.health),B.down,+B.U.y.toFixed(2)];pic();
  k.health=320;k.burning=false;o.back=S.driver.enter(k);step(1);S.damage(k,9999,'enemy');step(2);o.wreck=[k.wreck,!!S.driver.car,P.mode];pic();return done()})()`);
 fs.mkdirSync('shots/veh-011',{recursive:true});if(image)fs.writeFileSync('shots/veh-011/city.jpg',Buffer.from(image,'base64'));console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);for(const [n,dist,max,thrown,up] of r.streets){assert.ok(dist>250&&max>50,n);assert.equal(thrown,0,n);assert.ok(up>.7,n)}
 assert.ok(r.hurt.length===1&&r.hurt[0]>20&&r.hurt[0]<90);assert.ok(r.lies<.5&&r.asleep);assert.match(r.prompt||'',/Lift/);assert.ok(r.lifted>.97&&r.stand>.9);
 assert.deepEqual(r.hits,[0,3,'body',null,null].map((v,i)=>i<2?r.hits[i]:v));assert.ok(r.hits[0]<2&&r.hits[1]>1);assert.deepEqual(r.flat,[1,1,0,0]);assert.deepEqual(r.mended,[1,1,1,1]);assert.ok(r.blast[0]>0&&r.blast[1]);assert.ok(r.back);assert.ok(r.dive<-.3&&r.dive>-9,'dive '+r.dive);assert.ok(r.brake[1]<4);assert.deepEqual(r.wreck,[true,false,'walk'])
}finally{await close()}

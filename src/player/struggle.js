// Two pairs of hands on one rifle. It starts only when he has seen you, is within reach and has the gun up: [F] pushes, he pushes back.
// Won: the rifle is off you and he is open for a moment, [F] again finishes it. Lost: the butt of the rifle, and he steps back to shoot.
// His friends hold their fire meanwhile (ai: P.grapple). settings.struggleHold: hold the key instead of tapping it.
import {angDiff} from './view.js';
const APART=.92,TAP=.115,START=.45,MAX=6,clamp=(v,a,b)=>v<a?a:v>b?b:v;
export function createStruggle(ctx,P,move,view){const{THREE,bus,input}=ctx,a=new THREE.Vector3();let s=null;
 const can=e=>e.type!=='heavy'&&!e.sidearm&&!e.primaryLost&&e.actor.rig.armed&&e.actor.rig.hold!=='pistol'&&e.state==='combat'&&e.sees>0&&e.reload<=0&&e.stagger<=0&&!e.held&&Math.abs(e.pos.y-P.pos.y)<.5&&!(e.gripCd>ctx.time);
 function end(kind){const q=s;s=null;P.grip=null;P.mode='walk';P.cam=null;P.blocked=false;move.motor.grounded=true;P.grounded=true;P.setHands();if(kind){P.yaw=q.yaw;P.pitch=q.pitch}
  if(q.e.alive)ctx.ai.release?.(q.e,kind);if(!kind)return;q.e.gripCd=ctx.time+7;a.copy(P.pos).sub(q.e.pos).setY(0).normalize();bus.emit('player:struggle',{phase:kind,enemy:q.e});
  if(kind==='lose'){P.vel.set(a.x*4.5,0,a.z*4.5);view.punch(.16,-.12);ctx.cine?.shake?.(.5,.3);P.damage(Math.min(26*(ctx.difficulty?.enemyDamage??1),Math.max(0,P.health-4)),{from:q.e.pos.clone(),type:'melee',enemy:q.e})} // the blow itself never kills; what he does next may
  else if(kind==='win'){view.punch(-.05,.03);ctx.cine?.shake?.(.3,.2);q.e.actor.play?.('hit',{dir:a.clone().negate(),part:'body',power:1.6})}
  P.makeNoise(8,'melee')}
 bus.on('player:died',()=>{if(s)end()});
 return{can,get active(){return!!s},get enemy(){return s?.e},reset(){if(s?.e)s.e.held=false;s=null;P.grip=null},
  start(e){a.copy(P.pos).sub(e.pos).setY(0);if(a.lengthSq()<.01)a.set(Math.sin(P.yaw),0,Math.cos(P.yaw));a.normalize();const to=e.pos.clone().addScaledVector(a,APART),f=move.motor.support(to,.9,1.2);if(f.hit)to.y=f.y;move.motor.resolve(to,1.78,false);if(to.distanceTo(e.pos)>1.4||to.distanceTo(e.pos)<.6)return false;
   P.dropBinoculars?.();s={e,t:0,p:START,from:P.pos.clone(),to,yaw0:P.yaw,pitch0:P.pitch,yaw:P.yaw,pitch:P.pitch,eye0:ctx.camera.position.y-P.pos.y,jolt:0,step:0};P.mode='struggle';P.blocked=true;P.vel.set(0,0,0);P.sliding=P.sprinting=false;P.speed=0;P.grip={p:START,enemy:e};P.cam={pos:ctx.camera.position.clone(),yaw:P.yaw,pitch:P.pitch,roll:0};P.setHands();ctx.ai.grapple?.(e);bus.emit('player:struggle',{phase:'start',enemy:e});return true},
  update(dt){const q=s,e=q.e;q.t+=dt;if(!e.alive)return end();const go=clamp(q.t/.2,0,1),D=ctx.difficulty?.enemyDamage??1,hold=ctx.settings.struggleHold;
   if(q.t>.15){if(hold){if(input.down('melee')){q.p+=.66*dt;if((q.step-=dt)<=0){q.step=.3;q.jolt=1;bus.emit('player:struggle',{phase:'push',enemy:e})}}}else if(input.pressed('melee')){q.p+=TAP;q.jolt=1;bus.emit('player:struggle',{phase:'push',enemy:e})}
    q.p-=(.3+.06*D+Math.max(0,q.t-2.5)*.05)*dt}
   P.grip.p=clamp(q.p,0,1);e.actor.rig.push=1-2*P.grip.p;q.jolt*=Math.exp(-9*dt);
   a.copy(q.to).sub(e.pos).setY(0).normalize();P.pos.lerpVectors(q.from,q.to,go);const yaw=Math.atan2(a.x,a.z),bend=1-2*P.grip.p,w=ctx.settings.headBob===false?.3:1,c=P.cam;
   q.yaw=q.yaw0+angDiff(yaw,q.yaw0)*go+Math.sin(q.t*7.3)*.012*w;q.pitch=q.pitch0*(1-go)+go*(-.24+.10*Math.max(0,bend))+Math.sin(q.t*9.1)*.008*w;
   c.pos.copy(P.pos).addScaledVector(a,.10*bend-.05*q.jolt);c.pos.y+=q.eye0+((1.58-.10*Math.max(0,bend))-q.eye0)*go;c.yaw=q.yaw;c.pitch=q.pitch-.02*q.jolt*w;c.roll=(Math.sin(q.t*5.1)*.02+.05*bend)*go*w;
   if(q.p>=1)end('win');else if(q.p<=0||q.t>MAX)end('lose')}}}

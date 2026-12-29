// [F]: silent takedowns with a short camera move, chain window; a fight for the rifle with a man who has it on you (struggle.js); a slash of the knife for everyone else.
import {angDiff} from './view.js';import {createStruggle} from './struggle.js';
const DUR=.95,CHAIN=1.8,SLASH=37,clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=t=>t*t*(3-2*t);
export function createCombat(ctx,P,move,view){const{THREE,bus,input}=ctx,V=()=>new THREE.Vector3(),d=V(),a=V(),b=V();const grip=createStruggle(ctx,P,move,view);let td=null,chain=0,cd=0,probe=0,target=null,targetChain=false;
 const facing=(e,cos)=>{a.copy(e.pos).sub(P.pos);if(Math.abs(a.y)>1.5)return 0;a.y=0;const l=a.length();if(l<.01)return 1;d.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));return a.dot(d)/l>cos?l:0};
 const sees=e=>{a.set(P.pos.x,P.pos.y+1.3,P.pos.z);b.set(e.pos.x,e.pos.y+1.3,e.pos.z);return ctx.physics.lineOfSight(a,b)};
 const upright=e=>e.alive&&e.state!=='dead'&&e.state!=='surrender';
 // F while dropping commits the strike, not the landing. The movement motor keeps simulating
 // until contact, so a guard can step out of reach and an overhang still blocks the attack.
 let drop=null,above=false;
 function below(committed=false){
  if(P.grounded||P.vel.y>=0||P.vel.y< -16)return null;
  let who=null,r=1.45;
  for(const e of ctx.ai?.enemies||[]){
   if(!upright(e)||e.sees>0&&e.state==='combat')continue;
   const h=P.pos.y-e.pos.y,l=Math.hypot(P.pos.x-e.pos.x,P.pos.z-e.pos.z);
   if(h<(committed?.8:1.14)||h>5.8||l>=r)continue;
   a.copy(P.pos);a.y+=.12;b.copy(e.pos);b.y+=1.42;
   // Glass admits sight, not a falling body.
   d.subVectors(b,a);
   if(d.lengthSq()>.01&&ctx.physics.raycast(a,d,d.length()-.01)||!sees(e))continue;
   who=e;r=l
  }
  return who
 }
 function find(){targetChain=false;above=false;const under=below();if(under){above=true;return under}
 let e=ctx.ai?.takedownTarget?.(P.pos,P.yaw)||null;if(e&&(!e.alive||e.pos.distanceTo(P.pos)>3.2||!sees(e)))e=null;if(e)return e;
  if(chain>0){let bd=5.2;for(const q of ctx.ai?.enemies||[]){if(!upright(q)||q.type==='heavy')continue;const l=facing(q,.45);if(l&&l<bd&&sees(q)){bd=l;e=q}}if(e)targetChain=true}return e}
 function start(e,jump=false){const from=P.pos.clone(),ex=e.pos.clone(),yaw0=P.yaw;a.copy(ex).sub(from).setY(0);const dirYaw=a.lengthSq()>.01?Math.atan2(-a.x,-a.z):yaw0;if(a.lengthSq()<.01)a.set(-Math.sin(yaw0),0,-Math.cos(yaw0));a.normalize();const to=ex.clone().addScaledVector(a,-.78);const s=move.motor.support(to,.9,1.2);if(s.hit)to.y=s.y;move.motor.resolve(to,1.78,false);if(jump&&(!s.hit||s.steep||to.distanceTo(ex)>1.2||!move.motor.fits(to,1.78,.05)))return;
  if(to.distanceTo(ex)>1.6)to.copy(from);
  P.dropBinoculars?.();td={e,jump,t:0,from,to,ex,yaw0,dy:angDiff(dirYaw,yaw0),pitch0:P.pitch,cam0:ctx.camera.position.clone(),roll0:ctx.camera.rotation.z,hit:false};P.mode='takedown';P.blocked=true;P.vel.set(0,0,0);P.sliding=P.sprinting=false;P.speed=0;P.cam={pos:td.cam0.clone(),yaw:yaw0,pitch:P.pitch,roll:0};P.setHands();
  const stealth=true;if(ctx.ai.takedown)ctx.ai.takedown(e,{duration:DUR,drop:jump,dir:a.clone()});else ctx.ai.kill?.(e,{by:'player',weapon:'takedown',part:'body',stealth});
  bus.emit('player:takedown',{enemy:e,chain:targetChain,drop:jump,duration:DUR});ctx.cine?.slowmo?.(targetChain?.55:.75,.5);chain=0}
 function step(dt){const q=td;q.t+=dt/(q.short||DUR);const t=Math.min(1,q.t),go=smooth(clamp(t/.32,0,1)),down=smooth(clamp((t-.36)/.34,0,1)),out=smooth(clamp((t-.76)/.24,0,1)),k=down*(1-out);
  P.pos.lerpVectors(q.from,q.to,go);P.tdT=t;const c=P.cam,eye=P.crouched?1:1.62;c.pos.set(P.pos.x,P.pos.y+eye-.5*k*(P.crouched?.3:1),P.pos.z);if(go<1)c.pos.y+=(q.cam0.y-(q.from.y+eye))*(1-go);
  a.copy(q.ex).sub(q.to).setY(0).normalize();c.pos.addScaledVector(a,-.17*k-.05*go*(1-k));c.yaw=q.yaw0+q.dy*go+Math.sin(t*3.14)*.05;c.pitch=q.pitch0*(1-go)+(-.12*go-.62*k)*(1-out*.85);c.roll=q.roll0*(1-go)+Math.sin(clamp((t-.2)/.6,0,1)*3.14)*.14;
  if(!q.hit&&t>.4){q.hit=true;view.punch(0,.03);ctx.cine?.shake?.(q.jump?.36:.18,.18);P.makeNoise(q.jump?9:2.5,'melee')}
  if(t>=1){P.yaw=c.yaw;P.pitch=c.pitch;P.pos.copy(q.to);td=null;P.cam=null;P.blocked=false;P.mode='walk';move.motor.grounded=true;P.grounded=true;chain=CHAIN;P.setHands();probe=0}}
 return{grip,reset(){grip.reset();drop=null;above=false;P.slash=0;td=null;chain=cd=probe=0;target=null;P.tdT=0;P.shoveT=0;P.chain=0},get target(){return target},get above(){return above},get chaining(){return targetChain},
  update(dt){cd-=dt;chain=Math.max(0,chain-dt);P.chain=chain/CHAIN;P.shoveT=Math.max(0,P.shoveT-dt);if(td){target=null;return step(dt)}
   if(grip.active){target=null;cd=.35;return grip.update(dt)}
   if(P.mode!=='walk'||P.carrying){drop=target=null;return}
   if(drop){
    const e=drop;target=null;
    if(below(true)!==e){drop=null;return}
    if(P.pos.y-e.pos.y<1.85){drop=null;return start(e,true)}
    return
   }
   probe-=dt;const press=input.pressed('melee');if(probe<=0||press){probe=.07;target=find()}if(target&&!target.alive)target=null;
   if(!press||cd>0||P.healing>0)return;if(target&&above){if(P.pos.y-target.pos.y<1.85)return start(target,true);drop=target;return}
   if(target)return start(target);
   a.set(P.pos.x,P.pos.y+1.2,P.pos.z);d.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));if(ctx.story?.raycastCivilian?.(a,d,1.6)){cd=.5;ctx.ui?.toast?.('Easy. They are with us.','warn');return} // no blade near our own
   const swing={from:a.clone(),dir:d.clone(),hit:false}; // the checks below reuse a and d
   let best=null,bd=2.3;for(const e of ctx.ai?.enemies||[]){if(!upright(e))continue;const l=facing(e,.6);if(l&&l<bd&&sees(e)){bd=l;best=e}}
   if(best&&grip.can(best)&&grip.start(best))return;
   if(!best)bus.emit('player:strike',swing); // an alarm box in reach
   const it=best||swing.hit?null:ctx.world.breakables?.strike(),kick=!!it&&/door|crate|box/.test(it.kind); // nobody there: a thin door flies open, a crate splinters
   cd=.46;P.dropBinoculars?.();P.shoveT=.4;P.slash=1-(P.slash||0);view.punch(-.02,P.slash?.03:-.03);bus.emit('player:melee',{hit:!!best,enemy:best,pos:P.pos,kind:kick?'kick':'slash'});P.makeNoise(best||swing.hit?7:2,'melee');P.setHands();
   if(best){a.copy(best.pos).sub(P.pos).setY(0).normalize();const pt=best.pos.clone();pt.y+=1.25;ctx.ai.damage?.(best,{amount:SLASH,part:'body',point:pt,dir:a.clone(),weapon:'knife',by:'player'});if(best.alive&&best.type!=='heavy')best.stagger=Math.max(best.stagger,.6);ctx.cine?.shake?.(.2,.12)}}}}

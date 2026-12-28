// Focused integration fixtures, not a claim that a route is playable. node tools/check.mjs --only tactics
import {look} from '../../ai/perception.js';
import {DEFS} from '../../weapons/defs.js';
export async function run(g){
 const{ai,player:P,weapons:W,input,bus}=g,A=ai.debug,V=g.THREE.Vector3,out=[],draw=g.render;
 const check=(name,ok,values)=>out.push((ok?'ok   ':'FAIL ')+name+' '+JSON.stringify(values));
 const shot=[],sounds=[],falls=[],sight=[],off=[bus.on('alarm:shot',x=>shot.push(x.id)),bus.on('noise',x=>sounds.push(x.kind)),bus.on('player:takedown',x=>falls.push(x.drop)),bus.on('ai:sighting',x=>sight.push(x))];
 const restart=()=>{input.clear();g.startMission('rebel',{skipIntro:true});g.step(.2,1/60)};
 try{
  g.render=()=>{};restart();
  for(const panel of g.world.markers.alarms){
   const d=new V(-Math.sin(panel.yaw),0,-Math.cos(panel.yaw)),o=panel.pos.clone().addScaledVector(d,-.6);o.y+=1.35;
   check('wall in front blocks '+panel.id,!W.ball.panel(o,d,.5));
   W.ball.fire(DEFS.pistol,o.clone().setY(o.y+.85),d,o);
   check('post alone leaves circuit intact',!ai.alarmDisabled(panel.id));
   W.ball.fire(DEFS.pistol,o,d,o);
   check('live box sparks and fails '+panel.id,ai.alarmDisabled(panel.id)&&shot.includes(panel.id)&&sounds.includes('sparks'),shot);
  }
  restart();
  const h=ai.enemies.find(e=>e.type==='heavy');
  h.yaw=0;
  const hit=(z,part='body')=>{const old=h.health;ai.damage(h,{amount:40,by:'player',weapon:'ak',part,dir:new V(0,0,z),point:h.pos.clone()});return old-h.health};
  const first=hit(1),saved=ai.snapshot();hit(1);hit(1);
  const broken=h.armor===0,after=hit(1),rear=hit(-1);
  check('plate breaks; exposed back takes extra damage',broken&&first<after&&rear>after,[first,after,rear]);
  restart();ai.restore(saved);
  const heavy=ai.enemies.find(e=>e.id===h.id);
  check('plate damage persisted',heavy.armor===34,heavy.armor);
  const e=ai.enemies.find(e=>e.type==='rifleman');
  const pos=P.pos.clone();e.eye.copy(pos).y+=1.6;e.yaw=0;e.state='post';
  A.P.active=true;A.P.vis=1;A.P.hidden=false;A.P.eye.copy(e.eye).add(new V(0,6,-4));A.P.chest.copy(A.P.eye).y-=.4;
  const sim={...A,los:()=>true,report:()=>{},bodies:[],t:3,D:g.difficulty};
  look(sim,e,.15);const low=e.rate;e.state='search';e.awareness=.99;look(sim,e,.15);
  check('rooftop hidden from calm guard, visible in search',low===0&&e.rate>0&&sight.some(q=>q.enemyId===e.id&&q.elevation>50),[low,e.rate]);
  restart();
  const guard=ai.enemies.find(q=>q.type==='rifleman');
  guard.pos.copy(P.pos);guard.gy=P.pos.y;guard.path=null;guard.pt=3;guard.speed=guard.speedWant=0;
  P.pos.y+=3.2;P.pos.z+=.65;P.vel.set(0,-4,0);P.grounded=P._.move.motor.grounded=false;P.yaw=0;
  input.tap('melee');g.step(.05,1/60);
  check('no instant kill from height',guard.alive);
  g.step(1.6,1/60);
  check('drop connects during descent, ends grounded',!guard.alive&&falls.includes(true)&&P.grounded&&P.mode==='walk',[guard.alive,falls,P.mode,P.grounded]);
 }finally{for(const f of off)f();g.render=draw;restart()}
 return out
}

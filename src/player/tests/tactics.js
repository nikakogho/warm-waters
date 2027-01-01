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
  // from a standing start on real edges of this map: roof rims, walls, stair heads
  const spots=[];
  for(let i=0;i<g.nav.nodes.length&&spots.length<14;i+=7){
   const n=g.nav.nodes[i];if(!n||n.link||spots.some(s=>Math.hypot(s.n.x-n.x,s.n.z-n.z)<8))continue;
   for(let k=0;k<8;k++){
    const x=n.x+Math.sin(k*Math.PI/4)*1.6,z=n.z+Math.cos(k*Math.PI/4)*1.6,h=g.physics.raycast(new V(x,n.y+.4,z),new V(0,-1,0),6);
    if(!h||h.normal.y<.9||n.y-h.point.y<2.5||n.y-h.point.y>5)continue;
    if([.35,1.1].some(u=>g.physics.raycast(new V(n.x,n.y+u,n.z),new V(x-n.x,0,z-n.z).normalize(),1.95)))continue;
    spots.push({n,x,z,y:h.point.y});break
   }
  }
  const tried=[];
  for(const s of spots){
   restart();for(const q of ai.enemies)if(q.type!=='rifleman'||q!==ai.enemies.find(e=>e.type==='rifleman')){q.pos.set(q.pos.x,q.pos.y-60,q.pos.z);q.path=null;q.pt=99}
   const q=ai.enemies.find(e=>e.type==='rifleman'),put=()=>{q.pos.set(s.x,s.y,s.z);q.gy=s.y;q.path=null;q.pt=3;q.speed=q.speedWant=0};
   P.teleport(new V(s.n.x,s.n.y+.03,s.n.z));put();P.yaw=Math.atan2(-(s.x-s.n.x),-(s.z-s.n.z));g.step(.2,1/60);put();
   const row={h:+(s.n.y-s.y).toFixed(1),prompt:P.promptText};P.yaw+=Math.PI;g.step(.15,1/60);row.behind=P.promptText;P.yaw-=Math.PI;put();g.step(.1,1/60);
   const hp=P.health;input.tap('melee');row.way=[];for(let i=0;i<27;i++){g.step(.1,1/60);if(i<11)row.way.push([P.mode[0],+(P.pos.y-s.y).toFixed(2),+Math.hypot(P.pos.x-q.pos.x,P.pos.z-q.pos.z).toFixed(2),+Math.hypot(q.pos.x-s.x,q.pos.z-s.z).toFixed(2)])}row.dead=!q.alive;row.hp=P.health-hp;row.ok=P.grounded&&P.mode==='walk';tried.push(row)
  }
  const offered=tried.filter(r=>/Drop takedown/.test(r.prompt||''));
  check('a drop is offered from standing edges, only towards the guard',spots.length>2&&offered.length>=spots.length-1&&offered.every(r=>!/Drop takedown/.test(r.behind||'')),tried);
  const wrong=offered.filter(r=>!(r.dead&&r.ok&&r.hp>=0));check("and lands on him unhurt",offered.length&&!wrong.length,[offered.length,wrong]);
 }finally{for(const f of off)f();g.render=draw;restart()}
 return out
}

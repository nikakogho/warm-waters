// "Two Cups" on its own small map: from the roof to the last ring with real input, the fight for the knife won and lost, Nanuli out of harm's way, the hatch, the order "alive" and its end, both ways out, saves.
import {B} from '../../actors/bones.js';
export async function run(g){const{THREE,input,player:P,ai,weapons:W,story:S,world,nav}=g,C=world.play,m=world.markers,cp=S.checkpoint,res=S.results,out=[],draw=g.render,kept={...localStorage};g.render=()=>{};
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x))),r1=p=>p.toArray().map(v=>+v.toFixed(1)).join();let pr=null;const up=g.ui.prompt;g.ui.prompt=(...a)=>{pr=a[0];return up?.apply(g.ui,a)};
 const kill=e=>ai.kill(e,{by:'player',weapon:'ak',part:'body'}),en=id=>ai.enemies.find(e=>e.id===id),until=(f,s)=>{let t=0;while(!f()&&t<s){step(1/60);t+=1/60}return f()?Math.max(.1,+t.toFixed(1)):0},hold0=g.settings.struggleHold;
 const begin=()=>{g.startMission('rebel',{skipIntro:true,mission:'cups'});step(.3)},face=p=>{const e=P.eye();P.yaw=Math.atan2(-(p.x-e.x),-(p.z-e.z));P.pitch=Math.atan2(p.y-e.y,Math.hypot(p.x-e.x,p.z-e.z))};
 const walk=(x,z,s=12)=>{let t=0;input.set('forward',true);while(Math.hypot(P.pos.x-x,P.pos.z-z)>.4&&t<s){if(P.mode==='walk')P.yaw=Math.atan2(-(x-P.pos.x),-(z-P.pos.z));step(1/60);t+=1/60}input.clear();return Math.hypot(P.pos.x-x,P.pos.z-z)<.5};
 // plays the knife: dodge = step aside in time, take = catch and turn
 let alignment;
 const fight=({dodge=true,take=true,s=90}={})=>{let t=0;while(C.S.step==='knife'&&t<s){const f=C.S.fight;input.held.delete('right');if(f){
  if(alignment==null&&f.ph==='lunge'&&f.hit)alignment=V(0,0,-1).applyQuaternion(world.cups.prop.knife.quaternion).dot(V(f.dir[0],0,f.dir[1]));
  if(dodge&&(f.ph==='wind'&&f.t>.55||f.ph==='lunge'))input.held.add('right');if(take&&f.ph==='open'&&f.t>.3)input.tap('melee');if(take&&f.ph==='bar'){if(g.settings.struggleHold)input.held.add('melee');else if(Math.round(t*60)%9===0)input.tap('melee')}else input.held.delete('melee')}step(1/60);t+=1/60}input.clear();return+t.toFixed(1)};
 const jump=to=>{begin();const order=['home','table','knife','arms'];for(const s of order.slice(0,to==='knife'?2:4))C.done(s);P.teleport(V(-1.9,6.4,-12.4),0);C.restore({step:to,kills:0,lamps:[]});step(.2)};
 const will=g.mission.surrender;g.mission.surrender=0; // giving up has its own suite; here only the last man does
 try{cp.clear(true);res.clear(true);g.settings.struggleHold=false;begin();
  log('mission and map',g.mission.id==='cups'&&world.map==='cups'&&g.state==='playing'&&ai.enemies.length===10,[g.mission.id,world.map,ai.enemies.length]);
  // ---- the ground
  {const seen=new Set(),q=[],n0=nav.nearest(m.playerSpawn.pos,2);if(n0){q.push(n0);seen.add(n0.id)}while(q.length)for(const[k]of q.pop().nb)if(!seen.has(k.id)){seen.add(k.id);q.push(k)}const n1=nav.nearest(m.climbs[0].bottom,2),house=new Set([n1.id]);q.push(n1);while(q.length)for(const[k]of q.pop().nb)if(!house.has(k.id)){house.add(k.id);q.push(k)}
   const at=(n,x,y,z)=>{const k=nav.nearest(V(x,y,z),1.5);return[n,!!k&&house.has(k.id)&&Math.abs(k.y-y)<.8]},L=[at('kitchen',-1.5,6.4,-12),at('top gallery',-6.8,6.4,-3),at('first gallery',6.8,3.2,-6),at('south gallery',0,3.2,3.8),at('yard',2,0,1),at('cellar',6.6,0,-12.8),at('cellar stair',.6,3.6,-14.5),at('passage',0,0,7),at('street',-18,0,14.5),at('terrace',4,6.4,7.5),at('east roof',20,5.8,6)];log('house, stairs, cellar, passage and street hang together',L.every(l=>l[1]),L.filter(l=>!l[1]).map(l=>l[0]));log('start roof reaches the ladder',seen.has(nav.nearest(m.climbs[0].top,2)?.id),seen.size)}
  // This roof and the cellar occupy the same x/z footprint as the kitchen.
  P.teleport(V(-1.5,9.95,-12),0);step(6);
  log('over the kitchen does not start tea',P.pos.y>9&&S.phase==='home'&&!C.S.said.includes('sit'),[r1(P.pos),S.phase]);
  begin();
  // ---- 5b: over the roofs with real input
  log('she calls',until(()=>C.S.said.includes('call'),5)>0);const legs=[walk(-16,3.3),walk(-11.5,3.4),walk(-8.7,6.5)];face(V(-6,6.4,6.5));step(.3);const top=pr;input.tap('interact');step(.3);const on=P.mode;input.set('back',true);const climbed=until(()=>P.pos.y<6.6&&P.mode==='walk',8);input.clear();
  log('roof, ramp and ladder',legs.every(Boolean)&&climbed>0,[legs,top,on,climbed,r1(P.pos),P.mode]);
  const l2=[walk(-5.4,6),walk(-5.2,4),walk(-6.6,2.4),walk(-6.7,-9),walk(-1.5,-9.2)];face(V(-1.5,7.4,-10.2));step(.3);const door=pr;input.tap('interact');step(.8);l2.push(walk(-1.5,-10.9));step(2);
  log('threshold is still outside the conversation',S.phase==='home'&&!C.S.said.includes('sit')&&!world.cups.doors.get('kitchen').locked,[r1(P.pos),S.phase]);
  l2.push(walk(-1.5,-11.6));log('terrace, gallery, kitchen door',l2.every(Boolean)&&/door/i.test(door||''),[l2,door,r1(P.pos)]);
  step(1);log('guns stay by the door',S.phase==='table'&&P.unarmed&&world.cups.prop.guns.visible,S.phase);{const W0=W.slots[0].mag;input.set('fire',true);step(.6);input.clear();log('no shooting in her kitchen',W.slots[0].mag===W0)}step(2);
  // ---- 5c
  walk(-2.9,-12.4,4);face(V(-3.55,7.1,-12.45));step(.3);const sit=pr;input.tap('interact');step(1);log('sit down',/Sit/.test(sit||'')&&C.S.seated,sit);const shook=until(()=>world.cups.prop.truck.visible,12);const prev=P.pos.clone();let jumpDistance=0;
  const table=until(()=>{jumpDistance=Math.max(jumpDistance,P.pos.distanceTo(prev));prev.copy(P.pos);return C.S.step==='knife'},70);
  const entered=until(()=>{jumpDistance=Math.max(jumpDistance,P.pos.distanceTo(prev));prev.copy(P.pos);return !!C.S.fight},6);
  log('stand and step back without teleporting',entered&&jumpDistance<.08,[jumpDistance,r1(P.pos)]);
  const knife=world.cups.prop.knife;
  let err=0;
  for(let j=0;j<170;j++){
   step(1/60);
   const centre=V(0,.001,.075).applyQuaternion(knife.quaternion).add(knife.position);
   err=Math.max(err,centre.distanceTo(C.nan.world(B.handR,-.034,-.078,0,new THREE.Vector3())));
  }
  log('knife handle stays inside her fist as she draws back',err<.003,err);
  log('the table: every line in order',table>0&&C.S.said.slice(1).join()==='sit,truck,baker,midnight,alive,who,box,many',[shook,table,C.S.said]);log('checkpoint after the table',cp.memory?.why==='table'&&cp.memory.story.phase==='knife',cp.memory?.why);
  // ---- 5d won
  const hp=P.health,t1=fight();log('blade points along the lunge at impact',alignment>.7,alignment);log('the knife, won',C.S.step==='stare'&&P.health===hp&&['son','otar','yes'].every(x=>C.S.said.includes(x)),[C.S.step,t1,P.health]);log('nobody can hurt her',!ai.enemies.some(e=>e.actor===C.nan)&&!ai.raycast(P.eye(),V(C.N.x-P.pos.x,0,C.N.z-P.pos.z).normalize(),5));
  const look=until(()=>C.S.step==='arms',40),k=world.cups.prop.knife.position;log('the look, the knife laid down, the photograph',look>12&&S.phase==='arms'&&k.y>7.1&&k.y<7.3&&!world.cups.prop.photo.visible&&C.S.said.includes('surrounded'),[look,S.phase,P.mode]);
  walk(-1,-11.7,5);face(V(-.5,7,-10.6));step(.3);const guns=pr;input.tap('interact');step(.4);log('guns back, second checkpoint',/guns/.test(guns||'')&&!P.unarmed&&W.current?.id==='ak'&&cp.memory?.why==='knife'&&cp.memory.story.phase==='away',[guns,cp.memory?.why]);
  // ---- 5f
  P.godMode=true;P.teleport(V(-1.8,6.4,-12.6),0);P.yaw=0;const up1=until(()=>world.cups.prop.hatchOpen,6),f2=until(()=>C.S.men.floor2.in,8),g1=until(()=>P.mode==='struggle',8)||C.S.grips>0;log('boards lift, the first man takes hold of her rifle',up1>0&&!!g1,[up1,f2,C.S.grips]);
  until(()=>{if(P.mode==='struggle')input.tap('melee');return P.mode==='walk'},8);log('nobody gives up while they want her alive',ai.enemies.length>0&&ai.enemies.every(e=>e.surrender===0));log('they do not shoot',S.phase==='away'&&ai.debug.stats.shots===0,ai.debug.stats.shots);
  jump('floor');P.godMode=true;until(()=>C.S.men.floor2.in,8);step(.75);for(const e of ai.enemies)if(e.id==='floor1')kill(e);P.teleport(V(-1.7,6.4,-13.3),0);face(V(-1.75,6.5,-14.4));step(.25);const kp=pr;input.tap('interact');step(.3);const f=en('floor2'),shut=!world.cups.prop.hatchOpen;step(3);log('the hatch, kicked shut on the second man',/Kick/.test(kp||'')&&shut&&f.pos.y<6&&!world.cups.prop.hatchOpen,[kp,r1(f.pos)]);const re=until(()=>world.cups.prop.hatchOpen,12);log('he pushes it open again',re>0,re);
  step(6);log('alive: '+ai.enemies.filter(e=>C.S.men[e.id].in).length+' in, no shot',ai.debug.stats.shots===0&&C.S.step==='alive');for(const id of['floor2','baton','yard1']){kill(en(id));step(.2)}log('four down: the order changes',C.S.step==='shoot'&&C.S.said.some(x=>/forget/.test(x)),C.S.kills);
  P.teleport(V(-6.8,6.4,-6),Math.PI);const shots=until(()=>ai.debug.stats.shots>0,25);log('now they shoot',shots>0,shots);log('shutters are closed',!!until(()=>world.cups.prop.shuttersClosed,20));log('a lamp put out makes it darker',(()=>{const p=V(-7,6.4,-3.6),a=world.lightAt(p);C.lampOff('w2');return world.lightAt(p)<a-.1})(),+world.lightAt(V(-7,6.4,-3.6)).toFixed(2));
  // ---- a restart in the middle, then out over the roofs
  const gate=world.cups.doors.get('gate');log('the roofs are shut until the yard is clear',!gate.open&&gate.locked);S.checkpoint.save('middle');const n=ai.enemies.filter(e=>e.alive).length;g.startMission('rebel',{from:cp.memory});step(3);log('restart in the middle',C.S.step==='shoot'&&S.phase==='away'&&ai.enemies.length===n&&ai.enemies.every(e=>C.S.men[e.id].in)&&!world.cups.light.on('w2'),[C.S.step,ai.enemies.length,n]);
  P.godMode=true;{const L=ai.enemies.filter(e=>e.alive),last=L.pop();for(const e of L)kill(e);step(.8);const shut=!gate.open;ai.debug.yields.yield(last);step(.8);log('all down, the last one gives up: the gate is open',shut&&last.yielded&&gate.open)}log('they may give up now',ai.enemies.every(e=>e.surrender===undefined));P.teleport(V(3,6.4,6.5),-1.57);input.set('forward',true);until(()=>g.state!=='playing',9);input.clear();log('over the roofs',g.state==='outro',[g.state,r1(P.pos)]);until(()=>g.state==='complete',30);log('last scene, results',g.state==='complete');step(3);
  // ---- by the street, all alive
  jump('floor');P.godMode=true;P.teleport(V(2.4,3.2,3.8),0);step(5);P.teleport(V(0,0,3),Math.PI);const st=[walk(0,8.6,6),walk(-1.4,10.8,6),walk(-19.8,14.4,14)];until(()=>g.state!=='playing',3);log('through the passage and past the truck',g.state==='outro',[st,g.state,r1(P.pos)]);
  // ---- lost
  jump('knife');const t2=fight({dodge:false,take:false}),w=until(()=>g.state==='dead',8);log('the knife, lost',g.state==='dead'&&/signed/.test(S.deathLine)&&P.health>0,[t2,w,S.deathLine]);
  g.settings.struggleHold=true;jump('knife');const t3=fight();log('with the key held instead of tapped',C.S.step==='stare',t3);g.settings.struggleHold=false;
  jump('floor');P.godMode=false;P.teleport(V(-3.4,6.4,-12),0);const w2=until(()=>{if(P.mode==='struggle'&&P.grip.p<.8)input.tap('melee');return g.state==='dead'},120);log('caught',g.state==='dead'&&/Major is pleased/.test(S.deathLine),[w2,S.deathLine,C.S.step]);
  begin();log('a new start begins on the roof',C.S.step==='roofs'&&S.phase==='home'&&P.pos.distanceTo(m.playerSpawn.pos)<1&&world.cups.light.on('w2')&&!P.unarmed);log('errors',g.errors.length===0,g.errors.length)}
 catch(e){out.push('FAIL threw '+e.stack)}
 finally{g.mission.surrender=will;g.render=draw;g.ui.prompt=up;input.clear();P.godMode=false;g.settings.struggleHold=hold0;localStorage.clear();for(const k in kept)localStorage.setItem(k,kept[k])}
 return out}

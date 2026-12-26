// What happens on the mountain, beyond the usual objectives: the lift, the clock, the gas, Gela, the slope behind her, and the end (finale.js). The director (story/index.js) keeps the stages; here they are fulfilled.
import * as THREE from 'three';
import {createRider,GELA} from '../snow/gela.js';import {createSlide} from './slide.js';import {createRiders} from './riders.js';import {createFinale} from './finale.js';import {createShots} from './shots.js';
const BENCH=[-58.4,-208.2],HOME=[-288.6,173.4],CLOCK={story:360,rebel:300,partisan:240},SLIDE={story:10.5,rebel:12,partisan:13.5};
export function createScript(ctx,world){const{bus}=ctx,S=world.snow,P=ctx.player,ski=P.ski,lift=S.lift,at2=([x,z],h=0)=>new THREE.Vector3(x,S.ground(x,z)+h,z),mine=()=>ctx.mission.id==='winter',phase=()=>ctx.story.phase,diff=()=>ctx.difficultyId||'rebel';
 const slide=createSlide(ctx,S),riders=createRiders(ctx,S),fin=createFinale(ctx,S),shots=createShots(ctx,world,fin),rider=createRider(ctx,ski,{pos:at2(BENCH),yaw:2.1,home:{pos:at2(HOME),yaw:-1.9},lines:GELA,onDone:home,onLost:()=>ctx.story.lose('gela')});
 // two hand wheels on the pipes of the gas house
 const wheel=(k,hex)=>{const[u,z]=S.spot[k],G=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:hex,roughness:.45,metalness:.3}),add=(g,f)=>{f?.(g);const q=new THREE.Mesh(g,m);q.castShadow=true;G.add(q)};add(new THREE.TorusGeometry(.19,.022,8,28));for(const a of[0,Math.PI/2])add(new THREE.BoxGeometry(.37,.026,.02),g=>g.rotateZ(a));add(new THREE.CylinderGeometry(.022,.022,.32,8),g=>g.rotateX(Math.PI/2).translate(0,0,-.16));G.position.set(u-.16,S.ground(u,z)+1.22,z);G.rotation.set(0,Math.PI/2,0);G.rotation.order='YXZ';G.name='valve';ctx.scene.add(G);return G},wheels={feed:wheel('feed',0xb02820),vent:wheel('vent',0x2a5a90)};
 // the countdown at the top of the screen
 const el=document.createElement('div');el.style.cssText='position:absolute;top:3.4rem;left:50%;transform:translateX(-50%);padding:.25rem .8rem;background:#16110dcc;color:#f3e6cf;border-left:.2rem solid #b8482a;font-weight:700;letter-spacing:.03em;display:none;pointer-events:none';(document.getElementById('ui')||document.body).append(el);let shown='';const tell=t=>{if(t===shown)return;shown=t;el.textContent=t;el.style.display=t?'':'none'};
 let B={},saved=null,vazha=null,printT=0,seen=new Map(),ps=0;const fresh=()=>({ready:false,skis:false,stop:0,stopped:false,clock:-1,warned:false,feed:false,vent:false,chase1:false,chase2:false,slideT:-1,near:false,final:false,quick:false});B=fresh();
 const use=(id,pos,o)=>P.addInteractable({kind:'use',id,pos,radius:2.4,blind:true,...o});
 function setup(){B=fresh();const s=saved;saved=null;if(s)Object.assign(B,{skis:s.skis,stopped:s.stopped,clock:s.clock,warned:s.warned,feed:s.feed,vent:s.vent,chase1:s.chase1,final:s.final,quick:s.final});B.ready=true;ctx.stats.falls??=0;ctx.stats.others??=0;
  slide.reset();riders.forget();fin.reset();rider.reset();rider.offer();seen.clear();ski.toggle.off=!B.skis;const ph=phase();
  vazha=ctx.actors.spawn('civilian',{look:'vazha'});vazha.root.position.copy(at2(S.spot.vazha));vazha.root.rotation.y=-1.2;ctx.story.civilians.push({id:'vazha',who:'vazha',actor:vazha,pos:vazha.root.position,yaw:-1.2,home:vazha.root.position,state:'safe',path:[]});ctx.story.civilians.push({id:'gela',who:'gela',actor:rider.actor,pos:rider.actor.root.position,yaw:0,home:rider.actor.root.position,state:'safe',path:[]});
  use('skis',at2(S.spot.rack),{text:'Take the skis',enabled:()=>!B.skis,onUse(){B.skis=true;ski.toggle.off=false;if(P.mode==='walk')ski.toggle();ctx.story.advance('out');ctx.story.cue('skis');ctx.story.cue('board');lift.offer()}});if(B.skis)lift.offer();
  use('key',at2(S.spot.panel),{text:'Pull the firing key',hold:2,radius:2.2,enabled:()=>/^(out|ride|key)$/.test(phase()),onUse(){ctx.story.advance('out');ctx.story.advance('ride');ctx.story.advance('key')}});
  for(const[id,text]of[['feed','Shut the feed valve'],['vent','Open the vent']])use(id,at2(S.spot[id]),{text,hold:4,radius:1.9,enabled:()=>phase()==='valve'&&!B[id],onUse(){B[id]=true;S.sound.click(1);if(B.feed&&B.vent)ctx.story.advance('valve');else ctx.ui.toast?.(id==='feed'?'The feed is shut. Now the vent':'The vent is open. Now the feed','info')}});
  use('carbine',at2([-286.6,175.2]),{text:'Take the hunting carbine from the cab',enabled:()=>/^(gallery|lyutov)$/.test(phase())&&!ski.man&&!ctx.weapons.owns('carbine'),onUse(){ctx.weapons.give('carbine')}});
  use('door',at2(S.spot.door),{text:'Dig',hold:5,radius:3.2,enabled:()=>phase()==='dig',onUse(){ctx.story.advance('dig')}});
  const later=/^(gela|gallery|lyutov|dig)$/.test(ph);if(/^(valve)$/.test(ph)||later)lift.stop('key');if(ph==='gallery'||ph==='lyutov'||ph==='dig'){rider.home(at2(HOME))}
  if(ph==='gela'){const p=at2([BENCH[0]+2.0,BENCH[1]+1.3]);if(s?.gela)P.teleport(p,Math.atan2(-(BENCH[0]-p.x),-(BENCH[1]-p.z)));}
  if(s?.on&&!B.final)ski.put(true);if(B.final)fin.begin(true)}
 // ---- stages as they change
 function entered(id){if(id==='valve'){lift.stop('key');B.clock=CLOCK[diff()];S.sound.click(1)}
  if(id==='gela'){B.clock=-1}
  if(id==='gallery'){B.slideT=6.5;ctx.story.cue('gelaUp');fin.stand()}
  if(id==='lyutov'){fin.begin(false);B.final=true;ctx.story.checkpoint.save('gallery')}}
 function home(){ski.put(false);slide.on&&(slide.on=false);riders.clear();ctx.story.cue('gallery');ctx.story.advance('gallery')}
 fin.onQuiet=()=>{ctx.story.advance('lyutov');ctx.weapons.setHidden?.(true);B.hide=true};
 let last='';
 // footprints in loose snow: whoever comes across them turns and follows them with his eyes
 const near=new THREE.Vector3(),o={powder:0,ice:0};function prints(dt){if((printT-=dt)>0)return;printT=.7;const A=ctx.ai.debug;if(A.level==='combat')return;for(const e of A.enemies){if(!e.alive||e.script||e.awareness>.4||!/^(post|patrol|return)$/.test(e.state)||(seen.get(e)??-99)>A.t-30)continue;const i=S.tracks.near(e.pos.x,e.pos.z,5,{who:'player',since:ctx.time-90});if(i<0)continue;const k=S.tracks.get(i);if(S.powder(k.x,k.z,o).powder<.4)continue;
   seen.set(e,A.t);near.set(k.x,e.pos.y,k.z);let j=i,n=0;while(n++<40&&(j=S.tracks.next(j))>=0){const q=S.tracks.get(j);near.set(q.x,S.ground(q.x,q.z),q.z)}e.stim.copy(near);e.awareness=.66;e.curious=true;e.calmT=0;e.heard='tracks';A.bark(e,'tracks');ctx.story.cue('tracksFound');break}}
 bus.on('ski:fall',()=>{if(!mine()||ctx.state!=='playing')return;if(!/lyutov|dig/.test(phase()))ctx.stats.falls=(ctx.stats.falls||0)+1;ctx.story.cue('fall')});
 bus.on('enemy:killed',({enemy})=>{if(mine()&&enemy!==fin.boss)ctx.stats.others=(ctx.stats.others||0)+1});
 bus.on('alert',({level})=>{if(mine()&&level==='combat'&&P.mode==='lift')ctx.story.cue('liftSeen')});
 bus.on('lift',({kind,at})=>{if(!mine()||ctx.state!=='playing')return;if(kind==='off'&&at==='top')ctx.story.advance('ride')});
 function update(dt){if(!mine())return;const play=ctx.state==='playing';if(!play){tell('');if(ctx.state==='dead'||ctx.state==='paused')S.sound.rumble(0,0);return}if(!(dt>0))return;if(!B.ready){if(!phase()||!P.alive)return;setup();last=phase()}
  const ph=phase();if(ph!==last){last=ph;entered(ph)}
  // Vazha looks up when she comes near
  if(vazha&&!vazha.gone){const p=vazha.root.position,d=p.distanceTo(P.pos);vazha.aimAt(d<9?near.copy(P.pos).setY(P.pos.y+1.5):null)}
  if(ph==='ride'){if(P.pos.z<-545&&P.mode!=='lift')ctx.story.advance('ride');if(P.mode==='lift'){if(lift.t>95)ctx.story.cue('rideView');if(!B.stopped&&lift.t>(lift.towers[5].s+lift.towers[4].s)/2){B.stopped=true;B.stop=35;lift.stop('mountain');ctx.story.cue('liftStops')}}}
  if(B.stop>0){const b=B.stop;B.stop-=dt;if(b>25&&B.stop<=25)ctx.story.cue('liftListens');if(b>3&&B.stop<=3)ctx.story.cue('liftGoes');if(B.stop<=0)lift.start()}
  prints(dt);for(const k in wheels)if(P.interactProgress>0&&ctx.input.down('interact')&&ph==='valve'&&!B[k]&&Math.hypot(P.pos.x-S.spot[k][0],P.pos.z-S.spot[k][1])<1.7)wheels[k].rotation.z+=dt*2.4;
  // the clock runs from the key to the valves
  if(B.clock>0&&ph==='valve'){B.clock-=dt;if(B.clock<120&&!B.warned){B.warned=true;ctx.story.cue('deadline')}const n=Math.max(0,Math.ceil(B.clock));tell('The slope comes down in '+(n/60|0)+':'+String(n%60).padStart(2,'0'));if(B.clock<=0)return ctx.story.lose('time')}else tell('');
  const k=S.along(P.pos.x,P.pos.z,P.mode==='ski'&&ps?ps:null,40);ps=k.s;
  if(ph==='valve'&&!B.chase1&&ctx.stats.detected>0&&P.mode==='ski'&&k.s>110&&k.s<300&&k.d<40){B.chase1=true;riders.add(k.s,48,500,.16,1);riders.add(k.s,56,470,.14,-1);ctx.story.cue('chase')}
  // ---- Gela
  if(/^(gela|gallery|lyutov|dig)$/.test(ph))rider.update(dt);if(ph==='gela'&&!B.near&&rider.state==='waits'&&P.pos.distanceTo(rider.actor.root.position)<6&&ctx.ai.alert!=='combat'&&P.speed<3){B.near=true;ctx.story.checkpoint.save('gela')}
  if(ph==='gela'&&rider.state==='rides')ctx.story.advance('gela');
  if(ph==='gallery'){if(B.slideT>0&&(B.slideT-=dt)<=0){slide.start(Math.max(300,k.s-62),SLIDE[diff()]);S.sound.bang();ctx.cine?.shake?.(.35,1.2);ctx.story.cue('slide');if(diff()!=='story'&&!B.chase2){B.chase2=true;riders.add(Math.max(560,k.s),38,735,diff()==='partisan'?.2:.13,1);riders.add(Math.max(560,k.s),46,715,.12,-1)}}
   if(slide.on&&P.alive){if(slide.gap(k.s)<0&&Math.abs(k.u)<40)return ctx.story.lose('slide');for(const e of riders.list.slice())if(e.rs<slide.s){S.weather.burst(e.pos,1);riders.drop(e)}}if(B.slid&&!slide.on)ctx.story.cue('slideOver');B.slid=slide.on}
  slide.update(dt,k.s);fin.update(dt);
  if(ph==='dig'&&B.hide&&(ctx.input.down('aim')||ctx.input.down('fire'))){B.hide=false;ctx.weapons.setHidden?.(false)}}
 return{get beats(){return B},slide,riders,finale:fin,rider,update,
  late(){const waits=rider.state==='waits'&&!/^(gela|gallery|lyutov|dig)$/.test(phase());rider.show();if(waits&&rider.actor)rider.actor.root.visible=false;if(ctx.state==='menu'){el.style.display='none'}},
  reset(){B=fresh();last='';ps=0;tell('');vazha=null;slide.reset();riders.forget();fin.reset();ctx.weapons?.setHidden?.(false)},
  snapshot:()=>({skis:B.skis,on:ski.on,stopped:B.stopped||B.stop>0,clock:B.clock,warned:B.warned,feed:B.feed,vent:B.vent,chase1:B.chase1,final:B.final,gela:phase()==='gela'&&B.near}),restore(s){saved=s},
  shots:o=>shots.table(o),under:()=>shots.under()}}

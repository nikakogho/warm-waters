// The men on the roofs. The places and the ways up are roof-posts.js and stand for good; here is who is there: about half of the
// posts at a time, by a slow rota, fewer on story and more on partisan, within the limits of army-day.js, some with a comrade. They are ordinary street
// posts of ai/index.js: whoever behaves on the street below is nobody to them, with their usual reasons to become hostile.
// Only the roof itself is theirs: who walks up before a man's eyes is told off, and if he stays he is an intruder.
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {dynamicGeometry} from '../vehicles/fleet.js';
import {go,halt} from '../ai/move.js';
import {wrap,yawTo,d2,rnd} from '../ai/types.js';

export const ROUND=840,AGAIN=1200;          // seconds from one relief to the next; until a dead man is replaced. Both shorter on a higher difficulty
const PLACE=240,LEAVE=255,FAR=185,DRAW=330; // metres; from FAR on a man is a speck and may come and go
const LEASH=14,PATIENCE=4;           // metres on the roof, seconds in his sight until it is trespass
const hash=(i,n)=>Math.abs(Math.sin(i*12.9898+n*78.233)*43758.5453)%1;
// The part of every round a post is manned: a third on story, half on rebel, three quarters on partisan.
// In between by the state of the war in the district (war.js)
export const share=often=>often<=1?Math.max(.12,often*.5128-.0128*often*often):Math.min(.85,.5+(often-1)*.4167);
// Neighbours are half a round apart, each with its own hour of relief: always about that part of them, wherever one is.
const turn=(i,clock,round)=>clock/round+(i%2)/2+i*.0415;
export const manned=(i,clock,often=1,round=ROUND/often)=>turn(i,clock,round)%1<share(often);

export function installArmyRoofs(g){
 const {player:p,bus,ai}=g,day=g.city.armyDay,posts=g.world?.uptown?.roofPosts;
 if(!posts||!day||!ai?.placePost)return {};
 const all=posts.map((q,i)=>({...q,i,free:undefined,e:null,mate:null,spot:q.mate,men:[{id:'roof-'+q.id},{id:'roof-'+q.id+'-2'}]}));
 const things=typeof document==='undefined'?null:gear(g.scene),men=new Map(),to=new T.Vector3();
 let clock=rnd(0,ROUND),tick=0,dirty=true,fresh=true,lx=1e9,lz=1e9,told=-99;
 // the share of manned posts follows the war in the district of the post, not in the player's
 const held=q=>g.city.war?.active?Math.max(.2,g.city.war.density(q.district)):1;
 const on=i=>manned(i,clock,day.level*held(posts[i]),ROUND/day.level),round=i=>Math.floor(turn(i,clock,ROUND/day.level));
 const away=q=>Math.hypot(q.pos.x-p.pos.x,q.pos.z-p.pos.z);
 const record=e=>men.set(e.id,{hp:e.alive&&!e.yielded?e.health:0,at:men.get(e.id)?.hp===0?men.get(e.id).at:clock});
 const dead=id=>{const m=men.get(id);if(m?.hp!==0)return false;if(clock-m.at<AGAIN/day.level)return true;men.delete(id);return false};

 function man(q,k,type,at){
  const {id}=q.men[k],old=ai.enemies.find(e=>e.id===id);if(old&&!ai.retirePost(old))return null;
  const lease=day.take('roof',{x:at.x,z:at.z,r:3,...(k?{men:1}:{snipers:1})});if(!lease)return null;
  const e=ai.placePost({id,type,pos:at,yaw:q.yaw,patrol:[],seat:.45});if(!e){lease.end();return null}
  // exactly behind his sandbags, not on the nearest metre of the navigation
  e.pos.copy(at);e.home.copy(at);e.gy=at.y;e.roof=q;e.lease=lease;
  const m=men.get(id);if(m?.hp>0)e.health=Math.min(e.maxHealth,m.hp);
  if(k)e.script=()=>false;   // the comrade is not one of the pavement's guards: reports and inspections do not count on him
  else e.duty=pause(q);
  return e
 }
 // now and then he leans his rifle, sits down under the net, smokes and drinks from the flask
 function pause(q){
  let phase='',t=rnd(50,140),sip=0;
  return (A,e,dt)=>{
   if(phase==='sit'&&e.actor.rig&&e.actor.rig.mode!=='sit'){e.actor.play('sit')}
   if(!phase){if((t-=dt)>0)return false;phase='go';e.away=true;go(A,e,q.rest,1.15,{direct:true});return}
   if(e.path||e.waiting){e.faceYaw=null;return}
   if(phase==='go'){
    if(d2(e.pos,q.rest)>.8){phase='';t=60;return false}
    halt(A,e);phase='sit';t=rnd(35,65);sip=4;e.actor.play('sit');e.resting=true
   }
   if(phase==='sit'){
    e.faceYaw=q.yaw;if((sip-=dt)<=0){sip=rnd(9,14);e.actor.play('toast');things?.puff(e)}
    if((t-=dt)>0)return;
    e.actor.play('idle');e.resting=false;phase='back';go(A,e,q.pos,1.15,{direct:true});return
   }
   phase='';t=rnd(120,260);e.away=false;e.faceYaw=q.yaw;return false
  }
 }
 function relieve(q,k){const e=k?q.mate:q.e;if(!e)return true;if(!ai.withdrawPost(e))return false;e.lease?.end();q[k?'mate':'e']=null;return true}
 function settle(q){
  for(const k of ['e','mate']){
   const e=q[k];if(!e)continue;
   if(!ai.enemies.includes(e)||!e.alive||e.yielded){if(ai.enemies.includes(e))record(e);e.lease?.end();if(!e.alive||!ai.enemies.includes(e))q[k]=null;continue}
   record(e);
   if(e.resting&&e.state!=='post'){e.resting=false;e.actor.play('idle');if(e.state==='combat')e.actor.play('aim')}
  }
  const free=!day.occupied(q.pos),d=away(q);
  if(q.free!==free&&(q.free===undefined||day.unseen(q.pos,4,DRAW,2))){q.free=free;dirty=true}
  const want=!free&&day.roam()&&on(q.i),hid=d>FAR||day.unseen(q.pos,3);
  if(q.e||q.mate){
   if(d>LEAVE||!want&&hid){for(const k of [1,0])if(relieve(q,k)&&!want)men.delete(q.men[k].id)}
   return
  }
  if(!want||d>PLACE||q.free||!day.calm()||!hid&&!(fresh&&d>18)||dead(q.men[0].id))return;
  if(all.reduce((n,r)=>n+(r.e?1:0),0)>=day.limit.snipers)return;
  q.e=man(q,0,'sniper',q.pos);
  if(q.e&&hash(q.i,round(q.i))<.4&&!dead(q.men[1].id))q.mate=man(q,1,'rifleman',q.spot)
 }
 // His roof. Sight of ai/perception.js stays switched off for a calm street post, so this is the one thing he watches himself.
 function watch(dt){
  for(const q of all)for(const e of [q.e,q.mate]){
   if(!e?.alive||e.yielded||e.held||e.state==='combat'||g.city.occupation?.wanted)continue;
   const d=e.pos.distanceTo(p.pos);
   if(d>LEASH||Math.abs(e.pos.y-p.pos.y)>1.6||!p.alive||p.mode==='climb'||p.mode==='takedown'){e.intruder=Math.max(0,(e.intruder||0)-dt*.5);continue}
   const a=Math.abs(wrap(yawTo(e.pos,p.pos)-e.yaw)),sees=a<(e.chat?.55:.9)&&g.physics.lineOfSight(e.eye,to.copy(p.eye()));
   const hears=!p.crouched&&p.speed>5&&d<6.5;
   // His mind is on the street, or on the man he talks to: somebody at the edge of his eye takes a moment, longer far off or crouched
   if(!sees&&!hears)e.glimpse=Math.max(0,(e.glimpse||0)-dt*.5);
   else e.glimpse=Math.min(1.2,(e.glimpse||0)+dt*(hears||d<3?2:(a<.5?1.4:.7)*(p.crouched?.5:1)*(d>8?.7:1)*(e.chat?.6:1)));
   if(e.glimpse>=1&&(sees||hears)){
    e.stim.copy(p.pos);e.calmT=0;e.awareness=Math.max(e.awareness,.42);   // stops, turns and stares (ai/calm.js)
    if(sees&&(e.intruder=(e.intruder||0)+dt*(g.weapons&&!g.weapons.holstered?2:1))>.5&&clock-told>20){told=clock;g.ui?.toast?.('Army roof · Get down, or he will shoot','warn')}
   }else e.intruder=Math.max(0,(e.intruder||0)-dt*.25);
   if(e.intruder>PATIENCE){e.intruder=e.glimpse=0;const A=ai.debug;e.mem.pos.copy(p.pos);e.mem.t=A.t;e.mem.known=true;A.report(e)}
  }
 }
 function draw(){
  if(!things||!dirty&&Math.hypot(p.pos.x-lx,p.pos.z-lz)<20)return;
  dirty=false;lx=p.pos.x;lz=p.pos.z;things.fill(all.filter(q=>away(q)<DRAW))
 }
 function start(){
  for(const q of all){q.e=q.mate=null;q.free=undefined}
  fresh=true;tick=0;dirty=true
 }
 bus.on('reset',start);
 bus.on('city:control',()=>{tick=0});
 bus.on('enemy:killed',({enemy:e})=>{if(!e?.roof)return;men.set(e.id,{hp:0,at:clock});e.lease?.end();e.resting=false});
 return {
  posts:all,manned:on,get clock(){return clock},set clock(t){clock=t},
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;
   clock+=dt;things?.update(dt);
   if((tick-=dt)<=0){const t=.2-tick;tick=.2;for(const q of all)settle(q);fresh=false;watch(Math.min(t,.4));draw()}
  },
  // the hour of the rota and the dead
  snapshot(){for(const q of all)for(const e of [q.e,q.mate])if(e)record(e);return {clock:Math.round(clock),men:Object.fromEntries([...men].map(([k,m])=>[k,{hp:m.hp,ago:Math.round(clock-m.at)}]))}},
  restore(s){
   men.clear();if(Number.isFinite(s?.clock)&&s.clock>=0)clock=s.clock;
   for(const [k,m] of Object.entries(s?.men||{}))if(Number.isFinite(m?.hp))men.set(k,{hp:Math.max(0,m.hp),at:clock-Math.max(0,Number(m.ago)||0)});
   start()
  }
 }
}

// What is there only as long as the army is: a camouflage net on four sticks, a folding stool, flask, mug and ashtray on the
// crate, a small flag. Five draw calls for the whole city. In a free district the flag is Georgian and the rest is gone.
function gear(scene){
 const build=fn=>{const b=new Batch({chunk:0});fn(b);return dynamicGeometry(b)},NONE=new T.Matrix4().makeTranslation(0,-500,0);
 const net=build(B=>{
  const n=6,m=5,w=2.7,d=2.4,c=[0x5a6043,0x6d6b48,0x474d36,0x7a7452],P=(i,j)=>{const u=i/n,v=j/m,e=(i%n===0||j%m===0)?.08*Math.sin(i*5+j*3):0;return [(u-.5)*w+e,2.28-v*.3-.34*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)+.05*Math.sin(i*2.7+j*4.1),(v-.5)*d+e]};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)B.quad(P(i,j+1),P(i+1,j+1),P(i+1,j),P(i,j),L.cloth,c[(i*3+j*5+i*j)%4]);
  // strips of cloth hanging from the edges
  for(let i=0;i<n;i++)for(const j of [0,m]){const a=P(i,j),b=P(i+1,j),h=.18+.17*Math.abs(Math.sin(i*2.3+j));B.tri(a,b,[(a[0]+b[0])/2+.05,a[1]-h,a[2]],L.cloth,c[(i+j)%4])}
  for(const x of [0,n])for(const z of [0,m]){const [X,Y,Z]=P(x,z);B.box(X,0,Z,.05,Y+.05,.05,L.woodTrim,0x6b5138)}
 });
 const stool=build(B=>{
  B.box(0,.42,0,.4,.035,.34,L.cloth,0x5d6444,{skip:''});
  for(const x of [-.17,.17]){B.beam([x,0,-.17],[x,.42,.15],.03,.03,L.metal,0x4a4f50);B.beam([x,0,.17],[x,.42,-.15],.03,.03,L.metal,0x4a4f50)}
  B.box(.62,0,.1,.42,.24,.26,L.cloth,0x55593d,{ry:.4});   // his pack
 });
 const table=build(B=>{
  B.cyl(-.2,0,.02,.045,.25,8,L.metal,0x4d6b52);B.cyl(-.2,.25,.02,.035,.05,8,L.metal,0xb9b9b0);
  B.cyl(.02,0,-.08,.04,.08,8,L.metal,0xc9c4b4);
  B.cyl(.2,0,.06,.055,.03,9,L.metal,0x9a8f6a);for(const a of [0,2,4.1])B.beam([.2+Math.cos(a)*.03,.03,.06+Math.sin(a)*.03],[.2+Math.cos(a)*.075,.045,.06+Math.sin(a)*.075],.012,.012,L.cloth,0xece4d0)
 });
 const cloth=bars=>build(B=>{const n=6,w=1.35,h=.9,z=x=>.07*Math.sin(x*5)*x,y=x=>-.12*x*x;
  for(const [x0,x1,y0,y1,c,lift=0] of bars)for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,q=(x,v)=>[x*w,v*h+y(x*w),z(x*w)+lift];B.quad(q(a,y0),q(b,y0),q(b,y1),q(a,y1),L.cloth,c);B.quad([...q(b,y0).slice(0,2),z(b*w)-lift],[...q(a,y0).slice(0,2),z(a*w)-lift],[...q(a,y1).slice(0,2),z(a*w)-lift],[...q(b,y1).slice(0,2),z(b*w)-lift],L.cloth,c)}});
 const ru=cloth([[0,1,2/3,1,0xf4f4f0],[0,1,1/3,2/3,0x1f3f94],[0,1,0,1/3,0xc3271f]]);
 const ge=cloth([[0,1,0,1,0xf6f3ea],[.43,.57,0,1,0xc8202a,.004],[0,1,.4,.6,0xc8202a,.006],...[.215,.785].flatMap(x=>[.2,.8].flatMap(v=>[[x-.08,x+.08,v-.03,v+.03,0xc8202a,.004],[x-.02,x+.02,v-.12,v+.12,0xc8202a,.004]]))]);
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),both=paint.clone();both.side=T.DoubleSide;
 const make=(name,geo,mat)=>{const m=new T.InstancedMesh(geo,mat,13);m.name='Roof '+name;m.frustumCulled=false;m.matrixAutoUpdate=false;m.receiveShadow=true;m.raycast=()=>{};m.setMatrixAt(0,NONE);m.count=1;scene.add(m);return m};
 const s={net:make('net',net,both),stool:make('stool',stool,paint),table:make('table',table,paint),ru:make('flag',ru,paint),ge:make('free flag',ge,paint)};s.net.castShadow=true;
 // the smoke of one cigarette
 const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),r=x.createRadialGradient(16,16,0,16,16,15);r.addColorStop(0,'rgba(235,235,230,.8)');r.addColorStop(1,'rgba(235,235,230,0)');x.fillStyle=r;x.fillRect(0,0,32,32);
 const smoke=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:0}));smoke.visible=false;scene.add(smoke);let age=9;
 const pose=(v,ry,y=0)=>new T.Matrix4().makeRotationY(ry).setPosition(v.x,v.y+y,v.z);
 return {
  fill(list){
   const l={net:[],stool:[],table:[],ru:[],ge:[]};
   for(const q of list){(q.free?l.ge:l.ru).push(pose(q.flag,q.ry+.5,1.9));if(q.free)continue;l.net.push(pose(q.rest,q.ry));l.stool.push(pose(q.rest,q.yaw));l.table.push(pose(q.crate,q.ry))}
   for(const [k,m] of Object.entries(s)){l[k].forEach((q,i)=>m.setMatrixAt(i,q));if(!l[k].length)m.setMatrixAt(0,NONE);m.count=Math.max(1,l[k].length);m.instanceMatrix.needsUpdate=true}
  },
  puff(e){age=-5.4;smoke.position.set(e.pos.x-Math.sin(e.yaw)*.32,e.pos.y+1.15,e.pos.z-Math.cos(e.yaw)*.32)},
  update(dt){if(age>4){smoke.visible=false;return}age+=dt;if(age<0)return;smoke.visible=true;smoke.position.y+=dt*.22;smoke.scale.setScalar(.12+age*.16);smoke.material.opacity=.4*(1-age/4)}
 }
}

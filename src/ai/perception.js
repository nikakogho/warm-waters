import {vehicleScreens} from '../city/vehicle-screen.js';
import {publicPassage} from './public-passage.js';
import {Vector3} from 'three';
import {TYPES,clamp,wrap,yawTo,d2,d3,rnd} from './types.js';
import {cap,bodyCap,torchSight} from './dark.js';
// Eyes and ears. Nobody reads the player's position except here (sight) and through sounds with an error added.
const a=new Vector3();
export function remember(A,e,pos,err=0){const m=e.mem;m.pos.copy(pos);if(err){m.pos.x+=rnd(-err,err);m.pos.z+=rnd(-err,err);A.paths.snap(m.pos,m.pos)}m.t=A.t;m.known=true}
// Is a body lying here out of sight? grass or shrubs, the stream, or a dark place: no sun and at least 4 of 5 looks at the sky blocked (arches, bridges, porches).
const SKY=[[0,1,0],[.6,1,0],[-.6,1,0],[0,1,.6],[0,1,-.6]],s0=new Vector3(),s1=new Vector3();
export function concealed(A,pos){const W=A.ctx.world;s0.copy(pos);s0.y+=.3;if(A.boxes.some(x=>x.containsPoint(s0)))return'grass';
 for(const p of W.geo?.stream||[]){const w=p.gorge?2.4:2.2;if(Math.abs(p.x-pos.x)<w&&Math.hypot(p.x-pos.x,p.z-pos.z)<w&&Math.abs(pos.y-p.y)<.7)return'water'}
 const sun=W.sun;if(!sun?.isDirectionalLight)return null;s1.copy(sun.position);if(sun.target)s1.sub(sun.target.position);if(s1.lengthSq()<.1||!A.ctx.physics.raycast(s0,s1,120))return null;let n=0;for(const k of SKY)if(A.ctx.physics.raycast(s0,s1.set(...k),9))n++;return n>=4?'dark':null}
// One perception tick (6-10 Hz per enemy). Sets e.sees (0..1 of the body visible) and moves e.awareness.
export function look(A,e,dt){const P=A.P,D=A.D,T=TYPES[e.type],hot=e.state==='combat'||e.state==='alarm',warm=hot||e.state==='search'||e.state==='investigate'||e.state==='suspicious';
 let rate=0,seen=0,source='sight',limit=0;
 // A civilian on a public street is not an intruder. The occupation
 // system handles visible weapons and its warning period. Actual fighting,
 // carrying a body and a live search still use ordinary sight and cover.
 const ops=A.ctx.city?.chapters;
 const restricted=e.hotelGuard&&A.ctx.city?.guestbook?.restricted(P.pos)||
  e.pressGuard&&A.ctx.city?.press?.restricted(P.pos)||
  e.fortGuard&&A.ctx.city?.forts?.restricted(e.fortGuard,P.pos)||
  e.outpostGuard&&A.ctx.city?.warOutposts?.restricted?.(e.outpostGuard,P.pos)||
  e.relayGuard&&A.ctx.city?.relay?.restricted?.(e.relayGuard,P.pos)||
  e.stationGuard&&A.ctx.city?.stationShelter?.restricted?.(e.stationGuard,P.pos)||
  e.lineGuard&&A.ctx.city?.underLine?.watch?.restricted?.(e.lineGuard,P.pos)||
  e.clinicGuard&&A.ctx.city?.clinic?.restricted?.(e.clinicGuard,P.pos)||
  e.pumpGuard&&A.ctx.city?.pumpHouse?.restricted?.(e.pumpGuard,P.pos)||
  e.baseGuard&&A.ctx.city?.bases?.restricted?.(e.baseGuard,P.pos)||
  e.prisonGuard&&A.ctx.city?.prisons?.restricted?.(e.prisonGuard,P.pos)||
  e.depotGuard&&A.ctx.city?.warDepots?.restricted(e.depotGuard,P.pos)||
  e.dispatchGuard&&ops?.avenue?.running&&d3(e.pos,P.pos)<22||
  e.mastGuard&&ops?.mast?.guards.restricted(P.pos)||
  e.kitchenGuard&&ops?.kitchen?.running||e.shelterGuard&&ops?.shelter?.running;
 const trespass=A.ctx.city?.trespass;   // a stolen uniform, and civilians who strayed onto army ground (city/trespass.js)
 const neutral=!hot&&trespass?.passes(e)||!restricted&&!hot&&!P.carry&&!A.ctx.city?.occupation?.wanted&&(e.streetPost||publicPassage(A,e));
 if(P.active&&!e.asleep&&!neutral){const d=d3(e.eye,P.eye),recent=A.t-e.lastSeen<1.5,vis=recent?Math.max(P.vis,.35):P.vis;
  const keen=hot||e.state==='search',range=Math.min(T.range*(hot?1.35:keen?1.2:warm?1.1:1)*(.28+.72*vis),cap(A,e,keen));
  limit=range;if(d<range&&!(P.hidden&&d>3.2&&!recent)){
   const ang=Math.abs(wrap(yawTo(e.eye,P.eye)-e.yaw)),inner=keen?.8:warm?.65:.55,outer=keen?1.6:1.25,touch=d<1.3&&P.noise>.15;
   if(ang<outer||touch){const elev=Math.atan2(P.eye.y-e.eye.y,d2(P.eye,e.eye));
    // A calm guard watches his street. A noise or recent contact makes him check the roofs too.
    // Snipers scan a wider arc. Preserve downhill sight from balconies and towers.
    if(warm||recent||touch||elev<=(e.type==='sniper'?.9:.62)){
    const cloud=A.ctx.city?.steam;
    const chest=!cloud?.blocks?.(e.eye,P.chest)&&!A.ctx.weapons?.smoke?.blocks?.(e.eye,P.chest)&&A.los(e.eye,P.chest)&&!vehicleScreens(A.ctx,e.eye,P.chest);
    const head=!cloud?.blocks?.(e.eye,P.eye)&&!A.ctx.weapons?.smoke?.blocks?.(e.eye,P.eye)&&A.los(e.eye,P.eye)&&!vehicleScreens(A.ctx,e.eye,P.eye);
    seen=chest?(head?1:.6):(head?.4:0);
    if(seen){const x=1-d/range,focus=ang<inner?1:.42*(1-(ang-inner)/(outer-inner))+.08;
     rate=(.05+1.35*Math.pow(x,2.2))*(.12+.88*vis)*focus*(.5+.5*seen)*(hot?1.7:keen?1.4:1)*(e.wary?1.25:1)*(Math.abs(elev)>.45&&!warm?.55:1)*(e.busy?.75:1)*D.detection;
     if(e.fortGuard&&!warm&&!recent&&d>10&&e.type!=='officer'&&e.type!=='sniper'&&
        P.speed<4&&!P.carry&&A.ctx.city?.guestbook?.blends?.())rate*=.55;
     if(d<3.5)rate=Math.max(rate,2.2*focus*D.detection);if(d>range*.5&&focus<.42&&!warm)rate*=.4;if(P.carry)rate=d<24?99:rate*3}}}}} // a comrade over a stranger's shoulder needs no second look
 if(!neutral&&A.ctx.torch){const q=torchSight(A,e,dt);if(q>rate){source='torch';rate=q;seen=Math.max(seen,.6)}}
 e.rate=rate;
 if(rate>0){e.awareness=Math.min(1,e.awareness+rate*dt);e.calmT=0;
  if(e.awareness>=1||e.awareness>.3)remember(A,e,P.pos);
  if(e.awareness>=1&&restricted&&!hot&&trespass?.meet(e))return;   // he shouts first
  if(e.awareness>=1){
   if(A.t-e.lastSeen>1.5||!e.lastSighting){
    const deg=180/Math.PI;
    e.lastSighting={enemyId:e.id,at:A.t,source,state:e.state,observer:e.eye.toArray(),target:P.eye.toArray(),
     distance:d3(e.eye,P.eye),angle:wrap(yawTo(e.eye,P.eye)-e.yaw)*deg,elevation:Math.atan2(P.eye.y-e.eye.y,d2(P.eye,e.eye))*deg,
     range:source==='torch'?30:limit,visibility:P.vis,seen,rate,lit:P.lit,noise:P.noise};
    A.ctx.bus.emit('ai:sighting',e.lastSighting)
   }
   e.sees=seen;e.lastSeen=A.t;e.mem.vel.copy(P.vel);A.report(e)}else e.sees=0}
 else{e.sees=0;e.calmT+=dt;const floor=e.state==='combat'?1:e.state==='search'||e.state==='alarm'?.55:0;
  if(e.calmT>1.2&&e.awareness>floor)e.awareness=Math.max(floor,e.awareness-dt*(e.state==='investigate'||e.state==='suspicious'?.07:.16))}
 // Bodies share the visual cover test with live targets. Temporary smoke
 // interrupts a look without changing a body's persistent concealment.
 if(!hot&&A.bodies.length){let hit=null;for(const b of A.bodies){if(b.found||b.carried)continue;const d=d3(e.eye,b.pos);if(e.asleep||d>(b.hidden?3.5:bodyCap(A,b.pos)))continue;if(Math.abs(wrap(yawTo(e.eye,b.pos)-e.yaw))>1.1&&d>1.5)continue;a.copy(b.pos);a.y+=.35;if(A.ctx.city?.steam?.blocks?.(e.eye,a)||A.ctx.weapons?.smoke?.blocks?.(e.eye,a)||!A.los(e.eye,a))continue;hit=b;e.bodyT+=dt*(1.3-d/24);break}
  if(hit&&e.bodyT>.55){hit.found=true;e.bodyT=0;A.bodyFound(e,hit)}else if(!hit)e.bodyT=Math.max(0,e.bodyT-dt)}}
// kinds that mean "someone is shooting / blowing things up" versus "what was that?"
const LOUD=/shot|gun|explo|grenade|fight/,STEP=/step|foot|run|walk|land|jump|slide/;
const last={kind:'',t:-9,x:0,z:0};
export function hear(A,pos,radius,kind='noise',src=null){if(!(radius>0)||!A.running)return;
 if(last.kind===kind&&Math.abs(A.t-last.t)<.08&&Math.abs(last.x-pos.x)+Math.abs(last.z-pos.z)<1.5)return; // the same sound arriving by two routes
 last.kind=kind;last.t=A.t;last.x=pos.x;last.z=pos.z;
 const loud=LOUD.test(kind),step=STEP.test(kind);let near=null,nd=1e9;
 for(const e of A.enemies){if(!e.alive||e===src||A.apart(e.pos,pos))continue;
  if(step&&e.state!=='combat'&&e.state!=='alarm'&&A.ctx.city?.trespass?.passes(e)&&d3(pos,A.ctx.player.pos)<3)continue;
  if((kind==='step'||kind==='engine')&&publicPassage(A,e,kind)&&d3(pos,A.ctx.player.pos)<3)continue;
  if(e.streetPost&&(step||kind==='engine')&&e.state!=='combat'&&!A.ctx.city?.occupation?.wanted){
   const intrusion=e.mastGuard&&A.ctx.city?.chapters?.mast?.guards.restricted(pos)||
    step&&e.relayGuard&&A.ctx.city?.relay?.restricted?.(e.relayGuard,pos)||
    step&&e.stationGuard&&A.ctx.city?.stationShelter?.restricted?.(e.stationGuard,pos)||
    step&&e.lineGuard&&A.ctx.city?.underLine?.watch?.restricted?.(e.lineGuard,pos)||
    step&&e.clinicGuard&&A.ctx.city?.clinic?.restricted?.(e.clinicGuard,pos)||
    step&&e.pumpGuard&&A.ctx.city?.pumpHouse?.restricted?.(e.pumpGuard,pos)||
    e.baseGuard&&A.ctx.city?.bases?.restricted?.(e.baseGuard,pos)||
    step&&e.pressGuard&&A.ctx.city?.press?.restricted(pos)||
    step&&e.hotelGuard&&A.ctx.city?.guestbook?.restricted(pos);
   if(!intrusion)continue
  }
  let d=d3(e.eye,pos)*(e.asleep?2:1);if(d>radius||A.earth?.(e.pos,pos))continue;
  a.copy(pos);a.y+=.5;let eff=radius*(d<2||A.los(e.eye,a)?1:loud?.75:.55);if(d>eff)continue;
  // Only ordinary footsteps can be lost under a passing diesel, generator hum, or heavy Tbilisi rain.
  if(kind==='step'&&d>4&&(A.ctx.city?.motorCover?.masks(e,pos)||A.ctx.city?.compoundGenerators?.masks?.(e,pos))){
   eff=Math.max(4,eff*.35);if(d>eff)continue
  }
  const rm=A.ctx?.city?.weatherTactics?.rainMask?.()||0;
  if(step&&rm>0&&d>3){eff=Math.max(3,eff*(1-rm));if(d>eff)continue}
  // Sniper-Elite thunderclap window masks a single outdoor shot or glass smash beyond 12 m.
  if((loud||kind==='glass')&&d>12&&A.ctx?.city?.weatherTactics?.thunderMask?.()){
   eff=Math.max(12,eff*.22);if(d>eff)continue
  }
  if(e.asleep)A.wake(e);const s=1-d/eff;                                                  // 0 barely audible .. 1 on top of it
  if(loud){A.heardFight(e,pos,d,kind);continue}
  if(e.state==='combat'||e.state==='alarm'){if(A.t-e.lastSeen>1.5&&s>.25&&step){remember(A,e,pos,1+d*.12);A.report(e,true)}continue}
  if(step){e.awareness=Math.min(Math.max(e.awareness,.72),e.awareness+.05+.22*s);if(e.awareness>.3){e.stim.copy(pos);e.stim.x+=rnd(-1,1)*d*.1;e.stim.z+=rnd(-1,1)*d*.1;e.calmT=0;e.heard=kind}}
  else{e.awareness=Math.max(e.awareness,.4+.12*s);e.calmT=0;e.stim.copy(pos);e.heard=kind;if(d<nd&&e.type!=='sniper'&&!e.yielded){nd=d;near=e}}} // a sniper stays at his post, so he is never the one sent
 // a thrown rock or a thud: the closest one goes to look, the rest only turn their heads
 if(near&&near.state!=='search'){near.awareness=Math.max(near.awareness,.66);near.curious=true}}

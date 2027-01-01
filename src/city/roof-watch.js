// A soldier on a roof the army looks after. Sight of ai/perception.js stays switched off for a calm street soldier, so this is
// the one thing he watches himself: whoever stays before his eyes up there is told off, and if he does not go he is an intruder.
// A sniper on a roof also watches the other roofs, as far as his rifle's sight goes: whoever shows himself up there is seen (owner,
// 2026-12-31). Behind a parapet, in the dark, under a roof or down in the street he is nobody's business, as before.
// Used by the posted snipers (army-roofs.js) and by a patrol that has come up for a look (roof-check.js).
import {Vector3} from 'three';
import {TYPES,wrap,yawTo} from '../ai/types.js';
import {cap} from '../ai/dark.js';

const FAR='A sniper on a roof has seen you · Get out of his sight';
const LEASH=14,PATIENCE=4;           // metres on the roof, seconds in his sight until it is trespass

export function roofWatch(g,warning){
 const {player:p,ai}=g,to=new Vector3(),sky=new Vector3(0,1,0),from=new Vector3();
 // up on a roof: well above the street, with nothing overhead
 const aloft=()=>{const u=g.world?.uptown;if(!u?.ground||p.pos.y-u.ground(p.pos.x,p.pos.z)<2.6)return false;return !g.physics.raycast(from.copy(p.eye()),sky,5)};
 const scan=(e,d)=>e.type==='sniper'&&!!e.roof&&!e.resting&&!e.away&&d<Math.min(TYPES.sniper.range,ai.debug?.P?cap(ai.debug,e,false):1e9)&&aloft();
 let told=-99;
 // clock: the caller's own seconds, only to space the warnings
 return (e,dt,clock)=>{
  if(!e?.alive||e.yielded||e.held||e.state==='combat'||g.city.occupation?.wanted||g.city.trespass?.passes?.(e))return;
  const d=e.pos.distanceTo(p.pos),own=d<=LEASH&&Math.abs(e.pos.y-p.pos.y)<=1.6,far=!own&&scan(e,d);
  if(!own&&!far||!p.alive||p.mode==='climb'||p.mode==='takedown'){e.intruder=Math.max(0,(e.intruder||0)-dt*.5);return}
  const a=Math.abs(wrap(yawTo(e.pos,p.pos)-e.yaw)),sees=a<(e.chat?.55:far?1.25:.9)&&g.physics.lineOfSight(e.eye,to.copy(p.eye()));
  const hears=own&&!p.crouched&&p.speed>5&&d<6.5;
  // His mind is on the street, or on the man he talks to: somebody at the edge of his eye takes a moment, longer far off or crouched
  if(!sees&&!hears)e.glimpse=Math.max(0,(e.glimpse||0)-dt*.5);
  else e.glimpse=Math.min(1.2,(e.glimpse||0)+dt*(hears||d<3?2:(a<.5?1.4:.7)*(p.crouched?.5:1)*(far?Math.max(.25,.7-d/200):d>8?.7:1)*(e.chat?.6:1)));
  if(e.glimpse>=1&&(sees||hears)){
   e.stim.copy(p.pos);e.calmT=0;e.awareness=Math.max(e.awareness,.42);   // stops, turns and stares (ai/calm.js)
   if(sees&&(e.intruder=(e.intruder||0)+dt*(g.weapons&&!g.weapons.holstered?2:1))>.5&&clock-told>20){told=clock;g.ui?.toast?.(far?FAR:warning,'warn')}
  }else e.intruder=Math.max(0,(e.intruder||0)-dt*.25);
  if(e.intruder>PATIENCE){e.intruder=e.glimpse=0;const A=ai.debug;e.mem.pos.copy(p.pos);e.mem.t=A.t;e.mem.known=true;A.report(e)}
 }
}

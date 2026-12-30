// A replay uses the real chapter's dialogue, pacing and titles. Its host
// mission is The Stairs, whose anchors and cast belong to a different story.
// Compose the camera against landmarks in the joined world instead.
import {Vector3} from 'three';
import {missionOf} from '../missions/index.js';
import {CUPS} from '../story/voices/cups.js';
import {along} from './survey-sites.js';

function move(a,b,target,wide=50,tight=43){
 return {cam(t,f,pos,look,D){
  const k=f*f*(3-2*f);
  pos.lerpVectors(a,b,k);look.copy(target);
  D.fov=wide+(tight-wide)*k
 }}
}

function kitchen(u){
 const at=u.kitchen.at,tea=at(4.35,-16.5,4.055);
 return {
  cupsRing:move(at(1,-12.94,4.9),at(1.64,-13.65,4.85),tea),
  cupsNews:move(at(4,-17.85,4.55),at(3.55,-17.91,4.41),at(1,-12.1,4.42)),
  cupsPhoto:move(at(4.32,-16.13,4.64),at(4.22,-16.2,4.53),at(4.02,-16.54,4.01),42,35),
  cupsForm:move(at(3.2,-15.6,4.62),at(3.45,-15.54,4.46),tea,45,40),
  cupsBack:move(at(3,-5.8,1.83),at(1.34,-6.31,2.24),at(1,-12,4.72)),
  cupsKeeps:move(at(5.65,-16.02,4.72),at(5.42,-16.37,4.48),tea,48,42)
 }
}

function avenue(u){
 const at=(s,o,h)=>{
  const [x,z]=along(u.roads[0],s,o);
  return new Vector3(x,u.ground(x,z)+h,z)
 };
 return {
  avenue:move(at(1985,2,13),at(1993,1,10),at(2045,-9,2)),
  manifest:move(at(2034,-3,4),at(2038,-4,3),at(2045,-12.8,1)),
  home:move(at(1521,-3,3.7),at(1524,-4,3.1),at(1530,16,4))
 }
}

function park(u){
 // Same end tangent and local metre coordinates as vera-park.js.
 const road=u.roads[0],[X,Z]=road.at(-1),[a,b]=road.at(-2);
 const yaw=Math.atan2(a-X,b-Z),sn=Math.sin(yaw),cs=Math.cos(yaw);
 const at=(i,j,h)=>{
  const x=X+i*cs+j*sn,z=Z-i*sn+j*cs;
  return new Vector3(x,u.ground(x,z)+h,z)
 };
 return {
  verapark:move(at(-6,11,12),at(2,8,10),at(0,-19,2)),
  veraswings:move(at(1,-22,1.75),at(1.7,-22.17,1.6),at(4.2,-26,.85)),
  veraquiet:move(at(-2,-8,2.1),at(1,-9,2.2),at(0,-19,3.38)),
  verastreet:move(at(3,8,3.9),at(-2,9,2.6),at(0,38,1.7))
 }
}

function hill(u){
 const at=u.mast.at,hub=at(-316.6,26.3,35);
 return {
  shift:move(at(-259,57,18),at(-265,55,24),hub,59,55),
  mast:move(at(64,45,35),at(56,50,44),at(0,0,54),57,49),
  turn:move(at(-254,57,22),at(-268,52,27),hub,57,53)
 }
}

const compose={cups:kitchen,vera:park,rustaveli:avenue,mast:hill};
export function hostedScenes(ctx,kind){
 const id=ctx.replayId,u=ctx.world?.uptown;
 if(!u?.survey||ctx.mission?.id!=='stairs'||!Object.hasOwn(compose,id)||
    (kind!=='intro'&&kind!=='outro'))return null;
 const shots=compose[id](u);
 return missionOf(id).text[kind].map(s=>{
  const lines=s.lines.map(l=>{
   // Standalone Two Cups has its own world.speak string lookup. The city
   // uses recorded voice objects, including the filtered telephone line.
   if(id!=='cups'||!l.voice)return l;
   const voice=CUPS[l.voice],seconds=ctx.voice?.has(voice)?Math.max(l.seconds,ctx.voice.seconds(voice)):l.seconds;
   return {...l,voice,seconds,sound:{phone:l.via==='radio'}}
  });
  return {...s,...shots[s.id],lines,enter(){
   if(id==='cups')ctx.city.chapters.kitchen.replayTable()
  }}
 })
}

import {LOT} from './depot-plan.js';
import {LOT as picket} from './outpost-plan.js';

// A job can be on the same block as a picket without being inside it.
// Use the authored yards, never district strength, guard proximity, weapon
// status or the radius used for streaming. A downstairs stop can share x/z.
function contains(s,{x,y,z}){
 const floor=s.y??s.flag?.y;
 if(Number.isFinite(y)&&Number.isFinite(floor)&&Math.abs(y-floor)>12)return false;
 if(Math.abs(x-s.x)>30||Math.abs(z-s.z)>30)return false;
 if(s.inside)return s.inside(x,z);
 // Headless simulations don't install the depot's rendered interactables.
 if(!s.local)return false;
 const [a,b]=s.local(x,z);
 if(s.kind==='outpost')return Math.abs(a)<picket[0]+.25&&b>-picket[1]-.3&&b<picket[1]+.25;
 const size=LOT[s.kind];
 if(!size)return false;
 return Math.abs(a)<size[0]-.1&&Math.abs(b)<size[1]-.1
}
function satelliteBlock(war,list,pos){
 for(const s of list||[]){
  if(!contains(s,pos)||war.done(s.id)||war.free(s.district))continue;
  return 'Secure '+(s.label||'the outpost')+' first'
 }
 return null
}

// Original story guards use hand-placed compounds instead of generated
// lots. Bounds cover the guarded square and cages, the north checkpoint,
// and the three occupied posts along the Stairs route. Neither the
// starting overlook nor the open lanes between posts are inside.
function originalPost(g,{x,z}){
 const id=g.mission?.id;
 if(!id||g.story?.roaming||g.city.progression?.claimed?.('mission:'+id))return null;
 const inYard=(a,b,c,d)=>x>=a&&x<=b&&z>=c&&z<=d;
 if(id==='baths'&&(inYard(-23,15,-23,24)||inYard(-21,6,24,54)||inYard(-49,-24,-44,-24)))
  return 'Raise the flag in the bath square first';
 if(id==='stairs'&&(inYard(-346,-311,-31,-6)||inYard(-332,-288,-96,-66)||inYard(-460,-386,-98,-76)))
  return 'Finish The Stairs first';
 return null
}

// For optional starts only. Keep cancellation, deliveries, campaign steps
// and the operation that liberates the site available in hostile territory.
export function activityBlock(g,pos){
 const u=g.world?.uptown,c=g.city;
 if(!c||!Number.isFinite(pos?.x)||!Number.isFinite(pos?.z))return null;
 const story=originalPost(g,pos);
 if(story||!u)return story;
 for(const f of u.forts||[]){
  if(!contains(f,pos)||c.forts?.has?.(f.id)||c.war?.done?.(f.id))continue;
  const site=c.forts?.sites?.find(s=>s.id===f.id);
  if(!site?.captured)return 'Secure '+(site?.label||f.label||'the garrison')+' first'
 }
 const war=c.war;
 if(!war?.active)return null;
 return satelliteBlock(war,u.outposts,pos)||satelliteBlock(war,u.depots,pos)
}

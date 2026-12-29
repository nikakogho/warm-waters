// The occupation's working day: one place that decides how much of it may go on around the player at the same time. Raids
// (army-raids.js), roof snipers (army-roofs.js) and the daily round on the pavement (army-routine.js) each ask here before
// they put anybody into the street. The checkpoints and beats of army-presence.js have their own count and come on top.
import {Vector3} from 'three';
import {districtAt} from './occupation.js';

export const NEAR=240;                        // metres: what counts as around him
export const LIMIT={men:10,people:6,snipers:3};   // soldiers and civilians in scenes, men on roofs, all within NEAR
// The same by difficulty (`presence` in core/difficulty.js). A squad of six and a raid's four men fit on every level
const limits=k=>k<.9?{men:8,people:6,snipers:2}:k>1.2?{men:13,people:6,snipers:4}:LIMIT;
const APART=38;                               // metres between the edges of two scenes

export function installArmyDay(g){
 const p=g.player,leases=new Set(),eye=new Vector3(),to=new Vector3();
 const away=q=>Math.hypot(q.x-p.pos.x,q.z-p.pos.z);
 const used=(kind,skip)=>{let n=0;for(const l of leases)if(l!==skip&&away(l)<NEAR+l.r)n+=l[kind];return n};
 const day={
  leases,used,
  // how often things happen: .65 story, 1 rebel, 1.6 partisan. Ask every time, a load can change the level
  get often(){return g.difficulty?.presence??1},
  wait:s=>s/day.often,                        // a pause between two scenes
  get limit(){return limits(day.often)},
  roam:()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.metro?.active,
  occupied:q=>!g.city.territories?.liberated(districtAt(q,true)),
  // a new scene may begin: no chapter or job has the street, nobody is looking for him
  calm:()=>day.roam()&&g.ai.alert==='calm'&&!g.city.occupation?.wanted&&!g.city.chapters?.running&&!g.city.activities?.summary?.(),
  // Not in his picture: too far, behind him, or behind a house. h: height of what appears
  unseen(q,r=2,far=300,h=1.7){
   const dx=q.x-p.pos.x,dz=q.z-p.pos.z,d=Math.hypot(dx,dz);
   if(d>far)return true;if(d<r+8)return false;
   const v=g.camera.getWorldDirection(to);if((dx*v.x+dz*v.z)/d<-.2)return true;
   eye.copy(p.eye());return !g.physics.lineOfSight(eye,to.set(q.x,q.y+h*.6,q.z))&&!g.physics.lineOfSight(eye,to.set(q.x,q.y+h,q.z))
  },
  // Room for a scene of so many heads within r metres of a place. The lease follows move(); give it back with end().
  take(owner,{x,z,r=8,men=0,people=0,snipers=0}){
   const want={men,people,snipers};
   if(away({x,z})<NEAR+r)for(const k in want)if(want[k]&&used(k)+want[k]>day.limit[k])return null;
   // a man on a roof shares the street below with whatever goes on there
   if(men||people)for(const l of leases)if((l.men||l.people)&&Math.hypot(l.x-x,l.z-z)<l.r+r+APART)return null;
   const l={owner,x,z,r,men,people,snipers,move(q){l.x=q.x;l.z=q.z},end(){leases.delete(l)}};
   leases.add(l);return l
  }
 };
 g.bus.on('reset',()=>leases.clear());
 return day
}

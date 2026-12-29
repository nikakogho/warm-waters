// The men a district sends to its main mission while its army still stands (war.js force(): 2 to 1 times the authored number).
// Every extra man is a second one to a post that exists: a patrol gets a man from its other end, a sentry gets company.
// Always riflemen; nobody's own numbers change.
import {Vector3} from 'three';
const APART=1.5;
export const extraCount=(n,force)=>Math.round(n*(Math.max(1,Math.min(2,force||1))-1));
// The posts that get one first lie far apart in the list, which the missions keep in the order of the way in
export function spread(n){let k=Math.max(1,Math.round(n*.618));const g=(a,b)=>b?g(b,a%b):a;while(g(k,n)>1)k++;return Array.from({length:n},(_,i)=>i*k%n)}
export function beside(g,from,taken){
 const snap=g.ai.debug.paths,eye=from.clone().setY(from.y+1.2),q=new Vector3();
 for(const r of [2.2,3,3.8,1.7,5])for(let k=0;k<10;k++){
  const a=k*2.4+from.x;q.set(from.x+Math.cos(a)*r,from.y,from.z+Math.sin(a)*r);
  const p=snap.snap(q,new Vector3(),1);
  if(!p||Math.abs(p.y-from.y)>.7||Math.hypot(p.x-from.x,p.z-from.z)<APART||taken.some(t=>t.distanceToSquared(p)<APART*APART))continue;
  if(g.physics.lineOfSight(eye,p.clone().setY(p.y+1.2)))return p          // never on the far side of a wall
 }
 return null
}
export function companions(g,specs){
 const made=[],taken=specs.map(s=>s.pos),order=spread(specs.length);let next=0;
 function make(s){
  const far=s.patrol?.length?s.patrol.at(-1):null,pos=beside(g,far||s.pos,taken);if(!pos)return null;
  taken.push(pos);const from=s.from?beside(g,s.from,taken)||s.from:undefined;
  return {id:s.id+'-b',type:'rifleman',pos,yaw:far?s.yaw+Math.PI:s.yaw+.5,patrol:far?[...s.patrol].reverse():[],...(from&&{from})}
 }
 // the first n of always the same list: who has fallen stays known when the number changes
 return force=>{const n=extraCount(specs.length,force);while(made.length<n&&next<order.length){const e=make(specs[order[next++]]);if(e)made.push(e)}return made.slice(0,n)}
}
// A mission on a map of its own (winter): its list grows once, before the first start and before a checkpoint is read
export function reinforce(g,force){
 const m=g.world.markers,own=m.enemySpawns;if(!own?.length||own.some(s=>s.id.endsWith('-b')))return 0;
 const more=companions(g,own.map(s=>({...s,patrol:s.patrol||[]})))(force);m.enemySpawns=[...own,...more];return more.length
}

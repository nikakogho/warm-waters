import {replayPrefix,replayKey} from '../core/replay-storage.js';
import {missionOf} from '../missions/index.js';

// Departures follow the original seven-chapter chronology. Each city save contains
// a receipt for the last completed operation until the reward is checkpointed.
export const trips=[
 ['winter',-291,-256,'Liberty Square · Gudauri bus','Ride to Gudauri','გუდაური'],
 ['cups',-354,-221,'Sololaki · Kitchen courtyard','Go home to Nanuli','ორი ჭიქა'],
 ['vera',-343,-513,'Vera Park · Shelter entrance','Enter the shelter','თავშესაფარი'],
 ['rustaveli',-287,-387,'Rustaveli · Dispatch office','Intercept the courier','რუსთაველი'],
 ['mast',-475,-313,'Mtatsminda · Tower substation','Start the tower operation','ანძა']
].map(([id,x,z,label,action,ka])=>({id,x,z,label,action,ka}));
// The full-scale road stops at the lower station. Only compact players can
// walk directly to the mast substation before starting the operation.
export function tripLabel(t,survey){
 if(survey&&t.id==='mast')return 'Mtatsminda · Lower funicular station';
 if(survey&&t.id==='winter')return 'Freedom Square · Gudauri bus';
 return t.label
}
// Explicit A/B runs use separate saves. A legacy lower-city build cannot
// restore a player at the top of the new tower.
const mode=new URLSearchParams(globalThis.location?.search).get('cityMast');
const profile=replayPrefix?'':mode==='1'?'mast-test':mode==='0'?'lower-test':'';
export const tripKey=id=>replayKey('warm-water-trip-checkpoint:')+(profile?profile+':':'')+id;
export const cityKey=replayKey('ww.city.v1')+(profile?'.'+profile:'');
export const nextTrip=(s={})=>trips.find(t=>!s?.done?.includes(t.id));
export function fieldTrip(save){
 const next=nextTrip(save?.chapters);
 return next&&save?.mission==='stairs'&&save.checkpoint?.story?.roaming&&save.chapters?.away===next.id?next:null
}
export function departureURL(url,id,difficulty){
 const out=new URL(url),q=out.searchParams;
 for(const k of ['city','cityNew','auto','entrance','survey'])q.delete(k);
 q.set('mission',id);q.set('trip',id);q.set('diff',difficulty);
 return out
}
export function tripLaunch(search,store){
 const q=new URLSearchParams(search),id=q.get('trip');
 if(!id||q.get('mission')!==id||!trips.some(t=>t.id===id))return null;
 try{
  const save=JSON.parse(store.getItem(cityKey));
  if(fieldTrip(save)?.id!==id)return null;
  let from;try{from=JSON.parse(store.getItem(tripKey(id)))}catch{/* damaged field save, start the operation over */}
  return {mission:id,difficulty:save.difficulty,trip:id,force:Math.max(1,Math.min(2,+save.war?.locks?.[id]||1)),from:from?.mission===id&&from.difficulty===save.difficulty?from:null}
 }catch{return null}
}
export function returnTrip(id,completed,store,conduct){
 const data=JSON.parse(store.getItem(cityKey));
 const s=data?.chapters;
 if(!s||s.away!==id||nextTrip(s)?.id!==id)return false;
 // A pedestrian coming back through a gateway faces the street. Preserve
 // precisely the departure coordinates and all city equipment.
 if(data.survey&&Number.isFinite(s.exitYaw)&&data.checkpoint?.player){
  data.checkpoint.player.yaw=s.exitYaw;
  data.checkpoint.player.pitch=0
 }
 delete s.exitYaw;
 s.away=null;
 if(completed){
  s.done.push(id);
  s.pending=id;
  if(Array.isArray(conduct)&&conduct.length)s.conduct=conduct.slice(0,96)
 }
 store.setItem(cityKey,JSON.stringify(data));
 return true
}
export const tripName=t=>missionOf(t.id).title;

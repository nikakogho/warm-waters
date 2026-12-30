// A replay is keyed by what the player chose, not the physical map. Four
// chapters share the Stairs map and would otherwise overwrite one another.
import {isHostedReplay,replayIds} from './replay-route.js';
import {DIFFICULTY} from './difficulty.js';

const query=new URLSearchParams(globalThis.location?.search);
const current=query.get('replay'),survey=query.get('survey')==='1';
const mode=query.get('cityMast');
const variant=mode==='0'||mode==='1'?'mast'+mode+':':'';
const prefix=(id,full)=>'ww.replay.v1:'+variant+(full?'survey:':'compact:')+id+':';
// Fail closed on malformed URLs too. Never let an unknown replay fall back to a campaign.
export const replaySlot=(id,full=true)=>prefix(replayIds.includes(id)?id:'invalid',full);
export const replayPrefix=query.has('replay')?replaySlot(current,survey):'';
export const replayKey=key=>replayPrefix+key;
const chapter=isHostedReplay;
const checkpoint='warm-water-checkpoint:',city='ww.city.v1',stamp='savedAt';

// Called after storage succeeds. A story-only snapshot inside a hosted chapter
// cannot restore that chapter's game systems. Only advertise its full city save.
export function replaySaved(storyOnly=false){
 if(!replayPrefix||storyOnly&&chapter(current,survey))return;
 try{localStorage.setItem(replayKey(stamp),String(Date.now()))}catch{}
}
export function clearReplay(){
 if(!replayPrefix)return;
 try{
  for(const key of [stamp,city,checkpoint+current,checkpoint+'stairs','warm-water-last-checkpoint'])
   localStorage.removeItem(replayKey(key));
 }catch{}
}
// Metadata for title/Continue. Full validation stays with the target map.
export function replaySave(id,full=true){
 if(!replayIds.includes(id))return null;
 try{
  const base=prefix(id,full),host=chapter(id,full);
  const data=JSON.parse(localStorage.getItem(base+(host?city:checkpoint+id)));
  if(host&&(data?.mission!=='stairs'||!!data.survey!==full))return null;
  const s=host?data.checkpoint:data;
  if(s?.v!==1||s.mission!==(host?'stairs':id)||!Object.hasOwn(DIFFICULTY,s.difficulty)||
     !Number.isFinite(s.story?.time)||!Array.isArray(s.player?.pos)||!s.weapons||!Array.isArray(s.enemies))return null;
  return {mission:id,difficulty:s.difficulty,survey:full,story:s.story,stats:s.stats};
 }catch{return null}
}
export function latestReplay(){
 const entries=[];
 try{
  for(const id of replayIds)for(const full of [true,false]){
   const time=Number(localStorage.getItem(prefix(id,full)+stamp));
   if(time>0&&Number.isFinite(time))entries.push({id,full,time});
  }
 }catch{return null}
 for(const {id,full} of entries.sort((a,b)=>b.time-a.time)){
  const save=replaySave(id,full);
  if(save)return save;
 }
 return null;
}

import {cityKey} from '../city/trips.js';
import {missionOf} from '../missions/index.js';
import {DIFFICULTY} from '../core/difficulty.js';

// The campaign has its own save slot. Standalone chapter replays continue to use story/checkpoint.
export function citySave(){
 try{
  const s=JSON.parse(localStorage.getItem(cityKey));
  if(s&&missionOf(s.mission)&&Object.hasOwn(DIFFICULTY,s.difficulty))return s;
 }catch{}
 return null;
}
export function openCampaign({mission,difficulty,survey},fresh=false){
 const url=new URL(location.href);
 const q=url.searchParams;
 q.set('city','1');q.set('mission',mission);q.set('diff',difficulty);q.set('auto','1');
 if(survey)q.set('survey','1');else q.delete('survey');
 if(fresh)q.set('cityNew','1');else q.delete('cityNew');
 location.replace(url);
}
export function exitCampaign(){
 const url=new URL(location.href);
 for(const key of ['survey','city','cityNew','mission','diff','auto'])url.searchParams.delete(key);
 location.replace(url);
}

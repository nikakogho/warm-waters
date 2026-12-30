// Which mission this page was opened for. Every map is built at load, so a mission on another map starts by reloading the page with a note in sessionStorage:
// {mission, difficulty, skipIntro, from (a checkpoint)}. Direct ?mission=id
// links now use the replay route. Add legacy=1 for single-map developer probes.
import {missionOf,FIRST} from '../missions/index.js';
import {tripLaunch} from '../city/trips.js';
import {replayRoute} from './replay-route.js';
const query=new URLSearchParams(globalThis.location?.search||'');
const KEY='warm-water-launch';let note=null;
if(!query.has('replay'))try{note=JSON.parse(sessionStorage.getItem(KEY));sessionStorage.removeItem(KEY)}catch{note=null}
if(!missionOf(note?.mission))note=null;
export const launch=tripLaunch(globalThis.location?.search,globalThis.localStorage)||note,START=missionOf(launch?.mission??query.get('mission'))||FIRST;
export function relaunch(o){
 // Legacy checkpoint resumes and district transfers keep their original
 // note. New title selections and in-replay restarts use the address.
 if(query.has('replay')||(!query.size&&!o.from&&!o.entrance)){
  location.replace(replayRoute(location.href,o.mission,o.difficulty,{
   survey:!query.size||query.get('survey')==='1',skipIntro:o.skipIntro,continueRun:!!o.from
  }));
  return true
 }
 try{sessionStorage.setItem(KEY,JSON.stringify(o))}catch(e){console.error('launch',e);return false}
 location.reload();return true
}

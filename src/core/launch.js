// Which mission this page was opened for. Every map is built at load, so a mission on another map starts by reloading the page with a note in sessionStorage:
// {mission, difficulty, skipIntro, from (a checkpoint)}. main.js reads the note once everything stands. ?mission=id does the same for development.
import {missionOf,FIRST} from '../missions/index.js';
import {tripLaunch} from '../city/trips.js';
const KEY='warm-water-launch';let note=null;
try{note=JSON.parse(sessionStorage.getItem(KEY));sessionStorage.removeItem(KEY)}catch{note=null}
if(!missionOf(note?.mission))note=null;
export const launch=tripLaunch(globalThis.location?.search,globalThis.localStorage)||note,START=missionOf(launch?.mission??new URLSearchParams(globalThis.location?.search||'').get('mission'))||FIRST;
export function relaunch(o){try{sessionStorage.setItem(KEY,JSON.stringify(o))}catch(e){console.error('launch',e);return false}location.reload();return true}

import {replayKey} from './replay-storage.js';
import {missionOf} from '../missions/index.js';
import {relaunch} from './launch.js';
// Transfer between self-contained chapters. Only travel saves may be restored by a transfer.
export function installTravel(g){
 const key=id=>replayKey('warm-water-departure-1:')+g.difficultyId+':'+id;
 let leaving=false;
 g.canTravel=()=>!leaving&&g.story.checkpoint.quiet(true);
 g.travel=(mission,entrance)=>{
  const target=missionOf(mission),source=g.mission.id;
  if(leaving||!target||source===mission||!['playing','paused'].includes(g.state)||!g.player.alive||g.ai.alert!=='calm')return false;
  if(g.recorder?.busy){g.ui.toast?.('Stop recording before changing districts');return false}
  const cp=g.story.checkpoint;
  let from=null;
  try{
   if(!g.canTravel()){g.ui.toast?.('Wait for a quiet moment');return false}
   {
    const snap=cp.snapshot('district transfer');
    if(!cp.valid(snap))throw Error('Invalid departure checkpoint');
    localStorage.setItem(key(source),JSON.stringify(snap));
   }
   const candidate=JSON.parse(localStorage.getItem(key(mission)));
   if(candidate?.mission===mission&&candidate.difficulty===g.difficultyId)from=candidate;
  }catch(e){console.warn('Travel save',e);g.ui.toast?.('Transfer cancelled. Could not save progress.');return false}
  g.journal?.mark('travel',{mission,entrance});g.journal?.persist();
  leaving=relaunch({mission,entrance,difficulty:g.difficultyId,skipIntro:true,from});
  return leaving;
 };
 g.bus.on('state',({state})=>{if(state==='complete')try{localStorage.removeItem(key(g.mission.id))}catch{}});
}

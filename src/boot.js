// Normalize before importing anything that selects a map or a save slot.
// A legacy checkpoint can also arrive at the bare URL via a one-use note.
import {directReplay} from './core/replay-route.js';
try{
 const replay=directReplay(location.href);
 if(replay)history.replaceState(history.state,'',replay);
 const {launch}=await import('./core/launch.js');
 if(launch||location.search)await import('./main.js');
 else await (await import('./title.js')).showTitle()
}catch(e){
 console.error(e);
 document.getElementById('boot').textContent='Could not start Warm Water. '+e.message
}

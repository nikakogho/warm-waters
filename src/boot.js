// An explicit route always gets the full runtime. A standalone replay may
// have the bare title URL plus a one-use launch note. ES module caching keeps
// this the same note consumed by main.js after the selected world is ready.
import {launch} from './core/launch.js';
try{
 if(launch||location.search)await import('./main.js');
 else await (await import('./title.js')).showTitle()
}catch(e){
 console.error(e);
 document.getElementById('boot').textContent='Could not start Warm Water. '+e.message
}

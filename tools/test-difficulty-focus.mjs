// node tools/gpu.mjs tools/test-difficulty-focus.mjs
import {checkDifficulty} from './lib/check-difficulty.mjs';
import {open} from './lib/open.mjs';

const {app,p,close}=await open({tag:'difficulty',args:['--ww-hidden','--mute-audio']});
try{await checkDifficulty(p,app)}finally{await close()}

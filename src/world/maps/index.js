// The maps, and the one this page builds: the map of the mission it was opened for (core/launch.js). Maps of the old town share one city frame: same origin, same metres; one with `elsewhere` has its own.
import city from './city.js';
import {START} from '../../core/launch.js';import abanotubani from './abanotubani.js';import sololaki from './sololaki.js';import winter from './winter.js';import cups from './cups.js';import vera from './vera.js';import rustaveli from './rustaveli.js';import mast from './mast.js';
export const MAPS={abanotubani,sololaki,winter,cups,vera,rustaveli,mast};
const joined=new URLSearchParams(globalThis.location?.search||'').get('city')==='1';
export const MAP=joined&&['abanotubani','sololaki'].includes(START.map)?city:MAPS[START.map]||abanotubani;

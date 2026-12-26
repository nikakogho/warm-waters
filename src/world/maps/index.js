// The maps, and the one this page builds: the map of the mission it was opened for (core/launch.js). Abanotubani and Sololaki share one city frame: same origin, same metres; a map with `elsewhere` has its own.
import {START} from '../../core/launch.js';import abanotubani from './abanotubani.js';import sololaki from './sololaki.js';import vera from './vera.js';
export const MAPS={abanotubani,sololaki,vera};
export const MAP=MAPS[START.map]||abanotubani;

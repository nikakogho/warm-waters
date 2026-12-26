// The maps, and the one this page builds: the map of the mission it was opened for (core/launch.js). All maps share one city frame: same origin, same metres.
import {START} from '../../core/launch.js';import abanotubani from './abanotubani.js';import sololaki from './sololaki.js';import winter from './winter.js';import cups from './cups.js';
export const MAPS={abanotubani,sololaki,winter,cups};
export const MAP=MAPS[START.map]||abanotubani;

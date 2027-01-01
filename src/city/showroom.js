import {showroomVisit} from './showroom-visit.js';
import {showroomSite} from './showroom-site.js';
import {showroomShell as shell} from './showroom-shell.js';
import {showroomCars as cars} from './showroom-cars.js';
import {showroomArt as art} from './showroom-art.js';
import {showroomSale as sale} from './showroom-sale.js';
import {showroomWatch as watch} from './showroom-watch.js';

export function installShowroom(g){
 return showroomVisit(g,showroomSite(g),{shell,cars,art,sale,watch})
}

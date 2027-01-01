import {frameVisit} from './frame-visit.js';
import {frameSite} from './frame-site.js';
import {frameCars as cars} from './frame-cars.js';
import {frameInspector as inspector} from './frame-inspector.js';
import {frameCamera as camera} from './frame-camera.js';
import {frameShop as shop} from './frame-shop.js';

export function installHonestFrame(g){
 return frameVisit(g,frameSite(g),{cars,inspector,camera,shop})
}

import {roadHeight} from './ribbon.js';
export async function buildSkyridge(u){
 u.skyGround=(x,z)=>u.ground(x,z)??roadHeight(x,z)
}

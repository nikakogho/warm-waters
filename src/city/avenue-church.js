// The church on the avenue. It used to be a skyline stand-in standing on the pavement:
// drawn behind everything, without walls, and from the kerb it filled half the view.
import {oldChurch} from '../world/far.js';
import {L} from '../world/textures.js';

export const CHURCH={x:-994,z:-1077.5,yaw:.46,s:.75};

export function avenueChurch(B,C,u){
 const {x,z,yaw,s}=CHURCH,c=Math.cos(yaw),q=Math.sin(yaw),at=(a,b)=>[x+(a*c+b*q)*s,z+(-a*q+b*c)*s];
 const g=[[-10,-9],[-10,9],[12,-9],[12,9],[0,0]].map(p=>u.ground(...at(...p))),y=Math.max(...g)+.15,low=Math.min(...g);
 // a stone plinth takes up the slope
 const [px,pz]=at(1,0);B.box(px,low-.4,pz,23*s,y-low+.4,18*s,L.ashlar,0xc9b793,{ry:yaw});C.box('stone',px,low-.4,pz,23*s,y-low+.4,18*s,yaw);
 oldChurch(B,x,y,z,yaw,s);
 const solid=(a,b,w,h,d)=>{const [X,Z]=at(a,b);C.box('stone',X,y,Z,w*s,h*s,d*s,yaw)};
 solid(0,0,18.4,9.6,15.2);solid(0,0,19.2,13,7.2);solid(0,0,7.2,13,16);solid(0,0,6.2,24,6.2);solid(10.4,0,3,8,14);
 return u.avenueChurch={x,z,y,at}
}

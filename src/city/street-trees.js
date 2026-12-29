import {shade} from '../world/batch.js';
import {L} from '../world/textures.js';

export function planeTree(B,C,X,y,Z,h,i){
 B.lathe(X,y-.2,Z,[[.28,0],[.16,h*.35],[.09,h*.65]],6,L.bark,0xd5ceb7);
 C?.cyl('wood',X,y-.2,Z,.22,h*.55,6);
 for(let j=0;j<3;j++){
  const angle=j*2.1+i;
  B.beam([X,y+h*.29,Z],[X+Math.cos(angle)*1.62,y+h*.66,Z+Math.sin(angle)*1.62],.14,.14,L.bark,0xc1b7a4)
 }
 B.kind='cutout';
 for(let j=0;j<32;j++){
  const a=j*2.4,q=Math.sin(a),r=Math.cos(a),t=(j+.5)/32,spread=Math.sin(t*Math.PI)*h*.21;
  const X0=X+q*spread,Y=y+h*(.4+t*.54),Z0=Z+r*spread,w=h*.135;
  const up=1.1*t-.15,scale=1/Math.hypot(1,up),n=[q*scale,up*scale,r*scale];
  B.card([X0-r*w,Y-w,Z0+q*w],[X0+r*w,Y-w,Z0-q*w],
    [X0+(r+q*.6)*w,Y+w,Z0+(r*.6-q)*w],[X0+(q*.6-r)*w,Y+w,Z0+(r*.6+q)*w],
    L.plane,shade(0xdceac5,.68+.38*t),{wind:[.1,.1,.55,.55],nrm:[n,n,n,n]})
 }
 B.kind='opaque'
}

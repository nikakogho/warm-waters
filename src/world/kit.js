import {fleet} from '../vehicles/fleet.js';
import {shape} from '../vehicles/army.js';
// Occupation prop kit: each call draws the prop, adds a simple collider and registers cover points.
import {L} from './textures.js';
import {shade} from './batch.js';
import {hash,lerp} from './geo.js';
const OD=0x5c6346,DK=0x2b2d2a,OD2=0x737a58;
export function kit(G,B,C){const H=G.ground,P=(...a)=>G.scan.put(...a);const K={
 cov(x,z,nx,nz){G.coverPts.push([x,z,nx,nz])},
 cover2(x,z,len,ry,d=1){const c=Math.cos(ry),s=Math.sin(ry);for(let u=-len/2+.6;u<=len/2-.5;u+=1.6)for(const q of[1,-1])K.cov(x+c*u+s*d*q,z-s*u+c*d*q,s*q,c*q)},
 bags(x,z,len,ry=0,rows=5){const y=H(x,z),c=Math.cos(ry),s=Math.sin(ry);for(let r=0,m=Math.round(rows*1.3);r<m;r++){const n=Math.max(1,Math.round(len/.7)-(r%2?1:0));for(let i=0;i<n;i++){const u=(i-(n-1)/2)*.7,h=hash(i,r,x*3|0),w=(hash(i+9,r,z*3|0)-.5)*.05,px=x+c*u+s*w,pz=z-s*u+c*w;P('sandbag',px,H(px,pz)-.04+r*.15,pz,ry+Math.PI/2+(h-.5)*.16+(h>.5?Math.PI:0),1.14,{range:200,rz:(h-.5)*.08,sy:1.06,tint:[0xd8d2c0,0xc6bea8,0xe4decc,0xb8b098][h*4|0]})}}C.box('dirt',x,y-.3,z,len,rows*.2+.33,.46,ry);K.cover2(x,z,len,ry)},
 hesco(x,z,n,ry=0,h=1.25){const y=H(x,z),c=Math.cos(ry),s=Math.sin(ry);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*1.12,px=x+c*u,pz=z-s*u,g=H(px,pz)-.15;B.box(px,g,pz,1.1,h+.15,1.1,L.burlap,shade(0xd6c69a,.86+hash(i,x|0)*.2),{ry,ao:.7,top:L.dirt,topColor:0xffffff});B.at(px,g,pz,ry,B=>{for(const e of[.57,-.57]){for(const q of[-.55,0,.55])B.box(q,0,e,.025,h+.2,.025,L.metal,0x9a9a92);for(const yy of[.3,.7,1.1])B.box(0,yy,e,1.1,.02,.02,L.metal,0x9a9a92)}})}C.box('dirt',x,y-.5,z,n*1.12,h+.5,1.12,ry);K.cover2(x,z,n*1.12,ry,1.25)},
 jersey(x,z,ry=0,n=1){for(let i=0;i<n;i++){const c=Math.cos(ry),s=Math.sin(ry),u=(i-(n-1)/2)*2.1,px=x+c*u,pz=z-s*u,y=H(px,pz)-.05;P('concrete_road_barrier',px,y,pz,ry+(hash(x|0,i)>.5?Math.PI:0),1.27,{range:240});C.box('stone',px,y,pz,1.96,1.05,.5,ry)}K.cover2(x,z,n*2.1,ry)},
 wire(x0,z0,x1,z1,r=.42){const l=Math.hypot(x1-x0,z1-z0),n=Math.max(2,Math.round(l/1.2));B.kind='cutout';for(let k=0;k<3;k++){const a=k/3*3.1416,oy=Math.sin(a)*r,ox=Math.cos(a)*r;for(let i=0;i<n;i++){const p=t=>{const x=lerp(x0,x1,t),z=lerp(z0,z1,t);return[x,H(x,z)+r,z]},A=p(i/n),D=p((i+1)/n),nx=-(z1-z0)/l,nz=(x1-x0)/l;const f=(q,s)=>[q[0]+nx*ox*s,q[1]+oy*s,q[2]+nz*ox*s];B.quad(f(A,-1),f(D,-1),f(D,1),f(A,1),L.wire,0xffffff,{uv:[i*.6,0,(i+1)*.6,0,(i+1)*.6,1,i*.6,1]})}}B.kind='opaque';const mx=(x0+x1)/2,mz=(z0+z1)/2;C.box('metal',mx,H(mx,mz)-.3,mz,l,1.1,.5,Math.atan2(-(z1-z0),x1-x0))},
 crate(x,z,ry=0,s=1){const y=H(x,z),h=hash(x*5|0,z*5|0),mil=h>.4;for(let k=0;k<2;k++){const a=ry+(k?(h-.5)*.22:0),t={range:140,tint:mil?0x9fb878:0xd8d0b8},q=G.breakables;if(!mil&&q){q.push({kind:'crate',pos:[x,y+k*.46*s,z],yaw:a+Math.PI/2,s:s*1.03,tint:t.tint,...k&&{on:q.length-1}});continue}mil?P('wooden_military_crate',x,y+k*.46*s,z,a,s,t):P('wooden_crate_02',x,y+k*.46*s,z,a+Math.PI/2,s*1.03,t)}if(mil||!G.breakables)C.box('wood',x,y,z,1.24*s,.93*s,.56*s,ry);if(G.breakables&&s===1&&h>.12&&h<.9)for(let k=0;k<(h*37%1>.5?2:1);k++){const u=.34-k*.62,w=k?.1:-.06;G.breakables.push({kind:'bottle',pos:[x+Math.cos(ry)*u+Math.sin(ry)*w,y+.925*s,z-Math.sin(ry)*u+Math.cos(ry)*w],yaw:h*9,...!mil&&{on:G.breakables.findLastIndex(b=>b.kind==='crate')}})}if(h>.7)P('metal_jerrycan_green',x+Math.cos(ry)*.95*s,y+.13,z-Math.sin(ry)*.95*s,ry+h*5,.72);else if(h<.25)P('old_tyre',x+Math.cos(ry)*1.0,y+.08,z-Math.sin(ry)*1.0,h*9,1.1,{rx:Math.PI/2})},
 lamp(x,z,ry=0,lit=true){const y=H(x,z);P('street_lamp_01',x,y,z,ry,1,{range:190});if(lit&&!G.breakables)B.box(x,y+3.3,z,.09,.16,.09,L.cloth,0xffe0a8,{em:.9,skip:''});C.cyl('metal',x,y,z,.12,3.4,5)},
 flood(x,z,ry,on=true){const y=H(x,z);for(let k=0;k<3;k++){const a=k/3*6.283;B.beam([x+Math.cos(a)*.8,y,z+Math.sin(a)*.8],[x,y+1.6,z],.06,.06,L.metal,0x707468)}B.box(x,y+1.2,z,.09,2.6,.09,L.metal,0x808478);B.at(x,y+3.6,z,ry,B=>{B.box(0,0,0,1.3,.1,.1,L.metal,0x606458,{skip:''});for(const u of[-.38,.38]){B.box(u,.12,0,.6,.44,.16,L.metal,DK,{skip:''});B.quad([u-.26,.16,.09],[u+.26,.16,.09],[u+.26,.52,.09],[u-.26,.52,.09],L.cloth,0xfff2d0,{em:on?1:0})}});C.cyl('metal',x,y,z,.2,3.6,5)},
 generator(x,z,ry=0){const y=H(x,z);B.at(x,y,z,ry,B=>{B.box(0,.15,0,1.9,1.05,1,L.metal,OD2,{ao:.7});B.box(0,0,0,2.1,.15,1.1,L.metal,DK);for(let i=0;i<5;i++)B.box(-.5+i*.16,.4,.51,.08,.5,.02,L.metal,DK);B.box(.6,.5,.51,.4,.4,.03,L.concrete,0xc8c0a0);B.cyl(.6,1.2,-.2,.06,.7,6,L.metal,0x6a5a4a)});C.box('metal',x,y,z,2,1.2,1.05,ry);K.cover2(x,z,2,ry,1.15)},
 // own: drawn into B by the code-built model, for a truck that moves with its part.
 // back: metres the larger downloaded model stands further back, to keep the way in front of it open
 truck(x,z,ry,{own=false,back=0}={}){const c=Math.cos(ry),s=Math.sin(ry),a=own?null:shape('truck');if(a){x-=s*back;z-=c*back}const y=(H(x+s*2.4,z+c*2.4)+H(x-s*2.4,z-c*2.4))/2+.03;
  if(a){standing(P,H,x,z,ry,'truck',y,a);C.box('metal',x,y+.4,z,a.half[0]*2,2.5,a.half[1]*2,ry);K.cover2(x,z,a.half[1]*2-.2,ry+Math.PI/2,a.half[0]+.7);G.noTree.push([x,z,5]);return}
  parked(B,H,x,z,ry,'truck',y);C.box('metal',x,y+.4,z,2.4,2.5,6.6,ry);K.cover2(x,z,6.4,ry+Math.PI/2,1.9);G.noTree.push([x,z,5])},
 apc(x,z,ry,{back=0}={}){const a=shape('apc'),s=Math.sin(ry),c=Math.cos(ry);if(a){x-=s*back;z-=c*back}const y=H(x,z);
  if(a){standing(P,H,x,z,ry,'apc',y,a);C.box('metal',x,y,z,a.half[0]*2,a.height,a.half[1]*2,ry);C.cyl('metal',x+s*a.pivot,y+a.height,z+c*a.pivot,.8,.38,8);K.cover2(x,z,a.half[1]*2-.2,ry+Math.PI/2,a.half[0]+.75);G.noTree.push([x,z,5]);return}
  parked(B,H,x,z,ry,'apc',y);
  C.box('metal',x,y,z,2.9,2.05,6.3,ry);C.cyl('metal',x,y+2,z,.8,.6,6);K.cover2(x,z,6.2,ry+Math.PI/2,2.2);G.noTree.push([x,z,5])},
 boom(x,z,ry,len=5){const y=H(x,z);B.box(x,y,z,.3,1.05,.3,L.metal,0x8a8a80);B.at(x,y+1,z,ry,B=>{const n=8;for(let i=0;i<n;i++)B.beam([i*len/n,0,0],[(i+1)*len/n,0,0],.1,.1,L.cloth,i%2?0xf0ece0:0xb03020,{caps:1})})},
 canopy(x,z,w,d,ry=0,h=2.5){const y=H(x,z);B.at(x,y,z,ry,B=>{for(const a of[-1,1])for(const b of[-1,1])B.box(a*w/2,-.2,b*d/2,.07,h+.2,.07,L.metal,0x8a8a7a);const c=0x7d8464;for(const s of[1,-1]){const q=[[-w/2-.2,h-.1,s*(d/2+.25)],[w/2+.2,h-.1,s*(d/2+.25)],[w/2+.2,h+.55,0],[-w/2-.2,h+.55,0]];if(s<0)q.reverse(),q.push(q.shift()),q.push(q.shift());B.quad(...q,L.cloth,c);B.quad(...[...q].reverse(),L.cloth,shade(c,.55))}})},
 table(x,z,ry=0){const y=H(x,z),c=Math.cos(ry),s=Math.sin(ry);P('painted_wooden_table',x,y,z,ry,.76);P('vintage_radio_transceiver',x+c*.5,y+.73,z-s*.5,ry+.3,1);B.at(x,y,z,ry,B=>B.box(-.35,.735,0,.7,.01,.5,L.cloth,0xe8dcb0,{skip:''}));P('painted_wooden_chair_01',x-s*.75,y,z-c*.75,ry+.3,1);C.box('wood',x,y,z,1.8,.8,.8,ry);for(const[k,u,w]of[['bottle',-.8,-.24],['bottle',-.72,.27],['cup',.06,.2],['plate',.12,-.12]])G.breakables?.push({kind:k,pos:[x+c*u+s*w,y+.735,z-s*u+c*w],yaw:u*9})},
 barrel(x,z,c){const y=H(x,z);P('barrel_03',x,y,z,x*3.1,.98,{range:150,tint:c?0xd8c8a0:undefined});C.cyl('metal',x,y,z,.31,.9,7)}};return K}

// Fit the axles to the local street without changing the existing hull colliders.
export function streetPose(H,x,z,ry,kind,y,model){
 const s=Math.sin(ry),c=Math.cos(ry),steep=model?.42:.17,clamp=t=>Math.max(-steep,Math.min(steep,t)); // the code-built one is sheared, not turned, and looks wrong beyond that
 const span=kind==='apc'?1.22:1,ends=model?[model.axles[1],model.axles[0]]:kind==='apc'?[-2.17,2.17]:[-2.3,2.2];
 const read=(u,v)=>H(x+c*u+s*v,z-s*u+c*v);
 const rows=ends.map(v=>{
  // The canal's stone walkway spans a drop in the original height grid.
  // Reject samples that fall off the road and into the river bed.
  const center=read(0,v);
  const side=u=>{const h=read(u,v);return Math.abs(h-center)>.48?center:h};
  const l=side(-span),r=side(span);
  return {height:(l+r)/2,bank:(r-l)/(2*span)};
 });
 const along=clamp((rows[1].height-rows[0].height)/(ends[1]-ends[0]));
 const across=clamp((rows[0].bank+rows[1].bank)/2);
 const rise=clamp(rows[0].height-ends[0]*along-y);
 return {along,across,base:y+rise-.033}
}
// the downloaded model, instanced with the other scans; its axles lean with the street as parked() does it
function standing(put,H,x,z,ry,kind,y,model){
 const {base,along,across}=streetPose(H,x,z,ry,kind,y,model);
 put(kind==='apc'?'army_btr':'army_ural',x,base,z,ry,1,{rx:-Math.atan(along),rz:Math.atan(across),range:260})
}
function parked(B,H,x,z,ry,kind,y){
 const {base,along,across}=streetPose(H,x,z,ry,kind,y);
 B.at(x,base,z,ry,()=>{
  const pose=B.M;
  B.M=(u,h,v)=>pose(u,h+u*across+v*along,v);
  fleet(B,kind);
 });
}

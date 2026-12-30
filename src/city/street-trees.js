import {shade} from '../world/batch.js';
import {rng} from '../world/geo.js';
import {L} from '../world/textures.js';

const tau=Math.PI*2;
const unit=(x,y,z)=>{const n=Math.hypot(x,y,z);return [x/n,y/n,z/n]};

// A tapered crook. Both sections use the same ring at the elbow, so even
// from directly beneath a fork there is no gap between the two pieces.
export function bough(B,base,knee,tip,r){
 const a=unit(tip[0]-base[0],tip[1]-base[1],tip[2]-base[2]);
 const t=unit(a[2],0,-a[0]),s=[a[1]*t[2],a[2]*t[0]-a[0]*t[2],-a[1]*t[0]];
 const pts=[base,knee,tip],radii=[r,r*.64,r*.19];
 const ring=j=>{
  const c=Math.cos(j*tau/3),d=Math.sin(j*tau/3),n=t.map((v,i)=>v*c+s[i]*d);
  return {n,p:pts.map((p,k)=>p.map((v,i)=>v+n[i]*radii[k]))};
 };
 let left=ring(0);
 for(let j=1;j<=3;j++){
  const right=ring(j);
  for(let k=0;k<2;k++)B.quad(left.p[k],right.p[k],right.p[k+1],left.p[k+1],L.bark,0xb8ac98,
   {ln:true,nrm:[left.n,right.n,right.n,left.n],uv:[(j-1)/6,k,j/6,k,j/6,k+1,(j-1)/6,k+1]});
  left=right;
 }
}

// Each branch carries its own fan of sprays. Vary pitch and azimuth so
// leaves overhead still read edge-on, breaking the old upright egg shape.
export function planeTree(B,C,X,y,Z,h,i,height,dx,dz){
 if(height&&Math.hypot(X+1025,Z+977)<236)plantingWell(B,X,Z,height,dx,dz);
 const R=rng((Math.round(X*10)*4099^Math.round(Z*10)*257^i)>>>0);
 const angle=tau*R(),wide=.94+R()*.23;
 const bark=0xd1c7ae,foliage=[0xc4dab4,0xdce4b6,0xcaddbd,0xe4e3b7][Math.floor(R()*4)];
 B.lathe(X,y-.2,Z,[[.342,0],[.23,.46],[.17,h*.34],[.034,h*.82+.2]],7,L.bark,bark,{ao:[.48,.86,1,.86]});
 C?.cyl('wood',X,y-.2,Z,.22,h*.55,6);
 const tips=[];
 for(let j=0;j<5;j++){
  const axis=angle+j*2.4+R()*.34,r=h*wide*(.145+.039*R()-.010*j);
  const base=[X,y+h*(.315+.045*j),Z],a=axis+.68*(R()-.5);
  const knee=[X+Math.cos(a)*r*.63,base[1]+h*(.08+R()*.055),Z+Math.sin(a)*r*.63];
  const tip=[X+Math.cos(axis)*r,y+h*(.52+.055*j+R()*.07),Z+Math.sin(axis)*r];
  bough(B,base,knee,tip,.125-.012*j);
  tips.push([tip,axis]);
 }
 tips.push([[X,y+h*.77,Z],angle],[[X,y+h*.565,Z],angle+1.7,4]);
 const prev=B.kind;
 B.kind='cutout';
 for(const [tip,axis,count=7] of tips){
  for(let j=0;j<count;j++){
   const a=axis+j*2.4+R()*.58,dx=Math.cos(a),dz=Math.sin(a);
   // Wrap each fan around the fork. The low and high sheets lean
   // inward so a branch viewed edge-on still has a volume of leaves.
   const v=2*(j+.5)/count-1;
   const pitch=Math.acos(-v)+.68*(R()-.5);
   const rise=Math.sin(pitch),out=Math.cos(pitch),w=h*(.091+.036*R());
   const radial=w*.85*Math.sqrt(1-v*v);
   const cx=tip[0]+dx*radial,cz=tip[2]+dz*radial,cy=tip[1]+w*(v*.7+.19);
   const point=(b,v)=>[cx+w*(dx*v*out+dz*b),cy+w*v*rise,cz+w*(dz*v*out-dx*b)];
   const normal=(b,v)=>unit((cx-X)/h+dx*.17+dz*b*.21,(cy-y)/h-.46+.19*v,(cz-Z)/h+dz*.17-dx*b*.21);
   const tint=shade(foliage,(.81+R()*.27)*(.45+.55*(cy-y)/h));
   B.card(point(-1,-1),point(1,-1),point(1,1),point(-1,1),L.plane,tint,
    {wind:[.08,.08,.54,.54],ao:[.59,.59,1,1],ln:true,nrm:[normal(-1,-1),normal(1,-1),normal(1,1),normal(-1,1)]});
  }
 }
 B.kind=prev;
}

// The existing pavement still carries wheels and feet. Build a shallow
// visual recess at each street tree along the Parliament walk, following
// the same piecewise planar surface at both ends of every stone.
function plantingWell(B,X,Z,height,dx,dz){
 const len=Math.hypot(dx,dz),c=dx/len,s=dz/len;
 const point=(u,v,h)=>{
  const x=X+u*c-v*s,z=Z+u*s+v*c;
  return [x,height(x,z)+h,z]
 };
 const rim=(a,b,h)=>[point(-a,b,h),point(a,b,h),point(a,-b,h),point(-a,-b,h)];
 const outside=rim(.99,.715,.065),base=rim(.99,.715,-.03);
 const inside=rim(.865,.59,.065),soil=rim(.865,.59,.022);
 const centre=point(0,0,.022),seed=rng(Math.round(X*77+Z*197)>>>0);
 for(let i=0;i<4;i++){
  const j=(i+1)%4,stone=shade(0xc6b399,.77+.18*seed());
  B.quad(base[i],base[j],outside[j],outside[i],L.ashlar,stone,{ao:[.24,.24,.85,.85]});
  B.quad(outside[i],outside[j],inside[j],inside[i],L.ashlar,stone);
  B.quad(inside[i],inside[j],soil[j],soil[i],L.ashlar,stone,{ao:[.65,.65,.24,.24]});
  const [a,b]=[soil[i],soil[j]];
  B.tri(a,b,centre,L.leafLitter,0xb99a7a,{ao:[.8,.8,.22,.22],
   uv:[a,b,centre,centre].flatMap(([x,,z])=>[x/2,z/2])})
 }
 const previous=B.kind;
 B.kind='cutout';
 const up=[0,1,0],nrm=[up,up,up,up];
 for(const side of [-1,1]){
  const x=side*(.48+seed()*.13),z=seed()*.58-.29,h=.11+seed()*.13;
  for(const k of [-1,1]){
   const sprig=(t,y)=>point(x+t*.21,z+t*k*.145,y);
   B.card(sprig(-1,.012),sprig(1,.012),sprig(1,h),sprig(-1,h),L.blades,0xb7ba86,
    {nrm,wind:[0,0,.17,.17]})
  }
 }
 B.kind=previous
}

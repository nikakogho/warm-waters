// Flat-sided hand-stretched bread with a pinched vent through the centre.
// Radius around each ring runs from the inner opening, over the swelling
// shoulders, then back under the loaf along the flat oven-contact surface.
import * as T from 'three';
const tau=2*Math.PI;
export function shoti(seed,high=true){
 const segments=high?52:20;
 const profile=high?[[0,.32],[.04,.54],[.14,.67],[.31,.72],[.55,.79],[.72,.93],[.84,1],[.94,.85],[1,.4],[.98,.15],[.9,.03],[.36,0],[.06,.04]]:[[0,.35],[.22,.74],[.76,1],[1,.5],[.87,0],[.08,0]];
 const p=[],uv=[],colors=[],idx=[];
 const stride=profile.length;
 for(let i=0;i<segments;i++){
  const t=tau*i/segments,u=Math.cos(t),v=Math.sin(t),tips=u*u;
  const edgeX= (.307+.011*Math.cos(seed))*u+.004*Math.sin(9*t+seed);
  const edgeZ=.091*v*(1-.5*tips)+.083*tips-.024+.003*Math.cos(7*t-seed);
  for(const [r,h] of profile){
   const x=(1-r)*(.023*u+.005*Math.sin(seed))+r*edgeX;
   const z=(1-r)*(.013*v-.024)+r*edgeZ;
   const bump=Math.sin(53*x+seed)*Math.cos(72*z-seed)+.65*Math.sin(118*x+141*z);
   const y=.05*h*(1+.11*bump+.065*Math.cos(9*t+seed)-.47*tips*r*r*r)+.004*r*tips;
   const bake=Math.max(.32,1-Math.max(0,h-.66)*.91-.087*bump-.055*Math.sin(seed));
   const c=new T.Color().setRGB(bake,bake**1.72,bake**2.5);
   p.push(x,y,z);colors.push(c.r,c.g,c.b);
   uv.push(.5+x*(seed%2?1.45:-1.44),.762+z*1.87+.021*Math.sin(seed)+y*.91)
  }
  for(let j=0;j<stride;j++){
   const a=i*stride+j,b=(i+1)%segments*stride+j,c=(i+1)%segments*stride+(j+1)%stride,d=i*stride+(j+1)%stride;
   idx.push(a,b,d,b,c,d)
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(idx);geo.computeVertexNormals();
 return geo
}

// Soft, direction-independent contact under the lower two loaves. This
// light falloff stays visible indoors even with dynamic shadows disabled.
function towel(side){
 const cloth=new T.PlaneGeometry(.91,.524,28,16).rotateX(-Math.PI/2);
 const verts=cloth.attributes.position,colors=[];
 for(let i=0;i<verts.count;i++){
  const x=verts.getX(i),z=verts.getZ(i);
  function contact(dx,dz,yaw){
   const u=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/.315;
   const v=(dx*Math.sin(yaw)+dz*Math.cos(yaw)+.024-.083*u*u)/.103;
   return Math.exp(-1.4*(u*u+v*v)**2)
  }
  const light=1-.74*Math.max(contact(x,z+.14,.06*side),contact(x-.037,z-.094,-.08*side));
  colors.push(.8*light,.661*light**1.3,.406*light**1.5)
 }
 cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return cloth
}

export function bakery(b,inside){
 const {add,box,vessel,close}=b;
 for(const side of [-1,1]){
  const x=side*1.21;
  // A slatted baker's tray, striped towel and uneven stack on each side.
  box(x,1.06,-.22,.96,.03,.56,0x85522b);
  box(x,1.08,-.22,.92,.015,.53,0xe7d6ac);
  if(close)add(towel(side),x,1.088,-.22);
  for(const k of [-1,1]){
   box(x+k*.47,1.088,-.22,.018,.06,.56,0xaa6c38);
   for(let i=0;i<3;i++)box(x+k*(.38+i*.022),1.089,-.22,.011,.004,.51,0xb05236)
  }
  box(x,1.094,.052,.95,.033,.022,0x9c602b);
  const loaf=(n,u,y,z,a,rx=0,rz=0,hi=close)=>add(shoti(n,hi),u,y,z,0xffffff,rx,a,rz,true);
  loaf(1+side,x,1.091,-.36,.06*side);
  loaf(4+side,x+.037,1.091,-.126,-.08*side);
  loaf(7+side,x-.026,1.134,-.23,.095*side,.23);
  if(side<0)loaf(11,x+.027,1.18,-.2,-.23,.22);
  if(!inside)continue;
  for(let k=-1;k<=1;k++)loaf(k+3,x*1.34+k*.216,1.226,2.5,0,0,1.49+k*.1,close&&k===0);
  for(const k of [1.02,1.065])box(x*1.34,k,2.583,.82,.028,.023,0xbf824c);
  // Stacked cloth sacks, with stitched collars at the top.
  for(let j=0;j<3;j++)for(let k=0;k<5;k++){
   const y=.668+j*.52,z=-.23+k*.541,px=side*2.02;
   if(j===1&&k%2===0){
    for(let t=0;t<3;t++)loaf(k+3+t,px,y+t*.043,z,Math.PI/2,0,0,false);
    continue
   }
   const h=.26+.05*((k+j)%3);
   vessel(px,y,z,[[.11,0],[.141,.035],[.148,h*.55],[.129,h*.79],[.049,h],[.066,h+.041],[0,h+.038]],(k+j)%2?0xc6a677:0xf2ddab,10);
   if(close){
    vessel(px,y+h,z,[[.058,-.018],[.056,.008]],0x66452c,8);
    b.label(px-side*.149,y+.14,z,.131,.124,4,-side*Math.PI/2)
   }
  }
 }
}

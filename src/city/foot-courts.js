import {orchard} from './orchard.js';
import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {along} from './survey-sites.js';

// Both mouths land on existing pavements. The old road graph remains a
// vehicle graph. Only the pedestrian navigation window grows in the yard.
const cuts=[
 ['besiki',0,1495,4,530,22,39,0x67adac,0xeec4a2],
 ['lermontovi',3,145,3,235,20,38,0x637d76,0xffda96],
 ['kiacheli',0,2475,7,160,20,24,0x517a9d,0xe6b7a1],
 // Link the two sides of the last 192 m switchback below the station.
 ['funicular',1,1024,1,1216,21,45,0x28767a,0xd8bf99]
];
// Frontage scatters the Lermontovi garden before collision assembly.
// Keep its full plant cards clear of the future paved walk and gate walls.
export function gardenReserve(lines){
 const [,i,a,j,b]=cuts.find(c=>c[0]==='lermontovi');
 const [x,z]=along(lines[i],a),[X,Z]=along(lines[j],b);
 const dx=X-x,dz=Z-z,len2=dx*dx+dz*dz;
 return (u,v)=>{
  const t=Math.max(0,Math.min(1,((u-x)*dx+(v-z)*dz)/len2));
  return (u-x-dx*t)**2+(v-z-dz*t)**2<2.6**2
 }
}
export function footCourts(B,C,u){
 const plots=[],service=[];
 u.courtyards=cuts.map(([id,i,a,j,b,start,end,paint,plaster])=>{
  const [x,z]=along(u.lines[i],a),[X,Z]=along(u.lines[j],b);
  const length=Math.hypot(x-X,z-Z),yaw=Math.atan2(x-X,z-Z),c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(d,m=0,h=0)=>{
   const A=x-s*d+c*m,D=z-c*d-s*m;
   return new Vector3(A,u.ground(A,D)+h,D)
  };
  let from=4,to=length-4;
  const dist=d=>{const p=at(d);return u.distance(p.x,p.z)};
  while(from<start&&dist(from)<10.95)from+=.1;
  while(to>end&&dist(to)<10.95)to-=.1;
  if(!(from<start&&to>end&&dist(from)>=10.95&&dist(to)>=10.95))throw Error('Courtyard mouth outside route '+id);
  const points=[at(from),at(start),at(end),at(to)];
  const inside=(A,D,w=3)=>Math.abs(A-x)<70&&Math.abs(D-z)<70&&
   Math.abs((A-x)*c-(D-z)*s)<w&&((x-A)*s+(z-D)*c)>from-1&&((x-A)*s+(z-D)*c)<to+1;
  const slim=id==='kiacheli';
  const site={id,yaw,at,inside,points,start,end,paint,plaster,slim,kerb:u.distance};
  B.at(x,0,z,yaw,()=>{
   function wall(d,m,w,l,h,base,mat,color){
    const p=at(d,m);
    B.box(m,base,-d,w,h,l,mat,color,{skip:''});
    C.box('plaster',p.x,base,p.z,w,h,l,yaw);
    if(id==='funicular')service.push({x:p.x,z:p.z,s,c,w:w/2,l:l/2,base,top:base+h,recover:at(d)});
    else if(base<p.y+1)plots.push({x:p.x,z:p.z,s,c,w:w*.5+.4,l:l*.5+.4,recover:at(d)})
   }
   if(id==='funicular'){
    serviceYard(B,site,from,to,wall);
    return
   }
   site.gates=(slim?[start]:[start,end]).map(d=>{
    const y=at(d).y,w=slim?4.2:4.9;
    for(const side of [-1,1]){
     const m=(w+1.85)*.5*side;
     wall(d,m,w-1.85,4,4.5,y-1.1,L.brick,0xcc9a7a)
    }
    wall(d,0,w*2,4,3.3,y+3.4,L.plasterWorn,plaster);
    return {d,w,y}
   });
   if(!slim){
    const d=(start+end)*.5,y=at(d).y;
    for(const side of [-1,1])wall(d,side*4.2,1.4,end-start-4,7.7,y-1.2,L.brick,0xd7ad95)
   }
   decorate(B,site,from,to);
   orchard(B,site)
  });
  return site
 });
 const before=u.navWhere;
 u.navWhere=(x,z)=>before(x,z)||u.courtyards.some(t=>t.inside(x,z,2.2));
 // Capsule against a vertical brick prism. Use the same gate solids for
 // a parked car's individual hull spheres and a saved pedestrian.
 u.serviceResume=(x,y,z,r,height)=>{
  for(const q of service){
   if(y>=q.top||y+height<=q.base)continue;
   const A=x-q.x,D=z-q.z;
   const dx=Math.max(0,Math.abs(A*q.c-D*q.s)-q.w),dz=Math.max(0,Math.abs(A*q.s+D*q.c)-q.l);
   if(dx*dx+dz*dz<r*r)return [q.recover.x,q.recover.z]
  }
  return null
 };
 u.courtResume=(x,z)=>{
  for(const q of plots){
   const A=x-q.x,D=z-q.z;
   if(Math.abs(A*q.c-D*q.s)<q.w&&Math.abs(A*q.s+D*q.c)<q.l)return [q.recover.x,q.recover.z]
  }
  return null
 }
}

// Street-facing timber galleries, carved rails, wrought iron and short
// washing lines use the same batched materials as the old neighbourhood.
function decorate(B,t,from,to){
 const {at,paint,plaster,gates,start,end,slim}=t;
 const garden=t.id==='lermontovi',wood=0x573b31,cream=0xf4dec2,slate=0x45494a;
 const box=(x,y,z,w,h,d,col=paint,l=L.woodTrim)=>B.box(x,y,z,w,h,d,l,col,{skip:''});
 const beam=(a,b,s,col=paint,l=L.woodTrim)=>B.beam(a,b,s,s,l,col);
 const base=(m,d)=>[m,at(d,m).y+.035,-d];
 for(let a=from;a<to;a+=1.6){
  const b=Math.min(to,a+1.6);
  for(const [l,r] of [[-1.6,-1.4],[-1.4,1.4],[1.4,1.6]]){
   B.quad(base(l,a),base(r,a),base(r,b),base(l,b),r===1.4?L.cobble:L.ashlar,r===1.4?0xe9d4b3:0xe1d1bd)
  }
 }
 for(const {d,w,y} of gates){
  const z=-d,h=y+3.4;
  if(garden){
   for(const dir of [-1,1])box(dir*(w+1.85)*.5,h-3.95,z,w-1.81,3.95,4.04,0xf0d6ad,L.ashlar);
   box(0,h-.22,z,w*2+.1,.16,4.21,0x98b5c5,L.tileBlue)
  }
  box(0,h+3.24,z,2*w+.55,.28,4.8,wood);
  for(const side of [-1,1]){
   const face=z+side*2;
   const eave=(w+.32)*side;
   B.quad([-eave,h+3.52,z+2.43*side],[eave,h+3.52,z+2.43*side],
     [eave,h+4.14,z],[-eave,h+4.14,z],L.terracotta,0xb95d3c);
   box(0,h-.14,face+side*.49,2*w+.2,.22,1.15,wood,L.planks);
   box(0,h+2.94,face+side*.54,w*2+.42,.18,1.45,paint);
   const rail=face+side*.98;
   box(0,h+.83,rail,w*2,.11,.104,cream);
   box(0,h+.13,rail,w*2,.083,.086);
   for(let j=-2;j<=2;j++){
    const x=j*w*.39;
    box(x,h+.04,face+side*.035,1.22,2.5,.14,wood);
    box(x,h+.17,face+side*.13,.98,2.21,.064,0x829599,L.galleryWin);
    box(x,h+.13,face+side*.181,.052,2.26,.055,cream);
    box(x,h+1.85,face+side*.182,1.1,.064,.054,cream)
   }
   for(let j=0;j<=6;j++){
    const x=(j/3-1)*(w-.06);
    box(x,h,rail,.115,3,.115);
    box(x,h+2.78,rail,.29,.15,.19,cream);
    if(j>0)beam([x,h+2.44,rail],[x-.51,h+2.96,rail],.085,cream);
    if(j<6)beam([x,h+2.44,rail],[x+.51,h+2.96,rail],.085,cream)
   }
   B.with(1,()=>{
    for(let i=1;i<36;i++){
     if(i%6===0)continue;
     const x=(i/18-1)*(w-.06);
     // The ends of these turned spindles sit entirely inside both rails.
     B.box(x,h+.17,rail,.055,.68,.065,L.woodTrim,paint,{skip:'bt'});
     box(x,h+.38,rail,.11,.12,.103,cream)
    }
    for(const dir of [-1,1]){
     const X=dir*(w+1.85)/2;
     box(X,y+.3,face+side*.048,1.41,2.18,.15,cream,L.plaster);
     box(X,y+.45,face+side*.14,1.13,1.84,.12,0xc4cab6,L.window);
     for(const a of [-1,1])box(X+a*.79,y+.42,face+side*.125,.4,1.92,.1,paint,L.shutter);
     box(X,y+.28,face+side*.18,1.68,.14,.37,cream,L.ashlar);
     beam([X,y+2.27,face],[X,h-.18,rail],.12,wood)
    }
   });
   for(let k=-1;k<=1;k++){
    box(k*.13,h-.54,face+side*.04,.12,.27,.145,0xfee9a4,L.paint)
   }
   for(const x of [-1.82,1.82])box(x,y-.54,face+side*.055,.23,3.72,.24,cream,L.ashlar);
   box(0,h-.42,face+side*.067,3.93,.21,.22,cream,L.ashlar);
   // A rug over the balcony faces both the street and the approaching
   // runner. The light stripes identify each passage even in deep shade.
   const bars=garden?1:slim?3:2,ink=garden?0xa32a27:slim?0x186849:0x2354a1;
   const front=rail+side*.09;
   box(0,h-.55,front,1.52,1.46,.055,ink,L.cloth);
   for(const x of [-.68,.68])box(x,h-.54,front+side*.034,.044,1.44,.012,cream,L.cloth);
   for(let i=0;i<bars;i++)box(0,h-.39+i*.19,front+side*.034,1.31,.085,.012,cream,L.cloth);
   for(const x of [-.42,0,.42]){
    for(const [r,depth,tint] of [[.195,.039,cream],[.135,.049,ink],[.067,.059,0xe1a858]]){
     const point=(dx,dy)=>[x+dx*side,h+.44+dy,front+side*depth];
     B.quad(point(0,-1.27*r),point(r,0),point(0,1.27*r),point(-r,0),L.cloth,tint)
    }
   }
  }
  box(0,h+3.96,z,2*w+.8,.24,.24,0xb76442,L.terracotta)
 }
 // The ground remains walkable. Planted edges soften the transition from
 // the narrow courtyard lots to the outer gardens and open pavements.
 B.with(1,()=>{
  B.kind='cutout';
  for(const sign of [-1,1])for(let j=0;j<(slim?14:68);j++){
   const d=start-.7+(end-start+1.4)*((j*.618033)%1);
   const a=sign*((slim?4.6:5.24)+(j%5)*.58),p=at(d,a);
   if(!Number.isFinite(p.y)||t.kerb(p.x,p.z)<15.7)continue;
   for(let k=0;k<3;k++){
    const ang=j*1.9+k*1.0472,w=.45+(j%4)*.12,dx=Math.cos(ang)*w,dz=Math.sin(ang)*w;
    const Y=p.y-.12,H=Y+.51+.22*(j%4);
    const U=[0,1,0];
    B.card([a-dx,Y,-d-dz],[a+dx,Y,-d+dz],[a+dx,H,-d+dz],[a-dx,H,-d-dz],
      j%6===0?L.flowers:L.weeds,garden?0xc9d697:0xb4bf95,{nrm:[U,U,U,U],wind:[0,0,.35,.35]})
   }
  }
  B.kind='opaque'
 });
 if(slim)return;
 const mid=(start+end)/2,y=at(mid).y;
 if(garden){
  // A matching pair on the inside of the far arch. Keep the shelf against
  // the pier, above the pavement and clear of the opening and peek path.
  const shelf=at(end).y+.79;
  box(2.73,shelf-.105,2.32-end,1.48,.105,.68,cream,L.ashlar);
  for(const x of [2.39,3.07]){
   const face=2.43-end,glaze=0xffde04;
   B.lathe(x,shelf,face,[[.16,0],[.21,.07],[.257,.35],[.29,.365],[.29,.425],[.242,.425],[.232,.37]],12,L.paint,glaze,{em:.045});
   B.cyl(x,shelf+.20,face,.239,.077,12,L.paint,0xfffbe3,{r1:.252,cap:false,em:.06});
   B.cyl(x,shelf+.355,face,.233,.018,12,L.terracotta,0x513224);
   B.kind='cutout';
   for(let k=0;k<3;k++){
    const a=k*Math.PI/3,dx=.33*Math.cos(a),dz=.33*Math.sin(a),l=shelf+.36,r=l+.52;
    B.card([x-dx,l,face-dz],[x+dx,l,face+dz],[x+dx,r,face+dz],[x-dx,r,face-dz],L.flowers,0xffe7bd)
   }
   B.kind='opaque'
  }
  for(const sign of [-1,1]){
   box(sign*3.47,y-.52,-mid,.18,3.51,end-start-4,plaster,L.plasterWorn);
   for(let j=0;j<3;j++){
    const z=mid-4+j*4,ground=at(z,sign*2.83).y;
    B.cyl(sign*2.89,ground-.045,-z,.22,.44,9,L.terracotta,0xc5764c,{r1:.31});
    B.kind='cutout';
    for(let k=0;k<3;k++){
     const a=sign*2.89,l=ground+.32,r=l+.71,dx=.52*Math.cos(k*1.04),dz=.52*Math.sin(k*1.04);
     B.card([a-dx,l,-z-dz],[a+dx,l,-z+dz],[a+dx,r,-z+dz],[a-dx,r,-z-dz],L.flowers,0xebeab6)
    }
    B.kind='opaque'
   }
  }
 }
 for(const sign of [-1,1]){
  const x=sign*3.5;
  box(x,y+6.33,-mid,2.52,.21,end-start-3,0x7c523e,L.terracotta);
  box(x-sign*.26,y+3,-mid,.96,.22,end-start-3.9,paint);
  for(let z=start+3.3;z<end-2.6;z+=2.45){
   const q=at(z,x).y;
   for(const bottom of [q+.72,y+3.75]){
    box(x-sign*.089,bottom,-z,.17,2.2,1.62,cream,L.ashlar);
    box(x-sign*.19,bottom+.135,-z,.11,1.95,1.36,0x889a98,L.window);
    box(x-sign*.28,bottom,-z,.46,.12,1.74,cream,L.ashlar)
   }
   box(x-sign*.64,y+3.12,-z,.115,3.26,.115)
  }
  box(x-sign*.65,y+4,-mid,.1,.12,end-start-3.9,cream)
 }
 B.with(1,()=>{
  const line=a=>[a,y+4.47+a*a*.06,-mid+a*.37];
  for(let k=-3;k<3;k++)beam(line(k),line(k+1),.022,slate,L.metal);
  const wash=[0xeee0d1,0x918a75,0xf0caa5,paint,0xc36949];
  for(const [i,col] of wash.entries()){
   const a=line((i-2)*.94-.38),b=line((i-2)*.94+.38);
   const hem=p=>[p[0]+.08,p[1]-(i%2?.9:1.32),p[2]+.19];
   B.quad(a,hem(a),hem(b),b,L.cloth,col);B.quad(b,hem(b),hem(a),a,L.cloth,col)
  }
 })
}

// The lower station's service yard. The stone chokes exclude cars. Offset
// returns shelter a runner on alternating sides but leave the centre exposed.
function serviceYard(B,t,from,to,wall){
 const {at,start,end,paint,plaster}=t;
 const edge=(x,d)=>[x,at(d,x).y+.035,-d];
 for(let a=from;a<to;a+=1.5){
  const b=Math.min(a+1.5,to);
  B.quad(edge(-1.53,a),edge(1.53,a),edge(1.53,b),edge(-1.53,b),L.cobble,0xd7c9b9)
 }
 const coping=(d,m,w,l,h,col)=>{
  const y=at(d,m).y;
  wall(d,m,w,l,h+.45,y-.45,L.brick,col);
  B.box(m,y+h,-d,w+.12,.105,l+.12,L.ashlar,plaster,{skip:'b'})
 };
 t.gates=[start,end].map((d,i)=>{
  for(const dir of [-1,1]){
   coping(d,dir*1.92,2.26,.78,dir===(i?1:-1)?2.14:1.34,0xc59373);
   const m=dir*1.14,y=at(d,dir*1.92).y;
   for(const face of [-1,1]){
    const z=-d+face*.413;
    B.box(m,y+.68,z,.43,.48,.045,L.paint,paint,{skip:'b'});
    // A cream chevron facing into the opening.
    for(const s of [-1,1])B.beam([m+.096*dir,y+.92+.128*s,z+.037*face],
     [m-.074*dir,y+.92,z+.037*face],.053,.041,L.paint,0xffe2a6)
   }
  }
  return {d,y:at(d).y,w:3.05}
 });
 for(const side of [-1,1]){
  const m=2.56*side;
  for(let i=0;i<4;i++){
   const d=start+3+i*6;
   coping(d,m,.38,5.98,1.58+.18*((side*i+4)%3),i%2?0xc49673:0xb97960)
  }
  const d=side<0?start+7:end-7;
  coping(d,side*1.68,1.42,.54,1.86,0xb97960);
  // Enamel service panels inset just behind the sheltered returns.
  B.box(side*2.31,at(d,m).y+.25,-d+side*1.58,.18,1.08,1.23,L.metalWorn,paint)
 }
}

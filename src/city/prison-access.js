import {L} from '../world/textures.js';

// The deck builder leaves a flat lip on the two entrance sides of the yard.
// The apron joins both gates to a single, open-sided road mouth.
const prison={HALF:32,WIDTH:4.5,FRONT:40,LEFT:-28,RIGHT:8};
const key=(x,z)=>Math.floor(x/64)*4096+Math.floor(z/64);
const lower=([x,y,z],d)=>[x,y-d,z];
export function prisonAccess(sites){return compoundAccess(sites,prison)}

export function compoundAccess(sites,settings){
 const {HALF,WIDTH,FRONT,LEFT,RIGHT,south,width}=settings;
 const bins=new Map(),bounds=[Infinity,Infinity,-Infinity,-Infinity];
 const links=sites.map(s=>{
  const end=s.local(s.approach.x,s.approach.z)[1],link={s,end,rail:s.z>164?(south?south(s,164).n:s.z-164)+.4:FRONT,rows:[]};
  const corners=[s.at(-HALF,-HALF),s.at(HALF,-HALF),s.at(-HALF,end),s.at(HALF,end)];
  const xs=corners.map(p=>p.x),zs=corners.map(p=>p.z);
  const x0=Math.min(...xs),z0=Math.min(...zs),x1=Math.max(...xs),z1=Math.max(...zs);
  bounds[0]=Math.min(bounds[0],x0);bounds[1]=Math.min(bounds[1],z0);
  bounds[2]=Math.max(bounds[2],x1);bounds[3]=Math.max(bounds[3],z1);
  // Include an extra triangle on each side so a fence cannot jump an opening.
  for(let x=x0-10;x<=x1+74;x+=64)for(let z=z0-10;z<=z1+74;z+=64){
   const k=key(x,z);
   if(!bins.has(k))bins.set(k,[]);
   bins.get(k).push(link)
  }
  return link
 });
 function sample(x,z,height){
  const matches=bins.get(key(x,z));if(!matches)return;
  for(const {s,end,rows} of matches){
   const [m,n]=s.local(x,z);
   if(n< -HALF||n>end)continue;
   if(n<=FRONT){
    if(n<=HALF?Math.abs(m)<=HALF:m>=LEFT&&m<=RIGHT)return height?s.y:true;
    continue
   }
   if(Math.abs(m)>WIDTH)continue;
   if(!height)return !width||Math.abs(m)<=width(s,n);
   if(n>rows.at(-1)?.n)continue;
   // Interpolate the exact same diagonal as the collision triangles.
   for(let j=1;j<rows.length;j++){
    const a=rows[j],b=rows[j-1];if(n>a.n)continue;
    const u=(m+WIDTH)/(WIDTH*2),v=(a.n-n)/(a.n-b.n);
    if(a.w!==b.w||a.w!==WIDTH){
     // Tapered lanes. Express the point relative to the left edge and
     // the diagonal shared by the two collision triangles.
     const w=a.w*(1-v)+b.w*v;if(Math.abs(m)>w)return;
     const x=(m+w)/2;
     if(x>v*b.w){
      const k=(x-v*b.w)/a.w;
      return a.l*(1-v-k)+a.r*k+b.r*v
     }
     const k=x/b.w;
     return a.l*(1-v)+b.r*k+b.l*(v-k)
    }
    return u>v?a.l*(1-u)+a.r*(u-v)+b.r*v:a.l*(1-v)+b.r*u+b.l*(v-u)
   }
  }
 }
 // Keep both partial fence segments when a surveyed road runs diagonally
 // across an entrance. Use the same cut for the stone collider and the art.
 function fence(a,b,low,emit){
  const entries=bins.get(key(a[0],a[2]));
  if(entries)for(const link of entries){
   const [x,z]=link.s.local(a[0],a[2]),[u,v]=link.s.local(b[0],b[2]);
   if(Math.max(z,v)<FRONT||Math.min(z,v)>link.end||Math.max(x,u)<=-WIDTH||Math.min(x,u)>=WIDTH)continue;
   const lo=x===u?0:Math.max(0,(-Math.sign(u-x)*WIDTH-x)/(u-x));
   const hi=x===u?1:Math.min(1,(Math.sign(u-x)*WIDTH-x)/(u-x));
   const cut=t=>a.map((value,i)=>value+t*(b[i]-value));
   link.rail=Math.max(link.rail,z+(v-z)*lo+.4,z+(v-z)*hi+.4);
   if(lo>0)emit(a,cut(lo),low);
   if(hi<1)emit(cut(hi),b,low);
   return
  }
  emit(a,b,low)
 }
 function cutSouth(x0,x1,z){
  if(south){
   for(const s of sites)if(s.z>z&&s.approach.z<=z){
    const {x,w}=south(s,z);
    if(x-w>x0&&x+w<x1)return [[x0,x-w],[x+w,x1]]
   }
   return [[x0,x1]]
  }
  const s=sites.find(q=>q.z>z&&q.approach.z<=z&&q.x-WIDTH>x0&&q.x+WIDTH<x1);
  if(!s||!sample(s.x,z,false))return [[x0,x1]];
  return [[x0,s.x-WIDTH],[s.x+WIDTH,x1]]
 }
 return {bounds,cutSouth,inside:(x,z)=>!!sample(x,z,false),ground:(x,z)=>sample(x,z,true),fence,
  build(B,C,ground){for(const link of links)approach(B,C,link,ground,settings)}}
}

function approach(B,C,{s,rail,end,rows},ground,{HALF,WIDTH,FRONT,LEFT,RIGHT,pave,grade,width}){
 // Leave the first three metres of existing pavement intact.
 end-=3;
 const point=(x,n,y)=>{const p=s.at(x,n);return [p.x,y,p.z]};
 const slab=(a,b,c,d,p,q)=>{
  if(pave)pave(B,s,point,p,q);else B.quad(a,b,c,d,L.pavers,0xcbbfb0);
  C.quad('stone',a,b,c,d)
 };
 // Walk along each outer edge with the footway on the left.
 function wall(a,b,cap=0){
  const dx=b[0]-a[0],dz=b[2]-a[2],k=.3/Math.hypot(dx,dz);
  const offset=([x,y,z],h,w=0)=>[x-dz*k*w,y+h,z+dx*k*w];
  const A=offset(a,1.25),D=offset(b,1.25),E=offset(a,1.25,1),F=offset(b,1.25,1);
  B.quad(b,a,A,D,L.ashlar,0xac9f8a);
  B.quad(D,A,E,F,L.concrete,0xd0c6b6);
  B.quad(E,offset(a,-18,1),offset(b,-18,1),F,L.ashlar,0x9e9080);
  if(cap>0)B.quad(D,F,lower(F,1.4),lower(D,1.4),L.ashlar,0xac9f8a);
  if(cap<0)B.quad(E,A,lower(A,1.4),lower(E,1.4),L.ashlar,0xac9f8a);
  C.quad('stone',offset(b,-.2),offset(a,-.2),A,D)
 }
 const flat=(m,n)=>point(m,n,s.y);
 const a=flat(LEFT,FRONT),b=flat(RIGHT,FRONT),c=flat(RIGHT,HALF),d=flat(LEFT,HALF);
 // The slab, apron and ramp have different widths. Overlap the collider
 // edges a centimetre so roundoff in the world-space floats cannot leave
 // a slit where a long edge meets a shorter one. Draw each surface once.
 B.quad(a,b,c,d,L.pavers,0xcbbfb0);
 C.quad('stone',flat(LEFT,FRONT+.01),flat(RIGHT,FRONT+.01),flat(RIGHT,HALF-.01),flat(LEFT,HALF-.01));
 wall(d,a);wall(a,flat(-WIDTH,FRONT));wall(flat(WIDTH,FRONT),b);wall(b,c);
 const height=(m,n)=>{
  if(grade)return grade(s,ground,m,n,end);
  const p=s.at(m,n),y=ground(p.x,p.z)??s.y;
  return Math.max(y+.055,s.y+(y+.055-s.y)*(n-FRONT)/(end-FRONT))
 };
 rows.push({n:FRONT,w:WIDTH,l:s.y,r:s.y});
 for(let i=1,count=Math.ceil((end-FRONT)/5);i<=count;i++){
  const n=i===count?end:FRONT+(end-FRONT)*i/count;
  const w=width?width(s,n):WIDTH;
  rows.push({n,w,l:height(-w,n),r:height(w,n)})
 }
 for(let i=1;i<rows.length;i++){
  const p=rows[i-1],q=rows[i],a=point(-q.w,q.n,q.l),b=point(q.w,q.n,q.r);
  const c=point(p.w,p.n,p.r),d=point(-p.w,p.n,p.l);
  slab(a,b,c,d,p,q);
  if(p.n<rail){
   const last=q.n>=rail?1:0;
   wall(d,a,last);wall(b,c,-last)
  }else{
   // The last stretch rests on the grass inside the existing street wall.
   B.quad(a,d,lower(d,2),lower(a,2),L.concrete,0x95897e);
   B.quad(c,b,lower(b,2),lower(c,2),L.concrete,0x95897e)
  }
  if(q.n===end)B.quad(b,a,lower(a,.3),lower(b,.3),L.concrete,0x95897e)
 }
}

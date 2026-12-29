// Leaves and the boards over the checkpoints hide the player from soldiers as they hide soldiers from him (owner's decision
// 2026-12-30). They are not solid: bullets pass. Asked through g.city.steam.blocks, together with smoke and vapour, so whoever
// already respects smoke respects this too: soldiers' eyes, the resistance, binocular jobs.
const CELL=12,THICK=1.5;                   // metres; so much foliage on the line hides a man, a grazed edge does not

export function leafCover(crowns=[],boards=[]){
 const cells=new Map(),key=(i,j)=>i*8192+j;
 // measured from planeTree: the sprays fill about this much, leave the ragged edge out
 for(const [x,y,z,h] of crowns){
  const c={x,y:y+h*.7,z,r:h*.22,t:h*.24};
  for(let i=Math.floor((x-c.r)/CELL);i<=Math.floor((x+c.r)/CELL);i++)for(let j=Math.floor((z-c.r)/CELL);j<=Math.floor((z+c.r)/CELL);j++){
   const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(c)
  }
 }
 const seen=new Set();
 function leaves(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);if(l<THICK)return false;
  // both below every crown nearby is the common case on a pavement
  const n=Math.ceil(Math.hypot(dx,dz)/(CELL*.5))||1;let sum=0,last=NaN;seen.clear();
  for(let k=0;k<=n;k++){
   const id=key(Math.floor((a.x+dx*k/n)/CELL),Math.floor((a.z+dz*k/n)/CELL));if(id===last)continue;last=id;
   for(const c of cells.get(id)||[]){
    if(seen.has(c))continue;seen.add(c);
    if(Math.max(a.y,b.y)<c.y-c.t||Math.min(a.y,b.y)>c.y+c.t)continue;
    const u=c.r/c.t,ox=a.x-c.x,oy=(a.y-c.y)*u,oz=a.z-c.z,vy=dy*u;
    const A=dx*dx+vy*vy+dz*dz,B=ox*dx+oy*vy+oz*dz,D=B*B-A*(ox*ox+oy*oy+oz*oz-c.r*c.r);if(D<=0)continue;
    const s=Math.sqrt(D),t0=Math.max(0,(-B-s)/A),t1=Math.min(1,(-B+s)/A);
    if(t1>t0&&(sum+=(t1-t0)*l)>=THICK)return true
   }
  }
  return false
 }
 // a board {x,y,z,dx,dz,w,h}: dx,dz along the road, y its lower edge, w across the road
 const board=(a,b)=>boards.some(q=>{
  const p=(a.x-q.x)*q.dx+(a.z-q.z)*q.dz,r=(b.x-q.x)*q.dx+(b.z-q.z)*q.dz;if(p*r>=0)return false;
  const t=p/(p-r),y=a.y+(b.y-a.y)*t;if(y<q.y||y>q.y+q.h)return false;
  const x=a.x+(b.x-a.x)*t-q.x,z=a.z+(b.z-a.z)*t-q.z;return Math.abs(-x*q.dz+z*q.dx)<q.w/2
 });
 return {blocks:(a,b)=>leaves(a,b)||board(a,b),crowns:crowns.length,boards:boards.length}
}

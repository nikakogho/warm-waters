// Four panes on the closed vehicles: windscreen, right, rear, left. An intact
// pane stops one bullet and falls out; after that the opening is open to shots
// both ways. What is left is a jagged edge drawn from the same glass mesh.
export const PANE=['Windscreen','Right window','Rear window','Left window'];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

// geometry: coachwork.js glazing(), eight corners and six indices per pane.
export function createWindows(geometry){
 const p=geometry.attributes.position,src=[...geometry.index.array],at=i=>[p.getX(i),p.getY(i),p.getZ(i)];
 const panes=[0,1,2,3].map(i=>{
  const [a,d,b]=src.slice(i*6,i*6+3),c=src[i*6+5],q=[a,b,c,d].map(at),n=cross(sub(q[3],q[0]),sub(q[1],q[0])),l=Math.hypot(...n);
  return {q,n:n.map(v=>v/l),tris:[[q[0],q[3],q[1]],[q[1],q[3],q[2]]],broken:false}
 });
 // Shards: for every edge a row of teeth of fixed, uneven length.
 const pos=[...p.array],teeth=panes.map((pane,i)=>{
  const mid=[0,1,2].map(k=>pane.q.reduce((s,v)=>s+v[k]/4,0)),out=[];
  for(let e=0;e<4;e++){
   const a=pane.q[e],b=pane.q[(e+1)%4],N=7;
   for(let j=0;j<N;j++){
    const at=t=>a.map((v,k)=>v+(b[k]-v)*t),m=at((j+.3+.4*((j*7+e*3+i)%5)/4)/N),f=.13+.31*((j*5+e*4+i*3)%7)/6*(e===2?.6:1),tip=m.map((v,k)=>v+(mid[k]-v)*f),o=pos.length/3;
    pos.push(...at(j/N),...at((j+1)/N),...tip);
    const n=cross(sub(at((j+1)/N),at(j/N)),sub(tip,at(j/N)));
    out.push(...(dot(n,pane.n)>0?[o,o+1,o+2]:[o,o+2,o+1]))
   }
  }
  return out
 });
 p.array=new Float32Array(pos);p.count=pos.length/3;geometry.deleteAttribute('normal');
 const draw=()=>geometry.setIndex(panes.flatMap((v,i)=>v.broken?teeth[i]:geometry.userData.curvedPanes?.[i]??src.slice(i*6,i*6+6)));draw();
 return {panes,
  break(i){if(!panes[i]||panes[i].broken)return false;panes[i].broken=true;draw();return true},
  mend(){if(panes.some(v=>v.broken)){for(const v of panes)v.broken=false;draw()}},
  // First pane crossed inwards (or outwards for a shot from the seats).
  cross(o,d,max=1e9,outward=false){
   const O=[o.x,o.y,o.z],D=[d.x,d.y,d.z];let best=null;
   for(const [i,v] of panes.entries()){
    const k=dot(v.n,D);if(outward?k<=1e-6:k>=-1e-6)continue;
    const t=dot(v.n,sub(v.q[0],O))/k;if(t<0||t>=(best?.t??max))continue;
    const h=O.map((x,j)=>x+D[j]*t);
    if(v.tris.some(([a,b,c])=>[[a,b],[b,c],[c,a]].every(([x,y])=>dot(cross(sub(y,x),sub(h,x)),v.n)>=-1e-9)))best={i,t,n:v.n,broken:v.broken}
   }
   return best
  }}
}
export const saveWindows=k=>k.view.windows?.panes.some(v=>v.broken)?k.view.windows.panes.map(v=>+v.broken):null;
export function restoreWindows(k,v){const w=k.view.windows;if(!w)return;w.mend();if(Array.isArray(v)&&v.length===4)v.forEach((b,i)=>b===1&&w.break(i))}

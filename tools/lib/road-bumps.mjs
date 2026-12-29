// Finds what a car runs into on a road, seen or unseen. Pure functions without imports, so that the page can run them as well
// (tools/test-road-bumps.mjs passes their source in). ph: core/physics.js, V: THREE.Vector3, road: [[x,z],...].

// Everything solid between `low` and `high` metres above the asphalt, up to `half` metres from the middle of the road.
// start: height from which the first floor is looked for. ignore(part): moving or switched parts that are drawn elsewhere.
export function standing({ph,V,Box},road,half,{start,ignore=()=>false,low=.15,high=1.3,every=.5}={}){
 const down=new V(0,-1,0),o=new V(),box=new Box(),n=new V(),found=[],seen=new Set();let mid=null,steps=[];
 for(let i=1;i<road.length;i++){
  const [x,z]=road[i-1],[a,b]=road[i],l=Math.hypot(a-x,b-z);if(!l)continue;const dx=(a-x)/l,dz=(b-z)/l;
  for(let s=0;s<l;s+=every){
   const X=x+dx*s,Z=z+dz*s,g=ph.raycast(o.set(X,(mid??start(X,Z))+1.4,Z),down,9);
   if(!g){steps.push({x:X,z:Z,what:'no floor'});continue}mid=g.point.y;
   for(const side of [-1,1]){let last=mid;
    for(let r=0;r<=half;r+=.4){
     const px=X-dz*r*side,pz=Z+dx*r*side,h=ph.raycast(o.set(px,last+1.2,pz),down,8);
     if(!h){steps.push({x:px,z:pz,what:'no floor'});break}
     if(h.part&&ignore(h.part))break;
     // more than a steep camber: an edge the tyres jump at
     if(r&&Math.abs(h.point.y-last)>.24)steps.push({x:px,z:pz,what:'step '+(h.point.y-last).toFixed(2)});
     last=h.point.y;
     box.min.set(px-.2,last+low,pz-.2);box.max.set(px+.2,last+high,pz+.2);
     ph.bvh.shapecast({intersectsBounds:B=>B.intersectsBox(box),intersectsTriangle:(t,k)=>{
      if(seen.has(k)||!box.intersectsTriangle(t))return false;
      const p=ph.partOf.get(k);if(p&&ignore(p))return false;
      if(Math.abs(t.getNormal(n).y)>.8&&Math.min(t.a.y,t.b.y,t.c.y)<last+low+.1)return false;
      seen.add(k);
      if(!found.some(q=>Math.hypot(q.x-px,q.z-pz)<3))found.push({x:+px.toFixed(1),z:+pz.toFixed(1),off:+(r*side).toFixed(1),what:ph.surfaces[ph.surf[k]]+(p?' '+p:''),top:+(Math.max(t.a.y,t.b.y,t.c.y)-last).toFixed(2)});
      return false}})
    }
   }
  }
 }
 return {found,steps}
}

// A real vehicle body steered along the road, `off` metres to the right of the middle, at up to `vmax` m/s. Every knock above
// `soft` m/s and every place where it no longer gets on. The crash threshold of the game is HULL.crash[0], 7 m/s.
export function drive({ph,V,Body},road,off,kit,vmax,{start,soft=1.5,ignore=()=>false}={}){
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),raw=[];let c=0;
 for(let i=1;i<road.length;i++){const [x,z]=road[i-1],[a,b]=road[i],l=Math.hypot(a-x,b-z);for(;c<l;c++)raw.push([x+(a-x)*c/l,z+(b-z)*c/l]);c-=l}
 const smooth=(q,k)=>q.map((_,i)=>{let x=0,z=0;for(let j=-k;j<=k;j++){const v=q[Math.max(0,Math.min(q.length-1,i+j))];x+=v[0];z+=v[1]}return [x/(2*k+1),z/(2*k+1)]});
 const mid=smooth(raw,3),path=smooth(mid.map((v,i)=>{const a=mid[Math.max(0,i-1)],b=mid[Math.min(mid.length-1,i+1)],l=dist(a,b)||1;return [v[0]-(b[1]-a[1])/l*off,v[1]+(b[0]-a[0])/l*off]}),2);
 const n=path.length,dir=(i,j)=>Math.atan2(path[j][1]-path[i][1],path[j][0]-path[i][0]),down=new V(0,-1,0),o=new V(),hits=[],b=new Body(ph,kit);
 const speed=path.map((_,i)=>i<3||i>n-4?vmax:Math.max(3,Math.min(vmax,Math.sqrt(6.5/Math.max(Math.abs(wrap(dir(i,i+3)-dir(i-3,i)))/3,.001)))));
 for(let i=n-2;i>=0;i--)speed[i]=Math.min(speed[i],Math.sqrt(speed[i+1]**2+10));
 if(n<12)return {hits,km:0,top:0};
 const put=(i,y)=>{const [x,z]=path[i],[a,c]=path[Math.min(n-1,i+2)],g=ph.raycast(o.set(x,y+1.5,z),down,9);if(!g)return false;b.place(o.set(x,g.point.y+.64,z),Math.atan2(x-a,z-c));for(let k=0;k<20;k++)b.step();return true};
 let i=2,slow=0,km=0,top=0;if(!put(i,start(...path[i])))return {hits:[{x:path[2][0],z:path[2][1],hit:0,stuck:true,what:'no floor'}],km,top};
 for(let t=0;i<n-4&&t<n*60;t++){
  const P=[b.pos.x,b.pos.z];let best=i;for(let j=i+1;j<Math.min(n,i+15);j++)if(dist(path[j],P)<dist(path[best],P))best=j;i=best;
  const aim=path[Math.min(n-1,i+Math.max(4,Math.round(b.speed*.55)))],e=wrap(Math.atan2(P[0]-aim[0],P[1]-aim[1])-b.yaw)-.1*b.w.y,goal=Math.min(speed[i],vmax/(1+2*Math.abs(e)));
  b.in.steer=e>.02?1:e<-.02?-1:0;b.in.throttle=b.fwd<goal?1:b.fwd>goal+.7?-1:0;
  for(let k=0;k<4;k++){const v=b.speed;b.hitV=0;b.step();top=Math.max(top,v);
   if(b.hitV>soft){const N=b.hitN;let what='';ph.bvh.shapecast({intersectsBounds:B=>B.distanceToPoint(b.pos)<2.8,intersectsTriangle:(q,f)=>{const p=ph.partOf.get(f);if(p&&ignore(p)&&q.closestPointToPoint(b.pos,o).distanceTo(b.pos)<2.8)what=p;return false}});
    if(!what)hits.push({x:+P[0].toFixed(1),z:+P[1].toFixed(1),v:+v.toFixed(1),hit:+b.hitV.toFixed(1),n:N.toArray().map(q=>+q.toFixed(2)),off:+dist(path[i],P).toFixed(1)})}}
  slow=b.speed<.7?slow+1:0;
  if(slow>60||dist(path[i],P)>9||b.U.y<.2){hits.push({x:+P[0].toFixed(1),z:+P[1].toFixed(1),hit:0,stuck:true,why:slow>60?'stands':dist(path[i],P)>9?'off the road':'rolled'});i=Math.min(n-3,i+9);if(i>=n-5||!put(i,b.pos.y+1))break;slow=0}
 }
 return {hits,km:n/1000,top}
}

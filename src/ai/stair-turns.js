// Follow the measured landing centres around switchbacks. On a rotated
// metre grid a straight line between legal nodes can graze the spine.
// Leave the approach, final target and all non-stair paths untouched.
export function stairTurns(sites,start,path){
 if(!sites?.length||path.length<2)return path;
 let a=start;
 for(const b of path){
  if(Math.abs(b.y-a.y)>.25){
   for(const s of sites){
    if(Math.abs(s.x-b.x)>11||Math.abs(s.z-b.z)>11||b.y<s.y-.2||b.y>s.roof+.2)continue;
    const [x,z]=s.local(b.x,b.z);
    if(Math.abs(x)<2.45&&z<0&&z> -8.6)return turns(s,start,path)
   }
  }
  a=b
 }
 return path
}
function turns(s,start,path){
 const guide=s.path;
 const inside=p=>{
  if(p.y<s.y-.45||p.y>s.roof+.4)return false;
  const [x,z]=s.local(p.x,p.z);
  return Math.abs(x)<(s.small?1.95:2.45)&&z<0&&z>(s.small?-7.45:-8.55)
 };
 const points=[start,...path],i=points.findIndex(inside);
 if(i<0)return path;
 let j=i;
 while(j+1<points.length&&inside(points[j+1]))j++;
 if(Math.abs(points[i].y-points[j].y)<s.rise*.47)return path;
 const nearest=p=>{
  let d=Infinity,best;
  for(let k=1;k<guide.length-1;k++){
   const cost=guide[k].distanceToSquared(p)+2*(guide[k].y-p.y)**2;
   if(cost<d){d=cost;best=k}
  }
  return best
 };
 const end=guide.length-2;
 const match=(point,outside)=>{
  if(outside&&Math.abs(point.y-s.y)<.65)return 0;
  if(outside&&Math.abs(point.y-s.roof)<.65)return end;
  return nearest(point)
 };
 const a=match(points[i],i>0),b=match(points[j],j+1<points.length);
 const lo=Math.min(a,b),hi=Math.max(a,b);
 if(hi-lo<3||hi>end)return path;
 const via=guide.slice(lo,hi+1).map(p=>p.clone());
 if(a>b)via.reverse();
 return [...points.slice(1,i),...via,...points.slice(Math.min(j+1,points.length-1))]
}

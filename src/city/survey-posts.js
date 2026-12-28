// Use straight sections on both sides of an actual street. The station
// identifiers match their compact counterparts for campaign continuity.
export function surveyPosts(roads){
 const stations=[],approaches=[];
 for(const [name,arc,index=0] of [['square',515],['camera',1508],['parliament',1090],['park',2528],['hill',855,1]]){
  const line=roads[index]||roads[0];
  let travelled=0,score=Infinity,best;
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i],n=Math.hypot(u-x,v-z);
   const d=Math.abs(travelled+n*.5-arc);
   if(n>=42&&d<score){
    score=d;
    best={post:name,x:(x+u)*.5,z:(z+v)*.5,dx:(u-x)/n,dz:(v-z)/n}
   }
   travelled+=n
  }
  if(!best)continue;
  const {x,z,dx,dz}=best;
  approaches.push(best);
  for(const side of [-1,1]){
   const a=x+side*dz*11.5,b=z-side*dx*11.5;
   // Both guards come to rest at the cross-section. The off-watch guard
   // walks a parallel 18 m stretch without stepping into the driving lane.
   stations.push([name+(side>0?'-foot':''),a,b,Math.atan2(side*dz,-side*dx),a+side*18*dx,b+side*18*dz])
  }
 }
 return {stations,approaches}
}

// CPU benchmark and Electron use exactly the same steering and speed policy.
// The line is in metres, x east and z south. Only WASD and the handbrake.
export function roadTest(points,returnTo,{through=false}={}){
 const distance=([x,z],[u,v])=>Math.hypot(u-x,v-z);
 const mix=([x,z],[u,v],a)=>[x+(u-x)*a,z+(v-z)*a];
 function resample(path){
  const out=[path[0]];let d=1;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],l=distance(a,b);
   while(d<=l){out.push(mix(a,b,d/l));d+=1}
   d-=l
  }
  if(distance(out.at(-1),path.at(-1))>.05)out.push(path.at(-1));
  return out
 }
 const road=resample(points);
 // Follow the centre to Vera, then make one left-hand U-turn inside the
 // last 20 m. Fade the lane offset in gradually, to avoid a sharp chicane.
 const final=road.length-1,R=5,mid=road[final-7];
 const angle=Math.atan2(mid[1]-road[final-18][1],mid[0]-road[final-18][0]);
 const local=(x,z)=>[mid[0]+x*Math.cos(angle)-z*Math.sin(angle),mid[1]+x*Math.sin(angle)+z*Math.cos(angle)];
 const lane=sign=>road.slice(0,final-6).map((v,i)=>mix(v,local(i-final+7,sign*R),Math.max(0,Math.min(1,(i-final+30)/19))));
 const arc=Array.from({length:15},(_,i)=>[R*Math.sin((i+1)*Math.PI/16),R*Math.cos((i+1)*Math.PI/16)]);
 const raw=through?road:resample([...lane(1),...arc.map(([x,z])=>local(x,z)),...lane(-1).reverse(),...returnTo]);
 // Round the corners without changing the original level or its collision.
 const route=raw.map((v,i)=>Array.from({length:9},(_,j)=>raw[i+j-4]||v).reduce((a,b,j)=>mix(a,b,1/(j+1)),v));
 route[route.length-1]=raw.at(-1);
 const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
 const end=route.length-1,dir=(i,j)=>Math.atan2(route[j][1]-route[i][1],route[j][0]-route[i][0]);
 // Max lateral acceleration 5 m/s². Reserve braking distance before turns.
 const speed=route.map((v,i)=>{
  const curve=i<3||i>end-3?.01:Math.abs(wrap(dir(i,i+3)-dir(i-3,i)))/3;
  return Math.max(3.3,Math.min(14,Math.sqrt(5/Math.max(curve,.001))))
 });
 speed[end]=0;
 for(let i=end-1;i>=0;i--)speed[i]=Math.min(speed[i],Math.sqrt(speed[i+1]**2+9*distance(route[i],route[i+1])));
 let next=0,still=0,peak=0,worst=0,peakHit=0,air=0,nearest=Infinity,driven=0,last;
 const turnIndex=through?end:Math.round(end/2-returnTo.reduce((d,p,i)=>d+distance(p,i?returnTo[i-1]:road[0]),0)/2);
 function action(body){
  const {x,z}=body.pos,at=[x,z],dist=i=>distance(route[i],at);
  if(last)driven+=distance(last,at);last=at;
  let best=next;
  for(let j=next+1;j<=Math.min(end,next+18);j++)if(dist(j)<dist(best))best=j;
  if(best>next){next=best;still=0}
  peak=Math.max(peak,body.speed);peakHit=Math.max(peakHit,body.hitV);
  nearest=Math.min(nearest,distance(road.at(-1),at));
  if(!body.grounded)air++;
  worst=Math.max(worst,dist(next));
  if(++still>120||dist(next)>9||body.flips)throw Error('Stalled or off course at '+JSON.stringify({at,next,target:route[next],speed:body.speed,flips:body.flips}));
  if(end-next<3&&dist(end)<1.6)return null;
  const aim=route[Math.min(end,next+Math.max(4,Math.round(body.speed*.62)))];
  const error=wrap(Math.atan2(x-aim[0],z-aim[1])-body.yaw);
  const steer=error-.12*body.w.y,goal=Math.min(speed[next],14/(1+2*Math.abs(error)));
  return {left:steer>.021,right:steer<-.021,forward:body.fwd<goal,back:body.fwd>goal+.55}
 }
 return {action,get index(){return next},turnIndex,end,stats:()=>({peak,worst,peakHit,air,nearest,driven,next,end})}
}

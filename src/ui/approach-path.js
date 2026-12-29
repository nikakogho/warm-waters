// A local walking hint for the story lead already shown on the compass.
// No pin, street search, or fallback line through walls. Keep failed searches
// cached too, so an inaccessible doorway costs nothing while standing still.
export function approachPath(g){
 let goalX,goalZ,start,path,tail,first,requested=-Infinity;
 return function approach(target,points){
  const {city,player:p,story,ai,time}=g;
  if(g.state!=='playing'||!target||target.prompt||city.pin||!story.roaming||city.chapters?.running||
     ai?.alert!=='calm'||p.mode!=='walk'||!p.grounded||!p.alive||!g.nav?.path)return;
  const {x,z}=target,pos=p.pos,d=(x-pos.x)**2+(z-pos.z)**2;
  if(d<6**2||d>100**2||!points.some(q=>q.kind==='Story'&&q.x===x&&q.z===z))return;

  const elapsed=time-requested;
  if(x===goalX&&z===goalZ&&elapsed>=0){
   if(path){
    // Nav.smooth keeps a point at least every eight cells. Drop the walked
    // part, only replanning if we stray beyond the marked route.
    let best=7**2,at=-1;
    for(let i=0;i<path.length;i++){
     const gap=path[i].distanceToSquared(pos);
     if(gap<best){best=gap;at=i}
    }
    if(at>=0){
     if(at===path.length-1)return;
     if(at!==first){first=at;tail=path.slice(first)}
     return tail
    }
   }else if(start.distanceToSquared(pos)<12**2)return;
  }
  // A detour or a different lead must never trigger a search every redraw.
  if(elapsed>=0&&elapsed<2)return;
  requested=time;goalX=x;goalZ=z;start=pos.clone();path=tail=null;
  const end=start.clone().set(x,g.world.groundAt(x,z),z);
  const route=g.nav.path(start,end,{weight:1.4,maxNodes:2048});
  if(route?.length>=2&&route[0].distanceToSquared(start)<3**2&&route.at(-1).distanceToSquared(end)<3**2){
   first=0;path=tail=route;return path
  }
 }
}

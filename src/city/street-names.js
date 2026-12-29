// Way IDs on survey steps describe the outgoing edge. Retain only a compact
// list of segments. The HUD queries this at most three times a second.
const short=name=>name?.replace(/ Street$/,' St').replace(/ Avenue$/,' Ave');
export function streetNames(data,lanes){
 const edges=[];
 function add(x,z,a,b,label,reach){
  const dx=a-x,dz=b-z,d=dx*dx+dz*dz;
  if(d&&label)edges.push({x,z,dx,dz,inv:1/d,label,reach})
 }
 for(const r of data.routes){
  if(r.mode!=='survey'&&r.end!=='funicular')continue;
  for(let i=1;i<r.steps.length;i++){
   const [,x,z,,,,way]=r.steps[i-1],[,a,b]=r.steps[i];
   add(x,z,a,b,short(data.ways?.[way]?.['name:en']),17)
  }
 }
 for(const {label,points,names} of lanes)for(let i=1;i<points.length;i++){
  // Some routes take several turns. A stable route ID is not always
  // the street under the player's feet.
  add(...points[i-1],...points[i],short(names?.[i-1])||label+' St',11)
 }
 return (x,z,last)=>{
  let best=Infinity,name='';
  for(const e of edges){
   const u=x-e.x,v=z-e.z,t=Math.max(0,Math.min(1,(u*e.dx+v*e.dz)*e.inv));
   const d2=(u-t*e.dx)**2+(v-t*e.dz)**2;
   if(d2>e.reach**2)continue;
   const cost=Math.sqrt(d2)-(last===e.label?2:0);
   if(cost<best){best=cost;name=e.label}
  }
  return name
 }
}

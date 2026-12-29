// Bake the loss of open sky under street walls into existing ground
// vertices. The lookup is discarded when the pavement has been built.
export function pavementShade(buildings){
 const bins=new Map(),key=(x,z)=>x*65536+z;
 for(const [seed,n,flags,poly] of buildings){
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],dx=u-x,dz=v-z;
   const d=dx*dx+dz*dz;
   if(d<.01)continue;
   const r=Math.min(8,3+n*.85,3+Math.sqrt(d)*.45);
   const e={x,z,dx,dz,inv:1/d,r};
   for(let a=Math.floor((Math.min(x,u)-r)/16);a<=Math.floor((Math.max(x,u)+r)/16);a++)
    for(let b=Math.floor((Math.min(z,v)-r)/16);b<=Math.floor((Math.max(z,v)+r)/16);b++){
     const id=key(a,b);if(!bins.has(id))bins.set(id,[]);
     bins.get(id).push(e)
    }
  }
 }
 return p=>{
  if(p.sky!=null)return p.sky;
  const x=p[0],z=p[2],list=bins.get(key(Math.floor(x/16),Math.floor(z/16)));
  let f=1;
  if(list)for(const e of list){
   const a=x-e.x,b=z-e.z,t=Math.max(0,Math.min(1,(a*e.dx+b*e.dz)*e.inv));
   const d=(a-t*e.dx)**2+(b-t*e.dz)**2;
   f=Math.min(f,d/(e.r*e.r))
  }
  return p.sky=1-.47*(1-Math.sqrt(f))**2
 }
}

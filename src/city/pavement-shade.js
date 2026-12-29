// Bake the loss of open sky under street walls into existing ground
// vertices. The lookup is discarded when the pavement has been built.
export function pavementShade(buildings){
 const bins=new Map(),key=(x,z)=>x*65536+z;
 for(const [seed,n,flags,poly] of buildings){
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],dx=u-x,dz=v-z;
   const d=dx*dx+dz*dz;
   if(d<.01)continue;
   const length=Math.sqrt(d),r=Math.min(8,3+n*.85,3+length*.45);
   const e={x,z,dx,dz,length,inv:1/d,falloff:1/(r*r),ux:dx/length,uz:dz/length};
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
  let block=0,weight=0,sx=0,sz=0;
  if(list)for(const e of list){
   const a=x-e.x,b=z-e.z,t=Math.max(0,Math.min(1,(a*e.dx+b*e.dz)*e.inv));
   const d=(a-t*e.dx)**2+(b-t*e.dz)**2;
   // A six-metre ground grid often lands a metre or two from the
   // foundation. Keep that near band in shadow and ease out at the verge.
   const q=1-d*e.falloff;
   if(q<=0)continue;
   const k=q*q*q;
   block=Math.max(block,k);
   // Facing walls and inside corners take away more sky. Only count
   // projections onto the exposed wall, never both ends of a convex corner.
   if(t>0&&t<1&&e.dx*b-e.dz*a>0){
    // Fade the extra corner term across the last metre of either wall.
    const w=k*Math.min(1,t*e.length,(1-t)*e.length,e.ux*b-e.uz*a);
    weight+=w;sx+=w*e.ux;sz+=w*e.uz
   }
  }
  // The length lost by summing wall directions measures enclosure.
  // Parallel, same-facing shop fronts therefore cast a single shadow.
  const enclosure=Math.min(1,Math.max(0,weight-Math.sqrt(sx*sx+sz*sz)));
  return p.sky=1-.47*block-.14*enclosure
 }
}

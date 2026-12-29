import {Vector3} from 'three';

// A kinematic obstacle. Never bake it into the street mesh or push a car with
// the moving hull. The lane controller yields *before* committing each step.
const width=1.8,half=3.5,turret=1.35;
const empty=[],carSize=[1,2.2];
const clamp=(x,r)=>Math.max(-r,Math.min(r,x));
export function tankSolid(g,root,kit){
 const deck=kit?.deck??1.5,roof=kit?kit.top-.30:2.35;
 const pos=root.position,dir=new Vector3(),normal=new Vector3();
 function update(){dir.set(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y))}
 update();
 function top(p){
  const dx=p.x-pos.x,dz=p.z-pos.z;
  if(!root.visible||Math.abs(dx)>4||Math.abs(dz)>4)return -Infinity;
  if(dx*dx+dz*dz<=turret*turret)return pos.y+roof;
  if(Math.abs(dx*dir.z-dz*dir.x)<=width&&Math.abs(dx*dir.x+dz*dir.z)<=half)return pos.y+deck;
  return -Infinity
 }
 // Circle vs oriented rectangle. Use the nearest face for a spawn already
 // inside the hull, and radial normals at the four corners.
 function depth(p,low,high,r){
  const dx=p.x-pos.x,dz=p.z-pos.z;
  if(!root.visible||high<=pos.y||low>=pos.y+roof||Math.abs(dx)>4+r||Math.abs(dz)>4+r)return 0;
  if(low>=pos.y+deck){
   const l=Math.hypot(dx,dz);
   if(l>=turret+r)return 0;
   normal.set(l?dx/l:1,0,l?dz/l:0);return turret+r-l
  }
  const x=dx*dir.z-dz*dir.x,z=dx*dir.x+dz*dir.z;
  let nx=x-clamp(x,width),nz=z-clamp(z,half),l=nx*nx+nz*nz;
  if(l>=r*r)return 0;
  if(l>0){l=Math.sqrt(l);nx/=l;nz/=l}
  else if(width-Math.abs(x)<half-Math.abs(z)){nx=Math.sign(x)||1;l=Math.abs(x)-width}
  else{nz=Math.sign(z)||1;l=Math.abs(z)-half}
  normal.set(nx*dir.z+nz*dir.x,0,nz*dir.z-nx*dir.x);return r-l
 }
 // Reuse the suspension body's ordinary wall impulses, including crash noise,
 // loss of speed, steering torque and the hard-impact damage threshold.
 function walls(p,spheres){
  if(!root.visible||Math.abs(p.x-pos.x)>12||Math.abs(p.z-pos.z)>12)return false;
  let hit=false;
  for(const s of spheres){
   const d=depth(s.c,s.c.y-s.r,s.c.y+s.r,s.r);
   if(d>s.d){hit=true;s.d=d;s.n.copy(normal)}
  }
  return hit
 }
 function overlaps(next,p,axis,w,h){
  const dx=p.x-next.x,dz=p.z-next.z;
  if(Math.abs(dx)>12||Math.abs(dz)>12||Math.abs(p.y-next.y)>2.8)return false;
  const len=Math.hypot(axis.x,axis.z)||1;
  const x=axis.x/len,z=axis.z/len,c=Math.abs(x*dir.x+z*dir.z),s=Math.abs(x*dir.z-z*dir.x);
  return Math.abs(dx*dir.z-dz*dir.x)<width+c*w+s*h+.05&&Math.abs(dx*dir.x+dz*dir.z)<half+c*h+s*w+.05&&
   Math.abs(dx*z-dz*x)<w+c*width+s*half+.05&&Math.abs(dx*x+dz*z)<h+c*half+s*width+.05
 }
 function blocked(next){
  if(!root.visible)return false;
  update();
  const p=g.player.pos,dx=p.x-next.x,dz=p.z-next.z;
  if(p.y>next.y-2&&p.y<next.y+roof+.1&&Math.abs(dx*dir.z-dz*dir.x)<width+.4&&Math.abs(dx*dir.x+dz*dir.z)<half+.4)return true;
  for(const car of g.vehicles?.cars??empty){
   const b=car.body,[w,h]=b.kit?.extents??carSize;
   if(overlaps(next,b.pos,b.B,w,h))return true
  }
  for(const a of g.city?.life?.traffic??empty)if(!a.captured&&overlaps(next,a.mesh.position,a.dir,a.width,a.half))return true;
  return false
 }
 g.physics.tankHull={root,dir,width,half,top,depth,normal,walls};
 return {blocked,update}
}

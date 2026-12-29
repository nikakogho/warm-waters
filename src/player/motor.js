// Character collision. A "floating capsule": the body starts STEP above the feet, so kerbs, stairs and
// slopes never touch it; feet follow rays cast straight down. No step-up special cases, no stair jitter.
import * as THREE from 'three';
export const R=.32,STEP=.46,WALKABLE=.62;
const EMPTY=[];
const RING=.2,RING_DROP=R-Math.sqrt(R*R-RING*RING),N=6;
const ray=new THREE.Ray(),seg=new THREE.Line3(),box=new THREE.Box3(),tp=new THREE.Vector3(),sp=new THREE.Vector3();
const DOWN=new THREE.Vector3(0,-1,0),tmp=new THREE.Vector3(),wn=new THREE.Vector3(),fit=new THREE.Vector3();
const off=[];for(let i=0;i<N;i++)off.push([Math.cos(i/N*6.2832)*RING,Math.sin(i/N*6.2832)*RING]);
export class Motor{
 constructor(ph){this.ph=ph;this.s={hit:false,y:0,normal:new THREE.Vector3(0,1,0),surface:'stone',steep:false};
  this.contact={wall:false,ceil:false,deep:0,normal:new THREE.Vector3()};this.vel=null;this.grounded=false;this.over=false;this.skip=-1} // skip: a surface that is never a wall (skis: the snow itself)
 down(x,y,z,max){ray.origin.set(x,y,z);ray.direction.copy(DOWN);return this.ph.bvh.raycastFirst(ray,THREE.DoubleSide,0,max)}
 // Resting height of the feet at pos, looking from pos.y+up to pos.y-dn.
 support(pos,up,dn){const s=this.s,oy=pos.y+up,max=up+dn;s.hit=false;s.steep=false;let best=-1e9,h=this.down(pos.x,oy,pos.z,max),cy=-1e9,flat=false;
  if(h){cy=h.point.y;s.hit=true;s.normal.copy(h.face.normal);if(s.normal.y<0)s.normal.negate();s.surface=this.ph.surfaces[this.ph.surf[h.faceIndex]];best=cy;s.steep=s.normal.y<WALKABLE}
  for(let i=0;i<N;i++){h=this.down(pos.x+off[i][0],oy,pos.z+off[i][1],max+RING_DROP);if(!h||Math.abs(h.face.normal.y)<WALKABLE)continue;const y=h.point.y-RING_DROP;if(y<pos.y-dn)continue;
   if(!s.hit||Math.abs(y-cy)<.3)flat=true;
   if(y>best){best=y;if(!s.hit){s.normal.copy(h.face.normal);if(s.normal.y<0)s.normal.negate();s.surface=this.ph.surfaces[this.ph.surf[h.faceIndex]]}s.hit=true}}
  // Short-lived cylinders share the movement substeps but never enter the terrain bake.
  for(const o of this.ph.walkCylinders?.()??EMPTY){
   const top=o.pos.y+o.height;
   if(top>best&&top<=oy&&top>=pos.y-dn&&(pos.x-o.pos.x)**2+(pos.z-o.pos.z)**2<=o.radius**2){
    best=top;s.hit=true;s.steep=false;s.normal.set(0,1,0);s.surface='metal'
   }
  }
  const top=this.ph.tankHull?.top(pos);
  if(top>best&&top<=oy&&top>=pos.y-dn){best=top;s.hit=true;s.steep=false;s.normal.set(0,1,0);s.surface='metal'}
  if(s.steep&&flat)s.steep=false;s.y=best;return s}
 // Push the body out of walls horizontally (exact distance), report ceilings.
 resolve(pos,h,air){const c=this.contact,bottom=air?.26:STEP;c.wall=c.ceil=false;c.normal.set(0,0,0);c.deep=0;
  for(let it=0;it<5;it++){let any=false;const lo=pos.y+bottom+R,hi=Math.max(lo+.01,pos.y+h-R);seg.start.set(pos.x,lo,pos.z);seg.end.set(pos.x,hi,pos.z);
   box.min.set(pos.x-R,lo-R,pos.z-R);box.max.set(pos.x+R,hi+R,pos.z+R);
   this.ph.bvh.shapecast({intersectsBounds:b=>b.intersectsBox(box),intersectsTriangle:(t,i)=>{if(this.skip>=0&&this.ph.surf[i]===this.skip)return false;const d=t.closestPointToSegment(seg,tp,sp);if(d>=R-1e-4)return false;
    let nx=sp.x-tp.x,nz=sp.z-tp.z;const dy=sp.y-tp.y;let l=Math.hypot(nx,nz);
    if(dy<-.75*R&&l<.75*R){c.ceil=true;if(air){const k=Math.sqrt(R*R-l*l)+dy;if(k>0){pos.y-=k;seg.start.y-=k;seg.end.y-=k}return false}}
    if(l<1e-4){t.getNormal(tmp);nx=tmp.x;nz=tmp.z;l=Math.hypot(nx,nz);if(l<.05)return false;if(this.vel&&nx*this.vel.x+nz*this.vel.z>0){nx=-nx;nz=-nz}nx/=l;nz/=l;l=0}else{nx/=l;nz/=l}
    const need=Math.sqrt(Math.max(0,R*R-dy*dy))-l+1e-4;if(need<=1e-4)return false;const k=Math.min(need,R);any=true;c.wall=true;c.deep=Math.max(c.deep,k);c.normal.x+=nx*k;c.normal.z+=nz*k;
    pos.x+=nx*k;pos.z+=nz*k;seg.start.x=seg.end.x=pos.x;seg.start.z=seg.end.z=pos.z;return false}});
   for(const o of this.ph.walkCylinders?.()??EMPTY){
    if(pos.y+bottom>=o.pos.y+o.height||pos.y+h<=o.pos.y)continue;
    const x=pos.x-o.pos.x,z=pos.z-o.pos.z,rr=R+o.radius;
    if(x*x+z*z>=rr*rr)continue;
    const l=Math.hypot(x,z),k=rr-l+.0001,nx=l?x/l:1,nz=l?z/l:0;
    any=c.wall=true;c.deep=Math.max(c.deep,k);c.normal.x+=nx*k;c.normal.z+=nz*k;
    pos.x+=nx*k;pos.z+=nz*k
   }
   const hull=this.ph.tankHull,push=hull?.depth(pos,pos.y+bottom,pos.y+h,R);
   if(push>0){
    const k=push+.0001;
    any=c.wall=true;c.deep=Math.max(c.deep,k);c.normal.addScaledVector(hull.normal,k);
    pos.addScaledVector(hull.normal,k)
   }
   if(!any)break;if(it===4)c.deep=Math.max(c.deep,.02);}
  if(c.wall){const l=c.normal.length();if(l>1e-5)c.normal.divideScalar(l);else c.wall=false}return c}
 // Would a body of height h stand here without touching anything?
 fits(pos,h,margin=.03){const lo=pos.y+STEP+R,hi=Math.max(lo+.01,pos.y+h-R);seg.start.set(pos.x,lo,pos.z);seg.end.set(pos.x,hi,pos.z);box.min.set(pos.x-R,lo-R,pos.z-R);box.max.set(pos.x+R,hi+R,pos.z+R);
  for(const o of this.ph.walkCylinders?.()??EMPTY){
   if(pos.y+STEP<o.pos.y+o.height&&pos.y+h>o.pos.y&&(pos.x-o.pos.x)**2+(pos.z-o.pos.z)**2<(R+o.radius-margin)**2)return false
  }
  if(this.ph.tankHull?.depth(pos,pos.y+STEP,pos.y+h,R-margin)>0)return false;
  return !this.ph.bvh.shapecast({intersectsBounds:b=>b.intersectsBox(box),intersectsTriangle:t=>t.closestPointToSegment(seg,tp,sp)<R-margin})}
 // Integrate one frame. Returns landing speed (>0) on the frame we touch down.
 move(pos,vel,h,dt,flying=false){let landed=0;this.vel=vel;this.hitWall=false;this.stairDy=0;const n=Math.min(24,Math.max(1,Math.ceil(vel.length()*dt/.14))),k=dt/n;
  for(let i=0;i<n;i++){const px=pos.x,pz=pos.z,py=pos.y;pos.x+=vel.x*k;pos.z+=vel.z*k;if(!this.grounded)pos.y+=vel.y*k;
   const c=this.resolve(pos,h,!this.grounded);
   // columns with nothing underneath (map edge, hollow footprints) act as walls
   if(!flying){if(this.down(pos.x,pos.y+STEP,pos.z,90))this.over=true;else if(this.over){pos.x=px;pos.z=pz;vel.x=vel.z=0;this.hitWall=true}}
   if(c.ceil&&vel.y>0)vel.y=0;
   if(c.wall){this.hitWall=true;const d=vel.x*c.normal.x+vel.z*c.normal.z;if(d<0){vel.x-=c.normal.x*d;vel.z-=c.normal.z*d}}
   if(this.grounded){const s=this.support(pos,STEP,STEP+.04);
    if(!s.hit){this.grounded=false;vel.y=0;continue}
    if(s.steep){wn.set(s.normal.x,0,s.normal.z).normalize();if(s.y>py+.004){pos.set(px,py,pz);const d=vel.x*wn.x+vel.z*wn.z;if(d<0){vel.x-=wn.x*d;vel.z-=wn.z*d}pos.x+=vel.x*k;pos.z+=vel.z*k;this.resolve(pos,h,false);const q=this.support(pos,STEP,STEP);if(q.hit&&q.y<=py+.03)pos.y=q.y;else pos.set(px,py,pz);
      if(q.hit&&q.steep){this.grounded=false;vel.y=-1}continue}
     pos.y=s.y;this.grounded=false;vel.y=-2;continue}
    if(h>1.3&&s.y>py+.05){fit.set(pos.x,s.y,pos.z);if(!this.headroom(fit,h)){pos.set(px,py,pz);vel.x=vel.z=0;continue}}
    pos.y=s.y;vel.y=0;
   }else{const s=this.support(pos,.28,.02);if(!s.hit||s.y<pos.y)continue;
    if(s.steep){pos.y=s.y;const d=vel.dot(s.normal);if(d<0)vel.addScaledVector(s.normal,-d);vel.multiplyScalar(1-.4*k);continue}
    if(vel.dot(s.normal)<=.01){landed=Math.max(landed,-vel.y);pos.y=s.y;vel.y=0;this.grounded=true}}}
  return landed}
 headroom(pos,h){ray.origin.set(pos.x,pos.y+STEP,pos.z);ray.direction.set(0,1,0);return !this.ph.bvh.raycastFirst(ray,THREE.DoubleSide,0,h-STEP)}
}

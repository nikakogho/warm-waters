// Doorstep coordinates stay on the public pavement. Local -Z points into
// a covered entry, +Z toward the kerb. Used by both nav bake and runtime.
export const covered=['cups','vera','rustaveli'];
export function streetYaw(t,roads){
 if(!roads)return ['rustaveli','mast'].includes(t.id)?Math.PI/2:0;
 const road=roads[t.id==='mast'?1:0];
 let yaw=0,best=Infinity;
 for(let i=1;i<road.length;i++){
  const [x,z]=road[i-1],dx=road[i][0]-x,dz=road[i][1]-z;
  const k=Math.max(0,Math.min(1,((t.x-x)*dx+(t.z-z)*dz)/(dx*dx+dz*dz||1)));
  const a=x+dx*k-t.x,b=z+dz*k-t.z,d=a*a+b*b;
  if(d<best){best=d;yaw=Math.atan2(a,b)}
 }
 return yaw
}
export function landing(u,id){
 const [x,z]=u.chapters[id];
 const yaw=streetYaw({id,x,z},u.roads),sn=Math.sin(yaw),cs=Math.cos(yaw);
 const at=(a,b)=>[x+a*cs+b*sn,z-a*sn+b*cs];
 const y=u.ground(...at(0,-2.1));
 const local=p=>[(p.x-x)*cs-(p.z-z)*sn,(p.x-x)*sn+(p.z-z)*cs];
 return {x,z,y,yaw,at,local}
}
export function shell(put,open=false){
 if(open){
  put(0,2.55,-3.43,4.84,.75,.2);
  for(const sign of [-1,1])put(sign*1.76,-.55,-3.43,1.32,3.1,.2)
 }else put(0,-.55,-3.43,4.84,3.85,.2);
 put(0,3.28,-2.14,5,.23,2.94);
 put(0,2.47,-.97,4.84,.84,.24);
 for(const s of [-1,1]){
  put(s*2.29,-.55,-2.13,.26,3.85,2.56);
  put(s*1.66,-.55,-.97,1.52,3.05,.24)
 }
}
export function chapterEntries(C,u){
 for(const id of covered){
  const {at,y,yaw}=landing(u,id);
  shell((a,b,c,w,h,d)=>{
   const [x,z]=at(a,c);
   C.box('plaster',x,y+b,z,w,h,d,yaw)
  },id==='cups')
 }
}

// Require crossing inwards from the pavement. A restored player may already
// stand inside a gate after abandoning a mission, so distance alone is unsafe.
export function crossed(before,now){
 return !!before&&before[1]>-2.16&&before[1]<=-.75&&now[1]<=-2.16&&
  now[1]>-3.3&&Math.abs(now[0])<1.89&&Math.abs(before[0])<1.89
}

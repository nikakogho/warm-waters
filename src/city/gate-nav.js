// Navigation is baked once, with the shutters open. Restrict the few
// crossing links while a real door is shut. A grid lookup also catches a
// direct combat step or stale path issued just before a save was restored.
const bucket=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);
function index(nav){
 const bins=new Map(),known=new Map();
 nav.gateStop=(p,x,z)=>{
  const near=bins.get(bucket(p.x,p.z));
  if(near)for(const door of near)if(door.closed&&door.stops(p,x,z))return true;
  return false
 };
 return {bins,known}
}
const indices=new WeakMap();

function linkSwitch(nav,p,r,stops){
 const c=nav.cell,i=Math.floor((p.x-nav.b.min.x)/c),j=Math.floor((p.z-nav.b.min.z)/c);
 const links=[],span=Math.ceil(r/c)+1;
 for(let a=i-span;a<=i+span;a++)for(let b=j-span;b<=j+span;b++){
  if(a<0||b<0||a>=nav.nx||b>=nav.nz)continue;
  for(const n of nav.cols[b*nav.nx+a]){
   if(n.blocked||Math.abs(n.y-p.y)>.6)continue;
   // Don't materialise every grid node's editable pairs. Cells away
   // from the leaf can't cross it, even on a diagonal.
   if(!stops(n,n.x,n.z,1.5*c))continue;
   const free=n.nb;
   const shut=free.filter(([m])=>!stops(n,m.x,m.z,.11)&&!stops(m,n.x,n.z,.11));
   if(free.length!==shut.length)links.push({n,free,shut})
  }
 }
 return closed=>{for(const link of links)link.n.nb=closed?link.shut:link.free}
}

export function gateBarrier(g,id,p,yaw,width){
 const s=Math.sin(yaw),c=Math.cos(yaw),r=width/2;
 function near(q,pad){
  const x=q.x-p.x,z=q.z-p.z;
  return Math.abs(q.y-p.y)<1.5&&Math.abs(s*x+c*z)<pad&&Math.abs(c*x-s*z)<r+pad
 }
 function stops(q,x,z,pad=.4){
  if(q.x===x&&q.z===z)return near(q,pad);
  if(Math.abs(q.y-p.y)>1.5)return false;
  const from=(q.x-p.x)*s+(q.z-p.z)*c,to=(x-p.x)*s+(z-p.z)*c;
  const sign=from<0?-1:1;
  if(to*sign>=pad||(to-from)*sign>=0)return false;
  const t=Math.max(0,(pad*sign-from)/(to-from));
  return Math.abs((q.x-p.x+t*(x-q.x))*c-(q.z-p.z+t*(z-q.z))*s)<r+.27
 }
 const nav=g.nav;
 let state;
 if(nav?.cols&&nav.b){
  if(!indices.has(nav))indices.set(nav,index(nav));
  const {bins,known}=indices.get(nav);
  state=known.get(id);
  if(!state){
   state={stops,closed:false,restrict:linkSwitch(nav,p,r,stops)};
   known.set(id,state);
   const dx=r*Math.abs(c)+2,dz=r*Math.abs(s)+2;
   for(let i=Math.floor((p.x-dx)/8);i<=Math.floor((p.x+dx)/8);i++)
    for(let j=Math.floor((p.z-dz)/8);j<=Math.floor((p.z+dz)/8);j++){
     const key=i*4096+j;
     if(!bins.has(key))bins.set(key,[]);
     bins.get(key).push(state)
    }
  }
 }
 return {
  occupied:()=>g.ai?.enemies?.some?.(e=>e.alive&&e.pos&&near(e.pos,.42))??false,
  set(closed){
   g.physics.setPart(id,closed);
   if(state&&state.closed!==closed){state.closed=closed;state.restrict(closed)}
  }
 }
}

import {degree,neighbour,edgeCost} from '../core/nav-edges.js';
import {Vector3} from 'three';
const A1=new Vector3(),B1=new Vector3();
// How many squares one request may look at. A goal behind a wall can be joined only round half the city: that search took half a minute, and
// everybody else stood waiting for it. Ordinary ways need a small part of this.
export const reach=d=>4000+350*d;
// Time-sliced A* over the shared nav grid: requests queue up and never cost more than the per-frame budget.
export class Paths{
 // areas: places that are not joined to each other but all in use (world.navAreas); by default only the biggest connected piece counts
 constructor(nav,areas){this.nav=nav;this.q=[];this.job=null;this.stamp=0;const N=nav.nodes,n=N.length;this.g=new Float32Array(n);this.seen=new Uint32Array(n);this.done=new Uint32Array(n);this.from=new Int32Array(n);this.hf=[];this.hi=[];this.tight=new Uint8Array(n);
  // connected components: impossible goals are refused at once instead of flooding the map
  this.comp=new Int32Array(n).fill(-1);const size=[];const st=[];
  for(const s of N){if(this.comp[s.id]>=0||s.blocked)continue;const c=size.length;let k=0;st.push(s);this.comp[s.id]=c;while(st.length){const a=st.pop();k++;for(let i=0,len=degree(a);i<len;i++){const m=neighbour(a,i);if(this.comp[m.id]<0){this.comp[m.id]=c;st.push(m)}}}size.push(k)}
  this.main=size.indexOf(Math.max(...size.slice(0,50000)));this.use=new Set([this.main]);for(const p of areas||[]){const n=nav.nearest(p,6);if(n)this.use.add(this.comp[n.id])}}
 // closest node in the wanted component (default: the big one)
 node(p,comp,rad=6){const nv=this.nav,n0=nv.nearest(p,rad),fits=c=>comp===undefined?this.use.has(c):c===comp;if(n0&&fits(this.comp[n0.id]))return n0;
  const ci=Math.floor((p.x-nv.b.min.x)/nv.cell),cj=Math.floor((p.z-nv.b.min.z)/nv.cell);let best=null,bd=1e9;
  for(let j=cj-rad;j<=cj+rad;j++)for(let i=ci-rad;i<=ci+rad;i++){if(i<0||j<0||i>=nv.nx||j>=nv.nz)continue;for(const n of nv.cols[j*nv.nx+i]){if(!fits(this.comp[n.id]))continue;const d=(n.x-p.x)**2+(n.z-p.z)**2+3*(n.y-p.y)**2;if(d<bd){bd=d;best=n}}}
  return best}
 snap(p,out=new Vector3(),rad){const n=this.node(p,undefined,rad);return n?out.set(n.x,n.y,n.z):null}
 // is this exact spot standable (used to validate pushes and side-steps)
 ok(x,y,z,tol=.9){const nv=this.nav,i=Math.floor((x-nv.b.min.x)/nv.cell),j=Math.floor((z-nv.b.min.z)/nv.cell);if(i<0||j<0||i>=nv.nx||j>=nv.nz)return false;const c=nv.cols[j*nv.nx+i];for(let k=0;k<c.length;k++)if(!c[k].blocked&&Math.abs(c[k].y-y)<tol)return true;return false}
 near(p,r,out=new Vector3()){for(let t=0;t<8;t++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*r;out.set(p.x+Math.cos(a)*d,p.y,p.z+Math.sin(a)*d);const n=this.nav.nearest(out,2);if(n&&this.use.has(this.comp[n.id])&&Math.abs(n.y-p.y)<8)return out.set(n.x,n.y,n.z)}return this.snap(p,out)||out.copy(p)}
 // cb(path|null). avoid {pos,r}: nodes within r cost more, so flankers go round. One live request per owner.
 request(owner,from,to,cb,avoid=null){this.cancel(owner);const a=this.node(from),b=a&&this.node(to,this.comp[a.id]);if(!a||!b){cb(null);return}
  if(a===b){cb([new Vector3(b.x,b.y,b.z)]);return}this.q.push({owner,a,b,cb,avoid})}
 cancel(owner){if(this.job?.owner===owner)this.job=null;const i=this.q.findIndex(j=>j.owner===owner);if(i>=0)this.q.splice(i,1)}
 clear(){this.q.length=0;this.job=null}
 // lazily: does a body actually fit at this cell centre, or does a low prop poke into it? 1 = fine, 2 = squeezed
 fit(n){let k=this.tight[n.id];if(!k){A1.set(n.x,n.y+.42,n.z);this.nav.ph.depenetrate(A1,.27,1.25);k=this.tight[n.id]=Math.hypot(A1.x-n.x,A1.z-n.z)>.1?2:1}return k}
 push(f,id){const F=this.hf,I=this.hi;let i=F.length;F.push(f);I.push(id);while(i){const p=(i-1)>>1;if(F[p]<=f)break;F[i]=F[p];I[i]=I[p];i=p}F[i]=f;I[i]=id}
 pop(){const F=this.hf,I=this.hi,r=I[0],f=F.pop(),id=I.pop(),n=F.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&F[c+1]<F[c])c++;if(f<=F[c])break;F[i]=F[c];I[i]=I[c];i=c}F[i]=f;I[i]=id}return r}
 // string-pulling that also refuses to cut across low props (the grid only knows cell centres)
 clear2(p,q){const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,ox=-dz/l*.26,oz=dx/l*.26;for(const s of[1,-1]){A1.set(p.x+ox*s,p.y+.55,p.z+oz*s);B1.set(q.x+ox*s,q.y+.55,q.z+oz*s);if(!this.nav.ph.lineOfSight(A1,B1))return false}return true}
 smooth(L){const out=[];let i=0;while(i<L.length-1){let j=i+1;for(const k of[8,5,3,2])if(i+k<L.length&&!L.slice(i+1,i+k).some(p=>p.link)&&this.nav.walkable(L[i],L[i+k])&&this.clear2(L[i],L[i+k])){j=i+k;break}out.push(L[j]);i=j}return out}
 update(ms=.7){if(!this.job&&!this.q.length)return;const t0=performance.now(),N=this.nav.nodes;
  for(;;){if(!this.job){if(!this.q.length)return;const j=this.job=this.q.shift();this.stamp++;this.hf.length=this.hi.length=0;this.g[j.a.id]=0;this.seen[j.a.id]=this.stamp;this.from[j.a.id]=-1;this.push(0,j.a.id);j.n=0;j.max=reach(Math.hypot(j.a.x-j.b.x,j.a.z-j.b.z))}
   const j=this.job,S=this.stamp,b=j.b,av=j.avoid;
   for(let k=0;k<40;k++){if(!this.hf.length||j.n>j.max){if(j.n>j.max){this.given=(this.given||0)+1;this.onGiveUp?.(j)}this.job=null;j.cb(null);break}
    const id=this.pop();if(this.done[id]===S)continue;this.done[id]=S;j.n++;const n=N[id];
    if(n===b){const L=[];for(let q=id;q>=0;q=this.from[q]){const m=N[q];const p=new Vector3(m.x,m.y,m.z);p.link=m.link;L.push(p)}L.reverse();this.job=null;this.onFound?.(j);j.cb(this.smooth(L));break}
    const gn=this.g[id];for(let e=0,len=degree(n);e<len;e++){const m=neighbour(n,e);let t=gn+edgeCost(n,e,m,this.nav.cell);if(this.fit(m)===2)t+=9;if(av){const d=Math.hypot(m.x-av.pos.x,m.z-av.pos.z);if(d<av.r)t+=4*(1-d/av.r)+1}
     if(this.seen[m.id]!==S||t<this.g[m.id]){this.seen[m.id]=S;this.g[m.id]=t;this.from[m.id]=id;this.push(t+1.15*Math.hypot(m.x-b.x,m.y-b.y,m.z-b.z),m.id)}}}
   if(performance.now()-t0>ms)return}}}

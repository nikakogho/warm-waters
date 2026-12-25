import * as THREE from 'three';
// Layered walkable grid + A*. Multi-level (bridges, roofs, stairs). Built from physics after world.
const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
export class Nav{
 constructor(ph){this.ph=ph;this.cell=1}
 async build(b,{cell=1,maxStep=.75,headroom=1.8,onProgress}={}){this.b=b;this.cell=cell;this.nx=Math.floor((b.max.x-b.min.x)/cell);this.nz=Math.floor((b.max.z-b.min.z)/cell);this.cols=new Array(this.nx*this.nz);this.nodes=[];
  const o=new THREE.Vector3(),d=new THREE.Vector3(0,-1,0);let t=performance.now();
  for(let j=0;j<this.nz;j++){for(let i=0;i<this.nx;i++){o.set(b.min.x+(i+.5)*cell,b.max.y+50,b.min.z+(j+.5)*cell);const hs=this.ph.raycastAll(o,d,b.max.y-b.min.y+100),L=[];let above=1e9;
    for(const h of hs){const y=h.point.y;if(Math.abs(h.face.normal.y)>.62&&above-y>headroom&&this.ph.surfaces[this.ph.surf[h.faceIndex]]!=='water'){const n={id:this.nodes.length,i,j,x:o.x,y,z:o.z,nb:null};this.nodes.push(n);L.push(n)}above=y}
    this.cols[j*this.nx+i]=L}
   if(performance.now()-t>30){onProgress?.(j/this.nz);await new Promise(r=>setTimeout(r));t=performance.now()}}
  // clearance: node blocked if a wall is within .35m at knee/chest height
  const dir=new THREE.Vector3();
  for(const n of this.nodes){n.blocked=false;for(let k=0;k<4;k++){dir.set(D[k][0],0,D[k][1]);if(this.ph.raycast(o.set(n.x,n.y+.9,n.z),dir,.35)){n.blocked=true;break}}
   if(n.id%4000===0)await new Promise(r=>setTimeout(r))}
  for(const n of this.nodes){n.nb=[];if(n.blocked)continue;for(const[dx,dz,c]of D){const i=n.i+dx,j=n.j+dz;if(i<0||j<0||i>=this.nx||j>=this.nz)continue;
    for(const m of this.cols[j*this.nx+i])if(!m.blocked&&Math.abs(m.y-n.y)<maxStep*c){const dy=Math.abs(m.y-n.y);if(dy>.46){const g=this.ph.raycast(o.set((n.x+m.x)/2,Math.max(n.y,m.y)+.5,(n.z+m.z)/2),dir.set(0,-1,0),2);if(!g||Math.abs(g.point.y-(n.y+m.y)/2)>dy*.5-.04)continue}
     o.set(n.x,Math.max(n.y,m.y)+.6,n.z);dir.set(m.x-n.x,0,m.z-n.z);if(!this.ph.raycast(o,dir,cell*c))n.nb.push([m,c*cell+Math.abs(m.y-n.y)])}}}}
 nearest(p,rad=4){const ci=Math.floor((p.x-this.b.min.x)/this.cell),cj=Math.floor((p.z-this.b.min.z)/this.cell);let best=null,bd=1e9;
  for(let r=0;r<=rad&&(!best||r<2);r++)for(let j=cj-r;j<=cj+r;j++)for(let i=ci-r;i<=ci+r;i++){if(i<0||j<0||i>=this.nx||j>=this.nz||Math.max(Math.abs(i-ci),Math.abs(j-cj))!==r)continue;for(const n of this.cols[j*this.nx+i]){if(n.blocked||!n.nb.length)continue;const d=(n.x-p.x)**2+(n.z-p.z)**2+3*(n.y-p.y)**2;if(d<bd){bd=d;best=n}}}
  return best}
 // -> array of Vector3 (smoothed) or null
 path(a,b,{maxNodes=60000}={}){const s=this.nearest(a),g=this.nearest(b);if(!s||!g)return null;const G=new Map([[s.id,0]]),from=new Map(),done=new Set(),H=[],h=n=>Math.hypot(n.x-g.x,n.y-g.y,n.z-g.z);
  const push=(n,f)=>{let i=H.push([f,n])-1;while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[c],H[i]]=[H[i],H[c]];i=c}}return r[1]};
  push(s,h(s));let k=0;while(H.length&&k++<maxNodes){const n=pop();if(n===g){const L=[];for(let q=g;q;q=from.get(q.id))L.push(new THREE.Vector3(q.x,q.y,q.z));L.reverse();return this.smooth(L)}if(done.has(n.id))continue;done.add(n.id);const gn=G.get(n.id);
   for(const[m,c]of n.nb){const t=gn+c;if(t<(G.get(m.id)??1e9)){G.set(m.id,t);from.set(m.id,n);push(m,t+h(m))}}}return null}
 smooth(L){if(L.length<3)return L;const out=[L[0]];let i=0;while(i<L.length-1){let j=Math.min(L.length-1,i+8);while(j>i+1&&!this.walkable(L[i],L[j]))j--;out.push(L[j]);i=j}return out}
 walkable(a,b){const C=this.cell,at=(x,z)=>[Math.floor((x-this.b.min.x)/C),Math.floor((z-this.b.min.z)/C)],[si,sj]=at(a.x,a.z);let c=this.cols[sj*this.nx+si]?.find(q=>Math.abs(q.y-a.y)<.01);if(!c)return false;const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(C*.25));for(let k=1;k<=n;k++){const t=k/n,[i,j]=at(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);if(i===c.i&&j===c.j)continue;const e=c.nb.find(e=>e[0].i===i&&e[0].j===j);if(!e)return false;c=e[0]}return Math.abs(c.y-b.y)<.01}
 randomNear(p,r,tries=12){for(let i=0;i<tries;i++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*r,n=this.nearest(new THREE.Vector3(p.x+Math.cos(a)*d,p.y,p.z+Math.sin(a)*d),2);if(n)return new THREE.Vector3(n.x,n.y,n.z)}return p.clone()}}

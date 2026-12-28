import {EMPTY_COLUMN,GridNode,degree,neighbour,edgeCost} from './nav-edges.js';
import {bake,hashParts,readBake,output,measure} from './baked.js';
import {packNav,restoreNav} from './nav-bake.js';
import * as THREE from 'three';
// Layered walkable grid + A*. Multi-level (bridges, roofs, stairs). Built from physics after world.
const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
export class Nav{
 constructor(ph){this.ph=ph;this.cell=1}
 async build(b,{cell=1,maxStep=.75,headroom=1.8,onProgress,links=[],skip=['water'],where}={}){this.b=b;this.cell=cell;this.nx=Math.floor((b.max.x-b.min.x)/cell);this.nz=Math.floor((b.max.z-b.min.z)/cell);this.cols=new Array(this.nx*this.nz);this.nodes=[];
  const start=performance.now();
  let key,mask;
  if(globalThis.location?.protocol==='app:'&&this.ph.geometry){
   try{
    mask=where?new Uint8Array(this.cols.length):null;
    if(mask)for(let k=0;k<mask.length;k++)mask[k]=!!where(b.min.x+(k%this.nx+.5)*cell,b.min.z+(Math.floor(k/this.nx)+.5)*cell);
    key='nav-'+await hashParts({version:1,b,cell,maxStep,headroom,skip,surfaces:this.ph.surfaces},
     this.ph.geometry.attributes.position.array,new Uint32Array(this.ph.surf),mask);
    const bytes=bake.includes('nav')?null:await readBake(key);
    if(bytes){
     restoreNav(this,bytes);
     measure('nav',start,key,true);
    }
   }catch(e){console.warn('Navigation cache ignored',e)}
  }
  if(!this.nodes.length){
  const graph={nodes:this.nodes,cell,edges:null};
  const o=new THREE.Vector3(),d=new THREE.Vector3(0,-1,0);let t=performance.now();
  for(let j=0;j<this.nz;j++){for(let i=0;i<this.nx;i++){if(mask?!mask[j*this.nx+i]:where&&!where(b.min.x+(i+.5)*cell,b.min.z+(j+.5)*cell)){this.cols[j*this.nx+i]=EMPTY_COLUMN;continue}o.set(b.min.x+(i+.5)*cell,b.max.y+50,b.min.z+(j+.5)*cell);const hs=this.ph.raycastAll(o,d,b.max.y-b.min.y+100),L=[];let above=1e9;
    for(const h of hs){const y=h.point.y;if(Math.abs(h.face.normal.y)>.62&&above-y>headroom&&!skip.includes(this.ph.surfaces[this.ph.surf[h.faceIndex]])){const n=new GridNode(graph,this.nodes.length,i,j,o.x,y,o.z);this.nodes.push(n);L.push(n)}above=y}
    this.cols[j*this.nx+i]=L.length===0?EMPTY_COLUMN:L.length===1?[L[0]]:L}
   if(performance.now()-t>30){onProgress?.(j/this.nz);await new Promise(r=>setTimeout(r));t=performance.now()}}
  // clearance: node blocked if a wall is within .35m at knee/chest height
  const dir=new THREE.Vector3();
  for(const n of this.nodes){n.blocked=false;for(let k=0;k<4;k++){dir.set(D[k][0],0,D[k][1]);if(this.ph.raycast(o.set(n.x,n.y+.9,n.z),dir,.35)){n.blocked=true;break}}
   if(n.id%4000===0)await new Promise(r=>setTimeout(r))}
  // Most cells have up to eight neighbours. Bridges and other stacked floors
  // can have more, so preserve every edge even on a nonstandard grid.
  let ids=new Uint32Array(this.nodes.length*8),used=0;
  for(const n of this.nodes){n.start=used;if(n.blocked)continue;for(const[dx,dz,c]of D){const i=n.i+dx,j=n.j+dz;if(i<0||j<0||i>=this.nx||j>=this.nz)continue;
    for(const m of this.cols[j*this.nx+i])if(!m.blocked&&Math.abs(m.y-n.y)<maxStep*c){const dy=Math.abs(m.y-n.y);if(dy>.46){const g=this.ph.raycast(o.set((n.x+m.x)/2,Math.max(n.y,m.y)+.5,(n.z+m.z)/2),dir.set(0,-1,0),2);if(!g||Math.abs(g.point.y-(n.y+m.y)/2)>dy*.5-.04)continue}
     o.set(n.x,Math.max(n.y,m.y)+.6,n.z);dir.set(m.x-n.x,0,m.z-n.z);if(!this.ph.raycast(o,dir,cell*c)){
      if(used===ids.length){const bigger=new Uint32Array(used*2);bigger.set(ids);ids=bigger}
      ids[used++]=m.id;n.count++
     }}}}
  graph.edges=used<ids.length*.75?ids.slice(0,used):ids;
   measure('nav',start,key,false);
   if(key&&bake.includes('nav'))output[key]=packNav(this);
  }
  for(const l of links)this.link(l)}
 // a doorway narrower than the grid can see: two extra nodes in its middle, joined to the nearest cell on each side
 link({at,n,d=.5}){const mk=s=>{const x=at[0]+n[0]*d*s,z=at[2]+n[1]*d*s,i=Math.floor((x-this.b.min.x)/this.cell),j=Math.floor((z-this.b.min.z)/this.cell),q={id:this.nodes.length,i,j,x,y:at[1],z,nb:[],blocked:false,link:true};const N=[1,1.5,2].map(r=>this.nearest(new THREE.Vector3(at[0]+n[0]*(d+r*.7)*s,at[1],at[2]+n[1]*(d+r*.7)*s),1)).find(m=>m&&!m.link&&((m.x-at[0])*n[0]+(m.z-at[2])*n[1])*s>d&&Math.abs(m.y-at[1])<1);if(!N)return null;this.nodes.push(q);const c=Math.hypot(N.x-x,N.z-z);q.nb.push([N,c]);N.nb.push([q,c]);q.cell=()=>{const k=j*this.nx+i;if(this.cols[k]===EMPTY_COLUMN)this.cols[k]=[];this.cols[k].push(q)};return q},a=mk(1),b=mk(-1);if(!a||!b)return false;
  // the grid's own ways through this doorway go, or a straightened path would clip the jamb
  const side=m=>(m.x-at[0])*n[0]+(m.z-at[2])*n[1],near=m=>!m.link&&Math.abs(m.y-at[1])<1&&Math.abs((m.z-at[2])*n[0]-(m.x-at[0])*n[1])<1.35&&Math.abs(side(m))<1.6,ci=Math.floor((at[0]-this.b.min.x)/this.cell),cj=Math.floor((at[2]-this.b.min.z)/this.cell);
  for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++)for(const m of this.cols[j*this.nx+i]||[])if(near(m))m.nb=m.nb.filter(([k])=>k.link||!near(k)||side(k)*side(m)>0);
  a.nb.push([b,2*d]);b.nb.push([a,2*d]);a.cell();b.cell();return true}
 nearest(p,rad=4){const ci=Math.floor((p.x-this.b.min.x)/this.cell),cj=Math.floor((p.z-this.b.min.z)/this.cell);let best=null,bd=1e9;
  for(let r=0;r<=rad&&(!best||r<2);r++)for(let j=cj-r;j<=cj+r;j++)for(let i=ci-r;i<=ci+r;i++){if(i<0||j<0||i>=this.nx||j>=this.nz||Math.max(Math.abs(i-ci),Math.abs(j-cj))!==r)continue;for(const n of this.cols[j*this.nx+i]){if(n.blocked||!degree(n))continue;const d=(n.x-p.x)**2+(n.z-p.z)**2+3*(n.y-p.y)**2;if(d<bd){bd=d;best=n}}}
  return best}
 // -> array of Vector3 (smoothed) or null
 path(a,b,{maxNodes=60000,weight=1}={}){const s=this.nearest(a),g=this.nearest(b);if(!s||!g)return null;const G=new Map([[s.id,0]]),from=new Map(),done=new Set(),H=[],h=n=>weight*Math.hypot(n.x-g.x,n.y-g.y,n.z-g.z);
  const push=(n,f)=>{let i=H.push([f,n])-1;while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[c],H[i]]=[H[i],H[c]];i=c}}return r[1]};
  push(s,h(s));let k=0;while(H.length&&k++<maxNodes){const n=pop();if(n===g){const L=[];for(let q=g;q;q=from.get(q.id)){const p=new THREE.Vector3(q.x,q.y,q.z);p.link=q.link;L.push(p)}L.reverse();return this.smooth(L)}if(done.has(n.id))continue;done.add(n.id);const gn=G.get(n.id);
   for(let e=0,len=degree(n);e<len;e++){const m=neighbour(n,e),t=gn+edgeCost(n,e,m,this.cell);if(t<(G.get(m.id)??1e9)){G.set(m.id,t);from.set(m.id,n);push(m,t+h(m))}}}return null}
 smooth(L){if(L.length<3)return L;const out=[L[0]];let i=0;while(i<L.length-1){let j=Math.min(L.length-1,i+8);for(let k=i+1;k<j;k++)if(L[k].link)j=k;while(j>i+1&&!this.walkable(L[i],L[j]))j--;out.push(L[j]);i=j}return out}
 walkable(a,b){const C=this.cell,at=(x,z)=>[Math.floor((x-this.b.min.x)/C),Math.floor((z-this.b.min.z)/C)],[si,sj]=at(a.x,a.z);let c=this.cols[sj*this.nx+si]?.find(q=>Math.abs(q.y-a.y)<.01);if(!c)return false;const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(C*.25));for(let k=1;k<=n;k++){const t=k/n,[i,j]=at(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);if(i===c.i&&j===c.j)continue;let next;for(let k=0,len=degree(c);k<len;k++){const m=neighbour(c,k);if(m.i===i&&m.j===j){next=m;break}}if(!next)return false;c=next}return Math.abs(c.y-b.y)<.01}
 randomNear(p,r,tries=12){for(let i=0;i<tries;i++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*r,n=this.nearest(new THREE.Vector3(p.x+Math.cos(a)*d,p.y,p.z+Math.sin(a)*d),2);if(n)return new THREE.Vector3(n.x,n.y,n.z)}return p.clone()}}

import {EMPTY_COLUMN,GridNode,degree,neighbour} from './nav-edges.js';
// Static cells only. Doorway links, dynamic mission edits and other extras are
// applied AFTER hydration, using the same code as when starting from scratch.
// [cell counts] [degree, blocked] [y heights] [neighbour ids in search order]
export function packNav(nav){
 const N=nav.nodes.length, M=nav.cols.length;
 let E=0;for(const n of nav.nodes)E+=degree(n);
 const heightAt=Math.ceil((12+M*2+N*2)/8)*8;
 const b=new ArrayBuffer(heightAt+8*N+4*E);
 new Uint32Array(b,0,3).set([M,N,E]);
 const counts=new Uint16Array(b,12,M), degrees=new Uint16Array(b,12+M*2,N);
 const heights=new Float64Array(b,heightAt,N), links=new Uint32Array(b,heightAt+8*N,E);
 let j=0;
 for(let i=0;i<M;i++)counts[i]=nav.cols[i].length;
 for(const n of nav.nodes){
  degrees[n.id]=n.blocked?65535:degree(n);
  heights[n.id]=n.y;
  for(let k=0;k<degree(n);k++)links[j++]=neighbour(n,k).id;
 }
 return new Uint8Array(b);
}
export function restoreNav(nav,bytes){
 const b=bytes.buffer,o=bytes.byteOffset;
 const [M,N,E]=new Uint32Array(b,o,3);
 const heightAt=Math.ceil((12+M*2+N*2)/8)*8;
 if(nav.cols.length!==M||bytes.length!==heightAt+8*N+4*E)throw Error('wrong nav size');
 const counts=new Uint16Array(b,o+12,M), degrees=new Uint16Array(b,o+12+M*2,N);
 const heights=new Float64Array(b,o+heightAt,N), links=new Uint32Array(b,o+heightAt+8*N,E);
 // Copy just the edge ids so the download and all its other tables can be
 // reclaimed. Pre-size the columns instead of growing one array per cell.
 const nodes=new Array(N),cols=new Array(M),{cell,b:{min},nx}=nav;
 const graph={nodes,cell,edges:links.slice()};
 let id=0,pos=0;
 for(let k=0;k<M;k++){
  if(!counts[k]){cols[k]=EMPTY_COLUMN;continue}
  const i=k%nx,j=Math.floor(k/nx),x=min.x+(i+.5)*cell,z=min.z+(j+.5)*cell,L=cols[k]=new Array(counts[k]);
  for(let q=0;q<L.length;q++){
   const n=new GridNode(graph,id,i,j,x,heights[id],z,degrees[id]===65535);
   L[q]=nodes[id]=n;
   n.start=pos;n.count=n.blocked?0:degrees[id];
   pos+=n.count;id++
  }
 }
 if(id!==N||pos!==E)throw Error('invalid nav counts');
 for(let i=0;i<E;i++)if(links[i]>=N)throw Error('invalid nav edge');
 nav.nodes=nodes;nav.cols=cols;
}

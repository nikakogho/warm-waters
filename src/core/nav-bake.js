// Static cells only. Doorway links, dynamic mission edits and other extras are
// applied AFTER hydration, using the same code as when starting from scratch.
// [cell counts] [degree, blocked] [y heights] [neighbour ids in search order]
export function packNav(nav){
 const N=nav.nodes.length, M=nav.cols.length;
 let E=0;for(const n of nav.nodes)E+=n.nb.length;
 const heightAt=Math.ceil((12+M*2+N*2)/8)*8;
 const b=new ArrayBuffer(heightAt+8*N+4*E);
 new Uint32Array(b,0,3).set([M,N,E]);
 const counts=new Uint16Array(b,12,M), degrees=new Uint16Array(b,12+M*2,N);
 const heights=new Float64Array(b,heightAt,N), links=new Uint32Array(b,heightAt+8*N,E);
 let j=0;
 for(let i=0;i<M;i++)counts[i]=nav.cols[i].length;
 for(const n of nav.nodes){
  degrees[n.id]=n.blocked?65535:n.nb.length;
  heights[n.id]=n.y;
  for(const [m] of n.nb)links[j++]=m.id;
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
 const nodes=[],cols=new Array(M),{cell,b:{min},nx}=nav;
 for(let k=0;k<M;k++){
  const i=k%nx,j=Math.floor(k/nx),x=min.x+(i+.5)*cell,z=min.z+(j+.5)*cell,L=cols[k]=[];
  for(let q=0;q<counts[k];q++){
   const id=nodes.length,n={id,i,j,x,y:heights[id],z,nb:[],blocked:degrees[id]===65535};
   L.push(n);nodes.push(n);
  }
 }
 let pos=0;
 for(const n of nodes)if(!n.blocked)for(let k=0;k<degrees[n.id];k++){
  const m=nodes[links[pos++]];
  const c=m.i!==n.i&&m.j!==n.j?1.414:1;
  n.nb.push([m,c*cell+Math.abs(m.y-n.y)]);
 }
 if(nodes.length!==N||pos!==E)throw Error('invalid nav counts');
 nav.nodes=nodes;nav.cols=cols;
}

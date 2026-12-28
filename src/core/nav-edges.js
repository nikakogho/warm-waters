// Static neighbours are contiguous ids in search order. The old array of
// [neighbour, cost] pairs is materialised only for doorway edits or legacy
// readers. The common path through AI, player navigation and cache packing
// works without allocating any pairs.
export const EMPTY_COLUMN=Object.freeze([]);
export class GridNode {
 #graph;
 constructor(graph,id,i,j,x,y,z,blocked=false){
  this.#graph=graph;
  this.id=id;this.i=i;this.j=j;this.x=x;this.y=y;this.z=z;
  this.blocked=blocked;this.start=0;this.count=0;this.pairs=null;
 }
 at(k){return this.#graph.nodes[this.#graph.edges[this.start+k]]}
 get nb(){
  if(!this.pairs){
   const list=new Array(this.count);
   for(let k=0;k<this.count;k++){
    const m=this.at(k);
    list[k]=[m,gridCost(this,m,this.#graph.cell)]
   }
   this.pairs=list
  }
  return this.pairs
 }
 set nb(list){this.pairs=list}
}
function gridCost(n,m,cell){
 return (m.i!==n.i&&m.j!==n.j?1.414:1)*cell+Math.abs(m.y-n.y)
}
// Non-grid nodes have ordinary, mutable pairs with explicit costs.
export function degree(n){return n instanceof GridNode&&!n.pairs?n.count:n.nb.length}
export function neighbour(n,k){return n instanceof GridNode&&!n.pairs?n.at(k):n.nb[k][0]}
export function edgeCost(n,k,m,cell){return n instanceof GridNode&&!n.pairs?gridCost(n,m,cell):n.nb[k][1]}

// See-through windscreen for the moving military truck. The pane is a child of
// the hull mesh with its own material. It never answers rays, so the crew
// behind it keep the exact hit rules of src/city/convoy.js.
import * as T from 'three';
import {daylit} from './lamps.js';
let material;
export const PANES=both=>both.map(s=>[[s*.05,1.985,2.218],[s*.985,1.985,2.218],[s*.985,2.748,1.998],[s*.05,2.748,1.998]]);
export function cabGlass(hull,panes=PANES([-1,1])){
 const p=[],c=[],index=[];
 // Sky in the top of the pane, clear in the middle, road dust along the bottom.
 const rows=[[0,.55,.5,.42,.62],[.12,.36,.42,.45,.3],[.55,.4,.52,.58,.2],[1,.6,.74,.82,.46]];
 for(const [a,b,d,e] of panes)for(const [i,[t,r,g,bl,alpha]] of rows.entries()){
  const L=a.map((v,k)=>v+(e[k]-v)*t),R=b.map((v,k)=>v+(d[k]-v)*t);
  p.push(...L,...R);c.push(r,g,bl,alpha,r,g,bl,alpha);
  if(i){const n=p.length/3-4;index.push(n,n+1,n+3,n,n+3,n+2)}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(index);g.computeVertexNormals();
 material??=daylit(new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.5}));
 const m=new T.Mesh(g,material);m.name='Cab glass';m.raycast=()=>{};m.renderOrder=2;hull.add(m);return m
}

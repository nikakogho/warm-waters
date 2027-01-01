// Build the optional parked-only shell from the tracked game model, offline.
import {load,geometry,save} from './lib.mjs';
import {MeshoptSimplifier as MS} from 'meshoptimizer';
export const cc='Old Car - VAZ 2107 by Arkady Gribachev (prephonat), https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ game adaptation, further decimated for parked cars';
export async function reduce(parts,target,limit,permissive){
 const g=await geometry(parts),flags=['ErrorAbsolute','Prune'];
 if(permissive)flags.push('Permissive');
 const [indices,error]=MS.simplifyWithAttributes(Uint32Array.from(g.index),Float32Array.from(g.position),3,Float32Array.from(g.uv),2,[.3,.3],null,target*3,limit,flags);
 const out={position:[],normal:[],uv:[],index:[]},ids=new Map();
 for(const i of indices){
  if(!ids.has(i)){
   ids.set(i,ids.size);
   for(const [k,n] of [['position',3],['normal',3],['uv',2]])out[k].push(...g[k].slice(n*i,n*(i+1)));
  }
  out.index.push(ids.get(i));
 }
 console.log(parts[0].node,g.tris,'=>',indices.length/3,'error',error);
 return out;
}

export async function buildDistant(src='assets/vehicles/lada.glb',out='assets/vehicles/lada-distant.glb'){
 const {pieces}=await load(src);
 const mesh=await reduce(pieces.filter(p=>p.node==='far'),1750,.04,false);
 return save(out,[{name:'distant',mesh}],{},{asset:cc});
}
if(import.meta.main)console.log('Distant Lada bytes',await buildDistant(...process.argv.slice(2)));

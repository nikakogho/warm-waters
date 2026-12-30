import './lib/manual-only.mjs';
import {refineJacaranda} from './lib/jacaranda-trial.mjs';
// assets/models/<id>/<id>.gltf (raw scan) -> assets/props/<id>.glb with nodes LOD0, LOD1, LOD2 (merged by material). Raw folder is not shipped.
import fs from 'fs';import {fileURLToPath} from 'url';import {NodeIO,Logger} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify,flatten,join,dedup,prune,cloneDocument} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';
const root=fileURLToPath(new URL('../assets/',import.meta.url)),man=JSON.parse(fs.readFileSync(root+'manifest.json'));const[,,part='0/1']=process.argv,[pi,pn]=part.split('/').map(Number);await MeshoptSimplifier.ready;
const SKIP=['tree_small_02','island_tree_01','island_tree_02'],BIG=/tree|shrub|searsia|electricity|grass|plant|fern/;fs.mkdirSync(root+'props',{recursive:true});
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),tris=d=>d.getRoot().listMeshes().reduce((s,m)=>s+m.listPrimitives().reduce((a,p)=>a+(p.getIndices()?.getCount()||p.getAttribute('POSITION').getCount())/3,0),0);
// Upgrade cached props without reprocessing the multi-million-face source.
if(part==='--jacaranda-only'){
 const base=root+'props/jacaranda_tree',far=base+'.lod2.glb';
 const meta=JSON.parse(fs.readFileSync(base+'.json'));
 const input=fs.readFileSync(far),{bytes,counts}=await refineJacaranda(input);
 meta.lods[2]=counts.reduce((a,b)=>a+b,0);
 if(bytes!==input)fs.writeFileSync(far,bytes);
 fs.writeFileSync(base+'.json',JSON.stringify(meta));
 man.props.jacaranda_tree=meta;
 fs.writeFileSync(root+'manifest.json',JSON.stringify(man,null,1));
 console.log('Jacaranda LOD2',meta.lods[2],'triangles',bytes.length,'bytes');
 process.exit(0);
}
const out={};const ids=Object.keys(man.models).filter(k=>!SKIP.includes(k)).filter((_,i)=>i%pn===pi);
for(const id of ids){try{const f=`${root}props/${id}.json`;if(fs.existsSync(f)&&fs.existsSync(f.replace('.json','.glb')))continue;
 const src=await io.read(root+man.models[id].file);src.setLogger(new Logger(Logger.Verbosity.ERROR));const names=src.getRoot().listNodes().filter(n=>n.getMesh()).map(n=>n.getName());const multi=/grass|stones|moss_set|electricity|cables|gutter|street_lamp|shrub|nettle|dandelion|periwinkle|weed|fern|branches|boulders/.test(id);
 await src.transform(dedup(),flatten(),...(multi?[]:[join({keepNamed:false})]),weld());const n0=tris(src),T0=Math.min(n0,BIG.test(id)?40000:14000);const info={raw:Math.round(n0),lods:[]};
 for(const [i,t] of [T0,T0*.3,T0*.07].entries()){const d=cloneDocument(src);d.setLogger(new Logger(Logger.Verbosity.ERROR));const r=t/n0;if(r<.99)await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:r,error:[.01,.03,.12][i]}));await d.transform(prune());
  if(i>0){for(const x of d.getRoot().listTextures())x.dispose()} // LOD1+ reuse LOD0 materials by name at load time
  const packed=await io.writeBinary(d);
  if(id==='jacaranda_tree'&&i===2){
   const {bytes,counts}=await refineJacaranda(packed);
   fs.writeFileSync(`${root}props/${id}.lod2.glb`,bytes);
   info.lods.push(counts.reduce((a,b)=>a+b,0));
  }else{
   fs.writeFileSync(`${root}props/${id}${i?'.lod'+i:''}.glb`,packed);info.lods.push(Math.round(tris(d)))
  }}
 info.nodes=multi?names.slice(0,40):undefined;fs.writeFileSync(f,JSON.stringify(info));console.log(id,JSON.stringify(info.lods),'raw',info.raw)}catch(e){console.log('FAIL',id,e.message)}}

// Record the results in the manifest (fetch-assets.py rewrites it without them).
const M=JSON.parse(fs.readFileSync(root+'manifest.json'));M.props={};for(const k of Object.keys(M.models).sort())if(fs.existsSync(`${root}props/${k}.json`))M.props[k]=JSON.parse(fs.readFileSync(`${root}props/${k}.json`));fs.writeFileSync(root+'manifest.json',JSON.stringify(M,null,1));

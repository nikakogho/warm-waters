// WW_PACKAGED=1 node tools/gpu.mjs tools/test-plant-trial.mjs
// Native renderer, isolated geometry. No modifications to the campaign or
// packaged assets. Regenerate the experimental GLBs with plant-trial.mjs.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const root='shots/asset-trials/plants/';
const payload=['searsia','fern'].map(id=>fs.readFileSync(root+id+'.glb').toString('base64'));
async function measure([bush,fern]){
 const g=window.__game,T=g.THREE,R=g.renderer;
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const parse=input=>new GLTFLoader().parseAsync(Uint8Array.from(atob(input),c=>c.charCodeAt(0)).buffer,'');
 const stock=await g.props.load('searsia_lucida');
 if(!stock)throw Error('Missing control');
 const candidates=await Promise.all([parse(bush),parse(fern)]);
 const trial=(model,l)=>{
  const mesh=model.scene.getObjectByName(['near','mid','far'][l]);
  const out=[];
  mesh.updateWorldMatrix(true,true);
  mesh.traverse(m=>{
   if(!m.isMesh)return;
   const mat=m.material;
   mat.map.anisotropy=stock.parts[0].material.map.anisotropy;
   // Retain the shipped foliage wind and mip alpha compensation. The
   // trial supplies its own colour and true cutout, with no auxiliary maps.
   let material=mat;
   if(mat.name==='leaves'){
    const source=stock.parts.find(q=>q.material.alphaTest>0).material;
    material=source.clone();material.onBeforeCompile=source.onBeforeCompile;
    material.customProgramCacheKey=source.customProgramCacheKey;
    Object.assign(material,{map:mat.map,normalMap:null,roughnessMap:null,metalnessMap:null,aoMap:null})
   }
   out.push([m.geometry.clone().applyMatrix4(m.matrixWorld),material])
  });
  return out
 };
 const width=640,height=360,rt=new T.WebGLRenderTarget(width,height);
 rt.texture.colorSpace=T.SRGBColorSpace;
 const rgba=new Uint8Array(width*height*4),camera=new T.PerspectiveCamera(54,width/height,.05,80);
 const scene=new T.Scene(),light=new T.DirectionalLight(0xfff1d9,2.4);
 light.position.set(3,5,4);scene.add(light,new T.HemisphereLight(0xf1f6ff,0xc8c6b0,1.65));
 const oldColor=R.getClearColor(new T.Color()),oldAlpha=R.getClearAlpha(),oldTarget=R.getRenderTarget(),out=[];
 try{
  R.setRenderTarget(rt);R.setClearColor(0,0);
  const radius=stock.size.getSize(new T.Vector3()).length()*.31;
  for(const [id,model] of [['stock',null],['searsia',candidates[0]],['fern',candidates[1]]]){
   for(const distance of [2,9,13,29]){
    const isFern=id==='fern';
    const q=distance/(isFern?.45:radius)-1;
    const lod=q<4?0:q<13?1:2;
    const parts=model?trial(model,lod):stock.parts.map(p=>[p.lods[lod],p.material]);
    const meshes=parts.map(([geo,mat])=>{
     const m=new T.InstancedMesh(geo,mat,1);m.scale.setScalar(isFern?1:.62);m.frustumCulled=false;scene.add(m);return m
    });
    const y=isFern?.14:.69;
    camera.position.set(distance*.5,y+distance*.15,distance*.853);
    camera.lookAt(0,y,0);
    R.render(scene,camera);R.readRenderTargetPixels(rt,0,0,width,height,rgba);
    let visible=0,text='';
    for(let i=3;i<rgba.length;i+=4)if(rgba[i]>127)visible++;
    for(let i=0;i<rgba.length;i+=16384)text+=String.fromCharCode(...rgba.subarray(i,i+16384));
    out.push({id,distance,lod,visible,calls:parts.length,pixels:btoa(text)});
    for(const m of meshes){scene.remove(m);m.dispose()}
   }
  }
 }finally{R.setRenderTarget(oldTarget);R.setClearColor(oldColor,oldAlpha);rt.dispose()}
 return out
}
const {p,close}=await open({page:'?mission=stairs&city=1&survey=1&auto=1&hold=1',tag:'plant-trial',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const rows=await p.evaluate(measure,payload);
 const tiles=[];
 for(const [i,row] of rows.entries()){
  const {pixels,...stats}=row;console.log(stats);
  const input=await sharp(Buffer.from(pixels,'base64'),{raw:{width:640,height:360,channels:4}}).flip().png().toBuffer();
  tiles.push({input,left:640*Math.floor(i/4),top:360*(i%4)});
  assert.ok(stats.calls>0)
 }
 fs.writeFileSync(root+'coverage.json',JSON.stringify(rows.map(({pixels,...v})=>v),null,2));
 await sharp({create:{width:1920,height:1440,channels:3,background:'#a6b0b6'}}).composite(tiles).jpeg({quality:94}).toFile(root+'sheet.jpg');
}finally{await close()}

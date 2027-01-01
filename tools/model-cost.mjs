// Local, read-only. Pass finished binary glTF files and optionally a package.
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {basename,join,relative,resolve} from 'node:path';
import {deflateSync} from 'node:zlib';
import sharp from 'sharp';

export function packageCost(root){
 const groups={};
 const add=(key,n)=>groups[key]=(groups[key]||0)+n;
 function visit(dir){
  for(const name of readdirSync(dir)){
   const file=join(dir,name),s=lstatSync(file);
   if(s.isSymbolicLink())throw Error('Unexpected package link: '+file);
   if(s.isDirectory())visit(file);
   else if(s.isFile()){
    const [resources,app,assets,group]=relative(root,file).replaceAll('\\','/').split('/');
    add(resources==='resources'&&app==='app'?assets==='assets'?'assets/'+group:'game':'runtime',s.size)
   }
  }
 }
 visit(root);
 return {bytes:Object.values(groups).reduce((a,b)=>a+b,0),groups}
}

export function mipBytes(w,h){
 let n=0;
 while(w>1||h>1){n+=4*w*h;w=Math.max(1,Math.floor(w/2));h=Math.max(1,Math.floor(h/2))}
 return n+4
}

export async function modelCost(file){
 if(!/\.glb$/i.test(file))throw Error('Expected a finished GLB');
 const b=readFileSync(file);
 if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(4)!==2||b.length!==b.readUInt32LE(8)||
    b.toString('ascii',16,20)!=='JSON')throw Error('Invalid or incomplete GLB');
 const end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end)),bin=end+8;
 if(b.toString('ascii',end+4,bin)!=='BIN\0'||bin+b.readUInt32LE(end)!==b.length)
  throw Error('Expected one embedded BIN chunk');
 const images=[];
 for(const i of j.images||[]){
  const v=j.bufferViews?.[i.bufferView];
  if(!v||v.buffer!==0)throw Error('Only embedded textures supported');
  const a=bin+(v.byteOffset||0);
  if(a+v.byteLength>b.length)throw Error('Truncated image');
  const {width,height,format}=await sharp(b.subarray(a,a+v.byteLength)).metadata();
  images.push({width,height,format,bytes:v.byteLength,mipRGBA8:mipBytes(width,height)})
 }
 const meshes=(j.meshes||[]).map(m=>({name:m.name,primitives:m.primitives.length,triangles:m.primitives.reduce((n,p)=>{
  if((p.mode??4)!==4)throw Error('Only triangle lists supported');
  return n+j.accessors[p.indices??p.attributes.POSITION].count/3
 },0)}));
 return {file:basename(file),bytes:b.length,zlib9:deflateSync(b,{level:9}).length,
  imageBytes:images.reduce((n,i)=>n+i.bytes,0),mipRGBA8:images.reduce((n,i)=>n+i.mipRGBA8,0),
  jsonBytes:end-20,binBytes:b.length-bin,images,meshes}
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
 const args=process.argv.slice(2);
 if(!args.length)throw Error('Pass a .glb or package folder');
 for(const a of args)console.log(JSON.stringify(lstatSync(a).isDirectory()?packageCost(a):await modelCost(a)))
}

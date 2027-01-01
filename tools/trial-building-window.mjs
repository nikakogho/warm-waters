// CPU-only CC0 asset trial. See docs/changes/asset-buildings.md. No runtime imports.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const dir='shots/asset-trials/buildings/',key='modular_factory_facade';
mkdirSync(dir,{recursive:true});
const origin='https://dl.polyhaven.org/file/ph-assets/Models/';
async function file(path,local,md5){
 const name=dir+local;
 if(!existsSync(name)){
  if(!process.argv.includes('--fetch'))throw Error('Supply --fetch to retrieve the CC0 model');
  const response=await fetch(origin+path,{headers:{'User-Agent':'WarmWater-asset-research/1.0'}});
  if(!response.ok)throw Error(response.status+' '+path);
  writeFileSync(name,new Uint8Array(await response.arrayBuffer()))
 }
 const b=readFileSync(name);
 if(createHash('md5').update(b).digest('hex')!==md5)throw Error('Updated source, review before baking '+path);
 return b
}
const gltf=JSON.parse(await file('gltf/1k/'+key+'/'+key+'_1k.gltf','factory.gltf','0633b294fcc02eac73cfd7be32ab5dce'));
const bin=await file('gltf/8k/'+key+'/'+key+'.bin',key+'.bin','225eee006759007851584344b0b22847');
async function texture(channel,hash){
 const name=key+'_windows_'+channel+'_1k.jpg';
 return sharp(await file('jpg/1k/'+key+'/'+name,name,hash)).raw().toBuffer()
}
const albedo=await texture('diff','6017facba3275e6d0903fea05834f9df');
const arm=await texture('arm','a151ecff61bb35d2ad79ac9d185ddfae');
function data(i){
 const a=gltf.accessors[i],b=gltf.bufferViews[a.bufferView];
 const T={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
 return new T(bin.buffer,bin.byteOffset+b.byteOffset+(a.byteOffset||0),a.count*({SCALAR:1,VEC2:2,VEC3:3}[a.type]))
}
const node=gltf.nodes.find(n=>n.name==='window_centered_large_02');
const parts=gltf.meshes[node.mesh].primitives;
const {min,max}=gltf.accessors[parts[0].attributes.POSITION];
// Orthographic projection, original model +Z facade outward. Sample the steel
// and glass into one opaque map. The original transparent layer would expose a wall.
const width=1024,height=768,raw={width,height,channels:3};
const pixels=Buffer.alloc(width*height*3,70),depth=new Float32Array(width*height).fill(-Infinity);
const uvIndex=t=>Math.floor((t-Math.floor(t))*1024);
for(const part of parts){
 const v=data(part.attributes.POSITION),tex=data(part.attributes.TEXCOORD_0),idx=data(part.indices);
 const glass=part.material===2;
 const x=i=>width*(v[3*i]-min[0])/(max[0]-min[0]);
 const y=i=>height*(max[1]-v[3*i+1])/(max[1]-min[1]);
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k],b=idx[k+1],c=idx[k+2],X=x(a),Y=y(a);
  const dx=x(b)-X,dy=y(b)-Y,ex=x(c)-X,ey=y(c)-Y,det=dx*ey-dy*ex;
  if(Math.abs(det)<1e-6)continue;
  const blend=(u,v,w,t,i,j)=>u*t[a*i+j]+v*t[b*i+j]+w*t[c*i+j];
  for(let j=Math.floor(Math.min(Y,y(b),y(c)));j<Math.max(Y,y(b),y(c));j++)
   for(let i=Math.floor(Math.min(X,x(b),x(c)));i<Math.max(X,x(b),x(c));i++){
    const v1=((i+.5-X)*ey-(j+.5-Y)*ex)/det,w=(dx*(j+.5-Y)-dy*(i+.5-X))/det,u=1-v1-w;
    if(Math.min(u,v1,w)<-1e-5)continue;
    const z=blend(u,v1,w,v,3,2),p=i+j*width;
    if(z<depth[p])continue;
    depth[p]=z;
    const t=3*(uvIndex(blend(u,v1,w,tex,2,0))+1024*uvIndex(blend(u,v1,w,tex,2,1)));
    for(let ch=0;ch<3;ch++){
     const value=albedo[t+ch]*(.45+.55*arm[t]/255);
     pixels[p*3+ch]=glass?value*.33+[21,33,39][ch]:value
    }
   }
 }
}
const info=await sharp(pixels,{raw}).resize(512,384).webp({quality:86}).toFile(dir+'window.webp');
await sharp(dir+'window.webp').png().toFile(dir+'preview.png');
console.log(node.name,parts.reduce((n,q)=>n+data(q.indices).length/3,0),'triangles',info.size,'WebP bytes',min,max);

// Clip away the wall above the arch, extrude its reveal, the sill and the
// horizontal transom. Map the edge strips to pixels on the original frame.
const {Document,NodeIO}=await import('@gltf-transform/core');
const {EXTTextureWebP}=await import('@gltf-transform/extensions');
const {Vector3}=await import('three');
const doc=new Document(),buffer=doc.createBuffer();
doc.createExtension(EXTTextureWebP).setRequired(true);
const map=doc.createTexture().setMimeType('image/webp').setImage(readFileSync(dir+'window.webp'));
const mat=doc.createMaterial().setBaseColorTexture(map).setRoughnessFactor(.88);
const P=[],N=[],U=[],indices=[];
function quad(a,b,c,d,edge=false){
 const off=P.length/3;
 const vec=p=>new Vector3(...p);
 const normal=vec(b).sub(vec(a)).cross(vec(d).sub(vec(a))).normalize().toArray();
 for(const p of [a,b,c,d]){
  P.push(...p);N.push(...normal);
  U.push(edge?.52:.5+p[0]/2.1,edge?.987:1-p[1]/1.625)
 }
 indices.push(off,off+1,off+2,off,off+2,off+3)
}
function segment(a,b,z){quad([a[0],a[1],z],[b[0],b[1],z],b,a,true)}
const rim=[];
for(let i=0;i<=10;i++){
 const x=(i-5)*.199,k=Math.floor(width*(.5+x/2.1));
 let row=0;while(row<height&&depth[row*width+k]===-Infinity)row++;
 if(row>140)throw Error('Unexpected source silhouette');
 const a=[x,(1-(row+2)/height)*1.625,.066],b=[x,.12,.066];
 if(i){
  const p=rim.at(-1);
  quad([p[0],.12,.066],b,a,p);
  segment(a,p,0)
 }
 rim.push(a)
}
const l=rim[0],r=rim.at(-1);
segment(l,[l[0],.12,.066],0);segment([r[0],.12,.066],r,0);
function trim(x,y,h,z,back){
 const a=[-x,y,z],b=[x,y,z],c=[x,y+h,z],d=[-x,y+h,z];
 quad(a,b,c,d);
 for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])segment(p,q,back)
}
trim(1.05,0,.128,.16,0);
trim(.995,.82,.035,.089,.066);
const attr=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
const primitive=doc.createPrimitive().setMaterial(mat)
 .setAttribute('POSITION',attr('VEC3',new Float32Array(P)))
 .setAttribute('NORMAL',attr('VEC3',new Float32Array(N)))
 .setAttribute('TEXCOORD_0',attr('VEC2',new Float32Array(U)))
 .setIndices(attr('SCALAR',new Uint16Array(indices)));
const meta={source:'https://polyhaven.com/a/'+key,author:'James Ray Cock',license:'CC0-1.0'};
doc.createScene().addChild(doc.createNode('Workshop window').setMesh(doc.createMesh().addPrimitive(primitive))).setExtras(meta);
const io=new NodeIO().registerExtensions([EXTTextureWebP]);
const glb=await io.writeBinary(doc);
writeFileSync(dir+'workshop-window.glb',glb);
const read=(await io.readBinary(glb)).getRoot().listMeshes()[0].listPrimitives();
console.log(glb.length,'GLB bytes',read.length,'primitive',read[0].getIndices().getCount()/3,'triangles');

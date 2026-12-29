// Army off-roader: assets/vehicles/uaz.glb from "UAZ 001" by hawol (CC BY 4.0), see docs/changes/army-models.md.
//   node tools/vehicles/build-uaz.mjs [path to uaz_001.glb] [preview.glb] [preview-far.glb]
// Nodes: body (its panes are painted on: dark and smooth, they share triangles with the doors), wheel_front, wheel_rear, far (everything).
// A wheel node has its outside at +x and turns about x. extras.wheels lists its hubs; at x<0 turn it half round y.
import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {load,place,geometry,atlas,save,close,count} from './lib.mjs';
const [src=path.join(os.homedir(),'Downloads/uaz_001.glb'),near,far]=process.argv.slice(2),out=fileURLToPath(new URL('../../assets/vehicles/uaz.glb',import.meta.url));
const asset='"UAZ 001" by hawol, CC BY 4.0, sketchfab.com/3d-models/uaz-001-09016f12adde42e996c29209635e2b92; changed for Warm Water';
const SCALE=.985e-3; // millimetres; the wheelbase then matches the car the game drives (2.32 m)
const m=await load(src),P=m.pieces;place(P,([x,y,z])=>[z,y,-x],SCALE);
const lo=[0,1,2].map(k=>Math.min(...P.map(p=>p.lo[k]))),hi=[0,1,2].map(k=>Math.max(...P.map(p=>p.hi[k])));
const tyres=P.filter(p=>Math.abs(p.size[1]-.707)<.01&&Math.abs(p.mid[0])>.6),middle=tyres.reduce((s,p)=>s+p.mid[0],0)/4;
place(P,v=>v,1,[-middle,-Math.min(...tyres.map(p=>p.lo[1])),-(lo[2]+hi[2])/2]);

// wheels: the tyre and rim with the bolts on it; hub drums and rods stay with the axle
const own=t=>P.filter(p=>p===t||p.tris<=16&&Math.abs(p.mid[0])>.71&&Math.hypot(p.mid[1]-t.mid[1],p.mid[2]-t.mid[2])<.2&&p.mid[0]*t.mid[0]>0);
const hubs=z=>tyres.filter(t=>t.mid[2]*z>0).sort((a,b)=>b.mid[0]-a.mid[0]),wheels=new Set(tyres.flatMap(own));
// window panes on the texture
const pane=`((u,v)=>u>.17&&u<.45&&v>.335&&v<.45||u>.155&&u<.225&&v>.42&&v<.68||u>.44&&u<.57&&v>.36&&v<.6||u>.34&&u<.45&&v>.76&&v<.82)`;
const body=P.filter(p=>!wheels.has(p));
const nodes=[],add=async(name,list,target,at=[0,0,0],extras,error)=>nodes.push({name,at,extras,mesh:await geometry(list,{target,at,error})});
const wheel=(name,z,target)=>{const h=hubs(z),t=h[0];return add(name,own(t),target,t.mid,{wheels:h.map(q=>q.mid.map(x=>+x.toFixed(4))),radius:+(t.size[1]/2).toFixed(4)})};
await add('body',body,7700,[0,0,0],{source:asset});
await wheel('wheel_front',1,560);await wheel('wheel_rear',-1,560);await add('far',P,1800,[0,0,0],undefined,.012);

// maker's badge in the grille: covered with the mesh of the grille above it
const patch=`const S=new Map(),W=4096,near=(x,y,a,b,c,d)=>{const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)));return Math.hypot(x-a-t*(c-a),y-b-t*(d-b))};
 const fix=(r,g,b,u,v)=>{if(u<.23||u>.29||v<.08||v>.15)return [r,g,b];const i=Math.floor(u*W),j=Math.floor(v*W),x=(u-.18)/.16*700,y=(v-.05)/.16*700;
  if(near(x,y,275,388,341,348)<9||near(x,y,341,348,422,358)<9||Math.hypot(x-341,y-349)<27){let q;for(let e=0;!q&&e<8;e++)q=S.get(i-(e&3)+','+(j-124-(e>>2)));if(q)[r,g,b]=q}S.set(i+','+j,[r,g,b]);return [r,g,b]};const pane=${pane};`;
const T={material:[0,0,1,1]},color=await atlas(m.images,T,{size:2048,quality:.8,edit:`(()=>{${patch}return (r,g,b,a,u,v)=>{[r,g,b]=fix(r,g,b,u,v);
 if(pane(u,v)&&r+g+b<240&&Math.abs(r-b)<14)return [19+r*.2,24+g*.2,26+b*.2,255];
 if(r>120&&r<175&&Math.abs(r-g)<12&&r-b>6&&r-b<34)return [r*.76,g*.75,b*.63,255];
 if(g>70&&r<150&&r-b>18&&r-b<75&&Math.abs(r-g)<14)return [r*.84,g*.92,b*1.02,255];
 return [r,g,b,255]}})()`});
const normal=await atlas(m.images,T,{kind:'normal',edit:`(()=>{${patch.replace('W=4096','W=1024').replace('j-124','j-31')}return (r,g,b,a,u,v)=>[...fix(r,g,b,u,v),255]})()`});
const orm=await atlas(m.images,T,{kind:'orm',quality:.8,edit:`(()=>{${patch.replace('W=4096','W=1024').replace('j-124','j-31')}return (r,g,b,a,u,v)=>{[r,g,b]=fix(r,g,b,u,v);return pane(u,v)&&b>90?[r,50+g*.3,0,255]:[r,135+g*.45,b*.4,255]}})()`});
const pics={color,normal,orm},opts={asset,metalness:1};
// save() leaves every node at the middle of its mesh. Here each goes back to its own pivot, so that turning the node turns the part.
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function write(file,list){await save(file,list,pics,opts);const d=await io.read(file);
 for(const n of d.getRoot().listNodes()){const at=list.find(x=>x.name===n.getName()).at,t=n.getTranslation(),s=n.getScale()[0],a=n.getMesh().listPrimitives()[0].getAttribute('POSITION'),p=[];
  for(let i=0;i<a.getCount();i++)a.getElement(i,[]).forEach((x,k)=>p.push(x*s+t[k]-at[k]));const r=p.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  a.setArray(Int16Array.from(p,x=>Math.round(x/r*32767))).setNormalized(true);n.setTranslation(at).setScale([r,r,r])}
 const q=d.getRoot().listMaterials()[0];q.setOcclusionTexture(q.getMetallicRoughnessTexture());await io.write(file,d)}
await write(out,nodes);
const half=g=>({...g,position:g.position.map((x,i)=>i%3===1?x:-x),normal:g.normal.map((x,i)=>i%3===1?x:-x)});
const whole=nodes.filter(n=>n.name!=='far').flatMap(n=>n.extras?.wheels?n.extras.wheels.map((at,i)=>({name:n.name+i,at,mesh:at[0]<0?half(n.mesh):n.mesh})):[n]);
if(near)await write(near,whole);if(far)await write(far,nodes.filter(n=>n.name==='far'));
console.log('uaz',count(P),'->',whole.reduce((s,n)=>s+n.mesh.tris,0),nodes.map(n=>n.name+' '+n.mesh.tris+' e'+n.mesh.error.toFixed(3)+' '+n.at.map(x=>x.toFixed(3))).join(' | '));await close();

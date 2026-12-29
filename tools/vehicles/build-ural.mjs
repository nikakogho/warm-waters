// Army truck: assets/vehicles/ural.glb from "Ural 4320" by Brout (CC BY 4.0), see docs/changes/army-models.md.
//   node tools/vehicles/build-ural.mjs [path to ural_4320.glb] [preview.glb] [preview-far.glb]
// Nodes: body (open windows, there is no glass in the model), canvas (cover and its hoops), wheel, far (everything).
// The wheel node has its outside at +x and turns about x. extras.wheels lists its hubs; at x<0 turn it half round y.
// The model has a colour picture only: roughness is worked out from it, there is no normal map.
import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {load,place,geometry,atlas,save,close,count} from './lib.mjs';
const [src=path.join(os.homedir(),'Downloads/ural_4320.glb'),near,far]=process.argv.slice(2),out=fileURLToPath(new URL('../../assets/vehicles/ural.glb',import.meta.url));
const asset='"Ural 4320" by Brout (davidbroutian), CC BY 4.0, sketchfab.com/3d-models/ural-4320-f953c51a5dbc4a15949f4dcc0905c4e8; changed for Warm Water';
const SCALE=.96;
const m=await load(src),P=m.pieces;
// the picture repeats: bring every triangle back into it
let over=0;for(const p of P){const v=[],index=[],seen=new Map();for(let i=0;i<p.index.length;i+=3){const t=p.index.slice(i,i+3),s=[0,1].map(k=>Math.floor((p.v[t[0]].t[k]+p.v[t[1]].t[k]+p.v[t[2]].t[k])/3));
  for(const j of t){const key=j+','+s;if(!seen.has(key)){seen.set(key,v.length);const uv=p.v[j].t.map((x,k)=>x-s[k]);for(const x of uv)over=Math.max(over,-x,x-1);v.push({...p.v[j],p:[...p.v[j].p],n:[...p.v[j].n],t:uv.map(x=>Math.min(1,Math.max(0,x)))})}index.push(seen.get(key))}}p.v=v;p.index=index}
place(P,v=>v,SCALE);
const tyres=P.filter(p=>p.tris===280&&Math.abs(p.mid[0])>1),lo=Math.min(...P.map(p=>p.lo[2])),hi=Math.max(...P.map(p=>p.hi[2]));
place(P,v=>v,1,[0,-Math.min(...tyres.map(p=>p.lo[1])),-(lo+hi)/2]);
const first=tyres.filter(p=>p.mid[0]>0).sort((a,b)=>b.mid[2]-a.mid[2])[0];
const hub=t=>P.filter(p=>p===t||p.tris===140&&Math.abs(p.mid[0]-t.mid[0])<.4&&Math.hypot(p.mid[1]-t.mid[1],p.mid[2]-t.mid[2])<.05||p.tris===28&&Math.abs(p.mid[0]-t.mid[0])<.3&&Math.hypot(p.mid[1]-t.mid[1],p.mid[2]-t.mid[2])<.2),wheels=new Set(tyres.flatMap(hub));
const canvas=P.filter(p=>p.lo[1]>1.8&&p.mid[2]<.4&&p.size[0]>2.5||p.lo[1]>2.8&&p.size[2]>3),body=P.filter(p=>!wheels.has(p)&&!canvas.includes(p));
const nodes=[],add=async(name,list,target,at=[0,0,0],extras,error)=>nodes.push({name,at,extras,mesh:await geometry(list,{target,at,error})});
await add('body',body,Infinity,[0,0,0],{source:asset});await add('canvas',canvas,Infinity);
await add('wheel',hub(first),Infinity,first.mid,{wheels:tyres.sort((a,b)=>b.mid[2]-a.mid[2]||b.mid[0]-a.mid[0]).map(q=>q.mid.map(x=>+x.toFixed(4))),radius:+(first.size[1]/2).toFixed(4)});
// far away the lining would show through the thinned cover, so it hangs lower there and the hoops go
const lining=canvas.find(p=>p.tris===140),low={...lining,v:lining.v.map(q=>({...q,p:[q.p[0]*.95,q.p[1]-.1,q.p[2]]}))};
await add('far',[...P.filter(p=>!canvas.includes(p)),canvas.find(p=>p.tris===158),low],1800,[0,0,0],undefined,.015);
const T={Ural:[0,0,1,1]};
const color=await atlas(m.images,T,{size:2048,quality:.84,edit:(r,g,b,a,u,v)=>{const cloth=u>.39&&v>.19&&v<.54&&!(u<.49&&v>.235&&v<.39)&&!(v>.43&&(u<.645||u>.965));
 if(cloth)return [r*.8,g*.8,b*.7,255];if(g>=r-4&&g>b+3&&g<200)return [r*1.06,g*1.06,b*1.1,255];return [r,g,b,255]}});
const orm=await atlas({Ural:{orm:m.images.Ural.color}},T,{kind:'orm',quality:.8,edit:(r,g,b,a,u,v)=>{const l=(r+g+b)/3,cloth=u>.39&&v>.19&&v<.54,lamp=v>.38&&v<.53&&u<.33&&r>g*1.4;return [255,lamp?90:cloth?240:g>=r-4&&g>b+3?200-Math.min(50,Math.max(0,l-90)*.5):222,0,255]}});
const pics={color,orm},opts={asset};
// save() leaves every node at the middle of its mesh. Here each goes back to its own pivot, so that turning the node turns the part.
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function write(file,list){await save(file,list,pics,opts);const d=await io.read(file);
 for(const n of d.getRoot().listNodes()){const at=list.find(x=>x.name===n.getName()).at,t=n.getTranslation(),s=n.getScale()[0],a=n.getMesh().listPrimitives()[0].getAttribute('POSITION'),p=[];
  for(let i=0;i<a.getCount();i++)a.getElement(i,[]).forEach((x,k)=>p.push(x*s+t[k]-at[k]));const r=p.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  a.setArray(Int16Array.from(p,x=>Math.round(x/r*32767))).setNormalized(true);n.setTranslation(at).setScale([r,r,r])}
 await io.write(file,d)}
await write(out,nodes);
const half=g=>({...g,position:g.position.map((x,i)=>i%3===1?x:-x),normal:g.normal.map((x,i)=>i%3===1?x:-x)});
const whole=nodes.filter(n=>n.name!=='far').flatMap(n=>n.extras?.wheels?n.extras.wheels.map((at,i)=>({name:n.name+i,at,mesh:at[0]<0?half(n.mesh):n.mesh})):[n]);
if(near)await write(near,whole);if(far)await write(far,nodes.filter(n=>n.name==='far'));
console.log('ural',count(P),'->',whole.reduce((s,n)=>s+n.mesh.tris,0),nodes.map(n=>n.name+' '+n.mesh.tris+' e'+n.mesh.error.toFixed(3)+' '+n.at.map(x=>x.toFixed(3))).join(' | '),'uv over the edge',over.toFixed(3));await close();

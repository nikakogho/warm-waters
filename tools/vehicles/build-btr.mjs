// Army carrier: assets/vehicles/btr.glb from "Abandoned Soviet BTR - 80" by Coozy (CC BY 4.0), see docs/changes/army-models.md.
//   node tools/vehicles/build-btr.mjs [path to the glb] [preview.glb] [preview-far.glb]
// Nodes: body, turret (turns about y), gun (turns about x, NEGATIVE raises it; straight ahead and level at 0), wheel, far (everything).
// gun is placed in the vehicle's axes, not under the turret; extras.inTurret is its pivot seen from the turret node, extras.muzzle the tip seen from the gun.
// The wheel node has its outside at +x and turns about x. extras.wheels lists its hubs, front axles first (the front
// four steer); at x<0 turn it half round y.
import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptSimplifier as MS} from 'meshoptimizer';
import {load,place,geometry,atlas,save,close,count} from './lib.mjs';
const [src=path.join(os.homedir(),'Downloads/abandoned_soviet_btr_-_80.glb'),near,far]=process.argv.slice(2),out=fileURLToPath(new URL('../../assets/vehicles/btr.glb',import.meta.url));
const asset='"Abandoned Soviet BTR - 80" by Coozy (GameDevNick), CC BY 4.0, sketchfab.com/3d-models/abandoned-soviet-btr-80-32145d6303e5487e9d92097b9845ef02; changed for Warm Water';
const SCALE=.846; // the model is 9.03 m long, the real vehicle 7.65
const m=await load(src),P=m.pieces,spin=(list,turn,c)=>{place(list,v=>v,1,c.map(x=>-x));place(list,turn);place(list,v=>v,1,c)};
const aboutX=a=>([x,y,z])=>[x,y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)],aboutY=a=>([x,y,z])=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)],deg=Math.PI/180;

// the turret stood 43.3 degrees to the left with the gun 24 degrees up: both back to zero
const turret=P.slice(0,78),ring=[0,2.26,1.146],axle=P[62],gun=P.slice(33,78).filter((p,i)=>i<13||i>18);
if(turret.some(p=>!p.node.startsWith('Turret'))||P[78].node.startsWith('Turret')||axle.tris!==44)throw Error('another version of the model');
spin(turret,aboutY(-43.3*deg),ring);const trunnion=[...axle.mid];spin(gun,aboutX(24*deg),trunnion);
// front window shutters down on their hinges
spin(P.slice(177,179),aboutX(66*deg),[0,2.14,2.965]);
// wheels: one clean front one, turned for all eight
const tyres=P.filter(p=>p.tris===1564&&p.node.startsWith('Wheels')),hub=t=>P.filter(p=>p.node.startsWith('Wheels')&&p.mid[0]*t.mid[0]>0&&Math.abs(p.mid[0])>Math.abs(t.mid[0])*.93&&Math.hypot(p.mid[1]-t.mid[1],p.mid[2]-t.mid[2])<t.size[1]*.36),wheels=new Set(tyres.flatMap(hub));
const hull=P[78],shift=[0,-Math.min(...tyres.map(p=>p.lo[1])),-(Math.min(...P.slice(78).map(p=>p.lo[2]))+Math.max(...P.slice(78).map(p=>p.hi[2])))/2];
place(P,v=>v,SCALE,shift.map(x=>x*SCALE));const to=v=>v.map((x,k)=>(x+shift[k])*SCALE),A=to(ring),G=to(trunnion),round=v=>v.map(x=>+x.toFixed(4));
const first=tyres.filter(p=>p.mid[0]>0).sort((a,b)=>b.mid[2]-a.mid[2])[0],rest=P.slice(78).filter(p=>!wheels.has(p));
const rows=[2.539,.892,-1.093,-2.83].flatMap(z=>[1,-1].map(s=>round([s*first.mid[0],first.mid[1],(z+shift[2])*SCALE])));

const T={MetalBase:[0,0,.5,.5],Details:[.5,0,.5,.5],Wheels:[0,.5,.5,.5],Lights:[.5,.5,.5,.5]};
const nodes=[],add=async(name,list,target,at=[0,0,0],extras,error)=>nodes.push({name,at,extras,mesh:await geometry(list,{tiles:T,target,at,error})});
const half=g=>({...g,position:g.position.map((x,i)=>i%3===1?x:-x),normal:g.normal.map((x,i)=>i%3===1?x:-x)});
// several slimmed meshes as one; each may be moved
const join=list=>{const o={position:[],normal:[],uv:[],index:[],tris:0,error:0};for(const [g,at=[0,0,0]] of list){const n=o.position.length/3;for(let i=0;i<g.position.length;i++)o.position.push(g.position[i]+at[i%3]);for(const x of g.normal)o.normal.push(x);for(const x of g.uv)o.uv.push(x);for(const i of g.index)o.index.push(i+n);o.tris+=g.tris;o.error=Math.max(o.error,g.error)}return o};
const slim=(list,target,error=.004,at)=>geometry(list,{tiles:T,target,error,at}),big=p=>Math.max(...p.size);
// lib's simplifier guards normals and texture seams first; here the shape comes first, for round things and for far away
async function thin(list,target,at,weight=.1){const g=await geometry(list,{tiles:T,at}),n=g.position.length/3,a=new Float32Array(n*5);await MS.ready;for(let i=0;i<n;i++)a.set([...g.normal.slice(i*3,i*3+3),...g.uv.slice(i*2,i*2+2)],i*5);
 let index,error=.01;do{[index]=MS.simplifyWithAttributes(new Uint32Array(g.index),new Float32Array(g.position),3,a,5,[1,1,1,4,4].map(x=>x*weight*.1),null,target*3,error*=1.35,['ErrorAbsolute','Prune','Permissive'])}while(index.length/3>target*1.05&&error<.4);const map=new Map(),o={position:[],normal:[],uv:[],index:[],tris:index.length/3,error};
 for(const i of index){if(!map.has(i)){map.set(i,map.size);o.position.push(...g.position.slice(i*3,i*3+3));o.normal.push(...g.normal.slice(i*3,i*3+3));o.uv.push(...g.uv.slice(i*2,i*2+2))}o.index.push(map.get(i))}return o}
// The wheel is turned anew from the model's own section, as 85 small parts do not thin well. Tyre: [x,radius,u] and
// its texture round the tread [degrees,v]. Rim: [x,radius,radius on the texture] in three round islands of the atlas.
const section=[[-.218,.339,.062],[-.262,.455,.103],[-.234,.565,.131],[-.128,.674,.164],[0,.704,.189],[.128,.674,.215],[.234,.565,.249],[.262,.455,.277],[.218,.339,.316]];
const tread=[[-86,.023],[-72,.08],[-57,.131],[-44,.171],[-30,.209],[-19,.235],[-2,.276],[11,.308],[25,.341],[39,.372],[53,.403],[67,.436],[81,.467],[95,.498],[109,.529],[122,.559],[136,.592],[150,.623],[162,.649],[175,.68],[191,.718],[205,.753],[219,.787],[233,.825],[248,.867],[261,.911],[274,.967]];
const plate=P[736],mean=(x,r,cu,cv)=>{const q=plate.v.filter(q=>Math.abs((q.p[0]-first.mid[0])/SCALE-x)<.012&&Math.abs(Math.hypot(q.p[1]-first.mid[1],q.p[2]-first.mid[2])/SCALE-r)<.008&&Math.hypot(q.t[0]-cu,q.t[1]-cv)<.145);return [0,1].map(k=>q.reduce((s,e)=>s+e.t[k],0)/q.length)};
const outer=mean(.215,.34,.595,.72),face=mean(.18,.22,.87,.72),back=mean(-.2,.29,.405,.58);
function turned(profile,every,uv,smooth){const A=tread.filter((_,i)=>i%every===0||i===tread.length-1),o={position:[],normal:[],uv:[],index:[],error:0},[tx,ty,tw,th]=T.Wheels,n=A.length;
 const ring=([x,r,w],nx,nr)=>{const l=Math.hypot(nx,nr);for(const [d,v] of A){const a=d*deg,y=Math.sin(a),z=Math.cos(a),[s,t]=uv(w,a,v);o.position.push(x*SCALE,y*r*SCALE,z*r*SCALE);o.normal.push(nx/l,y*nr/l,z*nr/l);o.uv.push(tx+s*tw,ty+t*th)}};
 for(let i=1;i<profile.length;i++){const p=profile[i-1],q=profile[i],a=smooth&&profile[i-2]||p,b=smooth&&profile[i+1]||q,k=o.position.length/3;ring(p,a[1]-q[1],q[0]-a[0]);ring(q,p[1]-b[1],b[0]-p[0]);
  for(let j=1;j<n;j++){const e=k+j-1,g=e+n;if(p[1]>0)o.index.push(e,g,e+1);if(p[1]>0&&q[1]>0)o.index.push(e+1,g,g+1);else if(q[1]>0)o.index.push(e,g,g+1)}}
 o.tris=o.index.length/3;return o}
const tyre=(pick,every)=>turned(pick.map(i=>section[i]),every,(u,a,v)=>[u,v],true),island=(c,at,s)=>(w,a)=>[c[0]+w*Math.cos(at*deg+s*a),c[1]+w*Math.sin(at*deg+s*a)];
const tip=gun.reduce((a,p)=>p.hi[2]>a.hi[2]?p:a),end=tip.v.filter(q=>q.p[2]>tip.hi[2]-.02),muzzle=[0,1].map(k=>end.reduce((s,q)=>s+q.p[k],0)/end.length).concat(tip.hi[2]);
const arms=rest.filter(p=>p.node.startsWith('Wheels')),lamps=rest.filter(p=>p.mat==='Lights'),shell=rest.filter(p=>!arms.includes(p)&&!lamps.includes(p));
nodes.push({name:'body',at:[0,0,0],extras:{source:asset},mesh:join([[await slim(shell.filter(p=>big(p)>.03),8300)],[await thin(lamps,3300,undefined,.3)],[await slim(arms.filter(p=>big(p)>.05),1500)]])});
await add('turret',turret.filter(p=>!gun.includes(p)),2300,A);
await add('gun',gun,1700,G,{inTurret:round(G.map((x,k)=>x-A[k])),muzzle:round(muzzle.map((x,k)=>x-G[k]))},.0015);
nodes.push({name:'wheel',at:first.mid,mesh:join([[tyre([0,1,2,3,4,5,6,7,8],1)],[turned([[.218,.34,.131],[.2,.29,.106],[.092,.27,.071],[.092,.226,.059]],1,island(outer,48.7,-1))],[turned([[.092,.226,.13],[.18,.22,.088],[.195,.15,.064],[.2,.06,.024],[.206,0,0]],1,island(face,7.5,-1))],[turned([[-.1,0,0],[-.112,.21,.036],[-.15,.26,.055],[-.218,.34,.084]],2,island(back,-132.1,1))]]),extras:{wheels:rows,radius:+(first.size[1]/2).toFixed(4)}});
// far: the big shapes only, each part thinned by itself
const roll=join([[tyre([0,2,4,6,8],3)],[turned([[.218,.34,.131],[.14,.226,.059]],3,island(outer,48.7,-1))],[turned([[.14,.226,.088],[.2,0,0]],3,island(face,7.5,-1))]]),parts=[await thin([hull],600,undefined,.5),await thin(shell.filter(p=>p!==hull&&big(p)>.4&&p.tris<250&&Math.min(...p.size)<.45),330,undefined,.8),await thin([P[177]],22,undefined,.3),await thin([P[178]],22,undefined,.3),await thin(turret.filter(p=>!gun.includes(p)&&big(p)>.4),150,undefined,.3),await thin([P[77]],50)];
console.log('far parts',parts.map(p=>p.tris),'wheel',roll.tris);
nodes.push({name:'far',at:[0,0,0],mesh:join([...parts.map(p=>[p]),...rows.map(at=>[at[0]<0?half(roll):roll,at])])});

// in service: rust and dirt become paint of the same lightness, a little of the wear stays
const color=await atlas(m.images,T,{size:2048,quality:.8,edit:(r,g,b,a,u,v,m)=>{const L=.3*r+.59*g+.11*b,k=(p,l,keep,f=1)=>{const s=(.38+.62*Math.min(1.4,L/l))*f;return p.map((x,i)=>x*s*(1-keep)+[r,g,b][i]*keep*1.3).concat(255)},paint=[73,80,58];
 if(m==='Wheels'){if(u<.4||u>.47&&u<.6&&v<.5)return k([50,50,47],38,.12);return k([82,88,66],58,.12)}
 if(m==='Lights'&&(r>g*1.35&&r>70||Math.abs(r-b)<22&&L>75||L<32))return [Math.min(255,r*1.15),Math.min(255,g*1.15),Math.min(255,b*1.15),255];
 if(m==='Details'&&b>=g*.92&&L<62)return [r,g,b,255];
 return k(paint,m==='Lights'?66:m==='Details'?60:50,.16)}});
const normal=await atlas(m.images,T,{kind:'normal',quality:.84}),orm=await atlas(m.images,T,{kind:'orm',quality:.78,edit:(r,g,b,a,u,v,m)=>[r,m==='Wheels'?170+g*.25:145+g*.35,m==='Details'?b*.35:0,255]});
const pics={color,normal,orm},opts={asset,metalness:1};
// save() leaves every node at the middle of its mesh. Here each goes back to its own pivot, so that turning the node turns the part.
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function write(file,list){await save(file,list,pics,opts);const d=await io.read(file);
 for(const n of d.getRoot().listNodes()){const at=list.find(x=>x.name===n.getName()).at,t=n.getTranslation(),s=n.getScale()[0],a=n.getMesh().listPrimitives()[0].getAttribute('POSITION'),p=[];
  for(let i=0;i<a.getCount();i++)a.getElement(i,[]).forEach((x,k)=>p.push(x*s+t[k]-at[k]));const r=p.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  a.setArray(Int16Array.from(p,x=>Math.round(x/r*32767))).setNormalized(true);n.setTranslation(at).setScale([r,r,r])}
 await io.write(file,d)}
await write(out,nodes);
const whole=nodes.filter(n=>n.name!=='far').flatMap(n=>n.extras?.wheels?n.extras.wheels.map((at,i)=>({name:n.name+i,at,mesh:at[0]<0?half(n.mesh):n.mesh})):[n]);
if(near)await write(near,whole);if(far)await write(far,nodes.filter(n=>n.name==='far'));
console.log('btr',count(P),'->',whole.reduce((s,n)=>s+n.mesh.tris,0),nodes.map(n=>n.name+' '+n.mesh.tris+' e'+n.mesh.error.toFixed(3)+' '+n.at.map(x=>x.toFixed(3))).join(' | '),'muzzle',nodes[2].extras);await close();

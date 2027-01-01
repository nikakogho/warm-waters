import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Reuse the bilingual route atlas. At the centre door both faces remain
// legible from the standing camera when looking up from inside the coach.
function blinds(route){
 const uv=[],xyz=[],indices=[];
 for(const x of [-6,-2,2,6])for(const [z,w,h,y] of [[1.395,2.1,.206,3.114],[.91,1.68,.16,2.973],[-.91,1.68,.16,2.973]]){
  if(z>1.3&&Math.abs(x)>3)continue;
  const k=xyz.length/3,a=(z>1.3||z<0?1:-1)*w/2;
  xyz.push(x-a,y-h/2,z,x+a,y-h/2,z,x+a,y+h/2,z,x-a,y+h/2,z);
  uv.push(.002,.802,.998,.802,.998,.998,.002,.998);
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({map:route,toneMapped:false}));
 m.name='M1 roller blinds';return m
}

function rollingStock(group,parts){
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.46});
 const wheels=new T.InstancedMesh(parts.wheel(),metal,24),bogies=new T.InstancedMesh(parts.lineBogie(),metal,6);
 const light=new T.Mesh(parts.lamps(),new T.MeshBasicMaterial({color:0xfff5c2,toneMapped:false}));
 light.position.set(20,-.945,0);
 group.add(wheels,bogies,light);
 const mx=new T.Matrix4(),axes=[];
 for(const center of [-16,2,20])for(const k of [-1,1]){
  const x=center+k*5.97;
  bogies.setMatrixAt(axes.length/4,mx.makeTranslation(x,-.84,0));
  for(const a of [-1,1])for(const side of [-1,1])axes.push([x+1.11*a,-.304,side*.77])
 }
 let last;
 function roll(x){
  if(last===x)return;
  mx.makeRotationZ(-x/.376);
  for(let i=0;i<axes.length;i++)wheels.setMatrixAt(i,mx.setPosition(...axes[i]));
  wheels.instanceMatrix.needsUpdate=true;last=x
 }
 roll(0);
 return {roll,dispose(){
  wheels.dispose();bogies.dispose();wheels.geometry.dispose();bogies.geometry.dispose();
  light.geometry.dispose();light.material.dispose();metal.dispose()
 }}
}

// Real carriage doors open along x on the +Z side only. The door centred
// at -2 lines up with x=0 in the platform simulation. The passenger crosses
// to the clear aisle, away from the centre stanchion at local x=0.
export function passengerSet(kit,route){
 const group=new T.Group(),leaves=[],signs=blinds(route);
 group.name='R46 passenger consist';
 const template=new T.Group();
 const trim=[];
 for(const x of [-6,-2,2,6]){
  trim.push(new T.BoxGeometry(1.11,.05,.23).translate(x,1.014,1.445));
  if(Math.abs(x)<3)trim.push(new T.BoxGeometry(2.146,.247,.186).translate(x,3.114,1.298));
  for(const j of [-1,1])trim.push(new T.BoxGeometry(1.74,.205,.14).translate(x,2.98,j*.986))
 }
 const frame=new T.Mesh(mergeGeometries(trim),new T.MeshStandardMaterial({color:0x453d2b,roughness:.57,metalness:.33}));
 frame.name='Platform sills and destination frames';template.add(frame);
 for(const [key,part] of Object.entries(kit)){
  if(!part?.isMesh)continue;
  if(key.startsWith('glass')){
   part.material.color.setHex(0x314553);part.material.opacity=.21;part.material.forceSinglePass=true
  }else if(key==='body'||key==='roof'||key==='doors'||key==='left0'||key==='right0')kit.enamel?.(part.material)
 }
 for(const id of ['body','roof','interior','glass','doors'])template.add(kit[id].clone());
 template.add(signs);
 // Merge all four leaves that share a material and direction. The three
 // coaches then share these four buffers and all static surfaces.
 const sliding=[];
 for(const [id,dir] of [['left',-1],['glassLeft',-1],['right',1],['glassRight',1]]){
  const geometry=mergeGeometries([0,1,2,3].map(i=>kit[id+i].geometry));
  const leaf=new T.Mesh(geometry,kit[id+'0'].material);
  leaf.userData.slide=dir;leaf.name=id;
  template.add(leaf);sliding.push(geometry)
 }
 for(const j of [-1,0,1]){
  const car=j===0?template:template.clone();
  car.position.set(j*18+2,-.945,0);group.add(car);
  for(const leaf of car.children)if(leaf.userData.slide)leaves.push({leaf,dir:leaf.userData.slide})
 }
 const ambient=new T.HemisphereLight(0xfff3dc,0x8197b7,1.88);
 const top=new T.DirectionalLight(0xffefd0,1.62);
 top.position.set(4,7,6);
 group.add(ambient,top,top.target);
 const rolling=kit.wheel&&rollingStock(group,kit);
 return {group,roll:rolling?.roll,
  open(aperture){for(const {leaf,dir} of leaves)leaf.position.x=dir*.565*aperture},
  dispose(){
   rolling?.dispose();group.removeFromParent();signs.geometry.dispose();signs.material.dispose();
   frame.geometry.dispose();frame.material.dispose();for(const g of sliding)g.dispose();
   kit.dispose()
  }
 }
}

async function read(){
 const [{loadR46},{wheel,lamps},{lineBogie},{enamel}]=await Promise.all([
  import('./r46.js'),import('../city/line-train-art.js'),import('../city/line-bogie.js'),import('../city/line-r46.js')
 ]);
 return Object.assign(await loadR46(true),{wheel,lamps,lineBogie,enamel})
}

// Acquire on entry only. Once an approaching fallback is visible, keep that
// same silhouette, doorway and seat layout until the whole journey ends.
export function passengerFleet(train,route,load=read){
 const fallback=train.children.slice();
 let pending,active,locked=false,aperture=0,started;
 function acquire(){
  if(pending)return pending;
  started=performance.now();
  const request=load().then(kit=>{
   if(pending!==request||locked){kit.dispose();return false}
   try{active=passengerSet(kit,route)}
   catch(error){kit.dispose();throw error}
   active.open(aperture);
   for(const m of fallback)m.visible=false;
   train.visible=true;train.add(active.group);train.userData.r46=true;
   return true
  }).catch(error=>{
   if(pending===request){train.visible=true;locked=true}
   console.warn('R46 unavailable, using reserve train',error.message);return false
  });
  return pending=request
 }
 function release(){
  train.visible=true;pending=null;locked=false;aperture=0;
  if(!active)return;
  active.dispose();active=null;train.userData.r46=false;
  for(const m of fallback)m.visible=true
 }
 function present(){
  if(active){active.roll?.(train.position.x);return true}
  if(locked||!pending)return true;
  if(train.position.x< -32){train.visible=false;return true}
  train.visible=true;
  // Returning from the track access opens directly onto a stationary train.
  // Give the local asset a short opportunity to load behind the dark portal.
  if(performance.now()-started<500)return false;
  locked=true;return true
 }
 return {acquire,release,present,open(q){aperture=q;active?.open(q)}}
}

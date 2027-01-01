// Active line R46. Alex Murias (Xlay3D), CC BY 4.0.
// See docs/changes/metro-fittings.md.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {occupantTorso,occupantHead,DRIVERS,NECK} from '../vehicles/occupant.js';

const centers=[-18,0,18];

// The two roof halves in the fixed-door asset stop at -3 and +6 mm.
function sealRoof(geo){
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i);
  if(Math.abs(x)<.01)p.setX(i,x>0?-.002:.002)
 }
 p.needsUpdate=true
}

function operator(){
 const d={...DRIVERS[0],coat:0x274151,hat:0x183043,collar:0xb2a690};
 const body=occupantTorso(d,[0,0,0],[0,.417,.52]);
 const head=occupantHead(d).translate(...NECK);
 const geo=mergeGeometries([body,head]).rotateY(Math.PI/2);
 body.dispose();head.dispose();
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,color:0xc4c0b5,side:T.DoubleSide}));
 m.name='Work train operator';m.visible=false;
 return m
}

// Tint over the original wear and panel lines in local coach coordinates.
const enamelCode=`
 vec3 r46Enamel(vec3 p){
  float y=p.y;
  vec3 teal=vec3(.049,.37,.48),steel=vec3(.65,.78,.81);
  vec3 coat=mix(vec3(.26,.29,.32),teal,smoothstep(.86,.92,y));
  coat=mix(coat,steel,smoothstep(1.805,1.818,y));
  float cab=smoothstep(8.12,8.34,abs(p.x));
  float surround=smoothstep(1.82,1.84,y)*(1.-smoothstep(2.975,2.99,y));
  coat=mix(coat,vec3(.055,.116,.16),surround*cab);
  coat=mix(coat,teal,smoothstep(3.03,3.04,y)*(1.-smoothstep(3.155,3.17,y)));
  coat=mix(coat,vec3(.38,.44,.47),smoothstep(3.32,3.63,y));
  float belt=1.-smoothstep(.027,.039,abs(y-1.771));
  return mix(coat,vec3(1.54,.81,.25),belt);
 }
`;

export function enamel(material){
 material.onBeforeCompile=shader=>{
  const decl='varying vec3 r46Pos;\n';
  shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nr46Pos=position;');
  shader.fragmentShader=decl+enamelCode+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=r46Enamel(r46Pos);\n#include <opaque_fragment>');
 };
 material.customProgramCacheKey=()=>'r46-enamel';
 material.needsUpdate=true;
 return material
}

// Fixed utility strips six metres apart, reflected on the moving panels.
function surface(m,kind){
 const glass=kind==='glass',inside=kind==='interior';
 const mat=new T.MeshBasicMaterial({
  color:m.color??0xffffff,map:m.map??null,vertexColors:!!m.vertexColors,
  side:glass?T.DoubleSide:m.side,transparent:glass,opacity:glass ? .56 : 1,
  depthWrite:!glass,alphaTest:glass?0:(m.alphaTest||0),toneMapped:false
 });
 mat.forceSinglePass=true;
 mat.customProgramCacheKey=()=>glass?'line-window':inside?'line-cabin':'line-steel';
 mat.onBeforeCompile=shader=>{
  const decl='varying vec3 railWorld,railNormal,railLocal;\n';
  shader.vertexShader=decl+shader.vertexShader.replace('#include <project_vertex>',`
   railLocal=transformed;
   railWorld=(modelMatrix*instanceMatrix*vec4(railLocal,1.)).xyz;
   mat3 axis=mat3(instanceMatrix);
   vec3 den=vec3(dot(axis[0],axis[0]),dot(axis[1],axis[1]),dot(axis[2],axis[2]));
   railNormal=mat3(modelMatrix)*axis*(normal/max(den,vec3(.000001)));
   #include <project_vertex>`);
  shader.fragmentShader=decl+enamelCode+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 n=normalize(railNormal),v=normalize(cameraPosition-railWorld);
   vec3 r=reflect(-v,n);
   float falloff=abs(mod(railWorld.x,6.)-3.);
   float pulse=1.-smoothstep(.78,2.92,falloff);
   float strip=(1.-smoothstep(1.50,1.87,abs(mod(railWorld.x+3.4*r.x,6.)-3.)))
     *(1.-smoothstep(.023,.08,abs(r.y-.53)));
   float edge=1.-abs(dot(n,v));
   vec3 amber=vec3(1.,.88,.69);
   ${glass?`
    outgoingLight=vec3(.012,.032,.047)+amber*strip*.54+vec3(.046,.069,.091)*edge;
    diffuseColor.a=min(.96,.56+.34*strip+.24*edge*edge);
   `:inside?`
    outgoingLight*=vec3(1.,.93,.79)*(.28+.27*smoothstep(.9,2.75,railLocal.y));
   `:`
    float h=smoothstep(.54,2.48,railLocal.y);
    float irradiance=.19+.24*h+.32*pulse+.17*n.y;
    outgoingLight*=max(.105,irradiance)*r46Enamel(railLocal);
    outgoingLight+=amber*(.12*strip+.013*edge)*h;
   `}
   #include <opaque_fragment>`);
 };
 return mat
}

// Share the kit's mesh buffers and textures. Hide distant interiors per car,
// retaining the full exterior silhouette and the mission's coach markings.
export function mountR46(root,kit){
 const names=['body','doors','roof','interior','glass'];
 for(const name of names)if(!kit[name]?.isMesh)throw new Error('Missing R46 '+name);
 sealRoof(kit.roof.geometry);
 const pieces=[];
 let cabin,shown=7;
 for(const name of names){
  const part=kit[name];
  part.updateMatrix();
  const mesh=new T.InstancedMesh(part.geometry,surface(part.material,name),3);
  mesh.name='R46 work train '+name;
  const poses=centers.map((x,i)=>new T.Matrix4().makeRotationY(i===0?Math.PI:0).setPosition(x,0,0).multiply(part.matrix));
  poses.forEach((m,i)=>mesh.setMatrixAt(i,m));
  mesh.computeBoundingSphere();
  if(name==='interior')cabin={mesh,poses};
  pieces.push(mesh)
 }
 root.add(...pieces);root.userData.r46=true;
 let driver;
 function update(p,direction=1){
  if(!p)return;
  let mask=0;
  const x=p.x-root.position.x,z=p.z-root.position.z;
  const lead=direction<0?-1:1;
  if((x-lead*25.56)**2+(z-lead*.85)**2<32**2){
   if(!driver){driver=operator();root.add(driver)}
   driver.visible=true;driver.rotation.y=lead<0?Math.PI:0;
   driver.position.set(lead*25.56,1.49,lead*.85)
  }else if(driver)driver.visible=false;
  for(let i=0;i<3;i++)if((x-centers[i])**2+z*z<46**2)mask|=1<<i;
  if(mask===shown)return;
  shown=mask;
  const {mesh,poses}=cabin;
  mesh.count=0;
  for(let i=0;i<3;i++)if(mask&(1<<i))mesh.setMatrixAt(mesh.count++,poses[i]);
  mesh.instanceMatrix.needsUpdate=true;
  mesh.visible=!!mask
 }
 function dispose(){
  root.userData.r46=false;
  if(driver){driver.removeFromParent();driver.geometry.dispose();driver.material.dispose()}
  for(const m of pieces){m.removeFromParent();m.dispose();m.material.dispose()}
  kit.dispose()
 }
 return {update,dispose}
}

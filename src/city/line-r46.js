// Active line R46. Alex Murias (Xlay3D), CC BY 4.0.
// See docs/changes/metro-fittings.md.
import * as T from 'three';

const centers=[-18,0,18];

// Fixed utility strips six metres apart, reflected on the moving panels.
function surface(m,kind){
 const glass=kind==='glass',inside=kind==='interior';
 const mat=new T.MeshBasicMaterial({
  color:m.color??0xffffff,map:m.map??null,vertexColors:!!m.vertexColors,
  side:glass?T.DoubleSide:m.side,transparent:glass,opacity:glass ? .24 : 1,
  depthWrite:!glass,alphaTest:glass?0:(m.alphaTest||0),toneMapped:false
 });
 mat.forceSinglePass=true;
 mat.customProgramCacheKey=()=>glass?'line-window':inside?'line-cabin':'line-steel';
 mat.onBeforeCompile=shader=>{
  const decl='varying vec3 railWorld,railNormal,railLocal;\n';
  shader.vertexShader=decl+shader.vertexShader.replace('#include <project_vertex>',`
   railLocal=(instanceMatrix*vec4(transformed,1.)).xyz;
   railWorld=(modelMatrix*vec4(railLocal,1.)).xyz;
   mat3 axis=mat3(instanceMatrix);
   vec3 den=vec3(dot(axis[0],axis[0]),dot(axis[1],axis[1]),dot(axis[2],axis[2]));
   railNormal=mat3(modelMatrix)*axis*(normal/max(den,vec3(.000001)));
   #include <project_vertex>`);
  shader.fragmentShader=decl+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 n=normalize(railNormal),v=normalize(cameraPosition-railWorld);
   vec3 r=reflect(-v,n);
   float falloff=abs(mod(railWorld.x,6.)-3.);
   float pulse=1.-smoothstep(.78,2.92,falloff);
   float strip=(1.-smoothstep(1.50,1.87,abs(mod(railWorld.x+3.4*r.x,6.)-3.)))
     *(1.-smoothstep(.023,.08,abs(r.y-.53)));
   float edge=1.-abs(dot(n,v));
   vec3 amber=vec3(1.,.88,.69);
   ${glass?`
    outgoingLight=vec3(.043,.088,.117)+amber*strip*.84+vec3(.14,.19,.23)*edge;
    diffuseColor.a=.22+.53*strip+.28*edge*edge;
   `:inside?`
    outgoingLight*=vec3(1.,.93,.79)*(.71+.26*smoothstep(.9,2.75,railLocal.y));
   `:`
    float h=smoothstep(.54,2.48,railLocal.y);
    float irradiance=.36+.31*h+.24*pulse+.12*n.y;
    outgoingLight*=irradiance*vec3(.97,.99,1.);
    outgoingLight+=amber*(.19*strip+.032*edge)*h;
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
 function update(p){
  if(!p)return;
  let mask=0;
  const x=p.x-root.position.x,z=p.z-root.position.z;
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
  for(const m of pieces){m.removeFromParent();m.dispose();m.material.dispose()}
  kit.dispose()
 }
 return {update,dispose}
}

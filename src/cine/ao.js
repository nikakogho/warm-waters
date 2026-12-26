// Half-resolution ambient occlusion straight from the depth buffer (no extra geometry pass). Grounds props, steps and people.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const AO=n=>`uniform sampler2D tD;uniform vec2 px,nf,tn;varying vec2 vUv;
float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
float Z(vec2 u){return lin(texture2D(tD,u).x);}
vec3 V(vec2 u,float z){return vec3((u*2.-1.)*tn*z,-z);}
void main(){float d=texture2D(tD,vUv).x,z=lin(d);if(d>=.99999||d<.042||z>90.){gl_FragColor=vec4(1.,min(z,250.)/250.,0.,1.);return;}
 vec3 p=V(vUv,z);vec2 o=px;float zl=Z(vUv-vec2(o.x,0)),zr=Z(vUv+vec2(o.x,0)),zd=Z(vUv-vec2(0,o.y)),zu=Z(vUv+vec2(0,o.y));
 vec3 dx=abs(zr-z)<abs(z-zl)?V(vUv+vec2(o.x,0),zr)-p:p-V(vUv-vec2(o.x,0),zl);vec3 dy=abs(zu-z)<abs(z-zd)?V(vUv+vec2(0,o.y),zu)-p:p-V(vUv-vec2(0,o.y),zd);
 vec3 n=normalize(cross(dx,dy));float R=clamp(.55+z*.02,.55,1.6);vec2 rad=min(R/(z*tn)*.5,vec2(.16,.22));
 float a0=6.2831853*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),s=0.;
 for(int i=0;i<${n};i++){float k=(float(i)+.5)/${n}.,a=a0+float(i)*2.3999632;vec2 u=vUv+vec2(cos(a),sin(a))*rad*k;float sd=texture2D(tD,u).x;if(sd<.042)continue;vec3 q=V(u,lin(sd))-p;float l=length(q)+1e-4;
  s+=max(0.,dot(q/l,n)-.10-.0006*z/l)*(1.-smoothstep(R*.55,R*1.5,l));}
 float ao=clamp(1.-s*2.5/${n}.,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(45.,90.,z)),min(z,250.)/250.,0.,1.);}`;
const BL=`uniform sampler2D t;uniform vec2 px;varying vec2 vUv;void main(){vec2 c=texture2D(t,vUv).xy;float s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 q=texture2D(t,vUv+vec2(x,y)*px).xy;float k=max(.001,1.-abs(q.y-c.y)*max(60.,250./(1.+c.y*200.)));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`;
export function createAO(taps){
 const o={type:THREE.HalfFloatType,format:THREE.RGFormat,depthBuffer:false},a=new THREE.WebGLRenderTarget(4,4,o),b=new THREE.WebGLRenderTarget(4,4,o);
 const U={tD:{value:null},px:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2()},tn:{value:new THREE.Vector2()}},B={t:{value:a.texture},px:{value:new THREE.Vector2()}};
 const q=new FullScreenQuad(new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:AO(taps),depthTest:false,depthWrite:false})),r=new FullScreenQuad(new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:BL,depthTest:false,depthWrite:false}));q.material.uniforms=U;r.material.uniforms=B;
 return{texture:b.texture,size(w,h){w=Math.max(1,w>>1);h=Math.max(1,h>>1);a.setSize(w,h);b.setSize(w,h);U.px.value.set(1/w,1/h);B.px.value.set(1/w,1/h)},
  render(R,depth,cam){U.tD.value=depth;U.nf.value.set(cam.near,cam.far);const t=Math.tan(cam.fov*Math.PI/360)/cam.zoom;U.tn.value.set(t*cam.aspect,t);R.setRenderTarget(a);q.render(R);R.setRenderTarget(b);r.render(R)},
  dispose(){a.dispose();b.dispose();q.dispose();r.dispose();q.material.dispose();r.material.dispose()}}}

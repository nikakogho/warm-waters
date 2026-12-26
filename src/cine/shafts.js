// Half-resolution volumetric sunlight: marches the view ray through the shadow cascades with drifting, height-dependent haze.
// rgb = light added, a = extra transmittance (thin fog banks low over the river and the stream gorge).
import * as THREE from 'three';
import {pass,target,LIN} from './fsq.js';
import {glsl,uniforms} from './gi.js';
import {SUNG,LOOK} from './look.js';
const FS=`uniform sampler2D tD;uniform mat4 invVP;uniform vec3 eye;uniform float time,K;uniform vec3 sunC;${LIN}${glsl}
float vh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(vh(p),vh(p+vec3(1,0,0)),f.x),mix(vh(p+vec3(0,1,0)),vh(p+vec3(1,1,0)),f.x),f.y),mix(mix(vh(p+vec3(0,0,1)),vh(p+vec3(1,0,1)),f.x),mix(vh(p+vec3(0,1,1)),vh(p+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float d=textureLod(tD,vUv,0.).x;vec4 q=invVP*vec4(vUv*2.-1.,1.,1.);vec3 rd=normalize(q.xyz/q.w-eye);
 float z=d<.042?200.:lin(d);vec4 q0=invVP*vec4(0.,0.,1.,1.);float len=min(d>=.99999?150.:z/max(dot(rd,normalize(q0.xyz/q0.w-eye)),.2),150.);
 float g=dot(rd,${SUNG}),ph=.62*(1.-.49)/pow(1.49-1.4*g,1.5)*.0796+.38*(1.-.04)/pow(1.04-.4*g,1.5)*.0796;
 float j=cineIGN(gl_FragCoord.xy+3.),T=1.,pt=0.;vec3 L=vec3(0.),amb=cineSky(vec3(0.,1.,0.))/3.14159;
 for(int i=0;i<STEPS;i++){float k=(float(i)+j)/float(STEPS),t=len*k*sqrt(k)+.05,dt=len*(1.5*sqrt(k)+.02)/float(STEPS);vec3 p=eye+rd*t;
  float ns=vn(p*vec3(.07,.13,.07)-vec3(time*.11,0.,-time*.05));ns=ns*.65+.35*vn(p*vec3(.21,.33,.21)-vec3(time*.24,time*.03,0.));
  float hz=.0004*(.45+1.1*ns)*exp(-max(p.y-6.,0.)*.022),bank=.010*smoothstep(.50,.85,ns)*(1.-smoothstep(-8.,1.5,p.y));
  float v=cineSunVis(p),s=hz+bank;L+=T*dt*(s*v*ph*sunC+bank*amb*.9);T*=exp(-bank*dt);}
 gl_FragColor=vec4(L*K,mix(1.,T,K));}`;
export function createShafts(steps){const a=target(),v=()=>({value:new THREE.Vector2()});
 const P=pass(FS,{...uniforms,tD:{value:null},invVP:{value:new THREE.Matrix4()},eye:{value:new THREE.Vector3()},time:{value:0},K:{value:1},sunC:{value:new THREE.Vector3(...LOOK.shaft)},nf:v()},{STEPS:steps});
 return{texture:a.texture,u:P.u,size(w,h){a.setSize(Math.max(1,w>>1),Math.max(1,h>>1))},
  render(R,depth,cam,invVP,time){const u=P.u;u.tD.value=depth;u.nf.value.set(cam.near,cam.far);u.invVP.value.copy(invVP);u.eye.value.setFromMatrixPosition(cam.matrixWorld);u.time.value=time;P.render(R,a)},dispose(){a.dispose();P.dispose()}}}

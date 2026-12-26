// Sky is baked once into a texture (rich clouds at no per-frame cost), shown on a dome, and turned into an environment map.
import * as THREE from 'three';
import {HAZE,SUN,SUNG,FOG} from './look.js';
const FS=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
// texture: u = azimuth, v = sqrt(elevation) so the horizon gets most of the pixels
const BAKE=`varying vec2 vP;${HAZE}
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(p),h(p+vec3(1,0,0)),f.x),mix(h(p+vec3(0,1,0)),h(p+vec3(1,1,0)),f.x),f.y),mix(mix(h(p+vec3(0,0,1)),h(p+vec3(1,0,1)),f.x),mix(h(p+vec3(0,1,1)),h(p+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=p*2.03+vec3(7.1,3.7,1.9);a*=.5;}return s;}
float cl(vec2 q,out float edge){ // long wind-drawn banks
 vec2 w=q+.55*vec2(fbm(vec3(q*.7,1.)),fbm(vec3(q*.7,9.)));float a=fbm(vec3(w.x*.55+w.y*.2,w.y*1.35-w.x*.35,3.));
 float b=fbm(vec3(q*.22+4.,7.));edge=a+b*.45;return smoothstep(.68,1.0,edge);}
void main(){
 float az=vP.x*6.2831853,e=vP.y*vP.y*1.5707963;vec3 d=vec3(sin(az)*cos(e),sin(e),-cos(az)*cos(e));
 vec3 S=${SUNG};float g=max(dot(d,S),0.),y=d.y;
 vec3 zen=mix(vec3(.075,.17,.40),vec3(.13,.24,.45),smoothstep(-.6,1.,dot(normalize(d.xz+1e-4),normalize(S.xz))));
 vec3 mid=mix(vec3(.26,.42,.68),vec3(.74,.42,.30),smoothstep(-.4,.9,dot(normalize(d.xz+1e-4),normalize(S.xz))));
 vec3 c=mix(cineHaze(vec3(d.x,0.,d.z)),mid,smoothstep(.0,.26,y));c=mix(c,zen,smoothstep(.12,.72,y));
 c+=vec3(1.4,.62,.20)*(.28*pow(g,7.)+.55*pow(g,60.));
 // high cirrus + mid clouds, lit from below-side by the low sun
 vec2 q=d.xz/(y+.09);float ed,ed2;float k=cl(q*.55,ed);float k2=cl(q*.55+normalize(S.xz)*.11,ed2);
 float lit=clamp(.5+(ed-ed2)*5.,0.,1.);
 vec3 shade=mix(vec3(.34,.36,.50),vec3(.62,.44,.42),pow(g,1.5));vec3 light=mix(vec3(1.05,.74,.60),vec3(2.1,1.15,.55),pow(g,2.));
 vec3 cc=mix(shade,light,lit*(.45+.55*(1.-smoothstep(.75,1.25,ed))));
 float fade=smoothstep(.015,.16,y);c=mix(c,cc,k*.82*fade);
 float ci=smoothstep(.50,.85,fbm(vec3(q.x*.9+q.y*.5,q.y*2.6-q.x*1.1,5.)))*.35*fade;c=mix(c,light*1.02,ci*(1.-k));
 gl_FragColor=vec4(c,1.);}`;
const DOME=`uniform sampler2D map;uniform float sunK;uniform float warm;varying vec3 vD;
void main(){vec3 d=normalize(vD),S=${SUNG};float e=asin(clamp(d.y,0.,1.));
 float u=atan(d.x,-d.z)/6.2831853;vec2 uv=vec2(fract(u),sqrt(e/1.5707963));
 vec2 fu=vec2(u,uv.y);vec2 gx=dFdx(fu),gy=dFdy(fu);if(abs(gx.x)>.5)gx.x-=sign(gx.x);if(abs(gy.x)>.5)gy.x-=sign(gy.x);
 vec3 c=textureGrad(map,uv,gx,gy).rgb;float a=acos(clamp(dot(d,S),-1.,1.));
 c+=vec3(1.,.80,.50)*sunK*(16.*smoothstep(.0135,.0100,a)+.9*exp(-a*26.));
 c*=mix(vec3(1.),vec3(1.16,1.0,.88),warm);gl_FragColor=vec4(c,1.);}`;
export function createSky(ctx,bg){
 const R=ctx.renderer,rt=new THREE.WebGLRenderTarget(4096,1024,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,generateMipmaps:false});
 const cam=new THREE.Camera(),q=new THREE.Mesh(FS,new THREE.ShaderMaterial({vertexShader:'varying vec2 vP;void main(){vP=position.xy*.5+.5;gl_Position=vec4(position,1.);}',fragmentShader:BAKE,depthTest:false,depthWrite:false,toneMapped:false}));q.frustumCulled=false;
 const s=new THREE.Scene();s.add(q);const bake=()=>{const o=R.getRenderTarget();R.setRenderTarget(rt);R.render(s,cam);R.setRenderTarget(o)};bake();
 const U={map:{value:rt.texture},sunK:{value:1},warm:{value:0}};
 const mk=()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({uniforms:{},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(position*4000.),1.);gl_Position=p.xyww;}',fragmentShader:DOME,side:THREE.BackSide,depthWrite:false,depthTest:false,toneMapped:false}));m.material.uniforms=U;m.frustumCulled=false;m.renderOrder=-1000;return m};
 const dome=mk();bg.add(dome);
 // environment for standard materials (sky without the sun disc, warm ground bounce)
 const es=new THREE.Scene(),ed=mk();ed.material.uniforms={map:{value:rt.texture},sunK:{value:0},warm:{value:0}};
 ed.material.vertexShader='varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position*50.,1.);}';es.add(ed);
 const gnd=new THREE.Mesh(new THREE.CircleGeometry(49,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(.34,.25,.18),toneMapped:false}));gnd.position.y=-1.5;es.add(gnd);
 const pm=new THREE.PMREMGenerator(R),env=pm.fromScene(es,.02,.1,100).texture;pm.dispose();
 ctx.scene.environment=env;ctx.scene.environmentIntensity=.55;bg.environment=null;
 ctx.scene.background=null;ctx.scene.fog=new THREE.FogExp2(0x9fa3b5,FOG);bg.fog=ctx.scene.fog;
 R.domElement.addEventListener('webglcontextrestored',()=>setTimeout(bake));
 return{uniforms:U,env}}

// One shadow-casting sun that follows the action, plus sky/ground bounce. Same colours light the backdrop scene.
export function createLights(ctx,bg){
 const col=new THREE.Color(1,.71,.42),sun=new THREE.DirectionalLight(col,6.2),hemi=new THREE.HemisphereLight(new THREE.Color(.62,.76,1),new THREE.Color(.62,.44,.30),1.75);
 const fill=new THREE.DirectionalLight(new THREE.Color(.55,.68,1),.55);fill.position.set(-SUN.x,.7,-SUN.z); // sky-side fill gives shadowed walls some modelling
 sun.castShadow=true;ctx.scene.add(sun,sun.target,hemi,fill);
 const s2=new THREE.DirectionalLight(col,5.4),h2=hemi.clone();s2.position.copy(SUN);bg.add(s2,h2);
 const sh=sun.shadow;sh.bias=-.00025;sh.normalBias=.045;sh.radius=2.2;
 const mine=new Set([sun,hemi,fill]),Z=new THREE.Vector3(0,1,0),r=new THREE.Vector3().crossVectors(Z,SUN).normalize(),u=new THREE.Vector3().crossVectors(SUN,r),c=new THREE.Vector3();let ext=0;
 const L={sun,hemi,fill,mine,base:{sun:6.2,hemi:1.75,fill:.55},
  size(n){if(sh.mapSize.x===n)return;sh.mapSize.set(n,n);sh.map?.dispose();sh.map=null},
  // centre: what to keep shadowed; e: half extent in metres
  follow(p,e){if(ext!==e){ext=e;const k=sh.camera;k.left=k.bottom=-e;k.right=k.top=e;k.near=1;k.far=420;k.updateProjectionMatrix()}
   const t=2*e/sh.mapSize.x,a=Math.round(p.dot(r)/t)*t,b=Math.round(p.dot(u)/t)*t,d=p.dot(SUN);c.copy(r).multiplyScalar(a).addScaledVector(u,b).addScaledVector(SUN,d);
   sun.target.position.copy(c);sun.position.copy(c).addScaledVector(SUN,240)},
  warm(k){sun.intensity=L.base.sun*(1+.22*k);s2.intensity=5.4*(1+.22*k);hemi.intensity=L.base.hemi*(1+.1*k)},
  claim(){ctx.scene.traverse(o=>{if((o.isDirectionalLight||o.isHemisphereLight||o.isAmbientLight)&&!mine.has(o)){o.visible=false;o.castShadow=false}});ctx.scene.background=null}};
 return L}

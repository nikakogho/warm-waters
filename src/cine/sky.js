// Sky is baked once into a texture (rich clouds at no per-frame cost), shown on a dome, and turned into an environment map.
import * as THREE from 'three';
import {HAZE,SUN,SUNG,FOG} from './look.js';
import {createCascades} from './csm.js';
import {uniforms} from './gi.js';
const FS=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
// texture: u = azimuth, v = sqrt(elevation) so the horizon gets most of the pixels
const BAKE=`varying vec2 vP;uniform sampler2D clouds;uniform float has;${HAZE}
void main(){
 float az=vP.x*6.2831853,e=vP.y*vP.y*1.5707963;vec3 d=vec3(sin(az)*cos(e),sin(e),-cos(az)*cos(e));
 vec3 S=${SUNG};float g=max(dot(d,S),0.),y=d.y,sd=dot(normalize(d.xz+1e-4),normalize(S.xz));
 vec3 zen=mix(vec3(.085,.17,.36),vec3(.13,.22,.40),smoothstep(-.6,1.,sd));
 vec3 mid=mix(vec3(.27,.41,.62),vec3(.76,.47,.32),smoothstep(-.4,.9,sd));
 vec3 c=mix(cineHaze(vec3(d.x,0.,d.z)),mid,smoothstep(.0,.24,y));c=mix(c,zen,smoothstep(.10,.75,y));
 c+=vec3(1.40,.74,.30)*(.24*pow(g,6.)+.42*pow(g,60.));
 vec3 t=texture2D(clouds,vP).rgb;float a=t.r*has*smoothstep(.0,.10,y);
 vec3 sun=mix(vec3(1.50,.88,.55),vec3(1.9,1.10,.55),pow(g,4.))*t.g*1.6,amb=mix(vec3(.33,.38,.52),vec3(.52,.42,.42),pow(g,2.))*(.45+.75*t.b);
 c=mix(c,sun+amb,a);gl_FragColor=vec4(c,1.);}`;
const DOME=`uniform sampler2D map;uniform float sunK;uniform float warm;varying vec3 vD;
void main(){vec3 d=normalize(vD),S=${SUNG};float e=asin(clamp(d.y,0.,1.));
 float u=atan(d.x,-d.z)/6.2831853;vec2 uv=vec2(fract(u),sqrt(e/1.5707963));
 vec2 fu=vec2(u,uv.y);vec2 gx=dFdx(fu),gy=dFdy(fu);if(abs(gx.x)>.5)gx.x-=sign(gx.x);if(abs(gy.x)>.5)gy.x-=sign(gy.x);
 vec3 c=textureGrad(map,uv,gx,gy).rgb;float a=acos(clamp(dot(d,S),-1.,1.));
 c+=vec3(1.,.88,.72)*sunK*(26.*smoothstep(.0105,.0080,a)+.8*exp(-a*24.));
 c*=mix(vec3(1.),vec3(1.12,1.0,.90),warm);gl_FragColor=vec4(c,1.);}`;
export function createSky(ctx,bg,clouds){
 const R=ctx.renderer,rt=new THREE.WebGLRenderTarget(4096,1024,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,generateMipmaps:false});
 const cu={clouds:{value:clouds},has:{value:clouds?1:0}},cam=new THREE.Camera(),q=new THREE.Mesh(FS,new THREE.ShaderMaterial({vertexShader:'varying vec2 vP;void main(){vP=position.xy*.5+.5;gl_Position=vec4(position,1.);}',uniforms:cu,fragmentShader:BAKE,depthTest:false,depthWrite:false,toneMapped:false}));q.frustumCulled=false;
 const s=new THREE.Scene();s.add(q);const bake=()=>{const o=R.getRenderTarget();R.setRenderTarget(rt);R.render(s,cam);R.setRenderTarget(o)};bake();
 const U={map:{value:rt.texture},sunK:{value:1},warm:{value:0}};
 const mk=()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({uniforms:{},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(position*4000.),1.);gl_Position=p.xyww;}',fragmentShader:DOME,side:THREE.BackSide,depthWrite:false,depthTest:false,toneMapped:false}));m.material.uniforms=U;m.frustumCulled=false;m.renderOrder=-1000;return m};
 const dome=mk();bg.add(dome);
 // environment for standard materials (sky without the sun disc, warm ground bounce)
 const es=new THREE.Scene(),ed=mk();ed.material.uniforms={map:{value:rt.texture},sunK:{value:0},warm:{value:0}};
 ed.material.vertexShader='varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position*50.,1.);}';es.add(ed);
 const gnd=new THREE.Mesh(new THREE.CircleGeometry(49,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(.30,.25,.21),toneMapped:false}));gnd.position.y=-1.5;es.add(gnd);
 const pm=new THREE.PMREMGenerator(R),env=pm.fromScene(es,.02,.1,100).texture;pm.dispose();
 ctx.scene.environment=env;ctx.scene.environmentIntensity=1;bg.environment=null;
 ctx.scene.background=null;ctx.scene.fog=new THREE.FogExp2(0x9fa3b5,FOG);bg.fog=ctx.scene.fog;
 R.domElement.addEventListener('webglcontextrestored',()=>setTimeout(bake));
 return{uniforms:U,env,rt}}

// The sun: one directional light whose shadow is the cascade atlas (csm.js). Skylight and bounce come from gi.js, so there is no hemisphere light.
export function createLights(ctx,bg){
 const col=new THREE.Color(1,.72,.46),K=7.6,sun=new THREE.DirectionalLight(col,K),s2=new THREE.DirectionalLight(col,K);sun.castShadow=true;const casc=createCascades(sun);
 sun.position.copy(SUN).multiplyScalar(100);s2.position.copy(SUN);ctx.scene.add(sun,sun.target);bg.add(s2);const mine=new Set([sun]);
 return{sun,mine,casc,base:{sun:K},warm(k){sun.intensity=s2.intensity=K*(1+.12*k);uniforms.cineAmb.value=1+.08*k},
  claim(){ctx.scene.traverse(o=>{if((o.isDirectionalLight||o.isHemisphereLight||o.isAmbientLight)&&!mine.has(o)){o.visible=false;o.castShadow=false}});ctx.scene.background=null}}}

// Steam over the bath domes, river mist, distant smoke: camera-facing puffs animated entirely in the vertex shader. One draw call each.
import * as THREE from 'three';
import {SUNG,FOGFN,LOOK} from './look.js';import {MAP} from '../world/maps/index.js';
function puffTex(){const n=128,d=new Uint8Array(n*n*4),h=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
 const ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*2-1,v=y/n*2-1,r=Math.hypot(u,v),f=ns(x/17,y/17)*.5+ns(x/8+9,y/8)*.3+ns(x/4,y/4+5)*.2;
  const a=Math.max(0,Math.min(1,(1-r*1.08)*1.5))*Math.max(0,Math.min(1,(f-.22+(.75-r)*.45)*1.5)),k=(y*n+x)*4;d[k]=255*Math.min(1,.45+f*.7);d[k+1]=d[k+2]=d[k];d[k+3]=255*a*a*(3-2*a)}
 const t=new THREE.DataTexture(d,n,n);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
let tex;
// sources: [{p:Vector3, n, rise, size, life, drift:[x,z], alpha, spread}]
export function vapour(sources,{color=[1,1,1],lit=1,near=1.5,amount=1}={}){tex??=puffTex();
 const A=[],B=[],C=[];let s=1;const R=()=>{s=(s*16807)%2147483647;return s/2147483647};
 for(const q of sources)for(let i=0;i<q.n;i++){const sp=q.spread||0;A.push(q.p.x+(R()-.5)*sp,q.p.y,q.p.z+(R()-.5)*sp,(i+R()*.6)/q.n);B.push(q.rise,q.size*(.75+R()*.5),q.life,q.alpha);C.push(q.drift[0],q.drift[1],R())}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(B),4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(new Float32Array(C),3));g.instanceCount=A.length/4;
 const U={map:{value:tex},time:{value:0},amount:{value:amount},tint:{value:new THREE.Vector3(...color)},lit:{value:lit},near:{value:near}};
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,toneMapped:false,vertexShader:`
 attribute vec4 iA,iB;attribute vec3 iC;uniform float time,amount,near;varying vec2 vU;varying float vA;varying vec3 vR;varying float vL;
 void main(){float k=fract(iA.w+time/iB.z),k2=k*k;vec3 c=iA.xyz+modelMatrix[3].xyz;c.y+=iB.x*(k*1.35-.35*k2);c.xz+=iC.xy*(k*.4+k2*1.3);
  float w=iC.z*6.283;c.x+=sin(w+k*5.+time*.13)*iB.y*.35*k;c.z+=cos(w*1.7+k*4.+time*.11)*iB.y*.35*k;
  float sz=iB.y*(.35+1.5*k);vec4 mv=viewMatrix*vec4(c,1.);float a=w+(iC.z-.5)*time*.16;vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;mv.xy+=p*sz;
  vU=position.xy*.5+.5;vA=iB.w*amount*smoothstep(0.,.14,k)*(1.-smoothstep(.45,1.,k))*smoothstep(near,near*4.+sz*.6,-mv.z);
  vR=c-cameraPosition;vL=p.y*.5+.5;gl_Position=projectionMatrix*mv;}`,fragmentShader:`
 uniform sampler2D map;uniform vec3 tint;uniform float lit;varying vec2 vU;varying float vA;varying vec3 vR;varying float vL;${FOGFN}
 void main(){vec4 t=texture2D(map,vU);float a=t.a*vA;if(a<.003)discard;vec3 S=${SUNG};float g=max(dot(normalize(vR),S),0.);
  vec3 c=tint*${LOOK.vap.toFixed(3)}*(vec3(.50,.55,.66)*(.6+.4*t.r)+vec3(1.25,.80,.46)*lit*(.30+.45*vL*t.r+1.5*pow(g,5.)));
  c=mix(c,cineHaze(vR),cineFog(vR,cameraPosition.y,1.));gl_FragColor=vec4(c*a,a);}`}));
 m.frustumCulled=false;m.renderOrder=20;m.name='vapour';return{mesh:m,u:U}}

const v=(x,y,z)=>new THREE.Vector3(x,y,z),wind=[2.2,-.9];
export function createVapour(ctx,bg,H){
 const W=ctx.world,gy=(x,z)=>ctx.physics.groundAt?.(x,z)?.point.y??W.heightAt?.(x,z)??0;
 let domes=(W.steam||[]).slice(0,24);if(!domes.length&&MAP.id==='abanotubani')domes=[[8,8],[16,6],[24,11],[10,30],[17,34],[24,-38],[10,-32],[-6,72],[-3,92],[44,-34]].map(([x,z])=>v(x,gy(x,z),z));
 const steam=vapour(domes.map((p,i)=>({p,n:Math.max(5,Math.min(9,Math.round(130/domes.length))),rise:7+(i*7%5),size:1.5+(i*3%4)*.35,life:10+(i%3)*2,drift:[wind[0]*1.3,wind[1]*1.3],alpha:domes.length>14?.26:.34,spread:.9})),{lit:1});
 // slow mist lying on the Mtkvari
 const mist=[];for(let i=0;i<15;i++){const t=i/14;const x=-120+t*430,z=x<0?-250+(x+120)*.8:-150+Math.sin(i*2.1)*18+x*.08;mist.push({p:v(x,-8.5,z),n:5,rise:2,size:24,life:60,drift:[16,2],alpha:.075,spread:44})}
 const river=vapour(mist,{lit:.75,near:6});ctx.scene.add(steam.mesh,river.mesh);
 const sm=[[690,-640,1.1],[1330,60,1.4],[-820,-760,1],[330,-1750,1.7],[1750,-900,1.6]].map(([x,z,k])=>({p:v(x,H(x,z)+6,z),n:26,rise:190*k,size:19*k,life:70,drift:[95*k,-34*k],alpha:.55,spread:6}));
 const smoke=vapour(sm,{color:[.30,.27,.27],lit:.9,near:20});bg.add(smoke.mesh);
 return{steam,river,smoke,update(t){steam.u.time.value=river.u.time.value=smoke.u.time.value=t}}}

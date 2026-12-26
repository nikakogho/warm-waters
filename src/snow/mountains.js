// Distant range for a snow world: ridged, snow on the gentle faces and rock on the steep ones, drawn in the backdrop scene behind everything.
//   mountains({near(x,z) height of the land close by, blend:[r0,r1], dir}) -> Mesh
import * as THREE from 'three';
const rnd=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)},ns=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v};
export const ridged=(x,z,o=6)=>{let h=0,a=.5,p=1;for(let i=0;i<o;i++){let r=1-Math.abs(ns(x,z)*2-1);r*=r;h+=r*a*p;p=Math.min(1,r*1.5);a*=.5;const t=x*1.6-z*1.25+3.1;z=x*1.25+z*1.6-7.7;x=t}return h};
export function mountains(H){const na=560,rs=[];for(let r=60;r<9500;r*=r<700?1.07:1.045)rs.push(r);const nr=rs.length,P=new Float32Array(na*nr*3),I=[];
 for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=i/na*6.2831853,x=Math.cos(a)*rs[j],z=Math.sin(a)*rs[j];P.set([x,H(x,z),z],(j*na+i)*3)}for(let j=0;j<nr-1;j++)for(let i=0;i<na;i++){const a=j*na+i,b=j*na+(i+1)%na;I.push(a,b,a+na,b,b+na,a+na)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
 const m=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vW,vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vWN=normal;');
  s.fragmentShader=`varying vec3 vW,vWN;float mh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}
  float mf(vec2 p){return mn(p)*.5+mn(p*2.3)*.27+mn(p*5.1)*.15+mn(p*11.)*.08;}\n`+s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
  {vec3 n=normalize(vWN);float d=length(vViewPosition),e=max(7.,d*.006);float h0=mf(vW.xz/110.),hx=mf((vW.xz+vec2(e,0.))/110.),hz=mf((vW.xz+vec2(0.,e))/110.);float st=1.-n.y;n=normalize(n-vec3(hx-h0,0.,hz-h0)/e*(13.+62.*st));
  float strata=mn(vec2(vW.y*.035+h0*3.,h0*5.)),rock=smoothstep(.62,.50,n.y+(h0-.5)*.30+(strata-.5)*.10),wood=smoothstep(330.,150.,vW.y+(h0-.5)*190.)*smoothstep(.98,.90,normalize(vWN).y)*smoothstep(.42,.60,mf(vW.xz/38.)+.12);
  diffuseColor.rgb=mix(vec3(.86,.90,.95),mix(vec3(.17,.155,.155),vec3(.27,.245,.23),strata),rock);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.035,.055,.05),vec3(.30,.35,.38),mn(vW.xz/9.)*.6),wood*.9);normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`)};m.customProgramCacheKey=()=>'snowrange';
 const q=new THREE.Mesh(g,m);q.name='snow-range';q.matrixAutoUpdate=false;q.frustumCulled=false;return q}

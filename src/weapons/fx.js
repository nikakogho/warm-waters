// World-side effects: one particle draw call, one decal draw call, shell casings, two lights. All pooled.
import * as THREE from 'three';
import {noise,rng} from './mats.js';
const MAX=900,DEC=180,CAS=20,R=Math.random,rr=(a,b)=>a+R()*(b-a);
// atlas frames (4x4): 0-3 smoke, 4-5 flame, 6 glow, 7 streak, 8-9 shards, 10 ring, 11 starburst, 12-13 dust clods, 14 droplet
function atlas(){const S=512,c=128,d=new Uint8Array(S*S*4),N=noise(3),r=rng(9);
 for(let f=0;f<16;f++)for(let y=0;y<c;y++)for(let x=0;x<c;x++){const u=(x+.5)/c*2-1,v=(y+.5)/c*2-1,l=Math.hypot(u,v),a=Math.atan2(v,u),n=N(x/c*.5+f*.13,y/c*.5+f*.21,6,6,4),n2=N(x/c*.9+f*.3,y/c*.9,5,5,3);let A=0,L=1;const e=Math.max(0,1-l);
  if(f<4){A=Math.min(1,Math.max(0,(1-l*1.02)*2.1-(1-n)*1.45)*1.15);A*=Math.min(1,e*4);L=.40+.42*(v*.55+.5)+(n2-.5)*1.15+(n-.5)*.4}
  else if(f<6){A=Math.max(0,(1-l*1.02)*2.3-(1-n)*1.7);L=.18+Math.min(.82,A*.75)+(n2-.5)*.9;A=Math.min(1,A*2)*Math.min(1,e*5)}
  else if(f===6){A=Math.pow(e,2.4)}else if(f===7){A=Math.pow(Math.max(0,1-Math.abs(v)),2.2)*Math.min(1,(1-Math.abs(u))*3)*(.35+.65*(u*.5+.5))}
  else if(f<10){const k=f===8?[.9,.35]:[.6,.62],s=Math.abs(u)/k[0]+Math.abs(v+u*.2)/k[1]+(n-.5)*.7;A=s<.95?1:Math.max(0,1-(s-.95)*9);L=.6+.5*(v>u*.3?1:.3)*n2*1.5}
  else if(f===10){A=Math.exp(-Math.pow((l-.78)/.09,2))*(.5+n*.8)*Math.min(1,e*8)}
  else if(f===11){const s=Math.pow(Math.abs(Math.cos(a*2.5+f)),9)*.75+Math.pow(Math.abs(Math.cos(a*3.5+1)),22)*.5+.22;A=Math.min(1,Math.max(0,s*1.05-l)*3.2)+Math.pow(e,3)*.8;A=Math.min(1,A)}
  else if(f<14){A=Math.min(1,Math.max(0,(1-l)*2.4-(1-n)*2.0)*3);L=.7+n2*.5}
  else if(f===14)A=Math.min(1,Math.max(0,.8-l)*6);
  else{const t=u*.5+.5,wd=.62*Math.pow(Math.max(0,1-t),.75)*Math.min(1,t*5+.25),k=Math.max(0,1-Math.abs(v+(n2-.5)*.5*t)/Math.max(.02,wd))-(1-n)*.55*t;A=Math.min(1,Math.max(0,k)*3)*Math.min(1,(1-Math.abs(u))*6);L=.2+Math.min(.85,Math.max(0,k)*1.25)*(1-t*.35)}
  const i=((Math.floor(f/4)*c+y)*S+(f%4)*c+x)*4;d[i]=d[i+1]=d[i+2]=Math.min(255,Math.max(0,L*255));d[i+3]=A*255}
 const t=new THREE.DataTexture(d,S,S);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
// decal atlas 4x2: masonry x2, wood, metal, dirt, glass, scorch, tile
function decalAtlas(){const c=128,W=512,H=256,d=new Uint8Array(W*H*4),N=noise(17),r=rng(4);for(let f=0;f<8;f++){const cr=[...Array(7)].map(()=>[r()*6.28,.3+r()*.65]);for(let y=0;y<c;y++)for(let x=0;x<c;x++){const u=(x+.5)/c*2-1,v=(y+.5)/c*2-1,l=Math.hypot(u,v),a=Math.atan2(v,u),n=N(x/c+f*.2,y/c,5,5,4),j=l+(n-.5)*.34;let A=0,q=[0,0,0];const edge=Math.min(1,(1-l)*5);
  const crack=()=>{let k=0;for(const[t,len]of cr){let da=Math.abs(((a-t+(n-.5)*.7)%6.283+9.425)%6.283-3.1416);if(l<len)k=Math.max(k,1-da*l/.03)}return Math.max(0,k)};
  if(f<2||f===7){const chip=j<.5?1:Math.max(0,1-(j-.5)*7),hole=Math.max(0,1-l/.17);const s=f===7?.92:.72+(n-.5)*.4,sh=1-Math.max(0,(v+u)*.35)*(l<.5?1:0);q=[s*sh,s*.95*sh,s*.88*sh].map(k=>k*(1-Math.min(1,hole*2.2)));A=Math.max(chip,crack()*.55*(l>.4?1:0));if(crack()>.3&&l>.45)q=[.12,.11,.1]}
  else if(f===2){const w=Math.abs(v)*1.9+Math.abs(u)*.62+(N(x/c*.3,y/c,2,22,2)-.5)*.6,hole=Math.max(0,1-l/.17);A=w<.55?1:Math.max(0,1-(w-.55)*8);const s=.62+(n-.5)*.5;q=[s,s*.74,s*.48].map(k=>k*(1-Math.min(1,hole*2.5)))}
  else if(f===3){const hole=l<.2?1:0,ring=Math.exp(-Math.pow((l-.27)/.07,2));A=l<.36?1:Math.max(0,.55-(l-.36)*1.6);const s=hole?.02:.1+ring*.75;q=[s,s,s*1.03]}
  else if(f===4){A=Math.max(0,Math.min(1,(.62-j)*4));const s=.13+n*.12+(l>.35?.08:0);q=[s*1.2,s,s*.75]}
  else if(f===5){A=Math.max(l<.12?1:0,crack()*.9,Math.exp(-Math.pow((l-.32+(n-.5)*.2)/.03,2))*.6);q=l<.12?[.02,.02,.03]:[.9,.95,1]}
  else if(f===6){const s=Math.max(0,1-l*1.02),st=.6+.4*Math.pow(Math.abs(Math.sin(a*9+n*5)),2);A=Math.min(1,Math.pow(s,.8)*1.7*st*(.55+n*.9));q=[.035,.03,.027]}
  A*=edge;const i=((Math.floor(f/4)*c+y)*W+(f%4)*c+x)*4;for(let k=0;k<3;k++)d[i+k]=Math.min(255,Math.max(0,q[k]*255));d[i+3]=Math.min(255,A*255)}}
 const t=new THREE.DataTexture(d,W,H);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
const SURF={stone:{d:0,c:[.62,.57,.50],s:.10},brick:{d:1,c:[.58,.30,.20],s:.10,t:[1,.62,.5]},plaster:{d:0,c:[.75,.69,.58],s:.12},wood:{d:2,c:[.52,.36,.20],s:.10},metal:{d:3,c:[.4,.4,.42],s:.055},dirt:{d:4,c:[.38,.29,.19],s:.13},grass:{d:4,c:[.32,.28,.15],s:.12},glass:{d:5,c:[.8,.88,.92],s:.16},tile:{d:7,c:[.6,.75,.76],s:.10},water:{d:-1,c:[.75,.82,.85],s:0},snow:{d:-1,c:[.92,.95,1],s:0}};
export function createFx(ctx,W){const{scene,camera}=ctx;const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 // --- particles
 const A={pos:new Float32Array(MAX*4),col:new Float32Array(MAX*4),misc:new Float32Array(MAX*4),vel:new Float32Array(MAX*3)};const life=new Float32Array(MAX),max=new Float32Array(MAX),s0=new Float32Array(MAX),s1=new Float32Array(MAX),al=new Float32Array(MAX),grav=new Float32Array(MAX),drag=new Float32Array(MAX),spin=new Float32Array(MAX),fin=new Float32Array(MAX);let n=0;
 const O={pos:new Float32Array(MAX*4),col:new Float32Array(MAX*4),misc:new Float32Array(MAX*4),vel:new Float32Array(MAX*3)};
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const at={};for(const[k,s]of[['pos',4],['col',4],['misc',4],['vel',3]]){at[k]=new THREE.InstancedBufferAttribute(O[k],s);at[k].setUsage(THREE.DynamicDrawUsage);g.setAttribute('i'+k,at[k])}g.instanceCount=0;
 const mat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{map:{value:null},lit:{value:new THREE.Color(.8,.75,.7)}}]),fog:true,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide,
  vertexShader:`attribute vec4 ipos,icol,imisc;attribute vec3 ivel;varying vec2 vUv;varying vec4 vC;varying float vAdd,vFire;
#include <fog_pars_vertex>
void main(){vC=icol;vAdd=imisc.z;float f=floor(imisc.y+.5);vFire=(f==4.||f==5.||f==15.)?1.:0.;vec4 mvPosition=viewMatrix*vec4(ipos.xyz,1.);vec2 q=position.xy;
if(imisc.w>0.){vec3 v=(viewMatrix*vec4(ivel,0.)).xyz;vec3 d=normalize(v+vec3(1e-5));vec3 s=normalize(cross(d,mvPosition.xyz));float w=max(ipos.w,-mvPosition.z*.0011);mvPosition.xyz+=d*q.x*imisc.w+s*q.y*w;}
else{float c=cos(imisc.x),s=sin(imisc.x);mvPosition.xy+=mat2(c,s,-s,c)*q*ipos.w;}
float nf=clamp((-mvPosition.z-.12)*3.,0.,1.);vC.a*=mix(1.,nf,step(imisc.z,.5));
vUv=(vec2(mod(f,4.),floor(f/4.))+q*.49+.5)*.25;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 lit;varying vec2 vUv;varying vec4 vC;varying float vAdd,vFire;
#include <common>
#include <fog_pars_fragment>
void main(){vec4 t=texture2D(map,vUv);float a=t.a*vC.a;if(a<.003)discard;float h=t.r*(.55+.45*vC.a);vec3 k=mix(t.rgb,vec3(h,h*h*.95,h*h*h*.75),vFire);gl_FragColor=vec4(vC.rgb*k*mix(lit,vec3(1.),min(1.,vAdd*6.)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#ifdef USE_FOG
if(vAdd<.1){
#include <fog_fragment>
}
#endif
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vAdd));}`});
 mat.uniforms.map.value=atlas();const pts=new THREE.Mesh(g,mat);pts.frustumCulled=false;pts.renderOrder=20;pts.name='weapon-particles';scene.add(pts);
 function P(x,y,z,vx,vy,vz,L,a,b,r,gr,bl,alpha,add,frame,gv=0,dr=0,stretch=0,sp=0,fadeIn=0){const i=n<MAX?n++:(R()*MAX)|0,q=i*4;A.pos[q]=x;A.pos[q+1]=y;A.pos[q+2]=z;A.pos[q+3]=a;A.col[q]=r;A.col[q+1]=gr;A.col[q+2]=bl;A.col[q+3]=fadeIn?0:alpha;A.misc[q]=stretch?0:R()*6.28;A.misc[q+1]=frame;A.misc[q+2]=add;A.misc[q+3]=stretch;A.vel[i*3]=vx;A.vel[i*3+1]=vy;A.vel[i*3+2]=vz;life[i]=0;max[i]=L;s0[i]=a;s1[i]=b;al[i]=alpha;grav[i]=gv;drag[i]=dr;spin[i]=sp;fin[i]=fadeIn}
 function copy(a,b){for(let k=0;k<4;k++){A.pos[a*4+k]=A.pos[b*4+k];A.col[a*4+k]=A.col[b*4+k];A.misc[a*4+k]=A.misc[b*4+k]}for(let k=0;k<3;k++)A.vel[a*3+k]=A.vel[b*3+k];for(const q of[life,max,s0,s1,al,grav,drag,spin,fin])q[a]=q[b]}
 // glowing particles are written last so fire always shows through its own smoke
 function upload(){let w=0;for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){if((A.misc[i*4+2]>.1)!==(pass===1))continue;for(let k=0;k<4;k++){O.pos[w*4+k]=A.pos[i*4+k];O.col[w*4+k]=A.col[i*4+k];O.misc[w*4+k]=A.misc[i*4+k]}O.vel[w*3]=A.vel[i*3];O.vel[w*3+1]=A.vel[i*3+1];O.vel[w*3+2]=A.vel[i*3+2];w++}g.instanceCount=n;pts.visible=n>0;if(n)for(const k in at){at[k].clearUpdateRanges();at[k].addUpdateRange(0,n*at[k].itemSize);at[k].needsUpdate=true}}
 // --- decals
 const dg=new THREE.PlaneGeometry(1,1),fr=new THREE.InstancedBufferAttribute(new Float32Array(DEC*3),3);dg.setAttribute('iframe',fr);const dm=new THREE.MeshStandardMaterial({map:decalAtlas(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,roughness:.95});
 dm.onBeforeCompile=s=>{s.vertexShader='attribute vec3 iframe;varying float vFade;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=(iframe.xy+uv*.98+.01)*vec2(.25,.5);vFade=iframe.z;');s.fragmentShader='varying float vFade;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=vFade;')};dm.customProgramCacheKey=()=>'weapondecal';
 const dec=new THREE.InstancedMesh(dg,dm,DEC);dec.setColorAt(0,new THREE.Color(1,1,1));dec.frustumCulled=false;dec.receiveShadow=true;dec.renderOrder=2;dec.name='weapon-decals';const Z0=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<DEC;i++)dec.setMatrixAt(i,Z0);scene.add(dec);let di=0,dUsed=0;dec.count=1;
 const m4=new THREE.Matrix4(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v1=V(),v2=V(),zA=V(0,0,1),sc=V(),col=new THREE.Color();
 function decal(p,nrm,frame,size,tint,alpha=1,rot=R()*6.28){const i=di;di=(di+1)%DEC;dUsed=Math.min(DEC,dUsed+1);dec.count=dUsed;q1.setFromUnitVectors(zA,nrm);q2.setFromAxisAngle(zA,rot);q1.multiply(q2);v1.copy(p).addScaledVector(nrm,.006+size*.006);m4.compose(v1,q1,sc.set(size,size,1));dec.setMatrixAt(i,m4);fr.setXYZ(i,frame%4,Math.floor(frame/4),alpha);fr.needsUpdate=true;dec.setColorAt(i,tint?col.setRGB(...tint):col.setRGB(1,1,1));dec.instanceMatrix.needsUpdate=true;dec.instanceColor.needsUpdate=true}
 // --- casings
 const cg=new THREE.CylinderGeometry(.0056,.006,.038,10).rotateX(Math.PI/2),cas=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({color:0xd6a24a,metalness:.85,roughness:.35,envMap:W.env}),CAS);cas.frustumCulled=false;cas.name='casings';for(let i=0;i<CAS;i++)cas.setMatrixAt(i,Z0);cas.count=0;scene.add(cas);const C=[...Array(CAS)].map(()=>({p:V(),v:V(),q:new THREE.Quaternion(),w:V(),t:-1,s:1,rest:false,hit:null}));let ci=0,cUsed=0;
 // --- lights: always present so material programs never change
 const muzzleL=new THREE.PointLight(0xffb060,0,14,2),fireL=new THREE.PointLight(0xff7a28,0,26,2);scene.add(muzzleL,fireL);let ml=0,mlT=1,boom=0,boomP=V(),fireI=0;
 const nrm=V(),tan=V(),bit=V(),UPN=V(0,1,0);
 // A cyclic permutation is parallel to a (1,1,1) face and collapses the burst.
 const basis=k=>{
  if(Math.abs(k.x)<.9)tan.set(1,0,0);else tan.set(0,1,0);
  tan.cross(k).normalize();bit.crossVectors(k,tan)};
 const cone=(k,sp,s)=>{const a=R()*6.28,q=Math.sqrt(R())*sp;return v2.copy(k).addScaledVector(tan,Math.cos(a)*q).addScaledVector(bit,Math.sin(a)*q).normalize().multiplyScalar(s)};
 function impact(p,k,surface='stone',power=1,mark=true){const S=SURF[surface]||SURF.stone,[r,gr,b]=S.c;nrm.copy(k);basis(nrm);const x=p.x+k.x*.02,y=p.y+k.y*.02,z=p.z+k.z*.02;
   if(mark&&S.d>=0)decal(p,k,S.d===0&&R()<.4?1:S.d,S.s*rr(.85,1.25)*(.7+power*.4),S.t);
   if(surface==='water'){for(let i=0;i<10;i++){cone(nrm,.45,rr(1.5,4));P(x,y,z,v2.x,v2.y,v2.z,rr(.35,.7),.018,.01,.8,.9,.95,.7,0,14,9.8,0)}P(x,y,z,0,.1,0,.6,.06,.5,.8,.88,.92,.5,0,10);return}
   // Hot streaks read as metal. Rough masonry sheds opaque chips instead.
   if(surface==='metal'){const c=12;for(let i=0;i<c;i++){cone(nrm,1.3,rr(2,8));P(x,y,z,v2.x,v2.y,v2.z,rr(.12,.38),.0035,.001,6,3.2,1.1,1,1,7,9,1.5,rr(.03,.08))}P(x,y,z,0,0,0,.06,.07,.02,5,3.4,1.6,.9,1,6)}
   if(surface==='wood'){
    // Two longer fibres and five smaller spinning splinters. Use the elongated
    // shard in the same atlas so distant timber is distinct from pale stone.
    for(let i=0;i<7;i++){
     cone(nrm,.86,rr(1.2,4.6));
     const s=i<2?rr(.028,.043):rr(.009,.023),q=rr(.65,1.25);
     P(x,y,z,v2.x,v2.y,v2.z,rr(.4,.8),s,s*.72,r*q,gr*q*.85,b*q*.66,1,0,8,9.8,.4,0,rr(-16,16))
    }
   }else if(surface!=='metal'){const c=surface==='glass'?9:7;for(let i=0;i<c;i++){cone(nrm,.8,rr(1.2,4.6));const s=surface==='glass'?rr(.004,.012):rr(.005,.014),q=rr(.7,1.25);P(x,y,z,v2.x,v2.y,v2.z,rr(.4,.8),s,s*.8,r*q,gr*q,b*q,1,0,R()<.5?9:12,9.8,.4,0,rr(-14,14))}}
   const dust=surface==='metal'||surface==='glass'?1:4;for(let i=0;i<dust;i++){cone(nrm,.55,rr(.4,2.4)*power);P(x,y,z,v2.x,v2.y+.15,v2.z,rr(.5,1.25),rr(.03,.06),rr(.22,.46)*power,r*1.15,gr*1.15,b*1.15,rr(.3,.5),0,(R()*4)|0,-.12,3.2,0,rr(-1,1))}}
 const F={P,decal,
  // Clear marks left on a broken prop.
  wipe(c,r){let hit=false;for(let i=0;i<dUsed;i++){dec.getMatrixAt(i,m4);v1.setFromMatrixPosition(m4);if(v1.distanceToSquared(c)<r*r){dec.setMatrixAt(i,Z0);hit=true}}if(hit)dec.instanceMatrix.needsUpdate=true},
  // Transient hits never borrow a slot from the persistent decal ring.
  puffs(p,surface,k=UPN,power=1.3){impact(p,k,surface,power,false)},muzzleL,fireL,count:()=>n,
  impact,
  flesh(p,d){nrm.copy(d).negate();basis(nrm);for(let i=0;i<4;i++){cone(nrm,.7,rr(.3,1.2));P(p.x,p.y,p.z,v2.x,v2.y+.2,v2.z,rr(.25,.45),.03,rr(.12,.2),.34,.10,.07,.42,0,(R()*4)|0,.6,3)}for(let i=0;i<2;i++){cone(nrm,.7,rr(.3,1));P(p.x,p.y,p.z,v2.x,v2.y+.2,v2.z,.6,.05,.28,.55,.48,.38,.28,0,(R()*4)|0,-.1,3)}},
  muzzle(p,d,{suppressed=false,big=1,light=true}={}){const c=suppressed?2:4;for(let i=0;i<c;i++){const s=rr(.4,2.2);P(p.x,p.y,p.z,d.x*s+rr(-.15,.15),d.y*s+rr(0,.25),d.z*s+rr(-.15,.15),rr(.35,.8),.02,rr(.14,.26)*(suppressed?.6:1),.72,.70,.68,suppressed?.10:.16,0,(R()*4)|0,-.25,3)}if(light&&!suppressed)F.light(p,9*big,.055)},
  worldFlash(p,d,big=1){P(p.x+d.x*.12,p.y+d.y*.12,p.z+d.z*.12,0,0,0,.05,.17*big,.24*big,9,5.2,2,1,1,11);P(p.x+d.x*.2,p.y+d.y*.2,p.z+d.z*.2,d.x,d.y,d.z,.045,.06*big,.05,9,5.5,2.2,1,1,7,0,0,.32*big);P(p.x,p.y,p.z,0,0,0,.06,.45*big,.5*big,2.2,1.1,.4,.5,1,6)},
  light(p,i,t){muzzleL.position.copy(p);ml=i;mlT=t},
  tracer(a,b,{speed=260,color,len=5,width=.014}={}){v1.subVectors(b,a);const L=v1.length();if(L<1.5)return;v1.divideScalar(L);const l=Math.min(len,L*.45),T=Math.max(.02,(L-l*2)/speed);const c=color||[7,3.6,1.1];P(a.x+v1.x*l,a.y+v1.y*l,a.z+v1.z*l,v1.x*speed,v1.y*speed,v1.z*speed,T,width,width,c[0],c[1],c[2],.95,1,7,0,0,l)},
  casing(p,v,s=1){const c=C[ci];ci=(ci+1)%CAS;cUsed=Math.min(CAS,cUsed+1);cas.count=cUsed;c.p.copy(p);c.v.copy(v);c.w.set(rr(-20,20),rr(-20,20),rr(-9,9));c.q.setFromUnitVectors(zA,v1.copy(v).normalize());c.t=0;c.s=s;c.rest=false},
  dust(p,size=1,c=[.6,.54,.44],k=6){for(let i=0;i<k;i++){const a=R()*6.28,s=rr(.3,1.4)*size;P(p.x,p.y+.05,p.z,Math.cos(a)*s,rr(.1,.6)*size,Math.sin(a)*s,rr(.8,1.8),.12*size,rr(.5,.9)*size,c[0],c[1],c[2],.3,0,(R()*4)|0,-.03,2)}},
  smoke(p,size=1,dark=.3){P(p.x+rr(-.2,.2)*size,p.y,p.z+rr(-.2,.2)*size,rr(-.2,.4),rr(.8,1.8),rr(-.2,.3),rr(2,3.6),.25*size,rr(1.1,1.7)*size,dark,dark*.95,dark*.9,.42,0,(R()*4)|0,-.15,.5,0,rr(-.5,.5),.15)},
  puff(p,size=1){F.dust(p,size,[.72,.68,.6],4)},
  flame(p,s=1,h=1){if(s>1&&R()<.4){P(p.x,p.y+.12,p.z,rr(-.2,.2),rr(.5,1.3),rr(-.2,.2),rr(.35,.7),rr(.14,.24)*s,.05*s,rr(1.4,2.1),rr(.9,1.4),rr(.4,.7),.85,.25,4+(R()*2|0),-.6,.5,0,rr(-1.5,1.5),.1);return}P(p.x,p.y+.10*s,p.z,rr(-.16,.16)*s,rr(.7,1.7)*h,rr(-.16,.16)*s,rr(.35,.75),rr(.2,.36)*s,.12*s,rr(1.7,2.5),rr(1.1,1.7),rr(.6,1),.9,.35,15,-.8,.5,rr(.22,.42)*s,0,.09);if(R()<.12*s)P(p.x,p.y+.25,p.z,0,.4,0,.5,.5*s,.8*s,1.5,.55,.12,.16,1,6,0,0,0,0,.15);if(R()<.10)P(p.x,p.y+.3*s,p.z,rr(-.5,.5),rr(1.2,2.6),rr(-.5,.5),rr(.5,1.1),.006,.003,6,2.6,.6,1,1,6,-.4,.4)},
  splash(p){for(let i=0;i<26;i++){const a=R()*6.28,s=rr(1,5.5);P(p.x,p.y+.1,p.z,Math.cos(a)*s,rr(1,3.6),Math.sin(a)*s,rr(.35,.8),rr(.2,.4),.08,2.6,1.8,1,.9,.4,4+(R()*2|0),7,1)}for(let i=0;i<8;i++){const a=R()*6.28;P(p.x,p.y+.1,p.z,Math.cos(a)*3,rr(1,4),Math.sin(a)*3,.7,.012,.01,.3,.55,.3,1,0,9,9.8,0,0,12)}F.light(v1.copy(p).setY(p.y+.6),30,.25)},
  explosion(p,r=6,hit){const k=r/6;for(let i=0;i<3;i++)P(p.x,p.y+.5*k,p.z,0,0,0,.09+i*.03,(1.4+i*.7)*k,(2.4+i)*k,9,6,3,1,1,i?6:11);
   for(let i=0;i<30;i++){const a=R()*6.28,u=R(),s=rr(2,8)*k;P(p.x+Math.cos(a)*.3*k,p.y+.35*k,p.z+Math.sin(a)*.3*k,Math.cos(a)*s*(1-u*.6),s*u*.9+.6,Math.sin(a)*s*(1-u*.6),rr(.28,.75),rr(.5,.8)*k,rr(1.2,1.9)*k,rr(1.1,1.9),rr(.7,1.15),rr(.32,.55),1,.12,4+(R()*2|0),-1,4.2,0,rr(-3,3))}
   for(let i=0;i<22;i++){const a=R()*6.28,u=R(),s=rr(1,5)*k,d=rr(.10,.24);P(p.x,p.y+.4*k,p.z,Math.cos(a)*s,1.2+u*4*k,Math.sin(a)*s,rr(1.8,4.2),rr(.4,.8)*k,rr(1.6,3)*k,d,d*.93,d*.85,rr(.45,.7),0,(R()*4)|0,-.35,1.9,0,rr(-.7,.7),rr(.35,.7))}
   for(let i=0;i<20;i++){const a=i/20*6.28+R()*.2,s=rr(5,9)*k;P(p.x,p.y+.12,p.z,Math.cos(a)*s,rr(.1,.8),Math.sin(a)*s,rr(.8,1.6),.35*k,rr(1.1,1.9)*k,.55,.47,.37,.36,0,(R()*4)|0,-.05,3.2,0,rr(-1,1),.3)}
   for(let i=0;i<34;i++){const a=R()*6.28,s=rr(4,16)*k,u=R();P(p.x,p.y+.3,p.z,Math.cos(a)*s*(1-u*.5),s*u+2,Math.sin(a)*s*(1-u*.5),rr(.35,1.1),.012,.004,7,3.4,1,1,1,7,9,.8,rr(.08,.2))}
   for(let i=0;i<22;i++){const a=R()*6.28,s=rr(3,9)*k,z=rr(.02,.075);P(p.x,p.y+.3,p.z,Math.cos(a)*s,rr(3,9),Math.sin(a)*s,rr(1,1.8),z,z,.2,.16,.12,1,0,R()<.5?9:13,12,.2,0,rr(-12,12))}
   if(hit)decal(hit.point,hit.normal,6,3.6*k,null,.9);boom=1;boomP.copy(p);boomP.y+=1.2*k},
  // launcher: fire and dust thrown out behind the tube (d = flight direction)
  backblast(p,d){nrm.copy(d).negate();basis(nrm);for(let i=0;i<14;i++){cone(nrm,.35,rr(5,13));P(p.x,p.y,p.z,v2.x,v2.y,v2.z,rr(.12,.3),.08,rr(.4,.8),rr(1.5,2.4),rr(.9,1.4),.6,.95,.2,4+(R()*2|0),-.5,4,0,rr(-3,3))}for(let i=0;i<18;i++){cone(nrm,.5,rr(3,11));P(p.x,p.y,p.z,v2.x,v2.y+.2,v2.z,rr(1.2,2.6),.14,rr(.8,1.6),.62,.58,.52,rr(.3,.45),0,(R()*4)|0,-.12,3,0,rr(-1,1),.08)}},
  trail(p,v){const s=rr(.05,.09);P(p.x,p.y,p.z,-v.x*.03+rr(-.3,.3),-v.y*.03+rr(-.1,.4),-v.z*.03+rr(-.3,.3),rr(1.1,1.9),s,rr(.35,.6),.66,.64,.61,.42,0,(R()*4)|0,-.08,1.5,0,rr(-1,1),.03);P(p.x,p.y,p.z,0,0,0,.07,.16,.05,7,4,1.5,.9,1,6)},
  setFire(p,i){if(p)fireL.position.copy(p);fireI=i},
  setLit(c){mat.uniforms.lit.value.copy(c)},
  update(dt){if(dt>0){for(let i=0;i<n;i++){life[i]+=dt;if(life[i]>=max[i]){n--;if(i<n)copy(i,n);i--;continue}const t=life[i]/max[i],q=i*4,v=i*3,k=drag[i]?Math.exp(-drag[i]*dt):1;A.vel[v]*=k;A.vel[v+1]=A.vel[v+1]*k-grav[i]*dt;A.vel[v+2]*=k;A.pos[q]+=A.vel[v]*dt;A.pos[q+1]+=A.vel[v+1]*dt;A.pos[q+2]+=A.vel[v+2]*dt;const e=1-(1-t)*(1-t);A.pos[q+3]=s0[i]+(s1[i]-s0[i])*e;A.misc[q]+=spin[i]*dt;const add=A.misc[q+2]>.1;let a=al[i]*(add?(t<.6?1:(1-t)/.4):(1-t)*(1-t*.3));if(fin[i])a*=Math.min(1,life[i]/fin[i]);A.col[q+3]=a}
    for(let i=0;i<cUsed;i++){const c=C[i];if(c.t<0||c.rest)continue;c.t+=dt;c.v.y-=9.8*dt;const s=c.v.length()*dt;v1.copy(c.v).normalize();const h=s>1e-5?ctx.physics.raycast(c.p,v1,s+.008):null;if(h){c.p.copy(h.point).addScaledVector(h.normal,.008);const d=c.v.dot(h.normal);c.v.addScaledVector(h.normal,-d*1.38).multiplyScalar(.55);c.w.multiplyScalar(.5);if(c.v.lengthSq()<.12&&h.normal.y>.5)c.rest=true}else c.p.addScaledVector(c.v,dt);if(c.t>4)c.rest=true;
      const w=c.w.length();if(w>.01){q1.setFromAxisAngle(v1.copy(c.w).divideScalar(w),w*dt);c.q.premultiply(q1)}m4.compose(c.p,c.q,sc.set(c.s,c.s,c.s));cas.setMatrixAt(i,m4);cas.instanceMatrix.needsUpdate=true}
    ml*=Math.exp(-dt/Math.max(.01,mlT*.45));if(ml<.01)ml=0;boom*=Math.exp(-dt*7);if(boom<.004)boom=0}
   muzzleL.intensity=ml;if(boom>0){fireL.position.copy(boomP);fireL.intensity=boom*420;fireL.distance=40}else{fireL.distance=26;fireL.intensity=fireI?fireI*(.8+.2*Math.sin(ctx.time*17)*Math.sin(ctx.time*31+1)):0}
   upload()},
  warm(){P(0,-900,0,0,0,0,.1,1,1,1,1,1,1,0,0);upload();cas.count=Math.max(1,cas.count)},
  clear(){n=0;g.instanceCount=0;di=dUsed=0;dec.count=1;dec.setMatrixAt(0,Z0);dec.instanceMatrix.needsUpdate=true;ci=cUsed=0;cas.count=0;for(const c of C)c.t=-1;ml=boom=fireI=0;muzzleL.intensity=fireL.intensity=0}};
 return F}

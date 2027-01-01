// View-model materials. They render inside the normal scene (same lights, shadows, fog, post) but a vertex-shader
// patch squeezes their depth into the nearest 4% of the range, so the gun never cuts into walls, and applies its own FOV.
import * as THREE from 'three';
export const VM={vmK:{value:1},vmHide:{value:0},vmSun:{value:1}},DRESS={vmDress:{value:0}};   // 1: the sleeves of a stolen army coat
// Vera's streets and underground rooms share one scene. Their directional
// sun must not illuminate the camera rig beneath the shelter roof. Leave
// spotlights, room irradiance and local muzzle lights intact.
export function viewShader(s){
 Object.assign(s.uniforms,VM);s.vertexShader='uniform float vmK,vmHide;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.xy*=vmK;gl_Position.z=gl_Position.z*.04-gl_Position.w*.96;if(vmHide>.5)gl_Position=vec4(3.,3.,3.,1.);');
 const direct='getDirectionalLightInfo( directionalLight, directLight );';
 const lights=THREE.ShaderChunk.lights_fragment_begin.replace(direct,direct+' directLight.color*=vmSun;');
 s.fragmentShader='uniform float vmSun;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',lights)
}
// The held rig fills far more pixels than the character material normally
// would. Use its existing scanned texels and bind-space normals for relief.
// The NPC shader and draw count stay unchanged.
export function armViewShader(s){
 viewShader(s);Object.assign(s.uniforms,DRESS);s.fragmentShader='uniform float vmDress;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`
 {
  float cuffWidth=max(.0001,fwidth(vRest.y));
  float surfaceId=floor(vMat.x*255.+.5);
  bool glove=surfaceId==3.;
  if(glove||surfaceId==0.){
   float grain=clamp((cDet.b-.5)*2.,-.55,.55);
   vec3 nap=vBas*cOff;
   normal=normalize(normal+nap*(glove?.32:.55));
   float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   float rim=(1.-facing)*(1.-facing);
   diffuseColor.rgb*=1.+grain*(glove?.62:.48)+rim*(glove?.42:.16);
   if(glove)roughnessFactor=clamp(roughnessFactor*.84-.10*grain,.35,.8);
   else {
    if(vmDress>.5){ // the soldiers' own pattern (actors/kit.js), on the weave of this sleeve
     vec3 q=vRest*vec3(1.,1.15,1.)+vec3(cn(vRest*30.),cn(vRest*30.+9.),cn(vRest*30.+17.))*.030;
     float k1=smoothstep(.50,.53,cn(q*vec3(15.,20.,15.)+3.)),k2=smoothstep(.56,.59,cn(q*vec3(18.,25.,18.)+21.)),k3=smoothstep(.66,.69,cn(q*vec3(32.,41.,32.)+40.));
     vec3 cloth=mix(mix(mix(vec3(.20,.21,.115),vec3(.075,.105,.045),k1),vec3(.115,.070,.038),k2),vec3(.022,.024,.018),k3);
     diffuseColor.rgb=cloth*(.6+2.2*dot(diffuseColor.rgb,vec3(.3,.6,.1)));
    }
    // Faded cuff piping follows the cloth as the forearm bends.
    float cuff=abs(vRest.y-.061);
    float thread=1.-smoothstep(.00065,.00065+cuffWidth,cuff);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.19,.12),thread*.7);
   }
  }
 }
 #include <lights_physical_fragment>`);
}
export function patch(m,key='vm',extra){
 m.onBeforeCompile=s=>{viewShader(s);extra?.(s)};
 m.customProgramCacheKey=()=>key;return m
}
export function rng(s=1){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
// Tileable value-noise fbm
export function noise(seed=1){const r=rng(seed),L=new Float32Array(65536);for(let i=0;i<65536;i++)L[i]=r();
 const at=(x,y,px,py,o)=>L[((((x%px)+px)%px)*73+(((y%py)+py)%py)*9157+o*3571)&65535],f=(u,v,px,py,o)=>{const x=u*px,y=v*py,i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(at(i,j,px,py,o)*(1-a)+at(i+1,j,px,py,o)*a)*(1-b)+(at(i,j+1,px,py,o)*(1-a)+at(i+1,j+1,px,py,o)*a)*b};
 return(u,v,px=4,py=px,oct=4)=>{let s=0,a=.5,t=0;for(let o=0;o<oct;o++){s+=a*f(u,v,px<<o,py<<o,o);t+=a;a*=.5}return s/t}}
function tex(n,fn,srgb,rep=true){const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=fn(x/n,y/n),i=(y*n+x)*4;for(let k=0;k<3;k++)d[i+k]=Math.max(0,Math.min(255,(typeof c==='number'?c:c[k])*255));d[i+3]=255}
 return tiledTexture(d,n,srgb)}
function tiledTexture(d,n,srgb){const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
function dawnEnv(renderer){const s=new THREE.Scene(),g=new THREE.SphereGeometry(10,32,16),c=[],p=g.attributes.position,C=new THREE.Color(),sky=new THREE.Color(0x7d96b8),hor=new THREE.Color(0xf2c08a),gr=new THREE.Color(0x5a4634);
 for(let i=0;i<p.count;i++){const y=p.getY(i)/10;y>0?C.copy(hor).lerp(sky,Math.min(1,y*1.8)):C.copy(hor).multiplyScalar(.7).lerp(gr,Math.min(1,-y*4));c.push(C.r,C.g,C.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));const sun=new THREE.Mesh(new THREE.SphereGeometry(1.3),new THREE.MeshBasicMaterial({color:new THREE.Color(9,6.5,4)}));sun.position.set(-7,3.5,2.5);s.add(sun);
 const w=new THREE.Mesh(new THREE.BoxGeometry(3,3,.1),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.7,1.9)}));w.position.set(3,7,-3);w.lookAt(0,0,0);s.add(w);
 const pm=new THREE.PMREMGenerator(renderer),t=pm.fromScene(s,.03).texture;pm.dispose();return t}
// The explicit reflection map does not inherit scene.environmentIntensity.
// Attenuate that map only, leaving direct sunlight, local lights and the
// torch on the same material path as the hands.
export function weaponReflections(ctx,M){
 const materials=[M.steel,M.poly,M.wood,M.brass,M.cloth,M.skin,M.glass];
 const intensity=materials.map(m=>m.envMapIntensity);
 let gain;
 return dt=>{
  const shelter=ctx.city?.chapters?.shelter?.inside;
  VM.vmSun.value=shelter?0:1;
  const interior=shelter||ctx.world?.under?.()>.5;
  const ambient=ctx.scene.environmentIntensity??1;
  const local=interior?Math.max(0,ctx.world.lightAt?.(ctx.player.pos)??0):0;
  const target=interior ? .045+.20*local+(ctx.torch?.on ? .05 : 0) : .06+.84*Math.min(1,ambient);
  if(gain===target)return;
  gain=gain===undefined||Math.abs(gain-target)<.001?target:gain+(target-gain)*(1-Math.exp(-16*dt));
  for(let i=0;i<materials.length;i++)materials[i].envMapIntensity=intensity[i]*gain
 }
}
export function createMaterials(ctx){
 const N=noise(7),N2=noise(21),r=rng(5),n=512,scr=new Float32Array(n*n);
 // Most rubs follow the receiver. Break up the few diagonal tool marks.
 for(let k=0;k<235;k++){let x=r()*n,y=r()*n;const a=k%3?r()*.24-.12:r()*6.28,l=12+r()*r()*126,s=.38+r()*.58;for(let i=0;i<l;i++){x+=Math.cos(a);y+=Math.sin(a)*.6;scr[(((y|0)%n+n)%n)*n+(((x|0)%n+n)%n)]=s*Math.sin(i/l*3.14)}}
 const S=(u,v)=>scr[Math.min(n-1,v*n|0)*n+Math.min(n-1,u*n|0)];
 // Bake both responses together. Hot rubs expose smoother, paler metal.
 // Store the height separately in red so polishing never indents a whole panel.
 const response=new Uint8Array(n*n*4);
 const steelMap=tex(n,(u,v)=>{
  const w=N(u,v,5,5,4),grain=N2(u,v,9,155,2)-.5,scratch=S(u,v);
  const oil=Math.max(0,.49-w),rub=Math.max(0,w-.56),fine=N2(u,v,83,83,2)-.5;
  const d=.75+.19*grain+.13*fine+rub*.84-oil*.56+scratch*.64;
  const i=((v*n|0)*n+(u*n|0))*4;
  response[i]=255*(.5+.29*grain+.16*fine-.22*scratch);
  response[i+1]=255*Math.min(.92,Math.max(.27,.48+.16*grain+.11*fine-rub*.73+oil*.65-scratch*.3));
  response[i+3]=255;
  return [d*.978+rub*.09,d,d*1.024-rub*.08]
 },true);
 const steelR=tiledTexture(response,n,false);
 const woodMap=tex(n,(u,v)=>{const w=N(u,v,2,5,3),ring=Math.abs(Math.sin((v*9+w*3.2+N(u,v,1,14,2)*.8)*Math.PI)),p=N2(u,v,8,120,2),d=.60+ring*.20+(p-.5)*.38-(p>.72?.10:0);return[d*1.04,d*.96,d*.86]},true);
 const woodR=tex(256,(u,v)=>.5+(N2(u,v,8,90,2)-.5)*.5);
 const cloth=(u,v)=>{const a=Math.sin(u*Math.PI*2*32),b=Math.sin(v*Math.PI*2*32),k=(a*b>0?a*a:b*b);return .55+k*.3+(N(u,v,6,6,3)-.5)*.5};const clothMap=tex(256,cloth,true),clothB=tex(256,cloth);
 const env=ctx.scene.environment||dawnEnv(ctx.renderer),M={},std=(k,o)=>M[k]=patch(new THREE.MeshStandardMaterial({vertexColors:true,envMap:env,envMapIntensity:.75,...o}));
 std('steel',{map:steelMap,roughnessMap:steelR,roughness:.94,metalness:.78,bumpMap:steelR,bumpScale:.39,envMapIntensity:.91});
 std('brass',{map:steelMap,roughnessMap:steelR,roughness:.55,metalness:.9});
 std('wood',{map:woodMap,roughnessMap:woodR,roughness:.78,metalness:0,bumpMap:woodR,bumpScale:.66});
 std('poly',{roughnessMap:steelR,roughness:1,metalness:.05,bumpMap:steelR,bumpScale:.5});
 std('cloth',{map:clothMap,roughness:.95,metalness:0,bumpMap:clothB,bumpScale:1.2,envMapIntensity:.4});
 std('skin',{roughness:.62,metalness:0,roughnessMap:clothB,bumpMap:clothB,bumpScale:.35,envMapIntensity:.45});
 std('glass',{roughness:.05,metalness:.6,envMapIntensity:.9});
 M.env=env;return M}
// Lettered/drawn plate
export function plateMat(M,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return patch(new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.9,envMap:M.env,envMapIntensity:.4,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}),'vmplate')}

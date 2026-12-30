import {seatBases} from "../city/base-grade.js";
import {prisonOverlap,scenicSites} from '../city/prison-clearance.js';
// The real city beyond the playable quarter: DEM hills, river, 4,000 real footprints. Drawn in its own scene behind the world.
import * as THREE from 'three';
import {RIVER_Y,eastBank} from '../world/far.js';
import {inside,polyDist} from '../world/geo.js';
import {riverbank} from './riverbank.js';
import {GRID,HEIGHTS,WATER,CITY} from './far-data.js';
import {landmarks,mastSkyline,DEDA,kartlisDeda} from './landmarks.js';
import {FOGFN,SUNG,LOOK,v3} from './look.js';
import {uniforms as GI} from './gi.js';
import {FACADE} from '../world/facade.js';
const N=GRID.length,rnd=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const idx=v=>{let a=0,b=N-1;while(b-a>1){const m=a+b>>1;GRID[m]<=v?a=m:b=m}return a};
export const farHeight=(x,z)=>{x=Math.max(GRID[0],Math.min(GRID[N-1]-1,x));z=Math.max(GRID[0],Math.min(GRID[N-1]-1,z));const i=idx(x),j=idx(z),a=(x-GRID[i])/(GRID[i+1]-GRID[i]),b=(z-GRID[j])/(GRID[j+1]-GRID[j]),h=(i,j)=>HEIGHTS[j*N+i];
 return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v};
const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1,z*2.1)*.3+noise(x*4.3,z*4.3)*.15;

// Pack several scales of periodic value noise into the old 256² map budget.
// The red channel drives large patches of brush, green is broken stone and
// blue supplies the smaller cracks. Generated only when building the backdrop.
function hillsideMaterial(){
 const pixels=new Uint8Array(256*256*4);
 const seed=Uint8Array.from({length:65536},(_,i)=>rnd(i,7)*256);
 function field(x,y,period){
  const i=x|0,j=y|0,a=x-i,b=y-j,t=a*a*(3-2*a),s=b*b*(3-2*b);
  const r=(i+1)%period,u=((j+1)%period)*256,v=j*256;
  return (seed[v+i]*(1-t)+seed[v+r]*t)*(1-s)+(seed[u+i]*(1-t)+seed[u+r]*t)*s;
 }
 for(let y=0,k=0;y<256;y++)for(let x=0;x<256;x++,k+=4){
  const f=n=>field(x*n/256,y*n/256,n);
  pixels[k]=.58*f(7)+.27*f(19)+.15*f(43);
  pixels[k+1]=.53*f(39)+.30*f(89)+.17*seed[k>>2];
  pixels[k+2]=seed[k>>2];pixels[k+3]=255;
 }
 const map=new THREE.DataTexture(pixels,256,256);
 map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.generateMipmaps=true;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.needsUpdate=true;
 const m=new THREE.MeshLambertMaterial({vertexColors:true,map});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vBank;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvBank=vec2(position.y,1.-normal.y);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vBank;')
   .replace('#include <map_fragment>','')
   .replace('#include <color_fragment>',`#include <color_fragment>
    // Dry schist outcrops interrupt the canopy along steep valley walls.
    vec3 brush=texture2D(map,vMapUv*.57).rgb;
    vec3 grain=texture2D(map,mat2(1.63,1.22,-1.22,1.63)*vMapUv).rgb;
    float openBank=smoothstep(.03,.20,vBank.y);
    float gaps=brush.r+.55*(grain.r-.5)+.4*(grain.g-.5);
    float stone=smoothstep(.33,.62,gaps+.25*openBank-.11)*openBank;
    vec2 layers=vec2(vMapUv.x+vMapUv.y*.42,(vBank.x+brush.r*4.+grain.g)*.035);
    vec3 seam=texture2D(map,layers).rgb;
    vec3 rock=mix(vec3(.092,.064,.047),vec3(.245,.193,.143),seam.r);
    rock*=.50+.55*seam.g+.42*grain.g+.15*grain.b;
    vec3 leaves=diffuseColor.rgb*(.22+.32*brush.r+.23*brush.g+.19*grain.g);
    diffuseColor.rgb=mix(leaves,rock,stone);
   `);
 };
 return m;
}
// Break up the hard DEM crest west of Sololaki with low, irregular copses.
// Seat each crown on the rendered slope and keep the monument approach clear.
function brushAssets(){
 const shape=new THREE.IcosahedronGeometry(1),unit=shape.attributes.position,c=[];
 for(let k=0;k<unit.count;k++){
  const a=.60+.42*unit.getY(k);
  c.push(.109*a,.145*a,.063*a);
 }
 shape.setAttribute('normal',unit.clone()); // smooth lighting over the unit sphere
 shape.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 return {geometry:shape,material:new THREE.MeshLambertMaterial({vertexColors:true})}
}
function foothillBrush(ground){
 const {geometry,material}=brushAssets();
 const m=new THREE.InstancedMesh(geometry,material,140*4);
 const transform=new THREE.Matrix4(),color=new THREE.Color();m.count=0;
 for(let i=0;i<140;i++){
  const cx=-995+460*rnd(i,1),cz=-106+110*rnd(i,2);
  if(fbm(cx*.025,cz*.022)<.46||Math.hypot(cx+515,cz-14)<68)continue;
  for(let j=0;j<4;j++){
   const id=i*4+j,x=cx+rnd(id,8)*16-8,z=cz+rnd(id,9)*11-5;
   const r=2+rnd(id,5)*3,h=r*(.68+.55*rnd(id,3)),y=ground(x,z)-.45;
   const tint=.74+.54*rnd(id,4);
   m.setMatrixAt(m.count,transform.makeScale(r,h,r).setPosition(x,y,z));
   m.setColorAt(m.count++,color.setScalar(tint));
  }
 }
 m.name='foothill-brush';return m;
}
// Short stretches of Wine Ascent, Dutu Megreli, the embankment and its
// hillside service lane. Rounded survey points from the OSM cache used by
// skyridge.py, in the same frame as ridge-colours. Only the distant pass.
const TERRACES=[
 [[85,-485],[108,-425],[111,-419],[119,-425],[141,-438],[153,-443]],
 [[60,-335],[68,-340],[76,-343],[89,-352],[92,-362],[105,-410],[111,-419]],
 [[63,-295],[118,-263],[181,-235],[239,-219]],
 [[138,-312],[144,-272],[149,-268],[156,-266],[220,-255]]
];
function terraces(ground,quad){
 // Interpolate each shoulder independently. Stone faces meet the earth
 // on the downhill side, even where the survey cuts across a steep grade.
 const face=(a,b,c,d,col)=>quad(a,b,c,d,col,0,0,0,0,0,-2);
 for(const path of TERRACES){
  let last;
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
   const count=Math.ceil(len/5);
   for(let j=i===1?0:1;j<=count;j++){
    const X=x+dx*j/count,Z=z+dz*j/count;
    const at=offset=>[X+dz/len*offset,Z-dx/len*offset];
    const left=at(-2.6),right=at(2.6);
    const h=Math.max(ground(X,Z),ground(...left),ground(...right))+.17;
    const pt=([x,z],y)=>[x,y,z];
    const row=[pt(at(-2.95),h-4.15),pt(at(-2.95),h+.47),pt(left,h+.47),
     pt(left,h),pt(right,h),pt(right,h+.47),pt(at(2.95),h+.47),pt(at(2.95),h-4.15)];
    if(last){
     const stone=[.236,.198,.151],lip=[.196,.169,.129],road=[.132,.123,.111];
     const colors=[stone,lip,stone,road,stone,lip,stone];
     for(let k=0;k<7;k++)face(last[k],row[k],row[k+1],last[k+1],colors[k])
    }
    last=row
   }
  }
 }
}

// Reuse the foothill crown mesh, keeping the east bank independently
// frustum-cullable. Lowest lobes go below grade. No floating tree cones.
function eastGardens(brush,ground,compact=false){
 const gardens=new THREE.InstancedMesh(brush.geometry,brush.material,299);
 gardens.name='avlabari-gardens';gardens.count=0;
 const matrix=new THREE.Matrix4(),color=new THREE.Color();
 const buildings=[];
 for(let i=0;i<CITY.length;i+=7){
  const [x,z,a,b]=CITY.slice(i,i+4);
  if(x>=30&&x<1170&&z>-620&&z<180&&Math.max(Math.abs(x-AT[0]),Math.abs(z-AT[1]))>=330)buildings.push([x,z,.5*Math.hypot(a,b)])
 }
 function cluster(x,z,seed,r){
  if(gardens.count+(x<370?5:3)>299||compact&&x<350||ground(x,z)<2||buildings.some(([u,v,d])=>(x-u)**2+(z-v)**2<(d+.5*r)**2))return;
  // A low thicket with an uneven upper crown, including a few slender
  // uprights. Satellite lobes break up the silhouette on the skyline.
  for(let i=0;i<(x<370?5:3);i++){
   const angle=i*2.4+seed,radius=i===0?0:r*(.48+.65*rnd(seed,i+5));
   const X=x+Math.cos(angle)*radius,Z=z+Math.sin(angle)*radius;
   const size=r*(i?.38+.34*rnd(seed,i+19):.82);
   const h=size*(i?.54+.46*rnd(seed,i+24):.83+.68*rnd(seed,12));
   const y=ground(X,Z)+h*(i?.29:.56);
   matrix.makeRotationY(rnd(seed,i+38)*Math.PI);
   matrix.scale(new THREE.Vector3(size*1.13,h,size*.83)).setPosition(X,y,Z);
   gardens.setMatrixAt(gardens.count,matrix);
   const tone=.47+.74*rnd(seed,i+37);
   gardens.setColorAt(gardens.count++,color.setRGB(tone*(.83+.31*rnd(seed,i)),tone,tone*.83))
  }
 }
 for(const path of TERRACES){
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
   for(let p=6;p<len;p+=11){
    const seed=x*17+z+p,side=(rnd(seed,1)<.33?-1:1)*(6+8*rnd(seed,2));
    cluster(x+(dx*p-dz*side)/len,z+(dz*p+dx*side)/len,seed,3.1+2.3*rnd(seed,3))
   }
  }
 }
 // Narrow ribbons of vegetation rise behind the retaining walls.
 for(let i=0;i<11;i++){
  const x=80+11.3*i,z=-295+.45*(x-73)-rnd(i,75)*7;
  cluster(x,z,i+603,3.5+2*rnd(i,76))
 }
 // On the eastern skyline clusters follow the low bank below the flats.
 // Keep gaps at mapped buildings and below the visible waterline.
 for(let i=0;i<38;i++){
  const z=-124+7.7*i,x=838+.81*z+67*rnd(i,91);
  if(ground(x,z)>5)cluster(x,z,i+705,4.8+3.8*rnd(i,106))
 }
 // Small planted courts tucked between tenement walls above the bend.
 for(let i=0;i<66;i++){
  const z=-190+310*rnd(i,51),x=940+.6*z+153*rnd(i,62);
  if(ground(x,z)>8)cluster(x,z,i+155,4.5+3*rnd(i,53))
 }
 return gardens
}
let AT=[0,0]; // centre of the detailed world (the map's)
// The DEM uses cells up to 90 m wide under Vera. A per-vertex distance
// cutoff can miss a lane crossing a cell diagonally. Lower all four corners
// of the cells touched by the road and shoulders. Keep collision untouched.
export function seatSurveyTerrain(pos,extension){
 const cuts=new Map();
 for(const road of extension.lines||extension.roads)for(let j=1;j<road.length;j++){
  const [x,z]=road[j-1],[u,v]=road[j],steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/6));
  for(let i=0;i<=steps;i++){
   const a=x+(u-x)*i/steps,b=z+(v-z)*i/steps,y=extension.ground(a,b);
   if(!Number.isFinite(y))continue;
   const right=idx(a+42)+1,bottom=idx(b+42)+1;
   for(let k=idx(b-42);k<=bottom;k++)for(let l=idx(a-42);l<=right;l++){
    const index=(k*N+l)*3+1;
    if(pos[index]>y-10){
     pos[index]=y-10;
     cuts.set(index,[l,k])
    }
   }
  }
 }
 // Blend the exposed ring of DEM triangles into the lowered road bed.
 // Only spread an actual cut. Leave natural valleys and distant peaks alone.
 // The shoulder rises gently for one cell, reaching the original grade by
 // the second or third. Never raise the terrain through the road surface.
 const cap=new Map();
 for(const [index,[i,j]] of cuts){
  const x=GRID[i],z=GRID[j],y=pos[index];
  for(let b=idx(z-240);b<=idx(z+240);b++)for(let a=idx(x-240);a<=idx(x+240);a++){
   const k=(b*N+a)*3+1;
   // Keep the Old Town seam on the previous DEM. A broad cut here would
   // expose the edge of its independently rendered 5 m hillside.
   if(cuts.has(k)||GRID[b]>-600)continue;
   const d=Math.hypot(GRID[a]-x,GRID[b]-z);
   if(d>=240)continue;
   const target=y+.09*d+.00088*d*d;
   const blend=Math.max(THREE.MathUtils.smoothstep(d,150,240),THREE.MathUtils.smoothstep(GRID[b],-900,-600));
   if(pos[k]>target)cap.set(k,Math.min(cap.get(k)??Infinity,THREE.MathUtils.lerp(target,pos[k],blend)))
  }
 }
 for(const [index,height] of cap)pos[index]=height;
}
function terrain(inner,extension){
 const pos=new Float32Array(N*N*3),col=new Float32Array(N*N*3),uv=new Float32Array(N*N*2),C=new THREE.Color(),forest=new THREE.Color(.15,.21,.08),scrub=new THREE.Color(.26,.29,.12),dry=new THREE.Color(.42,.34,.19),town=new THREE.Color(.37,.31,.25);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,x=GRID[i],z=GRID[j];let y=HEIGHTS[k];const m=Math.max(Math.abs(x-AT[0]),Math.abs(z-AT[1])),far=Math.hypot(x,z);
  const sl=i&&j&&i<N-1&&j<N-1?Math.hypot((HEIGHTS[k+1]-HEIGHTS[k-1])/(GRID[i+1]-GRID[i-1]),(HEIGHTS[k+N]-HEIGHTS[k-N])/(GRID[j+1]-GRID[j-1])):.1;
  const n=fbm(x/260,z/260);y+=(far>900?(fbm(x/420,z/420)-.5)*Math.min(26,sl*70):0);
  if(m<inner)y-=Math.min(14,(inner-m)*.14);                        // sink beneath the detailed world
  const woods=THREE.MathUtils.clamp((sl-.10)*6+(n-.5)*1.6,0,1),high=THREE.MathUtils.smoothstep(y,60,160);
  C.copy(town).lerp(dry,Math.min(1,high*.8+n*.3)).lerp(scrub,Math.min(1,woods*1.5)).lerp(forest,THREE.MathUtils.clamp(woods*1.5-.45+(n-.5),0,1));
  pos.set([x,y,z],k*3);C.toArray(col,k*3);uv.set([x/120,z/120],k*2)}
 if(extension?.survey)seatSurveyTerrain(pos,extension);
 if(extension?.bases)seatBases(pos,extension.bases);
 const ix=[];for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){if(extension?.ridge?.inside(GRID[i],GRID[j]))continue;const a=j*N+i;ix.push(a,a+N,a+1,a+1,a+N,a+N+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const m=new THREE.Mesh(g,hillsideMaterial());m.name='far-terrain';return m}

// The old town's foreground water and quay use RIVER_Y. The draped DEM
// can put the far river above the walking camera here, showing its underside
// against the sky. Blend back before the downstream embankment starts.
function water(ridge,quay){let pos=[],ix=[];
 for(const w of WATER){const V=a=>{const r=[];for(let i=0;i<a.length;i+=2)r.push(new THREE.Vector2(a[i],a[i+1]));return r},o=V(w.o),h=w.h.map(V);if(o.length<3)continue;const base=pos.length/3;for(const p of[o,...h].flat())pos.push(p.x,0,p.y);for(const t of THREE.ShapeUtils.triangulateShape(o,h))ix.push(base+t[0],base+t[1],base+t[2])}
 // river surface drapes slightly above the coarse bed
 for(let i=0;i<pos.length;i+=3){const x=pos[i],z=pos[i+2],y=farHeight(x,z)+1.2;pos[i+1]=ridge?ridge.water(x,z,y):y;
  if(quay&&z<0){
   const edge=Math.max((x-220)/160,(-x-90)/145,(-z-253)/155);
   pos[i+1]=THREE.MathUtils.lerp(RIVER_Y-.08,pos[i+1],THREE.MathUtils.smoothstep(edge,0,1))
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{cinePlane:GI.cinePlane,cinePl:GI.cinePl},side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-40,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vP;uniform sampler2D cinePlane;uniform vec4 cinePl;${FOGFN}
 float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 r=vP-cameraPosition,v=normalize(r);float d=length(r),k=1./(1.+d*.004);float w=ns(vP.xz*vec2(.11,.16))*.6+ns(vP.xz*vec2(.031,.043)+7.)*.4;
  vec3 n=normalize(vec3((w-.5)*.35*k,1.,(ns(vP.zx*.13+3.)-.5)*.35*k)),R=reflect(v,n);float f=.03+.97*pow(1.-max(dot(-v,n),0.),4.);
  vec3 sky=mix(cineHaze(vec3(R.x,0.,R.z)),${v3(LOOK.refl)},smoothstep(.05,.55,abs(R.y)));if(cinePl.x>.5)sky=texture2D(cinePlane,clamp(gl_FragCoord.xy*cinePl.zw+n.xz*vec2(.35,.22),.002,.998)).rgb;vec3 c=mix(vec3(.055,.115,.105)*(1.+.5*w),sky,clamp(f*1.1+.10,0.,1.));
  c+=${v3(LOOK.glint)}*pow(max(dot(R,${SUNG}),0.),90.);gl_FragColor=vec4(mix(c,cineHaze(r),cineFog(r,cameraPosition.y,1.)),1.);}`}));m.name='far-water';return m}

const WALLS=[[.66,.55,.42],[.58,.47,.37],[.70,.62,.52],[.52,.36,.28],[.62,.56,.50],[.48,.44,.42],[.64,.50,.34]],ROOFS=[[.44,.17,.09],[.38,.15,.09],[.50,.22,.12],[.33,.20,.15],[.36,.34,.34]];
const TIN=[[.12,.142,.14],[.22,.23,.219],[.136,.165,.169],[.236,.143,.09]];
// keep sculpted landmarks free of their raw footprints
const CLEAR=[[473,-1043,78],[-515,14,62],[-2152,-851.5,120],[-276,-354,18],[-762,-949,14],[394,-786,14],[-450,20,45],[-430,-5,40]];
// The centre of a long block can be far from a street its end wall touches.
export function besideRoad(distance,x,z,a,b,deg,room=42){
 const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),n=Math.ceil(a/8),m=Math.ceil(b/8);
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  if(i%n&&j%m)continue;
  const u=(i/n-.5)*a,v=(j/m-.5)*b;if(distance(x+u*c-v*s,z+u*s+v*c)<room)return true;
 }
 return false
}
function city(inner,extension,ground){
 const sites=scenicSites(extension);
 const P=[],C=[],W=[];const quad=(a,b,c,d,col,u0,u1,v0,v1,s=0,w=-1,base=col)=>{for(const[p,u,v]of[[a,u0,v0],[b,u1,v0],[c,u1,v1],[a,u0,v0],[c,u1,v1],[d,u0,v1]]){P.push(...p);C.push(...(v===v0?base:col));W.push(u,v,s,w)}}; // aW: bays, floors, seed+256*(style+8*floors), bay width (-1 roof, -2 plain)
 const tri=(a,b,c,col)=>{if((b[2]-a[2])*(c[0]-a[0])<(b[0]-a[0])*(c[2]-a[2]))[b,c]=[c,b];for(const p of[a,b,c]){P.push(...p);C.push(...col);W.push(0,0,0,-1)}};
 const block=(x,y,z,t,w,h,d,col)=>{const c=Math.cos(t),s=Math.sin(t),q=(i,j,Y)=>[x+i*w/2*c-j*d/2*s,Y,z+i*w/2*s+j*d/2*c],K=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let n=0;n<4;n++){const a=K[(n+1)%4],b=K[n];quad(q(...a,y),q(...b,y),q(...b,y+h),q(...a,y+h),col,0,0,0,0,0,-2)}quad(q(-1,1,y+h),q(1,1,y+h),q(1,-1,y+h),q(-1,-1,y+h),col,0,0,0,0,0,-2)};
 if(extension?.ridge)terraces(ground,quad);
 const order=[];for(let i=0;i<CITY.length;i+=7)order.push(i);const from=i=>Math.hypot(CITY[i]-AT[0],CITY[i+1]-AT[1]);order.sort((i,j)=>from(i)-from(j)); // near ones first: they hide the rest before it is shaded
 for(const i of order){let[x,z,a,b,deg,h,y]=CITY.slice(i,i+7);
  // This backdrop is rendered with separate depth. Keep raw building
  // footprints outside the playable extension even at the north edge.
  if(extension?.survey?extension.distance(x,z)<75:extension&&x>-550&&x<155&&z<-300&&z>-600)continue;
  // Omit the raw funicular station footprint over the playable summit.
  if(extension?.survey&&eastBank(x,z))continue;
  if(extension?.survey&&x===-2015&&z===-748)continue;
  // The canopy and deck also appear as building boxes in the raw bake.
  if(extension?.survey&&z===-536&&((x===-215&&a===100&&b===16)||(x===-232&&a===149&&b===2)))continue;
  if(extension?.skyblocks?.replaces(x,z,a,b))continue;
  if(Math.max(Math.abs(x-AT[0]),Math.abs(z-AT[1]))<inner||CLEAR.some(c=>Math.hypot(x-c[0],z-c[1])<c[2]))continue;const s=rnd(x,z);if(h>9)h*=.9+s*.2;
  // Seat the coarse buildings on the same rendered triangles. Extend
  // foundations down to the lowest corner on steep or newly cut slopes.
  const east=x>330&&x<1350&&z>-480&&z<375;
  if(extension?.survey||east)y=Math.min(y,ground(x,z)+1);
  if(extension?.survey&&besideRoad(extension.distance,x,z,a,b,deg))continue;
  const t=deg*Math.PI/180,ux=Math.cos(t)*a/2,uz=Math.sin(t)*a/2,vx=-Math.sin(t)*b/2,vz=Math.cos(t)*b/2,top=y+h;
  const k=[[x-ux-vx,z-uz-vz],[x+ux-vx,z+uz-vz],[x+ux+vx,z+uz+vz],[x-ux+vx,z-uz+vz]],cw=WALLS[s*7|0].map(c=>c*(.66+.38*rnd(z,x))),q=(n,Y)=>[k[n][0],Y,k[n][1]];
  if(prisonOverlap(sites,k))continue;
  const grade=extension?.survey||east?Math.min(y,...k.map(([a,b])=>ground(a,b))):y;
  const lo=Math.min(y-6,grade-3);
  const big=h>12&&a*b>380||h>19,z0=rnd(x+3,z),st=big?(z0<.8?3:0):z0<.2?2:z0<.42?1:0,nf=Math.min(31,Math.max(1,Math.round(h/3.2))),sd=1+Math.floor(rnd(z,x+9)*254),want=st===3?3.2:2.4+s*.8;
  // Wrap the downhill storeys to grade, keeping the surveyed eaves
  // and bay spacing. Bake soft contact shade into existing wall vertices.
  const extra=Math.min(31-nf,Math.round((y-grade)*nf/h)),courses=nf+extra;
  const bottom=cw.map(c=>c*.29);
  for(let n=0;n<4;n++){const m=(n+1)%4,L=n%2?b:a,nb=Math.max(1,Math.round(L/want)),blank=!big&&L<11&&rnd(n+x,z)<.22;quad(q(m,lo),q(n,lo),q(n,top),q(m,top),cw,0,nb,(lo-y)/h*nf+extra,courses,sd+256*((blank?4:st)+8*courses),L/nb,bottom)}
  // Weathered metal roofs and older clay tile cluster by block. Keep
  // flat service decks on the larger apartment buildings.
  const flat=h>17||b>26,near=Math.hypot(x-AT[0],z-AT[1])<800;
  const roll=rnd(z,s),shape=rnd(x+19,z-11),gable=!flat&&a>b*1.18&&shape<.33;
  const r=flat?0:Math.min(b*(.16+.165*shape),4),f=gable?1:Math.max(.12,1-b/a*(.53+shape*.42));
  const tin=noise(x/113,z/113)*.51+roll*.49;
  const roof=flat?ROOFS[4]:tin>.49?TIN[(shape*4)|0]:ROOFS[(roll*4)|0];
  const cr=roof.map(c=>c*(.72+.37*rnd(x+13,z)));
  // Service cores continue along the east-facing skyline where the
  // individual chimneys already fall below a pixel at walking height.
  if(east&&flat&&big&&!near&&b>7&&a>10){
   const side=roll>.5?-.55:.55;
   block(x+side*ux,top-.17,z+side*uz,t,5.4,2.8,3.7,cw.map(c=>c*.75));
   if(a>30)block(x-side*ux,top-.24,z-side*uz,t,7.4,1.85,3.2,cr)
  }
  if(near){
   // End the flues above the local pitch rather than burying them in the
   // attic. Wide stair cores belong on flat service decks only.
   const lift=flat&&big,N=lift||rnd(x,z+5)<.23?2:1;
   for(let n=0;n<N;n++){
    const e=(n?-.66:.66)*(.48+.52*rnd(n+x,z+1)),v=(rnd(n+x,z+2)-.5)*1.06;
    const X=x+ux*e+vx*v,Z=z+uz*e+vz*v;
    const pitch=r*Math.min(1-Math.abs(v),(1-Math.abs(e))/(1.001-f));
    if(lift&&!n)block(X,top-.2,Z,t,4,2.9,3.2,cw);
    else block(X,top+pitch-.88,Z,t,1.04,2+rnd(n,x)*.94,.78,rnd(n,z)<.6?[.24,.105,.062]:[.29,.265,.224])
   }
   // A sloping painted fascia picks out the eave; it stops on the gable ends.
   const trim=cr.map(c=>c*.47);
   for(let n=0;n<4;n++){
    if(n%2)continue;
    const m=(n+1)%4;
    quad(q(m,top-.32),q(n,top-.32),edge(n),edge(m),trim,0,0,0,0,0,-2)
   }
  }
  function edge(n){
   if(!near)return q(n,top);
   const sign=n<2?-1:1;
   return [k[n][0]+sign*vx*.48/b,top,k[n][1]+sign*vz*.48/b]
  }
  const [p0,p1,p2,p3]=[0,1,2,3].map(edge);
  if(flat){tri(p0,p3,p2,cr);tri(p0,p2,p1,cr)}
  else{
   const A=[x-ux*f,top+r,z-uz*f],B=[x+ux*f,top+r,z+uz*f];
   tri(p1,p0,A,cr);tri(p1,A,B,cr);tri(p3,p2,B,cr);tri(p3,B,A,cr);
   tri(p0,p3,A,gable?cw:cr);tri(p2,p1,B,gable?cw:cr)
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(W,4));g.computeVertexNormals();
 // Same packed colours and normals as the adjoining survey shells.
 g.setAttribute('color',new THREE.Uint8BufferAttribute(Uint8Array.from(C,c=>Math.round(c*255)),3,true));
 g.setAttribute('normal',new THREE.Int8BufferAttribute(Int8Array.from(g.attributes.normal.array,n=>Math.round(n*127)),3,true));
 const m=new THREE.MeshLambertMaterial({vertexColors:true});
 const uRefl={value:0};m.onBeforeCompile=s=>{s.uniforms.uRefl=uRefl;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aW;varying vec2 vQ;flat varying vec2 vI;varying vec3 vP,vNo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=aW.xy;vI=aW.zw;vP=position;vNo=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uRefl;varying vec2 vQ;flat varying vec2 vI;varying vec3 vP,vNo;'+FACADE+`float vno(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh3(i,1.).x,fh3(i+vec2(1,0),1.).x,f.x),mix(fh3(i+vec2(0,1),1.).x,fh3(i+vec2(1,1),1.).x,f.x),f.y);}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec3 N=normalize(vNo),r=vP-cameraPosition,v=normalize(r);float d=length(r);
  if(uRefl>.5){if(vI.y>0.){vec2 f=fract(vQ),w=fwidth(vQ);diffuseColor.rgb*=1.-.75*step(0.,vQ.y)*mix(.2,frc(f,vec2(.32,.28),vec2(.68,.80),w),1.-smoothstep(.4,1.,max(w.x,w.y)));}} // rippled reflection in the river
  else if(vI.y>0.){int pk=int(vI.x+.5);vec3 T=normalize(vec3(N.z,0.,-N.x)+1e-5),c=diffuseColor.rgb*(.84+.32*vno(vec2(vP.x+vP.z,vP.y*.6)*.11));vec2 m=vec2(vI.y,3.2);float gl,lit;vec2 tl;int sn=pk/256;float sd=float(pk-sn*256);
   if(d<800.)c*=1.-.14*smoothstep(.5,.9,vno(vec2((vP.x+vP.z)*.7,vP.y*.06)))*(1.-smoothstep(500.,800.,d));
   facade(vQ,fwidth(vQ)*m,m,sn-sn/8*8,float(sn/8),sd,fract(sd*.37)<.3?1.:0.,vec3(dot(v,T),v.y,dot(v,N)),vec3(dot(${SUNG},T),${SUNG}.y,dot(${SUNG},N)),c,gl,lit,tl);
   // Contact shade immediately below the eaves and over exposed foundations.
   float storey=float(sn/8),edge=max(fwidth(vQ.y),.01);
   float soffit=1.-smoothstep(.025,.15+edge,storey-vQ.y);
   c*=mix(.62,1.,smoothstep(-.32,.56,vQ.y))*(1.-.32*soffit);
   diffuseColor.rgb=c;
   vec3 n=normalize(N+T*tl.x*.05+vec3(0.,tl.y*.03,0.)),R=reflect(v,n);float f=.05+.95*pow(1.-clamp(-dot(v,n),0.,1.),5.);
#ifdef USE_FOG
   totalEmissiveRadiance+=mix(cineHaze(vec3(R.x,0.,R.z)),${v3(LOOK.refl)},smoothstep(.02,.5,R.y))*gl*f*.8*smoothstep(-.12,.02,R.y);
#endif
   totalEmissiveRadiance+=vec3(1.9,.95,.36)*lit*.8;}
  else if(vI.y>-1.5){float k=1.-smoothstep(300.,900.,d);
   // Weathering and standing seams aligned to each pitched roof plane.
   float patchTone=vno(vP.xz*.13);
   diffuseColor.rgb*=.68+.46*patchTone;
   if(k>0.){
    vec2 axis=abs(N.y)>.998?vec2(1.,0.):normalize(vec2(-N.z,N.x));
    float u=dot(vP.xz,axis)*.88,px=fwidth(u);
    float seam=(1.-smoothstep(.025,.075+px*.5,abs(fract(u)-.5)))*(1.-smoothstep(.1,.85,px));
    diffuseColor.rgb*=1.+k*(.29*(vno(vP.xz*.7)-.5)-.36*seam);
   }}}`)};
 const mesh=new THREE.Mesh(g,m);mesh.name='far-city';mesh.onBeforeRender=(R,sc,cam)=>{const v=cam.matrixWorld.determinant()<0?1:0;if(v!==uRefl.value){uRefl.value=v;m.uniformsNeedUpdate=true}};return mesh}

// off: a map elsewhere in the city, with its own origin: [x,y,z] to add to city coordinates to get that map's
export function createBackdrop(ctx,bg,inner=330,at=[0,0],off=null){AT=off?[at[0]-off[0],at[1]-off[2]]:at;
 const grp=new THREE.Group(),ridge=ctx.world.uptown?.ridge;
 const quay=ridge&&!off&&ctx.world.geo?.geo?.water?.find(w=>w.area&&w.cls==='river')?.pts;
 const flat=[terrain(inner,ctx.world.uptown),water(ridge,quay)];
 // Sample the rendered triangles, including the extra relief added above. The DEM alone can be metres off.
 const pos=flat[0].geometry.attributes.position;
 const coarse=(x,z)=>{
  const i=idx(x),j=idx(z),k=j*N+i,u=(x-GRID[i])/(GRID[i+1]-GRID[i]),v=(z-GRID[j])/(GRID[j+1]-GRID[j]);
  return u+v<=1?(1-u-v)*pos.getY(k)+u*pos.getY(k+1)+v*pos.getY(k+N)
   :(u+v-1)*pos.getY(k+N+1)+(1-u)*pos.getY(k+N)+(1-v)*pos.getY(k+1);
 };
 if(ridge){
  const relief=ridge.mesh(coarse);
  if(quay){
   // Leave one grid diagonal of margin along both shores. All four corners of
   // a sloping cell must stay below the surveyed water between them.
   const g=relief.geometry,p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    if(x< -116||x>232||z< -283||z> -114)continue;
    if(inside(quay,x,z)||polyDist(quay,x,z)<22)p.setY(i,Math.min(p.getY(i),RIVER_Y-2))
   }
   g.computeVertexNormals()
  }
  grp.add(relief)
 }
 const ground=(x,z)=>ridge?.height(x,z)??coarse(x,z);
 if(ridge)ctx.world.uptown.skyGround=ground;
 if(ridge&&!off){
  const brush=foothillBrush(ground);
  grp.add(brush,eastGardens(brush,ground),riverbank(ground,flat[1].geometry.attributes.position))
 }
 if(!ridge&&!off&&AT[0]===0&&AT[1]===0&&ctx.mission.id==='baths'){
  grp.add(eastGardens(brushAssets(),ground,true))
 }
 flat.push(city(inner,ctx.world.uptown,ground));
 const blocks=ctx.world.uptown?.skyblocks;
 if(blocks?.group){blocks.bind(flat.at(-1));grp.add(blocks.group)}
 // The near pass clears backdrop depth. Put the monument in the same
 // pass as the actual hillside whenever that terrain is built.
 const nearDeda=!off&&ctx.world.geo?.inFine?.(DEDA.x,DEDA.z);
 if(nearDeda)ctx.scene.add(kartlisDeda(ctx.world.groundAt));
 const site=ctx.world.uptown?.mast;
 if(site?.group){
  // The near camera clips at 1.5 km. Switch before any part of the park
  // reaches it, even during stationary binocular and cutscene shots.
  const proxy=mastSkyline(site.ground),centre=site.at(-138,20),eye=new THREE.Vector3();
  grp.add(proxy);
  const before=bg.onBeforeRender;
  bg.onBeforeRender=function(renderer,scene,camera,...rest){
   before?.call(this,renderer,scene,camera,...rest);
   eye.setFromMatrixPosition(camera.matrixWorld);
   // From below the park, draw the skyline with terrain depth. The
   // foreground pass clears it, exposing buried retaining skirts and a
   // wheel through the ridge. The centre lies on the lowest terrace.
   proxy.visible=eye.y<centre.y-1||eye.distanceToSquared(centre)>850*850;
   site.group.visible=!proxy.visible
  }
 }
 const marks=landmarks(ground,!!site?.group||ctx.mission.id==='mast'||ctx.world.MAP?.city&&!ctx.world.uptown?.survey,nearDeda,ctx.world.uptown?.survey?ctx.world.uptown.distance:null);if(off){for(const m of flat)m.geometry.translate(...off);marks.position.add(new THREE.Vector3(...off))}grp.add(...flat,marks);grp.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()});bg.add(grp);
 return{group:grp,height:off?(x,z)=>farHeight(x-off[0],z-off[2])+off[1]:farHeight}}

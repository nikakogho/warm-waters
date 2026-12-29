// Dynamic props: fuel barrels, alarm posts, cages, flag, crates. reset() restores all of the current mission's.
// F: fixtures of the map, always standing. layouts: mission id -> markers; its loose props (no colliders) are built up front and shown when select(id) picks it.
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch} from './batch.js';
import {rng} from './geo.js';
import {MAP} from './maps/index.js';
export function interactive(ctx,G,B,C,F,layouts){const{scene,bus}=ctx,done=[];let R=rng(3);const mk=(fn,name,p,ry=0)=>{const g=new THREE.Group();g.name=name;g.userData.b=new Batch({chunk:0,name});fn(g.userData.b);scene.add(g);done.push(g);if(p)g.position.copy(p);g.rotation.y=ry;return g};
 const both=(g,h)=>({get visible(){return g.visible},set visible(v){g.visible=v;for(const q of h)q.visible=v}});
 // fuel: red drums on a pallet
 const barrel=p=>{const ry=R()*3,c=Math.cos(ry),s=Math.sin(ry);return both(mk(b=>{for(let i=0;i<5;i++)b.box(-.52+i*.26,.07,0,.2,.03,1.1,L.planks,0xb09468,{skip:''});for(const z of[-.45,0,.45])b.box(0,0,z,1.25,.07,.09,L.planks,0x9a8058)},'fuel',p,ry),[[-.32,.2],[.31,.24],[0,-.3]].map(([x,z],i)=>G.scan.put('Barrel_01',p.x+x*c+z*s,p.y+.1,p.z-x*s+z*c,ry+i*2.3,1,{range:200})))};
 // alarm posts: siren horns, signal lamp and a lit control box
 const lights={};for(const a of F.alarms){const g=mk(b=>{b.box(0,0,-.55,.16,4.4,.16,L.metal,0x6a7060);b.box(0,1,-.42,.5,.7,.22,L.metal,0xb04028,{skip:''});b.box(0,1.12,-.3,.36,.44,.02,L.concrete,0xd8d4c4);b.box(-.08,1.4,-.28,.07,.07,.03,L.cloth,0x30ff60,{em:.7});b.box(.08,1.22,-.28,.12,.12,.05,L.cloth,0xc02010);for(const s of[-1,1])b.at(0,3.9,-.55,s*1.57,b=>{for(let k=0;k<8;k++){const A=k/8*6.283,D=(k+1)/8*6.283,P=(t,r,z)=>[Math.cos(t)*r,Math.sin(t)*r,z];b.quad(P(A,.07,.1),P(D,.07,.1),P(D,.3,.62),P(A,.3,.62),L.metal,0x55564c);b.quad(P(D,.07,.1),P(A,.07,.1),P(A,.3,.62),P(D,.3,.62),L.metal,0xa8a894)}})},'alarm',a.pos,a.yaw);
  const m=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:0x661510,emissive:0xff2410,emissiveIntensity:.8,roughness:.4}));m.position.set(0,4.5,-.55);g.add(m);lights[a.id]=m;C.box('metal',a.pos.x-Math.sin(a.yaw)*.55,a.pos.y,a.pos.z-Math.cos(a.yaw)*.55,.3,4,.3)}
 // cages: three barred sides with colliders; the hinged front door has none, so nav reaches the captive
 const doors={},W=1.25;for(const c of F.cages){const m=0x565c50,cage=mk(b=>{for(const[x,z]of[[-W,-W],[W,-W],[-W,W],[W,W]])b.box(x,0,z,.1,2.25,.1,L.metal,m);for(const y of[.05,1.1,2.18]){for(const s of[-W,W])b.box(s,y,0,.05,.06,W*2,L.metal,m,{skip:''});b.box(0,y,W,W*2,.06,.05,L.metal,m,{skip:''});if(y>2)b.box(0,y,-W,W*2,.06,.05,L.metal,m,{skip:''})}for(let i=-5;i<=5;i++){const u=i*W/5.5;b.box(u,.05,W,.03,2.15,.03,L.metal,m,{skip:'bt'});for(const s of[-W,W])b.box(s,.05,u,.03,2.15,.03,L.metal,m,{skip:'bt'})}b.quad([-W-.1,2.25,W+.1],[W+.1,2.25,W+.1],[W+.1,2.32,-W-.1],[-W-.1,2.32,-W-.1],L.tin,0xb8a890);b.quad([-W-.1,2.3,-W-.1],[W+.1,2.3,-W-.1],[W+.1,2.23,W+.1],[-W-.1,2.23,W+.1],L.tin,0x5a5248);b.box(.6,0,.7,.9,.12,.6,L.cloth,0x7a7a5a)},'cage',c.pos,c.yaw);
  const d=mk(b=>{const q=0x6a7062;for(let i=0;i<=9;i++)b.box(.12+i*.25,.08,0,.03,2.05,.03,L.metal,q,{skip:'bt'});for(const y of[.08,1.05,2.1])b.box(W,y,0,W*2-.1,.06,.05,L.metal,q,{skip:''});b.box(W*2-.25,1,.05,.2,.26,.1,L.metal,0xc8a040,{skip:''})},'cage-door');d.position.set(-W,0,-W);cage.add(d);doors[c.id]={g:d,t:0,open:false};
  const co=Math.cos(c.yaw),si=Math.sin(c.yaw);for(const[x,z,sx,sz]of[[-W,0,.08,W*2],[W,0,.08,W*2],[0,W,W*2,.08]])C.box('metal',c.pos.x+x*co+z*si,c.pos.y,c.pos.z-x*si+z*co,sx,2.2,sz,c.yaw)}
 // supplies
 const ammoBox=p=>{const ry=R()*3,c=Math.cos(ry),s=Math.sin(ry);return both({visible:true},[G.scan.put('wooden_military_crate',p.x,p.y,p.z,ry,.95,{range:120,tint:0x9fb878}),...[-.3,-.12,.2].map((u,i)=>G.scan.put('ammo_box',p.x+c*u,p.y+.44,p.z-s*u,ry+(i-1)*.12,1.1,{range:60}))])},medBox=p=>mk(b=>{b.box(0,0,0,.52,.36,.26,L.metal,0xe8e6dc);b.box(0,.14,.135,.2,.065,.01,L.cloth,0xc02818);b.box(0,.075,.135,.065,.2,.012,L.cloth,0xc02818);b.box(0,.36,0,.2,.05,.05,L.metal,0x444444)},'medkit',p,R()*3),paperBox=p=>{const crate=G.scan.put('wooden_crate_02',p.x,p.y,p.z,1.4,.9),g=mk(b=>{b.box(-.05,.42,0,.34,.03,.26,L.cloth,0xf0e6c4,{skip:'',ry:.3});b.box(.02,.45,.02,.3,.02,.22,L.cloth,0xa04030,{skip:'',ry:.1})},'intel',p,R());g.userData.crate=crate;return g}; // taking the papers leaves the crate
 // a confiscated set on its crate; taking it leaves the crate
 const radioBox=p=>{const ry=R()*3,o=both({visible:true},[G.scan.put('vintage_radio_transceiver',p.x,p.y+.44,p.z,ry,1.15,{range:120})]);o.userData={crate:G.scan.put('wooden_crate_02',p.x,p.y,p.z,ry+.2,.95)};return o};
 // one set per mission; missions that put the same thing in the same place share it
 const made=new Map(),once=(k,p,f)=>{k+=p.toArray().map(v=>v.toFixed(2));if(!made.has(k))made.set(k,f(p));return made.get(k)},sets=new Map();let set=null,M=null;
 for(const[id,m]of layouts){R=rng(3);const s={ex:{}};sets.set(id,s);for(const e of m.explosives)s.ex[e.id]=once('fuel',e.pos,barrel);s.ammo=m.ammoCrates.map(p=>once('ammo',p,ammoBox));s.med=m.medkits.map(p=>once('med',p,medBox));s.intel=m.intel.map(e=>once('intel',e.pos,paperBox));s.radio=(m.radios||[]).map(e=>once('radio',e.pos,radioBox))}
 const put=(g,v)=>{g.visible=v;if(g.userData?.crate)g.userData.crate.visible=v},show=()=>{const on=new Set(set?[...Object.values(set.ex),...set.ammo,...set.med,...set.intel,...set.radio]:[]);for(const g of made.values())put(g,on.has(g))};
 // flag pole: the Russian flag comes down, the five-cross flag goes up
 const cv=fn=>{const c=document.createElement('canvas');c.width=384;c.height=256;fn(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
 const geoT=cv(g=>{g.fillStyle='#f6f3ea';g.fillRect(0,0,384,256);g.fillStyle='#c8202a';g.fillRect(166,0,52,256);g.fillRect(0,102,384,52);const x=(cx,cy)=>{const l=30,w=11,m=6;for(const a of[0,1]){g.beginPath();(a?[[-w,-l],[w,-l],[m,0],[w,l],[-w,l],[-m,0]]:[[-l,-w],[0,-m],[l,-w],[l,w],[0,m],[-l,w]]).forEach(([p,q],i)=>i?g.lineTo(cx+p,cy+q):g.moveTo(cx+p,cy+q));g.fill()}};x(83,51);x(301,51);x(83,205);x(301,205)});
 const occT=cv(g=>['#f4f4f0','#1f3f94','#c3271f'].forEach((q,k)=>{g.fillStyle=q;g.fillRect(0,k*85.4,384,86)})); // Russia; on the main pole, comes down at the end
 const graT=cv(g=>{g.fillStyle='#2c302a';g.fillRect(0,0,384,256);g.fillStyle='#8f2a20';g.fillRect(0,0,384,18);g.fillRect(0,238,384,18);g.fillStyle='#d8d2b8';g.beginPath();g.moveTo(96,160);g.lineTo(172,48);g.lineTo(206,98);g.lineTo(232,68);g.lineTo(292,160);g.fill();g.fillStyle='#2c302a';g.beginPath();g.moveTo(172,48);g.lineTo(156,160);g.lineTo(190,160);g.lineTo(180,104);g.fill();g.fillStyle='#d8d2b8';g.textAlign='center';g.font='bold 48px sans-serif';g.fillText('ГРАНИТ',192,214)}); // the brigade's own banner (invented)
 const uT={value:0},flag=t=>{const g=new THREE.PlaneGeometry(2.7,1.8,14,6).translate(1.35,0,0),m=new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.9});m.onBeforeCompile=s=>{s.uniforms.uTime=uT;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fw=transformed.x/2.7;transformed.z+=fw*(.32*sin(transformed.x*2.4-uTime*5.)+.12*sin(transformed.x*5.+transformed.y*2.-uTime*8.));transformed.y-=fw*fw*.25;')};const f=new THREE.Mesh(g,m);f.castShadow=true;return f};
 const fp=F.flag.pos,pole=new THREE.Vector3(fp.x+.95,fp.y,fp.z-.5),PH=9.4;B.box(pole.x,pole.y-.2,pole.z,1,.45,1,L.ashlar,0xf0e4cc);B.lathe(pole.x,pole.y,pole.z,[[.09,0],[.05,PH]],8,L.metal,0xd8d6cc);B.lathe(pole.x,pole.y+PH,pole.z,[[0,-.1],[.12,0],[0,.12]],8,L.metal,0xe0b860);C.box('stone',pole.x,pole.y-.2,pole.z,1,.45,1);C.cyl('metal',pole.x,pole.y,pole.z,.1,PH,5);
 const occ=flag(occT),geoF=flag(geoT);for(const f of[occ,geoF]){f.position.copy(pole);f.rotation.y=.5;scene.add(f)}// smaller flags at the posts: the state's and the brigade's side by side; they go when the quarter is free
 const small=[];for(const[x,z,t]of MAP.flags){if(G.bldAt(x,z)||G.streamDist(x,z)<1.2)continue;const y=G.ground(x,z);B.lathe(x,y-.1,z,[[.04,0],[.03,4.3]],6,L.metal,0xb8b6ac);C.cyl('metal',x,y,z,.06,4.2,5);const f=flag(t?graT:occT);f.scale.setScalar(.5);f.position.set(x,y+3.75,z);f.rotation.y=.5;scene.add(f);small.push(f)}
 const setFlag=t=>{t=Math.max(0,Math.min(1,t||0));const a=Math.min(1,t/.4),b=Math.max(0,(t-.4)/.6);occ.position.y=pole.y+PH-1.1-a*(PH-2.4);occ.visible=a<1;for(const f of small)f.visible=t<1;geoF.visible=b>0;geoF.position.y=pole.y+1.4+b*(PH-2.5)};setFlag(0);
 const off=new Set(),api={flagPole:pole,raiseFlag:setFlag,removeExplosive(id){const g=set?.ex[id];if(g)g.visible=false},setAlarmDisabled(id,v=true){v===false?off.delete(id):off.add(id)},openCage(id,v=true){if(doors[id])doors[id].open=v}};
 let T=0,alarm=false;bus.on?.('alarm:triggered',()=>{alarm=true});
 bus.on?.('pickup',e=>{const i=e.index??parseInt(String(e.id).replace(/\D/g,''));if(!set)return;const g=e.kind==='ammo'?set.ammo[i]:e.kind==='medkit'?set.med[i]:e.kind==='intel'?set.intel[M.intel.findIndex(q=>q.id===e.id)]??set.intel[i]:e.kind==='radio'?set.radio[M.radios.findIndex(q=>q.id===e.id)]:null;if(g)g.visible=false});
 // Landmark standards share the fort cloth shader and both existing textures.
 api.districtFlag=({district,x,y,z,yaw,scale})=>{
  const cloth=flag(occT);
  cloth.name='District flag '+district;cloth.castShadow=false;
  cloth.position.set(x,y,z);cloth.rotation.y=yaw;cloth.scale.setScalar(scale);
  scene.add(cloth);
  return free=>{cloth.material.map=free?geoT:occT}
 };
 function dressForts(sites){
  for(const t of sites||[]){
   const standard=flag(occT);
   standard.position.copy(t.at(0,-2,6));
   standard.rotation.y=t.yaw+.32;
   standard.scale.setScalar(.92);
   scene.add(standard);
   t.liberate=on=>{standard.material.map=on?geoT:occT}
  }
 }
 return{api,dressForts,select(id){set=sets.get(id);M=layouts.get(id);show()},finish(mats){for(const g of done){for(const m of g.userData.b.build(null,mats)){m.matrixAutoUpdate=true;g.add(m)}delete g.userData.b}},
  reset(){off.clear();alarm=false;setFlag(0);show();for(const k in doors){doors[k].open=false;doors[k].t=0;doors[k].g.rotation.y=0}},
  update(dt,raw=0){T+=raw;uT.value=T;for(const k in lights)lights[k].material.emissiveIntensity=off.has(k)||!M?.alarms.some(a=>a.id===k)?0:alarm?(Math.sin(T*9)>0?5:.4):.8;for(const k in doors){const d=doors[k];if(d.open&&d.t<1){d.t=Math.min(1,d.t+raw*1.4);d.g.rotation.y=1.9*(1-(1-d.t)**2)}}}}}

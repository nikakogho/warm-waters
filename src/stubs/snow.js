// Ski sandbox: 860 m of slope with 230 m of drop, sections of different steepness, groomed piste and deep snow, jumps, trees, a hut and a chairlift. ?gym=snow
// Real player, weapons, sound and screens; no city, no mission, no soldiers. Start it with: node tools/snow.mjs --play
// Down the hill is +z (south), so the low morning sun stands ahead and to the left. What a snow mission can reuse is in src/snow and src/player/ski*.js.
import * as THREE from 'three';
import {FX,vnoise} from '../world/geo.js';import {buildTextures,L} from '../world/textures.js';import {makeMaterials} from '../world/material.js';import {Batch,Colliders} from '../world/batch.js';import {Scans} from '../world/scans.js';import {Lod} from '../world/lod.js';import {kit} from '../world/kit.js';import {leafTime} from '../core/props.js';
import {Tracks} from '../snow/tracks.js';import {createSurface} from '../snow/surface.js';import {Pines} from '../snow/pines.js';import {createWeather} from '../snow/weather.js';import {createLift,cushion} from '../snow/lift.js';import {createSnowSound} from '../snow/sound.js';import {mountains,ridged} from '../snow/mountains.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(x,a,b)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
// [from z, degrees]; the start plateau ends at -412, the run-out begins at 372
export const SECTIONS=[['plateau',-470,0],['push',-430,4.5],['start',-412,12],['steep',-335,24],['rollers',-235,10],['bends',-172,18],['table',-62,9],['wall',2,27],['gates',100,14],['drop',200,17],['tail',292,8],['runout',372,1.2],['base',412,0]];
const HX=110,Z0=-470,Z1=450,NX=HX*2+1,NZ=Z1-Z0+1,LINE=[[-470,4],[-412,4],[-335,14],[-250,-22],[-165,24],[-105,-14],[-45,10],[20,-8],[100,14],[190,-18],[290,12],[372,0],[450,0]],LX=-80;
// jumps: z of the lip, metres off the piste line, height, run-up, half width
export const JUMPS=[{z:-20,u:0,h:2.5,run:13,w:5.5},{z:232,u:-5,h:3.3,run:14,w:5},{z:318,u:4,h:1.4,run:9,w:6}];
export async function create(ctx){const{scene,renderer}=ctx,V=(x,y,z)=>new THREE.Vector3(x,y,z);
 // ---- height: steepness integrated down the hill, smoothed over the seams
 const tan=z=>{let s=0,w=0;for(let k=-8;k<=8;k+=2){let d=0;for(const q of SECTIONS)if(z+k>=q[1])d=q[2];const g=Math.exp(-k*k/40);s+=Math.tan(d*Math.PI/180)*g;w+=g}return s/w},prof=new Float32Array(NZ);{let y=0;for(let i=NZ-1;i>=0;i--){prof[i]=y;y+=tan(Z0+i-.5)}}
 const lineAt=z=>{let i=0;while(i<LINE.length-2&&z>LINE[i+1][0])i++;const[a,p]=LINE[i],[b,q]=LINE[i+1];return mix(p,q,ss(z,a,b))},pz=z=>{if(z<Z0){const d=Z0-z;return prof[0]+d*.30+ss(d,0,260)*40}if(z>Z1)return-(z-Z1)*.10*(1-ss(z,Z1,1500)*.4);const q=z-Z0,i=Math.min(NZ-2,q|0);return mix(prof[i],prof[i+1],q-i)};
 // kickers point along the piste
 const kick=JUMPS.map(j=>{const s=(lineAt(j.z+3)-lineAt(j.z-14))/17,l=Math.hypot(s,1);return{...j,x:lineAt(j.z)+j.u,s:s/l,c:1/l}});
 const groom=(x,z)=>{const u=x-lineAt(z),hw=14+4*Math.sin(z*.021+1)+2.5*vnoise(z/23,3.3,5);let g=1-ss(Math.abs(u),hw,hw+1.3);if(z>355)g=Math.max(g,(1-ss(Math.abs(x+20),66,70))*ss(z,362,380));if(z<-398)g=Math.max(g,(1-ss(Math.abs(x+34),58,62))*(1-ss(z,-408,-398)));return g};
 const flat=z=>Math.max(ss(z,362,392),1-ss(z,-420,-396));
 const raw=(x,z)=>{const u=x-lineAt(z),au=Math.abs(u),g=groom(x,z),off=ss(au,15,60)*(1-flat(z));let y=pz(z);
  // a shallow valley, shoulders, drifts beside the piste, rollers on it
  y+=off*ss(au,18,120)*13+(1-g)*(.32+(vnoise(x/21,z/27,2)-.5)*3.2*ss(au,16,40)*(1-flat(z)*.8)+(vnoise(x/7.5,z/8.5,4)-.5)*.75*(1-flat(z)*.6));
  if(z>-240&&z<-165)y+=.62*Math.sin((z+240)/75*Math.PI*6)*ss(z,-240,-226)*(1-ss(z,-178,-166))*(1-ss(au,17,26));
  // a wind lip in the open snow on the right of the bends
  {const t=z+128+.12*(x-52),k=ss(x,30,42)*(1-ss(x,66,80));y+=k*2.1*ss(t,-16,0)*(1-ss(t,0,2.6))}
  for(const j of kick){const d=(x-j.x)*j.s+(z-j.z)*j.c,w=1-ss(Math.abs((x-j.x)*j.c-(z-j.z)*j.s),j.w-2.6,j.w);if(w>0&&d>-j.run&&d<3)y+=w*j.h*(d<=0?Math.pow((d+j.run)/j.run,1.75):1-ss(d,0,1.6))}
  if(Math.abs(x)>HX){const e=Math.abs(x)-HX;y+=ss(e,0,300)*70*(vnoise(x/90,z/110,7)-.35)+e*.16*(1-ss(e,300,1200))}return y};
 // ---- the slope proper: 1 m grid, read back as a cubic spline, so skis never feel the corners of triangles
 const Hr=new Float32Array(NX*NZ),Hs=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)Hr[j*NX+i]=raw(i-HX,j+Z0);
 const hr=(i,j)=>Hr[cl(j,0,NZ-1)*NX+cl(i,0,NX-1)],bw=(t,o,d)=>{const s=1-t;o[0]=s*s*s/6;o[1]=(3*t*t*t-6*t*t+4)/6;o[2]=(3*s*s*s-6*s*s+4)/6;o[3]=t*t*t/6;d[0]=-s*s/2;d[1]=(9*t*t-12*t)/6;d[2]=-(9*s*s-12*s)/6;d[3]=t*t/2},wx=[0,0,0,0],dx=[0,0,0,0],wz=[0,0,0,0],dz=[0,0,0,0];
 const ground=(x,z,n)=>{const X=cl(x,-HX,HX-.001)+HX,Z=cl(z,Z0,Z1-.001)-Z0,i=X|0,j=Z|0;bw(X-i,wx,dx);bw(Z-j,wz,dz);let h=0,a=0,b=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++){const v=hr(i+p-1,j+q-1);h+=v*wx[p]*wz[q];a+=v*dx[p]*wz[q];b+=v*wx[p]*dz[q]}if(n){const l=Math.hypot(a,1,b);n.set(-a/l,1/l,-b/l)}return h};
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)Hs[j*NX+i]=ground(i-HX,j+Z0);const land=(x,z)=>Math.abs(x)<=HX&&z>=Z0&&z<=Z1?ground(x,z):raw(x,z);
 // ---- kinds of snow, for the skis and for the eye
 const iceAt=(x,z)=>{const g=groom(x,z);return g*Math.max(ss(vnoise(x/9,z/16,11),.50,.72)*Math.max(ss(z,-325,-305)*(1-ss(z,-262,-240)),ss(z,18,34)*(1-ss(z,78,98))))};
 const mw=NX,mh=NZ,md=new Uint16Array(mw*mh*4),hf=THREE.DataUtils.toHalfFloat,sn=new Float32Array(mw*mh*2);for(let j=0;j<mh;j++)for(let i=0;i<mw;i++){const x=i-HX,z=j+Z0,g=groom(x,z),c=iceAt(x,z),k=j*mw+i;sn[k*2]=1-g;sn[k*2+1]=c;md.set([hf(g),hf(x-lineAt(z)),hf((lineAt(z+1)-lineAt(z-1))/2),hf(c)],k*4)}
 const map=new THREE.DataTexture(md,mw,mh,THREE.RGBAFormat,THREE.HalfFloatType);map.minFilter=map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
 const snowAt=(x,z,o)=>{const X=cl(x+HX,0,mw-1.001),Z=cl(z-Z0,0,mh-1.001),i=X|0,j=Z|0,a=X-i,b=Z-j,k=(j*mw+i)*2,f=q=>(sn[k+q]*(1-a)+sn[k+2+q]*a)*(1-b)+(sn[k+mw*2+q]*(1-a)+sn[k+mw*2+2+q]*a)*b;o.powder=f(0);o.ice=f(1);return o};
 const SUND=V(170,72,105),sunDir=V(Math.sin(118*Math.PI/180)*Math.cos(19*Math.PI/180),Math.sin(19*Math.PI/180),-Math.cos(118*Math.PI/180)*Math.cos(19*Math.PI/180)),tracks=new Tracks(renderer),surf=createSurface(ctx,{map,rect:[-HX-.5,Z0-.5,mw,mh],tracks,sun:sunDir});
 // ---- ground meshes: 55 x 46 m pieces in three grids, skirts hide the seams; a coarse apron around them
 const pieces=[],geo=(x0,z0,x1,z1,st,fn,skirt=.5)=>{const nx=Math.round((x1-x0)/st)+1,nz=Math.round((z1-z0)/st)+1,W=nx+2,P=new Float32Array(W*(nz+2)*3),Nn=new Float32Array(W*(nz+2)*3),I=[],n=V();for(let j=-1;j<=nz;j++)for(let i=-1;i<=nx;i++){const e=i<0||j<0||i>=nx||j>=nz,x=x0+cl(i,0,nx-1)*st,z=z0+cl(j,0,nz-1)*st,k=((j+1)*W+i+1)*3;const y=fn(x,z,n);P.set([x,y-(e?skirt:0),z],k);Nn.set([n.x,n.y,n.z],k)}for(let j=0;j<nz+1;j++)for(let i=0;i<W-1;i++){const a=j*W+i;I.push(a,a+W,a+1,a+1,a+W,a+W+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));g.setIndex(I);g.computeBoundingSphere();return g},put=(g,m,name,shadow=true)=>{const q=new THREE.Mesh(g,m);q.castShadow=shadow;q.receiveShadow=true;q.name=name;q.matrixAutoUpdate=false;scene.add(q);return q};
 for(let z=Z0;z<Z1;z+=46)for(let x=-HX;x<HX;x+=55)pieces.push({x:x+27.5,z:z+23});
 for(const p of pieces)p.m=[1,[2.75,2.3],[5.5,4.6]].map((s,l)=>{const g=l?gridXZ(p.x-27.5,p.z-23,55,46,s[0],s[1]):geo(p.x-27.5,p.z-23,p.x+27.5,p.z+23,1,ground,.35),q=put(g,surf.ground,'snow:'+l);q.visible=false;return q});
 function gridXZ(x0,z0,w,d,sx,sz){const k=sz/sx,g=geo(x0,0,x0+w,d/k,sx,(x,z,n)=>ground(x,z0+z*k,n),.6),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,z0+p.getZ(i)*k);g.computeBoundingSphere();return g}
 const rn=(x,z,n)=>{const e=3,a=raw(x+e,z)-raw(x-e,z),b=raw(x,z+e)-raw(x,z-e),l=Math.hypot(a,2*e,b);n.set(-a/l,2*e/l,-b/l);return raw(x,z)};
 for(const s of[-1,1])put(geo(s<0?-HX-400:HX-1,Z0,s<0?-HX+1:HX+400,Z1,(s<0?401:401)/40.1,(x,z,n)=>rn(x,z,n)-(Math.abs(x)<HX+2?.12:0),2),surf.ground,'snow:apron',false);for(const[a,b]of[[Z0-400,Z0+1],[Z1-1,Z1+400]])put(geo(-510,a,510,b,10.025,(x,z,n)=>rn(x,z,n)-(z>Z0-2&&z<Z1+2?.12:0),2),surf.ground,'snow:apron',false);
 // ---- props from the game's own kit
 const nx=FX.x1-FX.x0+1,nz=FX.z1-FX.z0+1,G={nx,nz,H:new Float32Array(nx*nz),near:new Float32Array(nx*nz).fill(9),sd:new Float32Array(nx*nz).fill(9),ground:(x,z)=>land(x,z),heightAt:land,coverPts:[],noTree:[],hides:[],bldAt:()=>null,streamDist:()=>99,roadDist:()=>99};
 const mats=makeMaterials(await buildTextures(renderer,null,['planks','stoneWall','brick','cloth','metal','metalWorn','paint','rock','woodTrim','ashlar','bark','glass','concrete']),ctx,G),B=new Batch({chunk:66}),C=new Colliders(),scan=G.scan=new Scans(ctx),KIT=kit(G,B,C),R=(s=>()=>{s=s*16807%2147483647;return(s-1)/2147483646})(4242),soft=[];
 for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const x=i-HX,z=j+Z0,p=(a,b)=>[x+a,Hs[(j+b)*NX+i+a],z+b];C.quad('snow',p(0,1),p(1,1),p(1,0),p(0,0))}
 const pillow=(x,y,z,w,h,d,ry=0,rx=0,rz=0)=>{const g=cushion(w,h,d,10);g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1)));soft.push(g)};
 // the hut by the lift: logs, a steep roof under thick snow, a lit window, wood stacked at the wall
 const hut=(x,z,ry,w=7,d=5.4)=>{const y=land(x,z)-.15,h=2.5,rise=2.5,c=Math.cos(ry),s=Math.sin(ry),W=(a,b)=>[x+a*c+b*s,z-a*s+b*c];B.at(x,y,z,ry,B=>{for(let k=0;k<10;k++){const yy=.13+k*.25;for(const q of[-1,1]){B.beam([-w/2-.25,yy,q*d/2],[w/2+.25,yy,q*d/2],.25,.25,L.planks,k%2?0xa07850:0x8c6844,{caps:1});B.beam([q*w/2,yy+.12,-d/2-.25],[q*w/2,yy+.12,d/2+.25],.25,.25,L.planks,k%2?0x94704a:0x82603e,{caps:1})}}
   for(const q of[-1,1])for(let k=0;k<7;k++){const y0=h+k*rise/7,ww=d/2*(1-k/7);B.box(q*w/2,y0,0,.2,rise/7,ww*2,L.planks,0x8c6844,{skip:''})}for(const q of[-1,1])B.quad(...(q>0?[[-w/2-.7,h-.45,d/2+.75],[w/2+.7,h-.45,d/2+.75],[w/2+.7,h+rise+.1,0],[-w/2-.7,h+rise+.1,0]]:[[w/2+.7,h-.45,-d/2-.75],[-w/2-.7,h-.45,-d/2-.75],[-w/2-.7,h+rise+.1,0],[w/2+.7,h+rise+.1,0]]),L.planks,0x6a5038);
   B.box(-1.6,.1,d/2+.14,1,2.05,.08,L.planks,0x5a2a20,{skip:''});for(const u of[.6,2.2]){B.box(u,1.0,d/2+.15,1.0,.95,.06,L.cloth,0xffc070,{em:.55,skip:''});B.box(u,1.44,d/2+.2,1.05,.06,.05,L.planks,0x4a3424,{skip:''});B.box(u,.98,d/2+.2,.06,1,.05,L.planks,0x4a3424,{skip:''});B.box(u,.9,d/2+.2,1.2,.1,.14,L.planks,0x4a3424,{skip:''})}
   for(let r=0;r<5;r++)for(let k=0;k<13;k++)B.cyl(-w/2-.55,.1+r*.17,-1.6+k*.2,.085,.01,6,L.planks,0xc09a68);B.box(-w/2-.42,0,-.4,.5,.95,2.7,L.planks,0x7a5c3c,{skip:''});B.box(1.6,h+1.2,-1,.6,2.1,.6,L.stoneWall??L.brick,0xb8aca0)});
   C.box('wood',x,y,z,w+.4,h+.6,d+.4,ry);C.box('wood',x,y+h,z,w,rise*.6,d*.45,ry);const a=Math.atan2(rise+.55,d/2+.75),l=Math.hypot(rise+.55,d/2+.75);for(const q of[-1,1]){const[px,pz]=W(0,q*(d/4+.36));pillow(px,y+h+rise/2-.16,pz,w+1.6,.46,l+.25,ry,q*a)}const[qx,qz]=W(1.6,-1);pillow(qx,y+h+3.25,qz,.8,.3,.8,ry)};
 hut(-46,398,.35);hut(-30,-438,-.2,5,4);
 KIT.lamp(-58,392,.3);for(const[x,z]of[[-36,404],[-34.6,402.4]])KIT.crate(x,z,.5);KIT.table(-40,392.5,.4);for(const[x,z]of[[-41,-433],[-24,-431]])KIT.barrel(x,z);
 // fences and poles: orange-tipped markers along the piste, blue and red gates, nets at the bends
 const pole=(x,z,h,c,tip)=>{const y=land(x,z)-.3;B.cyl(x,y,z,.028,h+.3,6,L.cloth,c);B.cyl(x,y+h*.72,z,.034,h*.30,6,L.cloth,tip)};for(let z=-395;z<365;z+=27)for(const s of[-1,1]){const u=lineAt(z)+s*(15+4*Math.sin(z*.021+1)+1.6);pole(u,z,1.9,0x2a2c2e,s<0?0xe06a18:0x2a6ab0)}
 for(let i=0;i<8;i++){const z=106+i*12,c=lineAt(z)+(i%2?5:-5),k=i%2?0xb02a20:0x2456a8;for(const q of[-.9,.9])pole(c+q,z,1.75,k,k);const y=land(c,z);B.quad([c-.9,y+.95,z],[c+.9,y+.95,z],[c+.9,y+1.55,z],[c-.9,y+1.55,z],L.cloth,k);B.quad([c+.9,y+.95,z-.01],[c-.9,y+.95,z-.01],[c-.9,y+1.55,z-.01],[c+.9,y+1.55,z-.01],L.cloth,k)}
 // ---- trees, thick at the edges; rocks through the snow
 const pines=new Pines(ctx),spots=[],free=(x,z,m)=>{if(groom(x,z)>.02||Math.abs(x-lineAt(z))<17.5+m||Math.abs(x-LX)<7.5+m*.5||Math.hypot(x+46,z-398)<10||Math.hypot(x+30,z+438)<8)return false;if(x>26&&x<82&&z>-150&&z<-86)return false;if(Math.hypot(x-lineAt(-52)-10.5,z+52)<9)return false;for(const j of JUMPS)if(Math.abs(z-j.z-8)<34&&Math.abs(x-lineAt(z)-j.u)<j.w+13)return false;return true};
 for(let i=0;i<5200&&spots.length<900;i++){const x=(R()-.5)*216,z=mix(Z0+6,Z1-6,R()),e=Math.abs(x-lineAt(z)),d=vnoise(x/26,z/30,9)+ss(e,30,75)*.40;if(d<.58||!free(x,z,1.5)||spots.some(s=>(s[0]-x)**2+(s[1]-z)**2<11))continue;const h=5.5+R()*7.5+(R()<.15?4:0),y=land(x,z);spots.push([x,z]);pines.put(x,y-.25,z,h,R()*6.28);C.cyl('wood',x,y-.4,z,.13+h*.011,Math.min(4,h*.5),6,.12,false)}
 for(let i=0;i<9000;i++){const x=(R()-.5)*1000,z=mix(Z0-380,Z1+380,R());if(Math.abs(x)<HX+2&&z>Z0-4&&z<Z1+4)continue;if(z<Z0&&vnoise(x/60,z/60,5)<.55+ss(Z0-z,40,300)*.4)continue;if(vnoise(x/70,z/80,9)<.36||(Math.abs(x-LX)<9&&z<Z0))continue;if(R()<.62)pines.put(x,raw(x,z)-.4,z,7+R()*9,R()*6.28)}
 const stone=(x,z,s,sy=1)=>{const y=land(x,z),k=['08','09','12','13','10','11','07'][R()*7|0];scan.put('rock_moss_set_02',x,y-s*.42,z,R()*6.28,s,{piece:'rock'+k,range:260,sy});C.cyl('stone',x,y-.5,z,s*.42,.5+s*.42*sy,7,s*.25)};
 for(let i=0,k=0;i<900&&k<46;i++){const x=(R()-.5)*190,z=mix(-390,350,R());if(!free(x,z,3)||spots.some(s=>(s[0]-x)**2+(s[1]-z)**2<9))continue;stone(x,z,.9+R()*1.9,1.1+R()*.4);k++;if(R()<.5)stone(x+1.5+R(),z+R()*2-1,.6+R())}
 // a rock band beside the wall section
 for(let i=0;i<13;i++)stone(lineAt(30+i*3)+22+R()*7,30+i*3+R()*2,1.8+R()*1.5,1.5);
 scan.put('dead_tree_trunk',lineAt(-140)-22,land(lineAt(-140)-22,-140)-.1,-140,.6,1);
 // ---- steel targets: round plates on posts, knocked flat by a hit, back up after a while
 const T=[],tb=mergeGeometries([new THREE.CylinderGeometry(.30,.30,.03,28).rotateX(Math.PI/2).translate(0,1.42,0),new THREE.BoxGeometry(.06,1.3,.05).translate(0,.6,-.03)].map(g=>g.toNonIndexed())),tc=document.createElement('canvas');tc.width=tc.height=128;{const g=tc.getContext('2d');g.fillStyle='#ddd6c6';g.fillRect(0,0,128,128);[['#b3261e',60],['#efe7d6',42],['#b3261e',24]].forEach(([c,r])=>{g.fillStyle=c;g.beginPath();g.arc(64,64,r,0,7);g.fill()})}const tt=new THREE.CanvasTexture(tc);tt.colorSpace=THREE.SRGBColorSpace;const tm=new THREE.MeshStandardMaterial({map:tt,roughness:.5,metalness:.2});
 for(const[z,u]of[[-385,-9],[-300,17],[-280,-18],[-205,16],[-140,-17],[-120,17],[-70,-15],[60,16],[80,-16],[150,14],[185,-15],[262,16],[285,-16],[345,12],[352,-13],[425,20],[425,24],[425,28]]){const x=lineAt(z)+u,y=land(x,z),m=new THREE.Mesh(tb,tm),yaw=Math.PI+(z<400?(u>0?-.25:.25):Math.PI/2*.0);m.position.set(x,y-.05,z);m.rotation.set(0,yaw,0,'YXZ');m.castShadow=m.receiveShadow=true;m.name='target';scene.add(m);const id='metal#t'+T.length;C.cyl(id,x,y+1.12,z,.27,.6,6);T.push({id,m,x,y:y+1.42,z,t:0,a:0})}
 const lift=createLift(ctx,{a:[LX,396],b:[LX,-428],ground:land,surface:surf});for(const t of lift.towers)C.cyl('metal',t.x,t.y-1,t.z,.26,t.h+1,8);for(const e of lift.ends)C.cyl('metal',e.x,e.y-3.5,e.z,.3,5.5,8);
 C.walls('stone',[[-HX+.4,Z0+.4],[HX-.4,Z0+.4],[HX-.4,Z1-.4],[-HX+.4,Z1-.4]],-60,420);
 pines.finish(scene);put(mergeGeometries(soft.map(g=>g.toNonIndexed())),surf.soft,'snow:pillows');const lod=new Lod(ctx,mats);lod.add(B.build(scene,mats));await scan.finish(scene);for(const s of scan.sets)for(const l of s.meshes)for(const m of l)m.material=surf.cap(m.material,.42);
 const sun=new THREE.DirectionalLight(0xffd2a0,3.2);sun.position.copy(SUND);sun.castShadow=true;scene.add(sun,sun.target);const hemi=new THREE.HemisphereLight(0xbcd0e8,0x8a6a4a,1.5);scene.add(hemi);
 const P=(x,z)=>V(x,land(x,z)+.02,z),M={playerSpawn:{pos:P(3,-424),yaw:Math.PI},extraction:{pos:P(0,420)},flag:null,enemySpawns:[],reinforcementSpawns:[],alarms:[],ammoCrates:[P(-37,403.2)],medkits:[P(-41,393.3)],explosives:[],intel:[],cover:[],hideZones:[],cages:[],climbs:[],ziplines:[],cineAnchors:{}};
 // what stands far away: this mountain goes on, a valley, a range beyond it
 const farH=(x,z)=>{const inn=Math.abs(x)<500&&z>Z0-390&&z<Z1+390,e=Math.max(Math.abs(x)-500,Z0-390-z,z-Z1-390),k=ss(e,0,500);let y=raw(cl(x,-510,510),cl(z,Z0-400,Z1+400));if(inn)return y-10;const r=Math.hypot(x,z),up=ss(-z,300,1700),val=ss(z,500,1500)*(1-ss(z,2100,3300)),rg=ridged(x/2300+3.3,z/2300+1.7);let f=-70+up*(420+rg*780)+(1-up)*(1-val)*ss(r,900,3600)*(300+rg*1750)+val*(rg*90)+(1-up)*rg*150;return mix(y-2,f,k)};
 let first=true;const _n=V();const world={wild:true,skis:true,edgeText:'The trees are too thick here',colliders:C.build(),bounds:new THREE.Box3(V(-HX+1,-30,Z0+1),V(HX-1,330,Z1-1)),navBounds:new THREE.Box3(V(-60,-5,385),V(30,30,440)),heightAt:land,groundAt:land,sun,hemi,surfaces:{},steam:[],geo:G,scans:scan,materials:mats,markers:M,farInner:330,
  snow:{ground,at:snowAt,tracks,surface:surf,lift,targets:T,line:lineAt,sections:SECTIONS,jumps:kick,pines,groom},raiseFlag(){},
  async init(){const{createSki}=await import('../player/ski.js'),{createRider}=await import('../snow/gela.js'),S=world.snow;S.weather=createWeather(ctx,{sun:sunDir});S.sound=createSnowSound(ctx);ctx.settings.skiComfort??=false;ctx.settings.skiMouse??=true;
   ctx.player.ski=createSki(ctx,{ground,snow:snowAt,tracks,weather:S.weather,sound:S.sound,lift,startOn:true});
   // the hurt second driver, half way down; to the bench by the lower hut
   const gx=lineAt(-52)+10.5,ski=ctx.player.ski,man=S.man=createRider(ctx,ski,{pos:P(gx,-52),yaw:.35,home:{pos:P(-37.5,398.5),yaw:.25},
    onLost(){if(world.quiet)return;ctx.ui.fade(1,2.2).then(()=>{ctx.ui.clearSubtitles?.();man.reset();ctx.player.teleport(P(gx-2.1,-53.2));ctx.player.yaw=-Math.PI/2;ski.put(true);ctx.ui.fade(0,1);ctx.ui.toast('Gela did not make it. Try again, softer.','warn')})}});
   ctx.bus.on('ski:trick',t=>ctx.ui.toast?.(t.name+(t.clean?'':' (rough)'),t.clean?'info':'warn'));
   ctx.bus.on('reset',()=>{if(ctx.ai.debug)ctx.ai.debug.alive++;ctx.weapons.give?.('smg');ctx.weapons.select('pistol');man.reset();man.offer();lift.offer()});ctx.bus.on('state',({state})=>{if(state==='intro'||state==='outro')setTimeout(()=>{if(ctx.state===state)ctx.setState('playing')})});
   ctx.bus.on('impact',({point,by})=>{for(const t of T)if(!t.t&&Math.abs(point.x-t.x)<.42&&Math.abs(point.z-t.z)<.42&&Math.abs(point.y-t.y)<.42){t.t=25;ctx.physics.setPart(t.id,false);S.hits=(S.hits||0)+1;ctx.audio.playAt?.('impact_metal',V(t.x,t.y,t.z),{volume:1.6,pitch:1.5});ctx.bus.emit('weapon:hit',{part:'body',killed:true})}})},
  reset(){tracks.clear();for(const t of T){t.t=t.a=0;t.m.rotation.x=0;ctx.physics.setPart(t.id,true)}},
  update(dt,raw){if(first){first=false;for(const s of[scene,ctx.cine?.bg])s?.traverse(o=>{if(/^(far-|landmarks|gondola)/.test(o.name))o.visible=false});ctx.cine.bg.add(mountains(farH));light();ctx.weapons.fx.setLit(new THREE.Color(.92,.90,.90))}
   mats.shared.uTime.value+=raw||0;leafTime.value=mats.shared.uTime.value;surf.update(raw||0);pines.update(raw||0);lod.update();scan.update();const e=ctx.camera.matrixWorld.elements,k={low:.6,medium:.8,high:1,ultra:1.35}[ctx.settings.quality]||1;for(const p of pieces){const d=Math.max(0,Math.hypot(p.x-e[12],p.z-e[14])-36),l=d<34*k?0:d<130*k?1:2;for(let i=0;i<3;i++)p.m[i].visible=i===l}
   for(const t of T){if(t.t>0&&(t.t-=dt)<=0){t.t=0;ctx.physics.setPart(t.id,true)}const w=t.t>0?1.45:0;if(Math.abs(w-t.a)>.001){t.a+=(w-t.a)*(1-Math.exp(-(t.t>0?16:3)*dt));t.m.rotation.x=-t.a}}},
  lateUpdate(dt){const S=world.snow;if(dt>0){S.man?.update(dt)}S.man?.show();ctx.player.ski?.late(dt)}};
 // a colder, clearer light than the city's dawn; the shared sun direction stays
 async function light(){const{uniforms:U}=await import('../cine/gi.js'),l=ctx.cine.lights;l.sun.color.setRGB(1,.79,.585);ctx.cine.bg.traverse(o=>{if(o.isDirectionalLight)o.color.setRGB(1,.79,.585)});U.cineSkyR.value.set(.33,.04,.17,.035);U.cineSkyG.value.set(.43,.0,.25,.015);U.cineSkyB.value.set(.66,-.05,.36,-.01)}
 return world}

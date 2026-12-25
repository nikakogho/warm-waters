import * as THREE from 'three';
import {Part,box,ext,cyl,lathe,tube} from '../geo.js';
import {plateMat} from '../mats.js';
export const C={gun:0x6b6f75,dark:0x43474c,black:0x17181a,worn:0xa2a4a6,walnut:0x9a6a48,walnutD:0x7c4f36,bake:0x74402e,poly:0x1d1e20,tape:0x8a7a58,tapeD:0x3c3a34,brass:0xc89a48,copper:0xb06a40,red:0x9c2a22,wool:0x8e2b2b,bone:0xe2d3b0,leather:0x59351f,string:0xcdbd96};
export const screw=(p,x,y,z,r=.0032,side=1)=>p.add(lathe([[0,0],[r-.0006,0],[r,-.0006],[r,-.0022]],12),'steel',C.worn,{p:[x,y,z],r:[0,-Math.PI/2*side+ (side>0?0:0),0],wear:0}).add(box(.0006,.0009,r*1.7,.0001),'steel',C.black,{p:[x+.0002*side,y,z],r:[.6,0,0],wear:0});
export const wrap=(p,z0,z1,w,h,y,color,x=0)=>{const n=Math.max(2,Math.round((z0-z1)/.012)),s=(z0-z1)/n;for(let i=0;i<n;i++)p.add(box(w+(i%2)*.0008,h+(i%3)*.0006,s*1.12,.004),'cloth',color,{p:[x,y,z0-s*(i+.5)],r:[(i%2?.025:-.02),0,.0],wear:0})};
// Personal charm: borjgali (Georgian sun wheel) on a red cord. Swings: see viewmodel.js
export function charm(M){const G=new THREE.Group(),p=new Part();p.add(tube([[0,0,0],[.0008,-.012,0],[0,-.026,0]],.0009,8,6),'cloth',C.red,{wear:0});p.add(new THREE.SphereGeometry(.0028,10,8),'skin',0x2f8f94,{p:[0,-.0135,0]});
 const s=new THREE.Shape();s.absarc(0,0,.0125,0,Math.PI*2);p.add(new THREE.TorusGeometry(.0128,.0011,8,28),'brass',C.brass,{p:[0,-.040,0]});for(let i=0;i<7;i++){const a=i/7*Math.PI*2,q=[];for(let k=0;k<=6;k++){const t=k/6,r=.0012+t*.0112,b=a+t*t*1.25;q.push([Math.cos(b)*r,Math.sin(b)*r-.040,0])}p.add(tube(q,.0011,8,5),'brass',C.brass)}p.add(new THREE.SphereGeometry(.0026,10,8),'brass',C.brass,{p:[0,-.040,0]});G.add(p.build(M));G.name='charm';return G}
export function plate(M,w,h,px,draw){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),plateMat(M,px,Math.round(px*h/w),draw));m.frustumCulled=false;m.renderOrder=6;m.receiveShadow=true;return m}
export const KA='"Noto Sans Georgian","DejaVu Sans","Sylfaen","BPG Arial",sans-serif';
export {Part,box,ext,cyl,lathe,tube,THREE};

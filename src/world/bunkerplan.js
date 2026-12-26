// The bunker on paper: the old evacuation plan by the airlock (also a picture on the wall) and, once taken, a sheet for the map (ui/map.js).
import * as THREE from 'three';
import {ROOMS,DOORS} from './bunker.js';
const LONG=['S','A1','C1','C2','C3','C4','V','A2','T'];
// draws every room and door gap; X,Z: metres to pixels, k: pixels per metre
export function drawPlan(g,X,Z,k,col={paper:'#2a211c',room:'#6d6a55',way:'#8d8a70',wall:'#120e0c'}){g.fillStyle=col.paper;g.fillRect(0,0,g.canvas.width,g.canvas.height);
 for(const id in ROOMS){const[x0,z0,x1,z1]=ROOMS[id];g.fillStyle=col.wall;g.fillRect(X(x0)-.3*k,Z(z0)-.3*k,(x1-x0+.6)*k,(z1-z0+.6)*k)}
 for(const id in ROOMS){const[x0,z0,x1,z1]=ROOMS[id];g.fillStyle=LONG.includes(id)?col.way:col.room;g.fillRect(X(x0),Z(z0),(x1-x0)*k,(z1-z0)*k)}
 g.fillStyle=col.way;for(const[,a,b,x,z,w]of DOORS){const A=ROOMS[a],Q=ROOMS[b],side=(A[2]<x&&Q[0]>x)||(Q[2]<x&&A[0]>x);g.fillRect(X(x-(side?.35:w/2)),Z(z-(side?w/2:.35)),(side?.7:w)*k,(side?w:.7)*k)}}
export function wallPlan(pos){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),k=10.2,X=x=>(x+3)*k,Z=z=>(z+7)*k;drawPlan(g,X,Z,k,{paper:'#cfc4a2',room:'#e6dcc0',way:'#c9d2b4',wall:'#3b4a3c'});
 g.fillStyle='#7a1f18';g.textAlign='left';g.font='700 40px "Noto Sans Georgian","Noto Sans",sans-serif';g.fillText('ПЛАН ЭВАКУАЦИИ',28,52);g.font='600 27px "Noto Sans Georgian","Noto Sans",sans-serif';g.fillText('ევაკუაციის გეგმა · 1978',28,90);g.beginPath();g.arc(X(9.3),Z(19.4),9,0,7);g.fill();
 g.globalAlpha=.16;g.fillStyle='#4a3418';for(let i=0;i<9;i++){g.beginPath();g.ellipse((i*397)%1024,(i*211)%512,40+i*9,26+i*5,i,0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.5),new THREE.MeshStandardMaterial({map:t,color:0x5c5a54,roughness:.9}));m.position.copy(pos);m.rotation.y=Math.PI;m.name='plan';return m}

// The bunker on paper: the old evacuation plan by the airlock (also a picture on the wall) and, once taken, a sheet for the map (ui/map.js).
import * as THREE from 'three';
import {ROOMS as ALL,DOORS as LEAVES} from './bunker.js';
// the paper knows nothing of what fell or was walled in since: the passage and the dead ends are not on it
const LONG=['S','A1','C1','C2','C3','C4','V','A2','T'],LATER=['P','Q','W','E'],ROOMS=Object.fromEntries(Object.entries(ALL).filter(([k])=>!LATER.includes(k))),DOORS=LEAVES.filter(d=>!LATER.includes(d[1])&&!LATER.includes(d[2]));
// ... but it shows more than there is to walk through: ribs on both sides, no doors marked, and corridors that run on [x0,z0,x1,z1]
const RIBS=[[-7,-11,-.6,3.4],[1.4,-11,7.8,3.4],[10,-11,16.4,3.4],[18.6,-11,25,3.4],[27.4,-11,33.8,3.4],[36.2,-11,42.6,3.4],[45,-11,51.4,3.4],[53.8,-11,60.2,3.4],[-9.6,6.8,-3.2,17.4],[57,6.8,63.4,17.4],[65.8,6.8,72.2,17.4],[60.6,20.8,67,34.8],[69,20.8,75.4,34.8],[-7.6,20.8,-1.2,34.8],[1.2,21.4,7.6,34.8],[74.4,6.8,80.8,17.4]],ON=[[-10,4,8,6.2],[56,18,84,20.2]];
// draws every room and door gap; X,Z: metres to pixels, k: pixels per metre
export function drawPlan(g,X,Z,k,col={paper:'#2a211c',room:'#6d6a55',way:'#8d8a70',wall:'#120e0c'}){g.fillStyle=col.paper;g.fillRect(0,0,g.canvas.width,g.canvas.height);
 g.save();g.globalAlpha=.42;g.strokeStyle=col.wall;g.lineWidth=.22*k;for(const[x0,z0,x1,z1]of RIBS){g.fillStyle=col.room;g.globalAlpha=.3;g.fillRect(X(x0),Z(z0),(x1-x0)*k,(z1-z0)*k);g.globalAlpha=.5;g.strokeRect(X(x0),Z(z0),(x1-x0)*k,(z1-z0)*k)}g.setLineDash([1.1*k,.8*k]);g.globalAlpha=.75;g.lineWidth=.3*k;for(const[x0,z0,x1,z1]of ON)for(const z of[z0,z1]){g.beginPath();g.moveTo(X(x0),Z(z));g.lineTo(X(x1),Z(z));g.stroke()}g.restore();
 for(const id in ROOMS){const[x0,z0,x1,z1]=ROOMS[id];g.fillStyle=col.wall;g.fillRect(X(x0)-.3*k,Z(z0)-.3*k,(x1-x0+.6)*k,(z1-z0+.6)*k)}
 for(const id in ROOMS){const[x0,z0,x1,z1]=ROOMS[id];g.fillStyle=LONG.includes(id)?col.way:col.room;g.fillRect(X(x0),Z(z0),(x1-x0)*k,(z1-z0)*k)}
 g.fillStyle=col.way;for(const[,a,b,x,z,w]of DOORS){const A=ROOMS[a],Q=ROOMS[b],side=(A[2]<x&&Q[0]>x)||(Q[2]<x&&A[0]>x);g.fillRect(X(x-(side?.35:w/2)),Z(z-(side?w/2:.35)),(side?.7:w)*k,(side?w:.7)*k)}}
export function wallPlan(pos){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),k=9.6,X=x=>(x+10.5)*k,Z=z=>(z+16.5)*k;drawPlan(g,X,Z,k,{paper:'#cfc4a2',room:'#e6dcc0',way:'#c9d2b4',wall:'#3b4a3c'});
 g.fillStyle='#7a1f18';g.textAlign='left';g.font='700 34px "Noto Sans Georgian","Noto Sans",sans-serif';g.fillText('ПЛАН ЭВАКУАЦИИ',700,58);g.font='600 27px "Noto Sans Georgian","Noto Sans",sans-serif';g.fillText('ევაკუაციის გეგმა · 1978',700,96);g.beginPath();g.arc(X(9.3),Z(19.4),9,0,7);g.fill();
 g.fillStyle='#2e3a30';g.textAlign='center';g.font='600 11px "Noto Sans Georgian","Noto Sans",sans-serif';for(const[t,x,z]of[['Учебная',55.6,26.4],['комната',55.6,27.7],['სასწავლო',55.6,29.5],['ოთახი',55.6,30.8]])g.fillText(t,X(x),Z(z));
 g.globalAlpha=.16;g.fillStyle='#4a3418';for(let i=0;i<9;i++){g.beginPath();g.ellipse((i*397)%1024,(i*211)%512,40+i*9,26+i*5,i,0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.5),new THREE.MeshStandardMaterial({map:t,color:0x9a968c,roughness:.9}));m.position.copy(pos);m.rotation.y=Math.PI;m.name='plan';return m}

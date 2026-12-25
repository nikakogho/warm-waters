// Ladders and rope-and-vine climbs, plus the zipline cable and its anchors.
import * as THREE from 'three';
import {L} from './textures.js';
import {shade} from './batch.js';
import {lerp} from './geo.js';
// bottom x,z · top x,z · outward normal · kind
const DEF=[{b:[12.05,-12.05],t:[12,-9.7],n:[.05,-1],k:'vine'},{b:[2.35,-29.2],t:[4.7,-29.3],n:[-1,-.13],k:'ladder'},{b:[-115.2,20.1],t:[-117,21.9],n:[.707,-.707],k:'rope'}];
// ladders out of the stream channel: z, bank (+1 east, -1 west)
const CHAN=[[10.5,-1],[39.5,-1],[-33.5,1],[74,1]];
export function climbs(G,B){const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const all=[...DEF];for(const[z,sd]of CHAN){const s=G.stream.filter(p=>p.x>-30).reduce((a,p)=>Math.abs(p.z-z)<Math.abs(a.z-z)?p:a),o=[-s.tz*sd,s.tx*sd];all.push({b:[s.x+o[0]*1.35,s.z+o[1]*1.35],t:[s.x+o[0]*3.5,s.z+o[1]*3.5],n:[-o[0],-o[1]],k:'ladder',o:.68,yt:G.heightAt(s.x+o[0]*4.3,s.z+o[1]*4.3)+.02})}
 for(const d of all){const l=Math.hypot(...d.n),n=[d.n[0]/l,d.n[1]/l],yb=G.ground(...d.b),yt=d.yt??G.ground(...d.t),s=[-n[1],n[0]],P=(u,y,o)=>[d.b[0]-n[0]*o+s[0]*u,y,d.b[1]-n[1]*o+s[1]*u],H=yt-yb+.75,o=d.o??.32;
  if(d.k!=='rope'){for(const u of[-.24,.24])B.beam(P(u,yb-.1,o),P(u,yb+H,o),.07,.07,L.woodTrim,0x8a6a48,{});for(let y=.3;y<H;y+=.32)B.beam(P(-.24,yb+y,o),P(.24,yb+y,o),.045,.045,L.woodTrim,0x9a7a54)}
  else{for(const u of[-.2,.2])B.beam(P(u,yb,o),P(u,yb+H+.1,o),.035,.035,L.burlap,0xd8c49a);for(let y=.3;y<H;y+=.36)B.beam(P(-.22,yb+y,o),P(.22,yb+y,o),.04,.04,L.planks,0xb08a5c)}
  if(d.k!=='ladder'){B.kind='cutout';for(const u of[-.75,.75]){B.card(P(u-.8,yb-.1,o+.1),P(u+.8,yb-.1,o+.1),P(u+.7,yb+H*.96,o+.05),P(u-.7,yb+H*.96,o+.05),L.vine,shade(0xe6f0c4,.95),{uv:[0,0,.7,0,.7,H/2.4,0,H/2.4],wind:[0,0,.1,.1]})}B.kind='opaque'}
  G.climbs.push({bottom:V(d.b[0],yb,d.b[1]),top:V(d.t[0],yt,d.t[1]),normal:V(n[0],0,n[1])})}}
export function cable(G,B,C,Z){for(const z of Z){const a=z.from,b=z.to,n=18,P=t=>[lerp(a.x,b.x,t),lerp(a.y,b.y,t)-2.2*t*(1-t)*.35,lerp(a.z,b.z,t)];for(let i=0;i<n;i++)B.beam(P(i/n),P((i+1)/n),.035,.035,L.metal,0x3a3a38);const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l;
  for(const[p,s]of[[a,-1],[b,1]]){const x=p.x+ux*s*1.1,z=p.z+uz*s*1.1,y=p.y-2.35;for(const q of[-.45,.45])B.beam([x-uz*q,y-.3,z+ux*q],[x,p.y+.35,z],.14,.14,L.woodTrim,0x8a6a48);B.beam([x,p.y+.02,z],[p.x,p.y,p.z],.04,.04,L.metal,0x3a3a38);C.box('wood',x,y,z,.3,2.4,.3)}}}

// Sololaki's own buildings: the two churches, the bell tower and the old fire temple (scenery: no objectives, soldiers or explosives there), and the flat roofs of the mission.
import {L} from './textures.js';
import {shade} from './batch.js';
import {inside,obb} from './geo.js';
import {face,archBay,band} from './arch.js';
import {ccw} from './buildings.js';
const A=L.ashlar,HOLY={bethlehem:1225,tower:1224,fire:1212,george:1238};
export const CUSTOM=new Set(Object.values(HOLY));
export function prepare(G){G.by=id=>G.blds.find(b=>b.id===id);G.houseOpts={...G.MAP.houses};const t=G.MAP.tower;if(t){const[x,z,h]=t;const tower=G.TOWER={x,z,h,y:G.heightAt(x,z)+h};G.decks.push({in:(X,Z)=>Math.abs(X-x)<1.4&&Math.abs(Z-z)<1.4,y:tower.y})}}
// low side to high side of the ground under a footprint
const ground=(G,b)=>{const y=b.poly.map(p=>G.heightAt(...p));return[Math.min(...y),Math.max(...y)]};
const frame=b=>{const o=obb(ccw(b.poly)),ax=o.ax[0]<0?[-o.ax[0],-o.ax[1]]:o.ax;return{...o,ax,ry:Math.atan2(-ax[1],ax[0])}};
function roofs(B,X,Z,h,rise,over,lay,col){const e=over;for(const s of[1,-1]){const q=s>0?[[-X-e,h,Z+e],[X+e,h,Z+e],[X+e,h+rise,0],[-X-e,h+rise,0]]:[[X+e,h,-Z-e],[-X-e,h,-Z-e],[-X-e,h+rise,0],[X+e,h+rise,0]];B.quad(...q,lay,col);B.quad(...[...q].reverse(),L.planks,0x5a4030)}}
function cone(B,y,r,h,n,c){for(let k=0;k<n;k++){const a0=k/n*6.2832,a1=(k+1)/n*6.2832,P=(a,q,y)=>[Math.cos(a)*q,y,Math.sin(a)*q];B.quad(P(a1,r,y),P(a0,r,y),P(a0,.1,y+h),P(a1,.1,y+h),L.shingle,shade(c,k%2?1:.92));B.quad(P(a0,r,y),P(a1,r,y),P(a1,r-.5,y),P(a0,r-.5,y),A,shade(c,.6))}
 B.box(0,y+h-.2,0,.28,.35,.28,A,0xfff0d2);B.box(0,y+h+.1,0,.09,1.4,.09,L.metal,0xe0b860);B.box(0,y+h+.85,0,.7,.09,.09,L.metal,0xe0b860,{skip:''})}
function drum(B,y,r,h,n,c0,c1,open=false){for(let k=0;k<n;k++){const a0=k/n*6.2832,a1=(k+1)/n*6.2832,f=face([Math.cos(a1)*r,Math.sin(a1)*r],[Math.cos(a0)*r,Math.sin(a0)*r]),w=k%2&&!open;archBay(B,f.F,0,f.len,y,y+h,{w:Math.min(f.len*.6,open?1.2:.55),b:y+h*(open?.12:.25),spring:y+h*.68,k:1,d:.25,lay:A,col:c0,back:open?null:w?L.window:A,backCol:w?0xffffff:shade(c0,.82),trim:A,trimCol:c1,tw:.14,n:4});band(B,f.F,0,f.len,y+h-.28,.3,.2,A,c1);band(B,f.F,0,f.len,y,.22,.1,A,c1)}}
// A basilica with a cross arm, drum and cone on the mapped footprint.
function church(G,B,C,b,{h=6,arm=2.4,r=2.4,dh=4.6,ch=4.6,c0=0xe8d2ac,c1=0xf6e6c8,brick=false}={}){const o=frame(b),[lo,hi]=ground(G,b),X=o.hx-.4,Z=o.hz-.4,y0=hi+.15,lay=brick?L.brick:A,[cx,cz]=o.c;
 B.at(cx,y0,cz,o.ry,B=>{B.box(0,lo-hi-1.5,0,X*2+.9,1.5+hi-lo,Z*2+.9,A,shade(c0,.78),{skip:'b'});
  const wall=(p,q,n)=>{const f=face(p,q),w=f.len/n;for(let k=0;k<n;k++){const win=k%2===(n>>1)%2;archBay(B,f.F,k*w,(k+1)*w,0,h,{w:win?.75:w*.66,b:win?2.2:.7,spring:h*.66,k:1,d:win?.3:.14,lay,col:c0,back:win?L.window:lay,backCol:win?0xffffff:shade(c0,.86),backUV:win,trim:A,trimCol:c1,tw:.18,n:4})}band(B,f.F,-.1,f.len+.1,h-.3,.3,.2,A,c1);band(B,f.F,-.08,f.len+.08,0,.5,.12,A,shade(c0,.85))};
  const nx=Math.max(3,Math.round(X/1.7)|1);wall([-X,Z],[X,Z],nx);wall([X,-Z],[-X,-Z],nx);wall([-X,-Z],[-X,Z],3);wall([X,Z],[X,-Z],3);
  const rise=Z*.42;roofs(B,X,Z,h-.05,rise,.35,L.shingle,0xb8a088);for(const s of[1,-1]){const f=face([s*X,s*Z],[s*X,-s*Z]);B.tri(f.F(0,h),f.F(f.len,h),f.F(f.len/2,h+rise-.1),lay,c0)}
  // cross arm with a door to the south and a window to the north
  const w=arm,zt=Z+.5,H=h+rise*.55,g=w*.62;for(const s of[1,-1]){const f=face([-s*w,s*zt],[s*w,s*zt]),d=s>0;archBay(B,f.F,0,f.len,-.1,H,{w:d?1.5:.9,b:d?0:2.6,spring:d?2.3:4.8,k:1,d:.4,lay,col:c0,back:d?L.door:L.window,trim:A,trimCol:c1,tw:.3,n:5});B.tri(f.F(0,H),f.F(f.len,H),f.F(f.len/2,H+g),lay,c0);for(const e of[1,-1]){const q=face([e*s*w,s*(e>0?zt:0)],[e*s*w,s*(e>0?0:zt)]);B.quad(q.F(0,0),q.F(q.len,0),q.F(q.len,H),q.F(0,H),lay,c0)}}
  for(const s of[1,-1]){const q=s>0?[[w+.3,H-.05,zt+.3],[w+.3,H-.05,-zt-.3],[0,H+g,-zt-.3],[0,H+g,zt+.3]]:[[-w-.3,H-.05,-zt-.3],[-w-.3,H-.05,zt+.3],[0,H+g,zt+.3],[0,H+g,-zt-.3]];B.quad(...q,L.shingle,0xb8a088)}
  const yb=H+g*.5;B.box(0,H-.6,0,r*1.9,g*.5+1,r*1.9,A,c0);drum(B,yb+.3,r,dh,10,c0,c1);cone(B,yb+.3+dh,r+.4,ch,10,0xb8a088)});
 C.box('stone',cx,lo-1.5,cz,o.hx*2+.2,hi-lo+1.65+h+1,o.hz*2+.2,o.ry);C.box('stone',cx,y0+h,cz,r*2,dh+4,r*2,o.ry)}
function belltower(G,B,C,b){const o=frame(b),[lo,hi]=ground(G,b),s=Math.min(o.hx,o.hz)-.1,c0=0xd8bc94,c1=0xf0dcb8,y0=hi+.1,[cx,cz]=o.c;
 B.at(cx,y0,cz,o.ry,B=>{B.box(0,lo-hi-1.5,0,s*2+.5,1.5+hi-lo+.4,s*2+.5,A,shade(c0,.78),{skip:'b'});let y=.4;for(const[h,k]of[[6.2,0],[3.4,1]]){for(const[p,q]of[[[-s,s],[s,s]],[[s,-s],[-s,-s]],[[-s,-s],[-s,s]],[[s,s],[s,-s]]]){const f=face(p,q);archBay(B,f.F,0,f.len,y,y+h,k?{w:1.7,b:y+.9,spring:y+2.1,k:1,d:.5,lay:L.brick,col:0xf0d8c0,back:null,trim:A,trimCol:c1,tw:.18,n:5}:{w:f.len*.6,b:y+1,spring:y+h*.68,k:1,d:.16,lay:A,col:c0,back:A,backCol:shade(c0,.85),backUV:false,trim:A,trimCol:c1,tw:.16,n:5});band(B,f.F,-.15,f.len+.15,y+h-.25,.3,.22,A,c1)}y+=h}
  B.lathe(0,y-2.1,0,[[.5,0],[.42,.3],[.3,.7],[.1,.85],[0,.9]],10,L.metal,0x9a7a48);B.beam([-s,y-.95,0],[s,y-.95,0],.14,.14,L.woodTrim,0x5a4030);cone(B,y,s*1.35,3.6,8,0xb8a088)});C.box('stone',cx,lo-1.5,cz,s*2.05,hi-lo+16,s*2.05,o.ry)}
// Ateshgah: a plain brick cube, older than anything around it
function fire(G,B,C,b){const P=ccw(b.poly),[lo,hi]=ground(G,b),y=hi+6.4;P.forEach((p,i)=>{const f=face(p,P[(i+1)%P.length]);if(f.len<.5)return;const n=Math.max(1,Math.round(f.len/3));for(let k=0;k<n;k++)archBay(B,f.F,k*f.len/n,(k+1)*f.len/n,lo-.8,y,{w:f.len/n*.6,b:hi+.7,spring:hi+3.8,k:1.25,d:.2,lay:L.brick,col:0xd8b498,back:L.brick,backCol:0xb0907a,backUV:false,n:4});band(B,f.F,0,f.len,y-.3,.35,.12,L.brick,0xe0c0a4)});B.poly(P,y,L.pavers,0xc8b098);C.walls('brick',P,lo-1,y);C.poly('brick',P,y)}
export function build(G,B,C){church(G,B,C,G.by(HOLY.bethlehem),{h:7.2,arm:3,r:2.9,dh:5.2,ch:5.4});church(G,B,C,G.by(HOLY.george),{h:5.4,arm:2,r:2,dh:3.8,ch:4,c0:0xd8b090,brick:true});belltower(G,B,C,G.by(HOLY.tower));fire(G,B,C,G.by(HOLY.fire));
 for(const id in G.MAP.houses)if(G.MAP.houses[id].flat){const b=G.by(+id),P=ccw(b.poly);G.decks.push({in:(x,z)=>inside(P,x,z),y:b.eave})}
 if(G.MAP.props.mast)mast(G,B,C,...G.MAP.props.mast)}
// The listening post's aerial: a guyed lattice mast with dipoles and a dish
function mast(G,B,C,x,z){const y=G.heightAt(x,z),H=15,c=0x6a7064;B.box(x,y-.2,z,1.3,.4,1.3,L.concrete,0xc8c0b0);const P=(k,h)=>{const a=k/3*6.283,r=.42*(1-h/H*.55);return[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r]};for(let k=0;k<3;k++){B.beam(P(k,0),P(k,H),.06,.06,L.metal,c);for(let h=0;h<H-.5;h+=1)B.beam(P(k,h),P((k+1)%3,h+1),.03,.03,L.metal,c)}
 for(const[h,a]of[[14.4,0],[13.2,1.57],[12,.6]]){const u=Math.cos(a),v=Math.sin(a);for(const s of[-1,1]){B.beam([x,y+h,z],[x+u*1.5*s,y+h,z+v*1.5*s],.04,.04,L.metal,c);B.beam([x+u*1.5*s,y+h-.7,z+v*1.5*s],[x+u*1.5*s,y+h+.7,z+v*1.5*s],.03,.03,L.metal,0x9a9e90)}}
 B.lathe(x+.5,y+9.6,z-.6,[[.02,0],[.5,.1],[.72,.3]],12,L.metal,0xb8bab0);B.box(x,y+H,z,.16,.2,.16,L.cloth,0xff3018,{em:1,skip:''});for(let k=0;k<3;k++){const a=k/3*6.283+.4,g=[x+Math.cos(a)*6,0,z+Math.sin(a)*6];g[1]=G.heightAt(g[0],g[2]);B.beam([x,y+11,z],g,.02,.02,L.metal,0x2a2a28)}C.cyl('metal',x,y,z,.45,H,6)}

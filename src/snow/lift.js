// Chairlift: rope, towers, stations, moving chairs, and the player on one of them.
//   const L=createLift(ctx,{a:[x,z] bottom, b:[x,z] top, ground(x,z), surface}); L.offer() after every reset; L.update(dt) before the player moves
//   L.stop() / L.start(): from any script, with or without somebody on it. L.riding: chair index or -1. Bus: lift{on|off|stop|start|wait}
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {LIFT as T} from '../player/ski-tune.js';
const ss=(x,a,b)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const paint=(g,hex)=>{g=g.index?g.toNonIndexed():g;const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
const box=(sx,sy,sz,x,y,z,c,rx=0,ry=0,rz=0)=>paint(new THREE.BoxGeometry(sx,sy,sz).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z),c),rod=(a,b,r,c,n=8)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),l=A.distanceTo(B),g=new THREE.CylinderGeometry(r,r,l,n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);return paint(g,c)};
export function createLift(ctx,{a,b,ground,surface}){const{bus,scene}=ctx,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),W=T.gauge/2;
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,rx=-uz,rz=ux,face=Math.atan2(-ux,-uz); // right of the way up; `face` = yaw looking up the line
 // supports: station wheels, then towers where the ground asks for them
 const HS=T.hang+T.seat,sup=[[0,ground(a[0],a[1])+HS]];const towers=[],step=len/Math.round(len/66);
 for(let s=17;s<len-10;){const x=a[0]+ux*s,z=a[1]+uz*s,h=s<30||s>len-32?5.6:9.4;towers.push({s,x,z,y:ground(x,z),h});sup.push([s,ground(x,z)+h]);const q=len-17-s;s+=q<1?99:q<step*1.45?q:s<30?46:step}
 sup.push([len,ground(b[0],b[1])+HS]);
 const ropeY=s=>{let i=0;while(i<sup.length-2&&s>sup[i+1][0])i++;const[p,y0]=sup[i],[q,y1]=sup[i+1],t=(s-p)/(q-p),l=q-p;return y0+(y1-y0)*t-t*(1-t)*4*l*l*.00021};
 // the loop: up on the right side, round the top wheel, down on the left
 const arc=Math.PI*W,L=2*len+2*arc,at=(s,o)=>{s=((s%L)+L)%L;let l,side,yaw;if(s<len){l=s;side=W;yaw=face}else if(s<len+arc){const t=(s-len)/W;l=len+Math.sin(t)*W;side=Math.cos(t)*W;yaw=face+t}else if(s<2*len+arc){l=len-(s-len-arc);side=-W;yaw=face+Math.PI}else{const t=(s-2*len-arc)/W;l=-Math.sin(t)*W;side=-Math.cos(t)*W;yaw=face+Math.PI+t}
  o.pos.set(a[0]+ux*l+rx*side,ropeY(Math.min(len,Math.max(0,l))),a[1]+uz*l+rz*side);o.yaw=yaw;o.l=l;return o};
 // chairs run slowly through the stations: equal time apart, not equal distance
 const vAt=s=>{const l=s<len?s:s<len+arc?len:s<2*len+arc?len-(s-len-arc):0,e=Math.min(l,len-l);return T.station+(T.speed-T.station)*ss(e,5,5+T.ramp)};
 const NQ=2400,tab=new Float32Array(NQ+1);let total=0;for(let i=0;i<NQ;i++){tab[i]=total;total+=L/NQ/vAt((i+.5)*L/NQ)}tab[NQ]=total;
 const sOf=t=>{t=((t%total)+total)%total;let l=0,h=NQ;while(h-l>1){const m=l+h>>1;tab[m]<=t?l=m:h=m}return(l+(t-tab[l])/(tab[h]-tab[l]))*L/NQ},tOf=s=>{const q=((s%L)+L)%L*NQ/L,i=Math.min(NQ-1,q|0);return tab[i]+(tab[i+1]-tab[i])*(q-i)};
 const n=Math.max(4,Math.round(total*T.speed/T.spacing)),load=3.2,off=len-3.4,tLoad=tOf(load),tOff=tOf(off);
 // ---- models
 const st=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35}),cst=surface.cap(st,.34),G=0x8f979c,DK=0x2b2f33,RED=0xa8322a;
 const add=(g,m,name)=>{const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;q.name=name;q.matrixAutoUpdate=false;scene.add(q);return q};
 const chair=mergeGeometries([rod([0,.10,0],[0,-.1,0],.05,DK),box(.09,.12,.34,0,.02,0,DK),rod([0,-.05,0],[0,-.55,.10],.028,G),rod([0,-.55,.10],[0,-1.55,.42],.028,G),rod([0,-1.55,.42],[0,-2.05,.42],.028,G),
  rod([-.62,-2.05,.42],[.62,-2.05,.42],.026,G),...[-.62,.62].flatMap(x=>[rod([x,-2.05,.42],[x,-3.0,.30],.024,G),rod([x,-3.0,.30],[x,-3.05,-.22],.024,G),rod([x,-2.74,.33],[x,-2.76,-.14],.022,DK)]),
  ...[0,1,2,3,4].map(i=>box(1.2,.03,.082,0,-3.03+.002*i,-.18+i*.105,i%2?0x7a4a2a:0x84522f)),...[0,1,2,3].map(i=>box(1.2,.085,.028,0,-2.86+i*.115,.31+i*.014,i%2?0x7a4a2a:0x84522f,-.1))].map(g=>g));
 const cm=new THREE.InstancedMesh(chair,st,n);cm.castShadow=cm.receiveShadow=true;cm.frustumCulled=false;cm.name='lift-chairs';scene.add(cm);
 const Yr=face,tg=[];for(const t of towers){const y=t.y-1,top=t.y+t.h-.16,M=new THREE.Matrix4().makeRotationY(Yr).setPosition(t.x,0,t.z);const g=[paint(new THREE.CylinderGeometry(.17,.26,top-y+.35,12).translate(0,(top+y)/2+.17,0),G),box(T.gauge+.5,.18,.2,0,top+.1,0,G),paint(new THREE.CylinderGeometry(.5,.55,1.4,10).translate(0,t.y-.35,0),0xb8b6ae)];
  for(const s of[-W,W]){g.push(box(.05,.07,1.3,s+.1,top+.02,0,DK));for(let k=-2;k<=2;k++)g.push(paint(new THREE.CylinderGeometry(.13,.13,.06,12).rotateZ(Math.PI/2).translate(s,top+.02,k*.27),k%2?0x3a3d40:RED))}for(let k=0;k<(top-t.y)/.38;k++)g.push(box(.34,.025,.025,0,t.y+.6+k*.38,.27,DK));tg.push(mergeGeometries(g).applyMatrix4(M))}
 add(mergeGeometries(tg),cst,'lift-towers');
 // stations: posts, a wheel, a roof and the motor house; the queue side stays open
 const wheels=[];for(const[e,s]of[[a,-1],[b,1]]){const y=ground(e[0],e[1]),M=new THREE.Matrix4().makeRotationY(face).setPosition(e[0],y,e[1]),h=HS,g=[];
  g.push(paint(new THREE.CylinderGeometry(.24,.3,h+1.3,12).translate(0,(h+1.3)/2-.6,0),G),box(T.gauge+2.4,.10,5.6,0,h+1.0,0,RED),box(T.gauge+2.0,.55,5.0,0,h+.72,0,0xcfd2d0),box(.26,.26,6.4,0,h+.3,0,DK));for(const q of[-1,1])g.push(rod([0,h-.9,0],[0,h+.35,q*1.9],.07,G));
  add(mergeGeometries(g).applyMatrix4(M),cst,'lift-station');const w=paint(new THREE.TorusGeometry(W,.075,8,40).rotateX(Math.PI/2),0x3a3d40),sp=[w];for(let k=0;k<4;k++)sp.push(box(T.gauge,.05,.09,0,0,0,G,0,k*Math.PI/4));const q=new THREE.Mesh(mergeGeometries(sp),st);q.position.set(e[0],y+h,e[1]);q.castShadow=true;scene.add(q);wheels.push(q);
  // snow on the roof
  const c=new THREE.Mesh(cushion(T.gauge+2.5,.34,5.7),surface.soft);c.position.set(e[0],y+h+1.04,e[1]);c.rotation.y=face;c.castShadow=c.receiveShadow=true;scene.add(c)}
 {const pts=[];for(let i=0;i<=700;i++){const o=at(i*L/700,{pos:V()});pts.push(o.pos.clone())}pts.pop();const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),1400,.024,5,true);add(paint(g,0x23262a),st,'lift-rope')}
 // ---- motion
 let clock=0,run=1,want=1,ride=-1,wait=false,from=V(),blend=1,lastYaw=0,swing=0,sv=0,tower=0,tip=0;const o={pos:V(),yaw:0,l:0},m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),one=V(1,1,1),seat=V();
 const P=()=>ctx.player,phase=i=>clock+i*total/n;
 const S={pos:V(),get running(){return want>0},get speed(){return run},get riding(){return ride},get waiting(){return wait},len,total,towers,loadPos:null,yaw:face,swing:0,t:0,ends:[a,b].map(p=>V(p[0],ground(p[0],p[1])+2.5,p[1])),
  stop(why=''){if(!want)return;want=0;bus.emit('lift',{kind:'stop',why,riding:ride>=0})},start(){if(want)return;want=1;bus.emit('lift',{kind:'start',riding:ride>=0})},
  reset(){run=want=1;ride=-1;wait=false;blend=1;swing=sv=0},
  offer(){const p=at(load,{pos:V()}).pos.clone();p.y=ground(p.x,p.z);S.loadPos=p;P().addInteractable?.({kind:'lift',id:'bottom',pos:p,radius:3.4,once:false,text:'Ride the chairlift',enabled:()=>ride<0&&!wait&&!P().carrying&&P().ski&&!P().ski.man&&P().ski.fall<=0,onUse(){wait=true;bus.emit('lift',{kind:'wait'})}})},
  // drop off the chair here: at the top, or wherever the snow is close enough
  leave(kind='jump'){if(ride<0)return false;const pl=P(),yaw=o.yaw,end=kind==='top';ride=-1;pl.ski.unseat(end?V(-Math.sin(yaw)*T.push,0,-Math.cos(yaw)*T.push):V(-Math.sin(yaw)*T.speed*.6*run,0,-Math.cos(yaw)*T.speed*.6*run),yaw);bus.emit('lift',{kind:'off',at:kind});return true},
  height(){return seat.y-ground(seat.x,seat.z)},
  update(dt){run+=Math.max(-dt/T.ease,Math.min(dt/T.ease,want-run));clock+=dt*run;const pl=P();for(let i=0;i<n;i++){const s=sOf(phase(i));at(s,o);const w=i===ride?swing:Math.sin(clock*1.3+i*2.1)*.018*run;m.compose(o.pos,q.setFromEuler(e.set(w,o.yaw,0)),one);cm.setMatrixAt(i,m)}cm.instanceMatrix.needsUpdate=true;for(const w of wheels)w.rotation.y-=dt*run*T.station/W;
   if(!pl||dt<=0)return;
   if(wait){if(S.loadPos.distanceTo(pl.pos)>4.2||!pl.alive){wait=false;return}for(let i=0;i<n;i++){let d=((phase(i)-tLoad)%total+total)%total;if(d<dt*run+1e-6){wait=false;ride=i;from.copy(pl.pos);blend=0;at(sOf(phase(i)),o);lastYaw=o.yaw;sv=1.1;swing=0;tip=9;pl.ski.sit();bus.emit('lift',{kind:'on'});break}}}
   if(ride>=0){const t=((phase(ride))%total+total)%total,s=sOf(t);at(s,o);
    // pendulum: pushed by speed changes, by towers and by sitting down
    let k=0;for(const w of towers)if(Math.abs(w.s-o.l)<1.4&&tower!==w){tower=w;k=.35*run;bus.emit('lift',{kind:'tower',pos:pl.pos})}sv+=(-swing*7.5-sv*.55)*dt+k*.5*dt*60*T.swing+(want-run)*.35*dt;swing=Math.max(-.3,Math.min(.3,swing+sv*dt));
    q.setFromEuler(e.set(swing,o.yaw,0));seat.set(0,-T.hang+.05,.02).applyQuaternion(q).add(o.pos);blend=Math.min(1,blend+dt*1.6);const u=ss(blend,0,1);pl.pos.lerpVectors(from,seat,u);pl.vel.set(-Math.sin(o.yaw),0,-Math.cos(o.yaw)).multiplyScalar(vAt(s)*run);let dy=o.yaw-lastYaw;pl.yaw+=dy;lastYaw=o.yaw;S.yaw=o.yaw;S.swing=swing;S.t=s;
    if(blend<1){const w=Math.atan2(Math.sin(o.yaw-pl.yaw),Math.cos(o.yaw-pl.yaw));pl.yaw+=w*(1-Math.exp(-5*dt))}
    if(s>=off&&s<len+arc)S.leave('top')}},
  prompt(dt){tip-=dt;if(ride<0)return wait?'Wait for the chair':null;const top=S.t>off-16,h=S.height();return!want?(h<T.drop?'The lift has stopped · [E] Jump down':'The lift has stopped'):top?'[E] Get off':h<T.drop&&S.t>25?'[E] Jump down':tip>4?'Look around freely':null},
  use(){if(ride<0)return false;if(S.t>off-16)return S.leave('top');if(S.height()<T.drop)return S.leave('jump');ctx.ui?.toast?.('Too high to jump','warn');return false}};
 return S}
// a pillow of snow: flat below, rounded edges, slightly uneven
export function cushion(w,h,d,n=14){const g=new THREE.BoxGeometry(1,1,1,n,4,n),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i)*2,y=p.getY(i)+.5,z=p.getZ(i)*2;const e=Math.max(Math.abs(x),Math.abs(z)),r=Math.sqrt(Math.max(0,1-Math.pow(e,7))),wob=1+.16*Math.sin(x*3.1+z*2.3)*Math.cos(z*4.1-x);p.setXYZ(i,x*w/2*(1+.03*Math.sin(y*3)),y*h*(.22+.78*r)*wob,z*d/2*(1+.03*Math.sin(y*3)))}g.computeVertexNormals();return g}

// Things that break: bottles, crockery, clay jars, lamps, wooden crates and boxes, thin plank doors (window panes: glass.js). Damage shows as cracks and splinters, never as a bar.
// Adding them, before the colliders are built (a map's props, or a mission file's breakables:[{kind,at:[x,z] or [x,z,y],yaw,s}]):
//   G.breakables.push({kind,pos:[x,y,z],yaw,s})       kinds: bottle cup plate jar box crate lamp door
// Later, for anything without a collider (bottle cup plate box lamp): world.breakables.add({kind,pos,yaw,s}) -> the item, or null.
// More fields: tint; on (the item it stands on: falls when that breaks); mission (id: only there); light (entry of G.lampsLit that goes out); door: w, h, alongX, side, start, id.
// A world of its own (house, bunker): const K=breakables(ctx,G,C,list) before C.build(); K.finish(scene,mats) and await G.scan.finish(scene) after; physics.onGlass=K.hit; physics.onThrough=K.through; then K.reset() and K.update(dt) from the world's own.
// Events: object:break {kind,material,pos,by}, object:crack {kind,material,pos}, door:kick {id,pos}. All also make an ordinary impact sound and a noise the soldiers hear.
import * as THREE from 'three';
import {doors} from './doors.js';
import {dimmer} from './dimmer.js';
import {warm} from '../core/warm.js';
// hp in the damage numbers of weapons/defs.js; half: size of the box that is hit [x,y,z], from the foot; noise in metres; solid: has a collider; pieces [pool,count,size,...]
const KINDS={
 bottle:{hp:1,half:[.05,.15,.05],m:'glass',noise:10,pieces:[['glass',7,.9],['neck',1,1]]},
 cup:{hp:1,half:[.05,.045,.05],m:'ceramic',noise:7,pieces:[['shard',5,.28]]},
 plate:{hp:1,half:[.12,.02,.12],m:'ceramic',noise:8,pieces:[['shard',7,.42]]},
 lamp:{hp:1,half:[.17,.18,.17],m:'glass',noise:12,pieces:[['glass',8,.8]]},
 bulb:{hp:1,half:[.2,.1,.2],m:'glass',noise:8,pieces:[['glass',5,.6]]},
 jar:{hp:20,half:[.2,.3,.2],m:'clay',s:'brick',noise:13,solid:true,pieces:[['shard',15,1]]},
 box:{hp:36,half:[.42,.17,.2],m:'wood',noise:12,scan:'wooden_crate_01',pieces:[['board',7,.62],['splinter',7,.6]]},
 crate:{hp:110,half:[.265,.23,.585],m:'wood',noise:15,solid:true,blind:true,scan:'wooden_crate_02',pieces:[['board',12,1],['splinter',12,1]]},
 chair:{hp:38,half:[.21,.47,.24],m:'wood',noise:10,solid:true,scan:'painted_wooden_chair_01',pieces:[['board',5,.65],['splinter',9,.6]]},
 table:{hp:74,half:[1.2,.48,.57],m:'wood',noise:14,solid:true,scan:'painted_wooden_table',pieces:[['board',11,1],['splinter',14,1]]},
 bench:{hp:63,half:[.58,.44,.24],m:'wood',noise:12,solid:true,scan:'painted_wooden_bench',pieces:[['board',9,.8],['splinter',10,.8]]},
 door:{hp:120,m:'wood',noise:17,pieces:[['board',16,1.5],['splinter',14,1.1]]}};
const LG=[3.138,3.51],CAP={splinter:90,board:80,shard:70,glass:60,neck:16},FAR=32,PALE={bottle:[0x1a2c1c,0x38220f,0x22331e,0x5a6c62],cup:[0xe9e2d0,0xd8cfb8,0x8fa8b0],plate:[0xeee8da,0xd9d2c0,0x9ab0b8],jar:[0xa9623c,0x9a5634,0xb87450]};
const R=Math.random,rr=(a,b)=>a+R()*(b-a),hash=n=>{n=Math.sin(n*127.1)*43758.5453;return n-Math.floor(n)};
export function breakables(ctx,G,C,list){const{bus,physics}=ctx,V=(x,y,z)=>new THREE.Vector3(x,y,z),items=[],byPart=new Map(),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=V(),P=V(),a=V(),b=V(),o=V(),d=V(),UP=V(0,1,0),ZERO=new THREE.Matrix4().makeScale(0,0,0),col=new THREE.Color();
 let sets={},pools={},cracks={},live=[],D=null,dim=null,offered=false,falling=[],serial=0;
 const Dl=[];
 function make(q,late){const K=KINDS[q.kind];if(!K){console.warn('breakables: no kind',q.kind);return null}const n=serial++,s=q.s||1,i={...q,n,K,s,yaw:q.yaw||0,pos:Array.isArray(q.pos)?V(...q.pos):q.pos.clone(),hp:K.hp,stage:0,broken:false,off:false,id:q.id||q.kind+n};
  if(q.kind==='door'){i.w=q.w||1;i.h=q.h||2;i.half=[q.alongX?i.w/2:.03,i.h/2,q.alongX?.03:i.w/2];i.yaw=0;Dl.push({id:i.id,x:i.pos.x,y:i.pos.y,z:i.pos.z,w:i.w,h:i.h,kind:'plank',yaw:q.yaw,alongX:!!q.alongX,side:q.side||1,start:q.start||'closed',out:q.out,item:i});i.part='wood#door:'+i.id;byPart.set(i.part,i);items.push(i);return i}
  i.half=K.half.map(v=>v*s);if(K.solid&&late){console.warn('breakables: '+q.kind+' needs a collider, add it before the world is built');return null}
  if(K.solid){i.part=(K.s||'wood')+(K.blind?'#door:brk':'#brk:')+n;byPart.set(i.part,i);const h=q.kind==='jar'?.82:1;C.box(i.part,i.pos.x,i.pos.y,i.pos.z,i.half[0]*2*h,i.half[1]*2,i.half[2]*2*h,i.yaw)}
  if(K.scan)i.scan=G.scan.put(K.scan,i.pos.x,i.pos.y,i.pos.z,i.yaw,s,{range:140,tint:q.tint});
  if(typeof i.on==='number')i.on=items[i.on];items.push(i);return i}
 for(const q of list)make(q);
 // Append new furniture so existing save IDs and stack indices stay stable.
 const homes=new Map();for(const q of G.homeItems||[])homes.set(q.id,make({...q,on:homes.get(q.on)}));
 D=Dl.length?doors(ctx,G,C,Dl):null;
 for(const q of D?.list||[])q.item.door=q;
 // ---- looks
 const flat=(k)=>k==='bottle'?[[.0,0],[.043,0],[.045,.02],[.045,.17],[.036,.2],[.016,.235],[.014,.295],[.018,.297],[.018,.31],[.0,.31]]:k==='cup'?[[0,0],[.028,0],[.032,.01],[.044,.085],[.041,.085],[.028,.012],[0,.012]]:k==='plate'?[[0,0],[.06,0],[.12,.022],[.119,.028],[.058,.008],[0,.008]]:[[0,0],[.085,0],[.1,.02],[.165,.17],[.19,.32],[.175,.44],[.12,.52],[.1,.545],[.125,.575],[.125,.6],[.095,.6],[.08,.545],[0,.5]];
 const lathe=(k,n)=>new THREE.LatheGeometry(flat(k).map(p=>new THREE.Vector2(...p)),n);
 function crackMap(n,seed){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.lineCap='round';const run=(x,y,t,w,l)=>{g.beginPath();g.moveTo(x,y);for(let i=0;i<l;i++){t+=(r()-.5)*.9;x+=Math.cos(t)*11;y+=Math.sin(t)*11;g.lineTo(x,y);if(w>1.3&&r()<.2)run2.push([x,y,t+(r()<.5?.8:-.8),w*.55,l*.5|0])}g.lineWidth=w;g.strokeStyle='#000';g.stroke()},run2=[];
  for(let i=0;i<n;i++){const x=40+r()*176,y=40+r()*176,k=3+r()*3|0,t0=r()*6.28;for(let q=0;q<k;q++)run(x,y,t0+q*6.28/k,1.6+r()*2.4,5+r()*9|0);g.fillStyle='#000';g.beginPath();for(let q=0;q<7;q++){const u=q/7*6.28,z=3+r()*9;g.lineTo(x+Math.cos(u)*z,y+Math.sin(u)*z)}g.fill()}while(run2.length)run(...run2.pop());
  const T=new THREE.CanvasTexture(c);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.anisotropy=4;return T}
 // broken pieces, made once. shard: a bent flake; board: a plank with torn ends; splinter: a sliver
 function piece(k){const p=[],tri=(...v)=>p.push(...v.flat());let u=[];const slab=(L,w,t,torn)=>{const n=5,top=[],bot=[];for(let i=0;i<n;i++){const z=-w/2+w*i/(n-1);top.push([L/2-hash(i*3+k.length)*torn,z]);bot.push([-L/2+hash(i*7+k.length+2)*torn,z])}const f=(x,y,z)=>[x,y,z];for(let i=0;i<n-1;i++){const[A,B]=[top[i],top[i+1]],[c,e]=[bot[i],bot[i+1]];tri(f(c[0],t,c[1]),f(e[0],t,e[1]),f(B[0],t,B[1]));tri(f(c[0],t,c[1]),f(B[0],t,B[1]),f(A[0],t,A[1]));tri(f(c[0],0,c[1]),f(B[0],0,B[1]),f(e[0],0,e[1]));tri(f(c[0],0,c[1]),f(A[0],0,A[1]),f(B[0],0,B[1]));tri(f(A[0],0,A[1]),f(A[0],t,A[1]),f(B[0],t,B[1]));tri(f(A[0],0,A[1]),f(B[0],t,B[1]),f(B[0],0,B[1]));tri(f(c[0],0,c[1]),f(e[0],t,e[1]),f(c[0],t,c[1]));tri(f(c[0],0,c[1]),f(e[0],0,e[1]),f(e[0],t,e[1]))}for(const s of[0,n-1]){const A=top[s],c=bot[s],g=s?1:-1,q=[f(c[0],0,c[1]),f(A[0],0,A[1]),f(A[0],t,A[1]),f(c[0],t,c[1])];g>0?(tri(q[0],q[1],q[2]),tri(q[0],q[2],q[3])):(tri(q[0],q[2],q[1]),tri(q[0],q[3],q[2]))}};
  if(k==='neck'){const g=new THREE.LatheGeometry([[.045,0],[.04,.03],[.016,.07],[.014,.13],[.018,.14],[.012,.14]].map(q=>new THREE.Vector2(...q)),9);g.rotateZ(Math.PI/2);return g}
  if(k==='board')slab(.46,.105,.016,.13);else if(k==='splinter')slab(.27,.022,.013,.12);else{const t=k==='glass'?.0035:.013,n=6,c=k==='glass'?.0:.022,rim=[...Array(n)].map((_,i)=>{const w=i/n*6.283+hash(i+k.length)*.5,z=(k==='glass'?.03:.075)*(.6+hash(i*5+1)*.6);return[Math.cos(w)*z*1.25,Math.sin(w)*z]}),y=(x,z)=>c-(x*x*1.7+z*z)*3.2*(c?1:0);for(let i=0;i<n;i++){const A=rim[i],B=rim[(i+1)%n];tri([0,c+t,0],[B[0],y(...B)+t,B[1]],[A[0],y(...A)+t,A[1]]);tri([0,c,0],[A[0],y(...A),A[1]],[B[0],y(...B),B[1]]);tri([A[0],y(...A),A[1]],[A[0],y(...A)+t,A[1]],[B[0],y(...B)+t,B[1]]);tri([A[0],y(...A),A[1]],[B[0],y(...B)+t,B[1]],[B[0],y(...B),B[1]])}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));for(let i=0;i<p.length;i+=3)u.push(p[i]*1.4+.5,p[i+2]*1.4+p[i+1]*3+.5);g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.computeVertexNormals();return g}
 function finish(scene,mats){D?.finish(mats);dim=dimmer(ctx,G.MAP?.lampLux||0);const wood=ctx.mats?.get('wood_planks'),clay=ctx.mats?.get('plaster_rough'),std=(o,m)=>new THREE.MeshStandardMaterial({...o,...m&&{map:o.map===null?null:m.albedo,normalMap:m.normal}});
  const mat={glass:std({color:0xffffff,roughness:.09,metalness:0}),ceramic:std({color:0xffffff,roughness:.28}),clay:std({color:0xffffff,roughness:.86,map:null,side:THREE.DoubleSide},clay),wood:std({color:0xffffff,roughness:.85},wood),shard:std({color:0xffffff,roughness:.7,side:THREE.DoubleSide}),glow:std({color:0xffe0a8,emissive:new THREE.Color(1,.58,.24),emissiveIntensity:G.MAP?.lampLux?1.25:.45,roughness:.6})};
  const inst=(name,geo,m,n,shadow)=>{const q=new THREE.InstancedMesh(geo,m,n);q.name='brk:'+name;q.frustumCulled=false;q.castShadow=shadow;q.receiveShadow=true;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.setColorAt(0,col.set(0xffffff));q.instanceColor.array.fill(1);for(let i=0;i<n;i++)q.setMatrixAt(i,ZERO);q.count=0;q.visible=false;q.userData.cap=n;scene.add(q);return q};
  const num=k=>items.filter(i=>i.kind===k).length;const lamp=new THREE.CylinderGeometry(.25,.136,LG[1]-LG[0],4,1,true,Math.PI/4).translate(0,(LG[0]+LG[1])/2-3.2,0)/* the lit panes, just outside the scan's dark glass */,disc=new THREE.CylinderGeometry(.19,.03,.02,10).translate(0,.1,0);
  for(const[k,g,m]of[['bottle',lathe('bottle',10),mat.glass],['cup',lathe('cup',10),mat.ceramic],['plate',lathe('plate',14),mat.ceramic],['jar',lathe('jar',14),mat.clay],['lamp',lamp,mat.glow],['bulb',disc,mat.glow]])sets[k]={k,mesh:inst(k,g,m,num(k)+24,k==='jar'),list:[],dirty:true};
  for(const i of items)if(sets[i.kind])enlist(i);
  for(const k in CAP)pools[k]={mesh:inst('p-'+k,piece(k),k==='board'||k==='splinter'?mat.wood:k==='shard'?mat.shard:mat.glass,CAP[k],k==='board'),next:0,used:0,who:[]};
  const cm=(n,s)=>new THREE.MeshStandardMaterial({color:0x140d08,alphaMap:null,map:null,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,opacity:.92,...(t=>({map:t}))(crackMap(n,s))});const cube=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
  cracks={a:inst('crack1',cube,cm(3,77),40,false),b:inst('crack2',cube,cm(9,1234),40,false),jar:inst('crackjar',lathe('jar',14).scale(1.012,1.004,1.012),cm(6,99),20,false)};
  // every material once behind the loading screen, so the first bottle does not cost a frame
  const show=[...Object.values(sets).map(s=>s.mesh),...Object.values(pools).map(p=>p.mesh),...Object.values(cracks)].map(m=>{const q=new THREE.InstancedMesh(m.geometry,m.material,1);q.setMatrixAt(0,M4.identity());q.setColorAt(0,col.set(0xffffff));q.castShadow=m.castShadow;q.receiveShadow=true;return q});warm(ctx,...show)}
 function enlist(i){const s=sets[i.kind];i.slot=s.list.push(i)-1;i.shade=i.tint??PALE[i.kind]?.[hash(i.n+3)*PALE[i.kind].length|0]??0xffffff;s.dirty=true}
 const gone=i=>i.broken||i.off;
 function redraw(s){s.dirty=false;let n=0;for(const i of s.list){if(gone(i))continue;s.mesh.setMatrixAt(n,M4.compose(P.copy(i.pos),Q.setFromEuler(E.set(0,i.yaw,0)),S.setScalar(i.s)));s.mesh.setColorAt(n++,col.set(i.shade))}s.mesh.count=n;s.mesh.visible=n>0;s.mesh.instanceMatrix.needsUpdate=s.mesh.instanceColor.needsUpdate=true}
 let crackDirty=false;
 function drawCracks(){crackDirty=false;const n={a:0,b:0,jar:0};for(const i of items){if(gone(i)||!i.stage||i.kind==='door')continue;const k=i.kind==='jar'?'jar':i.stage>1?'b':'a',m=cracks[k];if(n[k]>=m.userData.cap)continue;if(k==='jar')S.setScalar(i.s);else S.set(i.half[0]*2.02,i.half[1]*2.02,i.half[2]*2.02);m.setMatrixAt(n[k]++,M4.compose(P.copy(i.pos),Q.setFromEuler(E.set(0,i.yaw,0)),S))}
  for(const k in n){const m=cracks[k];m.count=n[k];m.visible=n[k]>0;m.instanceMatrix.needsUpdate=true}for(const i of items)if(i.kind==='door'&&i.door){let c=i.cr;if(!i.stage||gone(i)){if(c)c.visible=false;continue}if(!c){c=i.cr=new THREE.Mesh(cracks.a.geometry,null);c.scale.set(i.w*.98,i.h*.97,.062);c.position.set(i.w/2,.03,0);i.door.g.add(c)}c.material=cracks[i.stage>1?'b':'a'].material;c.visible=true}}
 // ---- pieces: near ones fly and land, far ones simply lie there
 const mid=i=>i.kind==='door'&&i.door?a.set(i.w/2,i.h/2,0).applyEuler(E.set(0,i.door.g.rotation.y,0)).add(i.door.g.position):a.copy(i.pos).setY(i.pos.y+i.half[1]);
 function burst(i,dir,share=1){const c=mid(i).clone(),cam=ctx.camera.position,near=c.distanceTo(cam)<FAR;if(!near&&c.distanceTo(cam)>90)return;const yaw=i.kind==='door'&&i.door?i.door.g.rotation.y:i.yaw,h=i.kind==='door'?[i.w/2,i.h/2,.03]:i.half,low=physics.raycast(o.copy(c),d.set(0,-1,0),9),fy=low?low.point.y:i.pos.y;
  for(const[k,n0,size]of i.K.pieces){const p=pools[k],n=Math.max(1,Math.round(n0*share*(near?1:.5)));for(let q=0;q<n;q++){const j=p.next;p.next=(j+1)%CAP[k];p.used=Math.min(CAP[k],p.used+1);const old=p.who[j];if(old)old.dead=true;
    const w={k,j,s:size*i.s*rr(.7,1.25),p:V(rr(-1,1)*h[0],rr(-1,1)*h[1],rr(-1,1)*h[2]).applyEuler(E.set(0,yaw,0)).add(c),v:V(rr(-1,1),rr(.3,1.9),rr(-1,1)),q:new THREE.Quaternion().setFromEuler(E.set(R()*6.28,R()*6.28,R()*6.28)),ax:V(rr(-1,1),rr(-1,1),rr(-1,1)).normalize(),w:rr(3,13),y:fy,yaw:R()*6.28,t:0,ct:0};
    if(dir)w.v.addScaledVector(dir,rr(.5,2.4));p.who[j]=w;p.mesh.setColorAt(j,col.set(i.kind==='lamp'||i.kind==='bulb'?0xcfd6d2:i.K.m==='wood'?(i.kind==='door'?0xb09a80:[0xd8c4a0,0xc4ac84,0xb89c74][q%3]):i.shade));p.mesh.instanceColor.needsUpdate=true;
    if(near)live.push(w);else{w.p.y=fy+.01;w.q.setFromEuler(E.set(0,w.yaw,0));place(w)}}p.mesh.count=p.used;p.mesh.visible=true}}
 const place=w=>{const m=pools[w.k].mesh;m.setMatrixAt(w.j,M4.compose(w.p,w.q,S.setScalar(w.s)));m.instanceMatrix.needsUpdate=true};
 function fly(dt){for(let n=live.length-1;n>=0;n--){const w=live[n];if(w.dead){live.splice(n,1);continue}w.t+=dt;w.v.y-=9.8*dt;w.p.addScaledVector(w.v,dt);w.q.premultiply(Q.setFromAxisAngle(w.ax,w.w*dt));if(w.p.y<=w.y+.012&&w.v.y<0){if(!w.ct){const g=physics.raycast(o.set(w.p.x,w.p.y+.6,w.p.z),d.set(0,-1,0),4);if(g)w.y=g.point.y}
    if(w.p.y<=w.y+.012){w.p.y=w.y+.01;w.ct++;if(w.ct>2||w.v.y>-1.1){w.q.setFromEuler(E.set(w.k==='shard'&&R()<.4?Math.PI:0,w.yaw,0));if(w.k==='shard')w.p.y+=.012;place(w);live.splice(n,1);continue}w.v.y*=-.28;w.v.x*=.5;w.v.z*=.5;w.w*=.5}}
   if(w.t>6){live.splice(n,1)}place(w)}}
 // ---- breaking
 const tell=(ev,i,extra)=>bus.emit(ev,{kind:i.kind,material:i.K.m,pos:mid(i).clone(),...extra});
 const SURF={glass:'glass',ceramic:'glass',clay:'brick',wood:'wood'};
 function smash(i,{by='player',dir=null,quiet=false}={}){if(gone(i))return false;i.broken=true;i.hp=0;i.stage=0;if(i.scan)i.scan.visible=false;if(i.door){physics.setPart(i.part,false);i.door.gone=true;i.door.g.visible=false}else if(i.part)physics.setPart(i.part,false);if(sets[i.kind])sets[i.kind].dirty=true;crackDirty=true;if(i.light){i.light.off=true;dim?.off(i.light,quiet)}
  for(const q of items)if(q.on===i&&!gone(q)){if(quiet)smash(q,{quiet});else falling.push({i:q,t:0,h:i.half[1]*2,by})}
  const c=mid(i).clone();if(i.part)ctx.weapons?.fx?.wipe?.(c,Math.hypot(...i.half)+.05);if(quiet)return true;burst(i,dir);const fx=ctx.weapons?.fx,sf=SURF[i.K.m];for(let k=0;k<(i.K.m==='wood'?4:2);k++){b.copy(c);b.x+=rr(-.7,.7)*i.half[0];b.y+=rr(-.7,.7)*i.half[1];b.z+=rr(-.7,.7)*i.half[2];fx?.puffs?.(b,sf)}
  bus.emit('impact',{point:c.clone(),normal:UP.clone(),surface:sf});bus.emit('noise',{pos:c.clone(),radius:i.K.noise*(i.s>1?1:.85+.15*i.s),kind:'break'});tell('object:break',i,{by});return true}
 function hurt(i,power,o={}){if(gone(i))return false;i.hp-=power;if(i.hp<=0)return smash(i,o);const s=i.hp<i.K.hp*.36?2:i.hp<i.K.hp*.86?1:0;if(s>i.stage){i.stage=s;crackDirty=true;if(!o.quiet){if(i.K.m==='wood')burst(i,o.dir,s>1?.35:.15);bus.emit('impact',{point:mid(i).clone(),normal:UP.clone(),surface:SURF[i.K.m]});tell('object:crack',i,{stage:s})}}return false}
 // slab test in the item's own frame; returns the distance or -1
 function cut(i,p,q,max,grow=0){const c=Math.cos(i.yaw),s=Math.sin(i.yaw),x=p.x-i.pos.x,y=p.y-i.pos.y-i.half[1],z=p.z-i.pos.z,O=[x*c-z*s,y,x*s+z*c],U=[q.x*c-q.z*s,q.y,q.x*s+q.z*c];let t0=0,t1=max;for(let k=0;k<3;k++){const h=i.half[k]+grow;if(Math.abs(U[k])<1e-6){if(Math.abs(O[k])>h)return-1;continue}let m=(-h-O[k])/U[k],n=(h-O[k])/U[k];if(m>n)[m,n]=[n,m];t0=Math.max(t0,m);t1=Math.min(t1,n);if(t0>t1)return-1}return t0}
 const api={items,kinds:KINDS,get doors(){return D},
  add(q){const i=make(q,true);if(i&&sets[i.kind]){const s=sets[i.kind];if(s.list.length>=s.mesh.userData.cap){items.pop();return null}i.late=true;enlist(i)}return i},
  smash:(i,o)=>smash(i,o),hurt,
  // physics.shot: something with a collider was hit. True = it broke, the shot goes on
  hit(part,point,power=12,dir=null){const i=byPart.get(part);return!!i&&hurt(i,power,{dir})},
  // physics.shot: loose things between o and max along d
  through(p,q,max,power=12){a.copy(q).normalize();const u=o.copy(a).clone();for(const i of items){if(gone(i)||i.part)continue;b.copy(i.pos).sub(p);const t=b.dot(u);if(t<-.6||t>max+.6||b.lengthSq()-t*t>.6)continue;if(cut(i,p,u,max)>=0)hurt(i,power,{dir:u})}},
  // [F] with nobody in reach: kick a plank door in, or break what stands in front. Returns what was hit
  strike(){const p=ctx.player,e=p.eye(),f=b.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw)).clone();let best=null,bd=1.95;for(const i of items){if(gone(i)||i.kind==='door'&&i.door.open)continue;const c=mid(i),dx=c.x-p.pos.x,dz=c.z-p.pos.z,l=Math.hypot(dx,dz);if(l>bd||l>.4&&(dx*f.x+dz*f.z)/l<(i.kind==='door'?.55:.7)||c.y>e.y+.75||c.y<p.pos.y-.4)continue;if(!i.part&&!physics.lineOfSight(e,c))continue;bd=l;best=i}
   if(!best)return null;if(best.kind==='door'){D.set(best.door,true,{who:'kick'});best.door.fast=true;bus.emit('door:kick',{id:best.id,pos:mid(best).clone()});bus.emit('noise',{pos:best.pos.clone(),radius:best.K.noise,kind:'door'});hurt(best,50,{dir:f});for(const q of ctx.ai?.enemies||[])if(q.alive&&Math.abs(q.pos.y-best.pos.y)<1.2&&Math.hypot(q.pos.x-best.pos.x,q.pos.z-best.pos.z)<1.3)q.stagger=Math.max(q.stagger||0,1.2)}else hurt(best,best.K.m==='wood'?40:22,{dir:f});return best},
  blast(p,r,by){for(const i of items){if(gone(i))continue;const c=mid(i).clone(),l=c.distanceTo(p);if(l>r*1.25)continue;const k=1-l/(r*1.25);hurt(i,30+170*k,{by,dir:c.sub(p).normalize().multiplyScalar(1+2.5*k)})}},
  finish,prep(){D?.prep()},
  snapshot:()=>({gone:items.filter(i=>i.broken&&!i.late).map(i=>i.id),hurt:items.filter(i=>!gone(i)&&i.hp<i.K.hp&&!i.late).map(i=>[i.id,i.hp]),open:(D?.list||[]).filter(q=>q.open&&!q.gone).map(q=>q.id)}),
  restore(s){if(!s)return;const by=new Map(items.map(i=>[i.id,i]));for(const id of s.gone||[]){const i=by.get(id);if(i)smash(i,{quiet:true})}for(const[id,hp]of s.hurt||[]){const i=by.get(id);if(i&&hp>0)hurt(i,i.hp-hp,{quiet:true})}for(const id of s.open||[]){const q=D?.get(id);if(q){D.set(q,true,{quiet:true});q.t=1;q.g.rotation.y=q.base-q.side*1.75}}},
  reset(){const m=ctx.mission?.id;for(let k=items.length-1;k>=0;k--)if(items[k].late){const i=items[k];items.splice(k,1);const s=sets[i.kind];if(s)s.list.splice(s.list.indexOf(i),1)}
   D?.reset();for(const i of items){i.broken=false;i.off=!!i.mission&&i.mission!==m;i.hp=i.K.hp;i.stage=0;if(i.scan)i.scan.visible=!i.off;if(i.door){i.door.gone=i.off;i.door.fast=false;i.door.g.visible=!i.off;if(i.off)physics.setPart(i.part,false)}else if(i.part)physics.setPart(i.part,!i.off);if(i.light)i.light.off=false}
   for(const k in sets)sets[k].dirty=true;crackDirty=true;live.length=falling.length=0;for(const k in pools){const p=pools[k];p.next=p.used=0;p.who.length=0;p.mesh.count=0;p.mesh.visible=false}dim?.reset();offered=false},
  update(dt){if(!offered&&ctx.state==='playing'){offered=true;D?.offer()}D?.update(dt);for(const k in sets)if(sets[k].dirty)redraw(sets[k]);if(crackDirty)drawCracks();if(live.length&&dt>0)fly(dt);dim?.update();
   for(let n=falling.length-1;n>=0;n--){const f=falling[n];f.t+=dt;const y=Math.min(f.h,4.9*f.t*f.t);if(gone(f.i)){falling.splice(n,1);continue}f.i.scan?.lift?.(-y);if(sets[f.i.kind]&&y<f.h){f.i.dy=y}if(y>=f.h){falling.splice(n,1);f.i.pos.y-=f.h;smash(f.i,{by:f.by});f.i.pos.y+=f.h;f.i.scan?.lift?.(0)}}}};
 bus.on('explosion',({pos,radius=6,by})=>{if(pos)api.blast(pos.clone(),radius,by)});
 return api}

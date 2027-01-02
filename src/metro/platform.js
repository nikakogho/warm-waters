import * as T from 'three';

// Original rose and quill medallions on the station reliefs.
function mural(c,w,h,s,ivory){
 const red=ivory?'#ad2232':'#ad6739',gold='#ffd18e';
 c.fillStyle='#37201c';c.fillRect(0,0,w,h);
 if(c.beginPath){
  function poly(col,...pts){
   c.fillStyle=col;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.fill()
  }
  for(const x of [123,w-123]){
   c.save();c.translate(x,128);
   for(let i=0;i<32;i++){
    c.rotate(Math.PI/16);
    poly(i%2?red:gold,[0,-122],[13,-108],[0,-80],[-13,-108])
   }
   if(ivory){
    c.fillStyle='#eadfcd';c.beginPath();c.arc(0,0,95,0,Math.PI*2);c.fill();
    for(let i=0;i<16;i++){
     c.rotate(2.39);c.save();const k=1-i*.055;c.scale(k,k);
     poly('#651922',[0,28],[-72,-4],[-80,-40],[-28,-83],[51,-73],[78,-35]);
     poly(i%2?'#d64038':red,[0,16],[-69,-12],[-78,-44],[-28,-83],[51,-73],[70,-36]);
     poly('#f8906e',[-78,-44],[-28,-83],[51,-73],[-19,-64]);c.restore()
    }
   }else{
    poly('#663626',[-75,41],[0,54],[75,41],[75,63],[0,76],[-75,63]);
    poly(gold,[-68,33],[0,50],[68,33],[68,47],[0,60],[-68,47]);c.rotate(.6);
    for(let j=0;j<12;j++){
     const y=-87+j*10,a=Math.sin(.23*(j+1))*31;
     poly(gold,[0,y+17],[a,y-4],[a,y+5],[0,y+26]);
     poly(red,[0,y+17],[-a,y-4],[-a,y+5],[0,y+26])
    }
    poly(gold,[-1,-88],[3,46],[0,69],[-3,46])
   }
   c.restore()
  }
 }
 c.fillStyle=ivory?'#f0e6cf':'#5b281f';c.fillRect(247,7,530,242);
 c.fillStyle=red;c.fillRect(247,7,530,14);c.fillRect(247,235,530,14);
 if(ivory){
  for(const [x,y,a] of [[0,0,23],[-17,-15,6],[17,-15,6],[-17,15,6],[17,15,6]]){
   c.fillRect(512+x-a,57+y-a*.2,a*2,a*.4);c.fillRect(512+x-a*.2,57+y-a,a*.4,a*2)
  }
 }else{
  c.fillStyle=gold;c.textAlign='center';c.font='bold 33px "Warm Sans"';c.fillText('M  1',512,69)
 }
 c.fillStyle=ivory?'#62212b':'#fff0bf';c.textAlign='center';c.font='700 51px "Warm Sans"';c.fillText(s.ka,w/2,138,492);
 c.font='600 27px "Warm Sans"';c.fillText(s.en.toUpperCase().split('').join(' '),w/2,198,480)
}
function paving(c,w,h){
 const unit=w/12;
 c.fillStyle='#241e1d';c.fillRect(0,0,w,h);
 let seed=23;
 const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
 for(let i=0;i<12;i++)for(let j=0;j<16;j++){
  c.fillStyle=j===1||j===14?'#997754':['#746c63','#827d76','#887d72','#786f69','#7e7976'][Math.floor(rnd()*5)];
  c.fillRect(i*unit+.55,j*unit+.55,unit-1.1,unit-1.1)
 }
 for(let i=0;i<19000;i++){
  c.fillStyle=i%2?'#16131119':'#e5d8b120';c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1)
 }
 for(const [x,y,r,col] of [[.5,.78,.64,'#ffdda934'],[.5,.26,.56,'#fff0d472'],
  [.5,.12,.31,'#150d0a86'],[0,.34,.36,'#09090dbd'],[1,.34,.36,'#09090dbd']]){
  const g=c.createRadialGradient(x*w,y*h,0,x*w,y*h,w*r);
  g.addColorStop(0,col);g.addColorStop(1,'#21150c00');c.fillStyle=g;c.fillRect(0,0,w,h)
 }
}

export function station(group,s,shared,{batch,panel,paint}){
 const b=batch(group),ivory=s.id==='stairs',stone=ivory?0xf3e9dc:0x9b4535,band=ivory?0x962132:0x682f26;
 const ledge=0x423530,gold=0xd8a452,white=0xede5d7;
 const name=paint(1024,256,(...args)=>mural(...args,s,ivory));
 const arrow=shared.arrow??=paint(768,120,(c,w,h)=>{
  c.fillStyle='#123338';c.fillRect(0,0,w,h);c.fillStyle='#f3b64d';c.fillRect(0,0,120,h);
  c.fillStyle='#0a1720';c.font='bold 90px sans-serif';c.textAlign='center';c.fillText('→',60,87);
  c.fillStyle='#ffedcc';c.font='700 42px "Warm Sans"';c.fillText('გასასვლელი    /    EXIT',443,76,580)
 });
 const ground=shared.ground??=paint(480,640,paving);
 ground.wrapS=T.RepeatWrapping;ground.repeat.x=7;
 const floor=panel(group,ground,0,.001,5.6,42,8);
 floor.rotation.x=-Math.PI/2;floor.material.color.set(ivory?0xffffff:0xa2a2a6);
 b(0,-.5,5.6,42,1,8,0x3b3736);
 b(0,.006,2,42,.01,.15,0xffca42);b(0,.006,1.68,42,.01,.15,0xebe3c5);
 b(0,-.12,1.58,42,.16,.04,0x1f2325);
 for(let x=-20;x<=20;x++)b(x,-.12,1.55,.32,.076,.035,0xffc35e);
 // Open grand archway in rear wall at x = -6 (clear of pillars at -9/-3 and benches at -12/0/+12).
 // Rear wall spans x in [-21, +21]; gap x in [-7.85, -4.15] (width 3.7 m).
 b(-14.425,1.6,9.6,13.15,5,.2,0x584942);b(8.425,1.6,9.6,25.15,5,.2,0x584942);
 b(-6,3.6,9.6,3.7,1.4,.2,0x584942);
 b(0,1.12,-2.56,42,5.2,.2,0x504643);
 // Twin Animated Tbilisi Metro Escalators centred at x = -6 (z = 9.4 -> 17.4, rising y = 0 -> 3.5 m).
 // Left lane (x = -6.95) descends toward platform; right lane (x = -5.05) ascends toward street.
 // Fluted bronze central balustrade with 5 iconic warm glowing spherical Tbilisi globe lamps.
 for(const side of [-1,1]){
  b(-6+side*1.92,2.6,13.4,.24,6.4,8.2,ivory?0xd6cab8:0x7d3a2f);
  b(-6+side*1.76,1.2,13.4,.07,.16,7.8,gold);
  // Outer brushed-steel balustrade + dark moving rubber handrail
  const rx=-6+side*1.72,hw=.042,hh=.034;
  const y0=.92,y1=4.42,z0=9.45,z1=17.25;
  b.face([rx-hw,y0+hh,z0],[rx+hw,y0+hh,z0],[rx+hw,y1+hh,z1],[rx-hw,y1+hh,z1],0x1a1c1e,1.0);
  b.face([rx-side*hw,y0-.55,z0],[rx-side*hw,y0+hh,z0],[rx-side*hw,y1+hh,z1],[rx-side*hw,y1-.55,z1],0x7c8084,.95);
 }
 // Central fluted bronze balustrade dividing DOWN (-6.95) and UP (-5.05) escalators + twin dark rubber handrails.
 {
  const cx=-6,bw=.22,y0=.92,y1=4.42,z0=9.42,z1=17.28;
  b.face([cx-bw,y0,z0],[cx+bw,y0,z0],[cx+bw,y1,z1],[cx-bw,y1,z1],gold,1.08);
  for(const s of [-1,1]){
   b.face([cx+s*bw,y0-.88,z0],[cx+s*bw,y0,z0],[cx+s*bw,y1,z1],[cx+s*bw,y1-.88,z1],0x6f5538,.92);
   const hx=cx+s*.17;
   b.face([hx-.035,y0+.04,z0],[hx+.035,y0+.04,z0],[hx+.035,y1+.04,z1],[hx-.035,y1+.04,z1],0x1a1c1e,1.0)
  }
  // Yellow comb-plate landing thresholds at bottom (z = 9.42) and top (z = 17.30)
  b(-6,.012,9.42,3.55,.024,.28,0xd4a437);
  b(-6,3.512,17.28,3.55,.024,.28,0xd4a437);
 }
 // Smooth continuous sloped marble soffit overhead + 3 flush light coves.
 b.face([-7.85,3.02,9.4],[-4.15,3.02,9.4],[-4.15,6.52,17.4],[-7.85,6.52,17.4],white,.92);
 for(const f of [.22,.52,.82]){
  const lz=9.4+f*8.0,ly=2.99+f*3.5;
  b.face([-6.85,ly,lz-.14],[-5.15,ly,lz-.14],[-5.15,ly+.06,lz+.14],[-6.85,ly+.06,lz+.14],0xffedbc,1.25)
 }
 // Under-step dark steel chassis ramp so moving treads never expose gaps.
 b.face([-7.65,-.08,9.42],[-4.35,-.08,9.42],[-4.35,3.42,17.28],[-7.65,3.42,17.28],0x25282c,.8);
 // 5 iconic warm glowing Tbilisi Metro spherical globe lamps on brass pedestals down the centre balustrade (0 textures!).
 {
  const stemGeo=new T.CylinderGeometry(.03,.042,.26,8);
  const globeGeo=new T.SphereGeometry(.145,12,10);
  const stemMat=new T.MeshBasicMaterial({color:0xb88f4a});
  const globeMat=new T.MeshBasicMaterial({color:0xfff1c8,toneMapped:false});
  for(let k=0;k<5;k++){
   const f=.10+k*.20,lz=9.45+f*7.8,ly=.94+f*3.5;
   const stem=new T.Mesh(stemGeo,stemMat);stem.position.set(-6,ly+.13,lz);group.add(stem);
   const globe=new T.Mesh(globeGeo,globeMat);globe.position.set(-6,ly+.34,lz);group.add(globe)
  }
 }
 // 32 animated grooved steel escalator steps (16 UP right lane x = -5.05, 16 DOWN left lane x = -6.95) in 1 InstancedMesh.
 {
  const stepCount=16,stepGeo=new T.BoxGeometry(1.36,.22,.46);
  const stepMat=new T.MeshBasicMaterial({color:0x4b5158});
  const treads=new T.InstancedMesh(stepGeo,stepMat,stepCount*2);
  treads.name='Metro escalator treads';
  treads.frustumCulled=false;
  const edgeGeo=new T.BoxGeometry(1.36,.024,.045);
  const edgeMat=new T.MeshBasicMaterial({color:0xe2b644});
  const edges=new T.InstancedMesh(edgeGeo,edgeMat,stepCount*2);
  edges.frustumCulled=false;
  group.add(treads,edges);
  const m4=new T.Matrix4();
  let phase=0;
  const syncTreads=()=>{
   for(let k=0;k<stepCount;k++){
    const fUp=((k+phase)%stepCount+stepCount)%stepCount/stepCount;
    const fDn=((k-phase)%stepCount+stepCount)%stepCount/stepCount;
    const zUp=9.55+fUp*7.65,yUp=fUp*3.45+.09;
    m4.makeTranslation(-5.05,yUp,zUp);treads.setMatrixAt(k,m4);
    m4.makeTranslation(-5.05,yUp+.115,zUp-.21);edges.setMatrixAt(k,m4);
    const zDn=9.55+fDn*7.65,yDn=fDn*3.45+.09;
    m4.makeTranslation(-6.95,yDn,zDn);treads.setMatrixAt(stepCount+k,m4);
    m4.makeTranslation(-6.95,yDn+.115,zDn-.21);edges.setMatrixAt(stepCount+k,m4)
   }
   treads.instanceMatrix.needsUpdate=true;
   edges.instanceMatrix.needsUpdate=true
  };
  syncTreads();
  group.userData.stepEscalators=dt=>{if(!(dt>0))return;phase=(phase+dt*2.15)%stepCount;syncTreads()}
 }
 b(-6,5.2,17.45,3.8,3.6,.22,ivory?0xf0e8d8:0xe8dcc8);
 panel(group,arrow,-6,3.26,9.26,2.95,.55,Math.PI);
 for(const z of [9.39,-2.36]){
  const rear=z>0;
  if(rear){
   for(const [sx,sw] of [[-14.425,13.15],[8.425,25.15]]){
    b(sx,.28,z,sw,.62,.18,ledge);b(sx,.7,z,sw,.24,.18,band);
    for(const y of [.57,.8,3.22])b(sx,y,z,sw,.045,.23,gold);
    b(sx,3.35,z,sw,.18,.23,band)
   }
  }else{
   b(0,.28,z,42,.62,.18,ledge);b(0,.7,z,42,.24,.18,band);
   for(const y of [.57,.8,3.22])b(0,y,z,42,.045,.23,gold);
   b(0,3.35,z,42,.18,.23,band)
  }
  for(let i=-20;i<=20;i++){
   if(rear&&i>=-7&&i<=-5)continue;
   b(i,1.995,z,.987,2.35,.12,[0xc9c0af,0xd6c9b5,0xbeb19f,0xd2c8bc][(i+20)%4])
  }
  for(let x=-18;x<=18;x+=6){
   if(rear&&x===-6)continue;
   const main=x%12===0,w=main?8.4:2.95,h=main?2.1:.55,dir=z>0?-1:1;
   b(x,1.99,z+dir*.105,w+.13,h+.14,.105,main?gold:ledge);
   panel(group,main?name:arrow,x,1.99,z+dir*.165,w,h,z>0?Math.PI:0)
  }
 }
 // Inward-facing curved vault strips and fine transverse ribs.
 for(const [z,rise,width] of [[2.2,2.46,4.66],[8.2,1.06,1.34]]){
  const arc=t=>[3.46+rise*Math.sin(t),z-width*Math.cos(t)];
  for(let i=0;i<16;i++){
   const a=arc(i*Math.PI/16),q=arc((i+1)*Math.PI/16);
   b.face([-21,...a],[21,...a],[21,...q],[-21,...q],white,.76+.22*Math.sin(i*Math.PI/16));
   a[0]-=.042;q[0]-=.042;
   for(let x=-21;x<=21;x+=6)b.face([x-.12,...a],[x+.12,...a],[x+.12,...q],[x-.12,...q],0xc0aa88,.84)
  }
 }
 for(let x=-21;x<=21;x+=6){
  b(x,1.68,6.92,1.04,3.36,.99,stone);
  for(const [y,w,h,c] of [[.15,1.3,.3,ledge],[.34,1.14,.08,gold],[2.95,1.1,.065,gold],[3.1,1.24,.24,stone],[3.27,1.33,.1,gold]])
   b(x,y,6.92,w,h,w,c);
  for(const j of [-1,1])b(x+.45*j,1.68,6.42,.031,2.6,.03,ivory?0xad753e:0xe2a74f);
  if(x===21)break;
  for(let i=0;i<14;i++){
   const t=(i+.5)*Math.PI/14,dx=2.55*Math.cos(t),dy=1.49*Math.sin(t);
   const d=Math.hypot(2.55*Math.sin(t),1.49*Math.cos(t));
   b(x+3+dx,2.99+dy,6.92,d*.232,.26,.88,ivory?white:stone,Math.atan2(-1.49*Math.cos(t),2.55*Math.sin(t)))
  }
 }
 for(let x=-18;x<=18;x+=6){
  for(const j of [-1,1])b(x+1.19*j,5.22,2.42,.035,1.34,.035,ledge);
  b(x,4.57,2.42,3.13,.15,.47,ledge);b(x,4.49,2.42,3,.089,.35,0xffedbc);
  b(x,4.22,8.15,.05,.5,.05,ledge);
  b(x,3.94,8.15,2.4,.09,.25,gold);b(x,3.85,8.15,2.3,.09,.22,0xffedbc)
 }
 fittings(group,shared,batch);
 for(const side of [-1,1]){
  const x=side*21;
  b(x,2,5.81,.3,8,7.54,ivory?0xccbaa2:0x8b4134);
  b(x,2.7,-2.27,.3,7.24,.47,ledge);
  const ring=(i,r)=>[x-side*.22,2.01+r*.89*Math.sin(i*Math.PI/18),side*r*Math.cos(i*Math.PI/18)];
  for(let i=0;i<18;i++){
   const a=ring(i,2.38),q=ring(i+1,2.38);
   b.face(a,q,ring(i+1,1.99),ring(i,1.99),i%2?0xc49a70:0xb28b64,.9);
   b.face([a[0],6,a[2]],[q[0],6,q[2]],q,a,ledge,.85)
  }
  for(const j of [-1,1])b(x,.54,2.13*j,.61,2.95,.35,0xb28b64);
  b(x-side*.2,1.37,2.84,.1,1.1,.45,0x1b1815);
  b(x-side*.27,1.55,2.84,.08,.22,.23,0xf78044)
 }
 b.finish()
}

// Alex Murias (Xlay3D), CC BY 4.0. See docs/changes/metro-fittings.md.
// Both halls share one quantized prop mesh, material and texture per railway.
// The railway is constructed on first boarding and reused in both directions.
async function readFittings(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {scene}=await new GLTFLoader().loadAsync('assets/street/platform-fittings.glb');
 const mesh=scene.getObjectByName('fittings');
 const g=mesh.geometry,n=g.attributes.normal,p=g.attributes.position;
 const c=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*mesh.scale.y+mesh.position.y;
  const light=(.88+.31*n.getY(i)-.13*Math.abs(n.getX(i)))*(.51+.49*Math.min(y*2,1));
  c.set([light,.96*light,.93*light],3*i);
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));
 const old=mesh.material;
 mesh.material=new T.MeshBasicMaterial({map:old.map,vertexColors:true});
 old.dispose();
 return mesh;
}
function fittings(group,shared,batch){
 const holder=new T.Group();group.add(holder);
 const b=batch(holder);
 for(let x=-12;x<=12;x+=12){
  for(const j of [-1,1])b(x+j*.89,.24,8.42,.16,.5,.52,0x392e21);
  for(let j=0;j<5;j++)b(x,.51,8.16+.13*j,2.4,.1,.117,0xb7774b);
  for(let j=0;j<3;j++)b(x,.68+.145*j,8.74,2.4,.12,.08,0x965330);
 }
 b.finish();
 if(typeof document==='undefined'||!document.createElementNS)return;
 holder.name='Platform fittings';
 shared.fittings??=platformFittings();
 shared.fittings.halls.push(holder);
}

// Keep the cheap fallback attached to the cached halls. A late, cancelled
// load owns only its own resources and cannot replace a subsequent trip.
export function platformFittings(load=readFittings){
 const halls=[];
 let pending,active;
 function dispose(mesh){
  mesh.geometry.dispose();
  mesh.material.map.dispose();
  mesh.material.map.image?.close?.();
  mesh.material.dispose();
 }
 function acquire(){
  if(pending)return pending;
  const request=load().then(mesh=>{
   if(request!==pending){dispose(mesh);return false}
   active=mesh;
   for(const hall of halls){
    const lod=new T.LOD();
    lod.addLevel(mesh.clone(),0);
    lod.addLevel(new T.Object3D(),39,.05);
    hall.children[0].visible=false;
    hall.add(lod);
   }
   return true;
  }).catch(e=>{console.warn('Metro fittings unavailable',e.message);return false});
  return pending=request;
 }
 function release(){
  pending=null;
  if(!active)return;
  for(const hall of halls){
   hall.remove(hall.children[1]);
   hall.children[0].visible=true;
  }
  dispose(active);active=null;
 }
 return {halls,acquire,release};
}

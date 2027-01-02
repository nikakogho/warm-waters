// Balcony-Enterable Furnished Hotel Suite 204 for the Tbilisi Hotel (u.hotel).
// Grapple up to the 2nd-floor balcony -> enter through the French balcony door into a furnished bedroom
// (double bed, TV on walnut credenza, bedside table & glowing lamp, Georgian rug, armchair, cash stash) ->
// open the interior hallway door to drop directly into the hotel hallway (bypassing front lobby guards!).
import * as THREE from 'three';

const SUITE_ORIGIN=new THREE.Vector3(-420,120,-1900); // isolated furnished interior chamber (zero world overlap)

function makeSuiteTex(kind){
 if(typeof document==='undefined')return null;
 const cv=document.createElement('canvas');cv.width=256;cv.height=256;
 const ctx=cv.getContext('2d');if(!ctx)return null;
 if(kind==='wallpaper'){
  ctx.fillStyle='#e5d5bc';ctx.fillRect(0,0,256,256);
  for(let x=0;x<256;x+=16){
   ctx.fillStyle=x%32?'rgba(165,134,96,0.14)':'rgba(255,248,236,0.22)';
   ctx.fillRect(x,0,8,256)
  }
  ctx.fillStyle='#6d4b32';ctx.fillRect(0,192,256,64);
  ctx.fillStyle='#865e40';ctx.fillRect(0,192,256,8);
 }else if(kind==='parquet'){
  ctx.fillStyle='#6b482e';ctx.fillRect(0,0,256,256);
  for(let r=0;r<16;r++)for(let c=0;c<4;c++){
   const off=(r%2)*32,sh=((r*19+c*11)%18)-9;
   ctx.fillStyle=`rgb(${112+sh},${75+sh},${46+Math.floor(sh*.6)})`;
   ctx.fillRect(c*64+off-32+1,r*16+1,62,14)
  }
 }else if(kind==='rug'){
  ctx.fillStyle='#7e212a';ctx.fillRect(0,0,256,256);
  ctx.strokeStyle='#d9a94f';ctx.lineWidth=14;ctx.strokeRect(18,18,220,220);
  ctx.strokeStyle='#243e48';ctx.lineWidth=6;ctx.strokeRect(36,36,184,184);
  ctx.fillStyle='#d9a94f';
  for(let y=64;y<=192;y+=64)for(let x=64;x<=192;x+=64){
   ctx.beginPath();ctx.moveTo(x,y-22);ctx.lineTo(x+22,y);ctx.lineTo(x,y+22);ctx.lineTo(x-22,y);ctx.closePath();ctx.fill();
   ctx.fillStyle='#7e212a';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9a94f'
  }
 }else if(kind==='tv'){
  const gr=ctx.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#1a3650');gr.addColorStop(1,'#0d1e2e');
  ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#d64034';ctx.fillRect(0,204,256,36);
  ctx.fillStyle='#f4f0e4';ctx.font='bold 20px sans-serif';ctx.fillText('TBILISI LIVE',18,229);
  ctx.fillStyle='#4f88a8';ctx.fillRect(22,36,144,132);
  ctx.fillStyle='#e2caa2';ctx.beginPath();ctx.arc(208,96,24,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#2a3642';ctx.fillRect(178,124,60,64);
 }else if(kind==='art'){
  const gr=ctx.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#d99c62');gr.addColorStop(.6,'#7a5464');gr.addColorStop(1,'#2d2432');
  ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#3c3144';ctx.beginPath();ctx.moveTo(0,188);ctx.lineTo(76,94);ctx.lineTo(156,148);ctx.lineTo(256,82);ctx.lineTo(256,256);ctx.lineTo(0,256);ctx.fill();
  ctx.fillStyle='#f7d89c';ctx.beginPath();ctx.arc(196,68,22,0,Math.PI*2);ctx.fill();
 }
 const tex=new THREE.CanvasTexture(cv);
 tex.colorSpace=THREE.SRGBColorSpace;
 if(kind==='parquet'||kind==='wallpaper'){tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(kind==='parquet'?3:2,kind==='parquet'?3:1)}
 return tex
}

function buildSuiteRoom(){
 const grp=new THREE.Group();
 grp.name='hotel-balcony-suite-204';
 grp.position.copy(SUITE_ORIGIN);

 const wallTex=makeSuiteTex('wallpaper'),floorTex=makeSuiteTex('parquet'),rugTex=makeSuiteTex('rug'),tvTex=makeSuiteTex('tv'),artTex=makeSuiteTex('art');
 const wallMat=new THREE.MeshStandardMaterial({color:0xffffff,map:wallTex,roughness:.88});
 const ceilMat=new THREE.MeshStandardMaterial({color:0xe8decb,roughness:.9});
 const trimMat=new THREE.MeshStandardMaterial({color:0x4e3220,roughness:.62});
 const floorMat=new THREE.MeshStandardMaterial({color:0xffffff,map:floorTex,roughness:.72});
 const rugMat=new THREE.MeshStandardMaterial({color:0xffffff,map:rugTex,roughness:.94});
 const linenMat=new THREE.MeshStandardMaterial({color:0xf3ede0,roughness:.86});
 const blanketMat=new THREE.MeshStandardMaterial({color:0x274d48,roughness:.88});
 const curtainMat=new THREE.MeshStandardMaterial({color:0x8c6d52,roughness:.92});
 const tvBody=new THREE.MeshStandardMaterial({color:0x171a1e,roughness:.42,metalness:.38});
 const tvScreen=new THREE.MeshStandardMaterial({color:0xffffff,map:tvTex,emissive:0x6088a4,emissiveMap:tvTex,emissiveIntensity:.95,roughness:.2});
 const artMat=new THREE.MeshStandardMaterial({color:0xffffff,map:artTex,roughness:.6});
 const lampGlow=new THREE.MeshStandardMaterial({color:0xfff1c4,emissive:0xffd27a,emissiveIntensity:1.8,roughness:.45});
 const doorMat=new THREE.MeshStandardMaterial({color:0x462b1b,roughness:.68});
 const brassMat=new THREE.MeshStandardMaterial({color:0xd4a448,roughness:.32,metalness:.78});
 const glassMat=new THREE.MeshStandardMaterial({color:0x88b4c8,transparent:true,opacity:.38,roughness:.18});

 const add=(geo,mat,x,y,z,rx=0,ry=0)=>{
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.rotation.set(rx,ry,0);
  m.castShadow=true;m.receiveShadow=true;
  grp.add(m);return m
 };

 // Room shell: 5.8 m wide (x in [-2.9, 2.9]) x 4.8 m deep (z in [-2.4, 2.4]) x 3.1 m high
 add(new THREE.BoxGeometry(5.8,.16,4.8),floorMat,0,-.08,0);
 add(new THREE.BoxGeometry(5.8,.16,4.8),ceilMat,0,3.18,0);
 add(new THREE.BoxGeometry(5.8,3.1,.16),wallMat,0,1.55,-2.48); // north wall (hallway door)
 add(new THREE.BoxGeometry(5.8,3.1,.16),wallMat,0,1.55,2.48);  // south wall (balcony French door)
 add(new THREE.BoxGeometry(.16,3.1,4.8),wallMat,-2.98,1.55,0); // west wall (bed headboard)
 add(new THREE.BoxGeometry(.16,3.1,4.8),wallMat,2.98,1.55,0);  // east wall (TV console)

 // Baseboards & crown molding
 for(const z of [-2.38,2.38]){add(new THREE.BoxGeometry(5.7,.14,.05),trimMat,0,.07,z);add(new THREE.BoxGeometry(5.7,.08,.05),trimMat,0,3.06,z)}
 for(const x of [-2.88,2.88]){add(new THREE.BoxGeometry(.05,.14,4.7),trimMat,x,.07,0);add(new THREE.BoxGeometry(.05,.08,4.7),trimMat,x,3.06,0)}

 // Patterned Georgian kilim rug in centre of suite
 add(new THREE.BoxGeometry(2.75,.02,2.15),rugMat,0,.01,0);

 // Double Hotel Bed against west wall (x = -1.75, z = -0.15)
 add(new THREE.BoxGeometry(2.05,.38,1.68),trimMat,-1.82,.22,-.15);        // walnut bedframe
 add(new THREE.BoxGeometry(.14,1.22,1.76),trimMat,-2.82,.64,-.15);        // walnut headboard
 add(new THREE.BoxGeometry(.06,.86,1.52),blanketMat,-2.73,.80,-.15);      // padded upholstery insert
 add(new THREE.BoxGeometry(1.92,.26,1.56),linenMat,-1.80,.52,-.15);       // crisp mattress
 add(new THREE.BoxGeometry(1.25,.28,1.60),blanketMat,-1.44,.54,-.15);     // folded teal duvet
 for(const pz of [-.52,.22])add(new THREE.BoxGeometry(.38,.16,.60),linenMat,-2.50,.71,pz); // twin pillows

 // Bedside Nightstand + Glowing Brass Table Lamp (x = -2.45, z = 1.15)
 add(new THREE.BoxGeometry(.56,.58,.56),trimMat,-2.52,.29,1.15);
 add(new THREE.BoxGeometry(.04,.04,.16),brassMat,-2.22,.38,1.15);         // drawer pull
 add(new THREE.CylinderGeometry(.045,.095,.30,10),brassMat,-2.52,.73,1.15);
 add(new THREE.CylinderGeometry(.13,.21,.22,12),lampGlow,-2.52,.97,1.15);

 // Hotel TV on Walnut Credenza against east wall (x = 2.48, z = -0.15)
 add(new THREE.BoxGeometry(.58,.72,1.68),trimMat,2.54,.36,-.15);          // credenza console
 for(const dz of [-.42,.42])add(new THREE.BoxGeometry(.03,.04,.22),brassMat,2.24,.46,dz-.15); // drawer handles
 add(new THREE.BoxGeometry(.09,.78,1.26),tvBody,2.56,1.20,-.15);          // flatscreen TV bezel
 add(new THREE.BoxGeometry(.02,.66,1.14),tvScreen,2.50,1.20,-.15);        // glowing Tbilisi news screen
 add(new THREE.BoxGeometry(.22,.08,.48),tvBody,2.54,.76,-.15);            // TV stand foot

 // Lounge Armchair + Coffee Table near balcony window
 add(new THREE.BoxGeometry(.76,.42,.74),blanketMat,1.55,.24,1.45);
 add(new THREE.BoxGeometry(.76,.78,.16),blanketMat,1.55,.55,1.76);
 add(new THREE.BoxGeometry(.12,.54,.70),blanketMat,1.18,.34,1.45);        // armrests
 add(new THREE.BoxGeometry(.12,.54,.70),blanketMat,1.92,.34,1.45);
 add(new THREE.BoxGeometry(.74,.44,.54),trimMat,.55,.22,1.42);
 // Guest cash envelope on coffee table
 add(new THREE.BoxGeometry(.26,.02,.18),linenMat,.55,.46,1.42,0,.22);

 // Framed Tbilisi mountain sunset artwork above bed & beside hallway door
 add(new THREE.BoxGeometry(.05,.78,1.16),trimMat,-2.87,1.88,-.15);
 add(new THREE.BoxGeometry(.06,.66,1.02),artMat,-2.85,1.88,-.15);
 add(new THREE.BoxGeometry(.88,.66,.05),trimMat,1.62,1.78,-2.38);
 add(new THREE.BoxGeometry(.76,.54,.06),artMat,1.62,1.78,-2.36);

 // North Interior Hallway Door with recessed panels (x = 0, z = -2.38)
 add(new THREE.BoxGeometry(1.10,2.26,.12),trimMat,0,1.13,-2.38);
 add(new THREE.BoxGeometry(.96,2.14,.08),doorMat,0,1.10,-2.36);
 add(new THREE.BoxGeometry(.64,.72,.04),trimMat,0,1.56,-2.32);            // upper panel trim
 add(new THREE.BoxGeometry(.64,.66,.04),trimMat,0,.64,-2.32);             // lower panel trim
 add(new THREE.SphereGeometry(.045,8,6),brassMat,.36,1.02,-2.28);

 // South Balcony French Door + Linen Curtains (x = 0, z = 2.38)
 add(new THREE.BoxGeometry(1.42,2.28,.12),trimMat,0,1.14,2.38);
 add(new THREE.BoxGeometry(1.24,2.08,.06),glassMat,0,1.14,2.36);
 add(new THREE.BoxGeometry(.06,2.10,.10),trimMat,0,1.14,2.36);
 for(const cx of [-.86,.86])add(new THREE.BoxGeometry(.34,2.45,.16),curtainMat,cx,1.24,2.28);
 add(new THREE.SphereGeometry(.04,8,6),brassMat,.14,1.04,2.30);

 // Warm interior ceiling chandelier glow + balanced PointLight (not washed out!)
 add(new THREE.CylinderGeometry(.26,.30,.12,12),lampGlow,0,3.02,0);
 const light=new THREE.PointLight(0xffdfb0,0,14,1.5);
 light.position.set(0,2.70,0);
 grp.add(light);
 grp.userData.light=light;
 grp.visible=false;
 return grp
}

function buildExteriorBalcony(h){
 // Always-visible (LOD0) 4th-floor projecting Tbilisi Balcony + Open French Balcony Doors on Hotel Lile!
 // Positioned at y = 10.95 m (~11 m above Rustaveli Ave) so grappling up feels genuinely high and leads right into a visible lit room!
 const grp=new THREE.Group();
 grp.name='hotel-4f-balcony';
 grp.position.set(h.x,h.y,h.z);
 grp.rotation.y=h.yaw;

 const stoneMat=new THREE.MeshStandardMaterial({color:0xf2ddb6,roughness:.85});
 const ironMat=new THREE.MeshStandardMaterial({color:0x232629,roughness:.48,metalness:.65});
 const woodMat=new THREE.MeshStandardMaterial({color:0x2c5c50,roughness:.68});
 const trimMat=new THREE.MeshStandardMaterial({color:0x4e3220,roughness:.62});
 const brassMat=new THREE.MeshStandardMaterial({color:0xd8a84a,roughness:.32,metalness:.78});
 const glassMat=new THREE.MeshStandardMaterial({color:0xa8d2dc,transparent:true,opacity:.42,roughness:.18});
 const warmWall=new THREE.MeshStandardMaterial({color:0xf2e2c6,emissive:0xffcf80,emissiveIntensity:.55,roughness:.85});
 const warmFloor=new THREE.MeshStandardMaterial({color:0x8c5c36,emissive:0x603814,emissiveIntensity:.35,roughness:.75});
 const rugEdge=new THREE.MeshStandardMaterial({color:0x9c2832,emissive:0x4a1016,emissiveIntensity:.35,roughness:.9});
 const curtainMat=new THREE.MeshStandardMaterial({color:0xe8dcc8,emissive:0x6a5840,emissiveIntensity:.28,roughness:.9});
 const potMat=new THREE.MeshStandardMaterial({color:0xb86848,roughness:.85});
 const leafMat=new THREE.MeshStandardMaterial({color:0x3f6e38,roughness:.8});

 const add=(geo,mat,x,y,z,rx=0,ry=0)=>{
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.rotation.set(rx,ry,0);
  m.castShadow=true;m.receiveShadow=true;
  grp.add(m);return m
 };

 const y0=10.95,zWall=7.12,zFront=8.42;
 // Projecting ashlar stone balcony deck (5.4 m wide x 1.38 m deep) + 3 decorative corbel brackets underneath
 add(new THREE.BoxGeometry(5.5,.18,1.42),stoneMat,0,y0-.04,zWall+.68);
 add(new THREE.BoxGeometry(5.65,.08,1.50),stoneMat,0,y0+.06,zWall+.70);
 for(const cx of [-2.1,0,2.1])add(new THREE.BoxGeometry(.26,.46,1.08),stoneMat,cx,y0-.34,zWall+.52);

 // Wrought-iron Georgian balcony railing (front & two returns)
 const railY=y0+.10;
 add(new THREE.BoxGeometry(5.42,.055,.055),ironMat,0,railY+.96,zFront);
 add(new THREE.BoxGeometry(5.42,.04,.04),ironMat,0,railY+.16,zFront);
 add(new THREE.BoxGeometry(5.42,.04,.04),ironMat,0,railY+.82,zFront);
 for(let i=-10;i<=10;i++)add(new THREE.BoxGeometry(.032,.96,.032),ironMat,i*.26,railY+.48,zFront);
 for(const s of [-1,1]){
  add(new THREE.BoxGeometry(.055,.055,1.32),ironMat,s*2.70,railY+.96,zWall+.66);
  add(new THREE.BoxGeometry(.04,.04,1.32),ironMat,s*2.70,railY+.16,zWall+.66);
  for(let k=1;k<=4;k++)add(new THREE.BoxGeometry(.032,.96,.032),ironMat,s*2.70,railY+.48,zWall+k*.26);
  add(new THREE.SphereGeometry(.055,8,6),brassMat,s*2.70,railY+1.03,zFront);
  // Terracotta balcony planter pot + greenery flanking the open bedroom doors
  add(new THREE.CylinderGeometry(.20,.14,.32,10),potMat,s*1.92,railY+.16,zFront-.35);
  add(new THREE.DodecahedronGeometry(.26,0),leafMat,s*1.92,railY+.46,zFront-.35)
 }

 // Warm-lit recessed Bedroom Suite 404 doorway alcove visible from the street and while grappling!
 // Sits proud of the flat window surface (zWall + 0.04..0.28) with deep glowing backdrop & open French doors!
 add(new THREE.BoxGeometry(2.12,2.38,.26),woodMat,0,railY+1.19,zWall+.12);          // outer timber frame
 add(new THREE.BoxGeometry(1.86,2.20,.06),warmWall,0,railY+1.12,zWall+.24);         // warm glowing interior room backdrop
 add(new THREE.BoxGeometry(1.84,.08,.34),warmFloor,0,railY+.06,zWall+.22);          // interior oak threshold floor
 add(new THREE.BoxGeometry(1.10,.02,.28),rugEdge,0,railY+.11,zWall+.22);            // Georgian rug peek
 // Visible interior silhouette: framed sunset picture & warm lamp glow inside the open suite!
 add(new THREE.BoxGeometry(.72,.52,.04),trimMat,0,railY+1.45,zWall+.27);
 add(new THREE.SphereGeometry(.14,10,8),new THREE.MeshBasicMaterial({color:0xffe4a0}),0,railY+1.96,zWall+.28);
 for(const s of [-1,1]){
  // Draped linen curtains framing the doorway
  add(new THREE.BoxGeometry(.26,2.14,.09),curtainMat,s*.78,railY+1.12,zWall+.27);
  // Open French double door leaves swung outward onto the balcony (+-55 deg)
  const leaf=new THREE.Group();
  leaf.position.set(s*.94,railY+1.10,zWall+.24);
  leaf.rotation.y=s*-.95;
  const stile=new THREE.Mesh(new THREE.BoxGeometry(.88,2.14,.06),woodMat);stile.position.set(-s*.44,0,0);
  const pane=new THREE.Mesh(new THREE.BoxGeometry(.66,1.62,.07),glassMat);pane.position.set(-s*.44,.12,0);
  const handle=new THREE.Mesh(new THREE.SphereGeometry(.04,8,6),brassMat);handle.position.set(-s*.80,-.06,.05);
  leaf.add(stile,pane,handle);
  grp.add(leaf)
 }
 return grp
}

export function installHotelBalconyRoom(g){
 const h=g.world?.uptown?.hotel;
 if(!h||g.replayId){
  return {inside:false,enterFromBalcony:()=>false,exitToBalcony:()=>false,exitToHallway:()=>false,update(){}}
 }
 const {player:p,scene,bus}=g;
 const room=scene?buildSuiteRoom():null;
 if(room)scene.add(room);
 const balconyMesh=scene?buildExteriorBalcony(h):null;
 if(balconyMesh)scene.add(balconyMesh);

 // 4th-floor projecting Tbilisi balcony (~11.05 m above street) -> Suite 404 -> Hotel Hallway!
 const balconyPos=h.at(0,7.80,11.06);
 const hallwayPos=h.at(-6.0,4.5,0);
 const suiteBalconyDoor=SUITE_ORIGIN.clone().add(new THREE.Vector3(0,0,1.85));
 const suiteHallDoor=SUITE_ORIGIN.clone().add(new THREE.Vector3(0,0,-1.85));
 const stashPos=SUITE_ORIGIN.clone().add(new THREE.Vector3(.55,.46,1.42));
 const cosY=Math.cos(h.yaw),sinY=Math.sin(h.yaw);

 let inside=false,looted=false,prevCamClamp=false;
 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;

 function placePlayer(pos,yaw){
  if(p._.move?.teleport)p._.move.teleport(pos);
  else p.pos.copy(pos);
  if(yaw!==undefined)p.yaw=yaw;
  p.vel.set(0,0,0)
 }

 function enterFromBalcony(){
  if(!active()||inside)return false;
  inside=true;
  if(room){room.visible=true;if(room.userData.light)room.userData.light.intensity=7.5}
  placePlayer(SUITE_ORIGIN.clone().add(new THREE.Vector3(0,0,1.35)),0);
  g.audio?.play?.('cloth');
  g.ui?.toast?.('Hotel Suite 404 · Hallway door ahead leads inside the hotel','info');
  bus?.emit?.('hotel:suite',{inside:true,from:'balcony'});
  return true
 }

 function enterFromHallway(){
  if(!active()||inside)return false;
  inside=true;
  if(room){room.visible=true;if(room.userData.light)room.userData.light.intensity=7.5}
  placePlayer(SUITE_ORIGIN.clone().add(new THREE.Vector3(0,0,-1.35)),Math.PI);
  g.audio?.play?.('cloth');
  g.ui?.toast?.('Hotel Suite 404 · Open 4th-floor balcony doors overlook Rustaveli Ave','info');
  bus?.emit?.('hotel:suite',{inside:true,from:'hallway'});
  return true
 }

 function exitToBalcony(){
  if(!inside)return false;
  inside=false;
  if(room){room.visible=false;if(room.userData.light)room.userData.light.intensity=0}
  placePlayer(balconyPos,h.yaw);
  g.audio?.play?.('cloth');
  bus?.emit?.('hotel:suite',{inside:false,to:'balcony'});
  return true
 }

 function exitToHallway(){
  if(!inside)return false;
  inside=false;
  if(room){room.visible=false;if(room.userData.light)room.userData.light.intensity=0}
  placePlayer(hallwayPos,h.yaw+Math.PI);
  g.audio?.play?.('cloth');
  g.ui?.toast?.('Entered Tbilisi Hotel hallway via Suite 404','good');
  bus?.emit?.('hotel:suite',{inside:false,to:'hallway'});
  return true
 }

 // Keep player smoothly bounded inside Suite 404 floor OR supported on the 4th-floor projecting balcony deck!
 function update(){
  if(!inside){
   // Support standing/walking cleanly on the 4th-floor projecting balcony slab (x in [-2.6, 2.6], z in [7.15, 8.38], y = 11.06)
   if(active()&&p?.alive&&p.mode==='walk'){
    const dx=p.pos.x-h.x,dz=p.pos.z-h.z;
    const lx=dx*cosY-dz*sinY,lz=dx*sinY+dz*cosY,ly=p.pos.y-h.y;
    if(Math.abs(lx)<=2.62&&lz>=7.12&&lz<=8.36&&ly>=10.35&&ly<=11.75&&p.vel.y<=.1){
     p.pos.y=h.y+11.06;p.vel.y=0;p.grounded=true
    }
   }
   return
  }
  if(!active()||!p.alive){
   inside=false;
   if(room){room.visible=false;if(room.userData.light)room.userData.light.intensity=0}
   return
  }
  p.pos.x=Math.max(SUITE_ORIGIN.x-2.45,Math.min(SUITE_ORIGIN.x+2.45,p.pos.x));
  p.pos.z=Math.max(SUITE_ORIGIN.z-2.05,Math.min(SUITE_ORIGIN.z+2.05,p.pos.z));
  p.pos.y=SUITE_ORIGIN.y;
  p.vel.y=0;p.grounded=true
 }

 function registerDoors(){
  p?.addInteractable?.({
   id:'hotel-suite-balcony-in',kind:'door',pos:balconyPos,radius:2.4,once:false,
   text:'Enter Hotel Suite 404 (Open balcony doors)',
   enabled:()=>active()&&!inside&&p.mode==='walk'&&!p.handsBusy&&!p.carrying,
   onUse:enterFromBalcony
  });
  p?.addInteractable?.({
   id:'hotel-suite-hall-in',kind:'door',pos:hallwayPos,radius:2.2,once:false,
   text:'Take stairs up to Suite 404',
   enabled:()=>active()&&!inside&&p.mode==='walk'&&!p.handsBusy&&!p.carrying,
   onUse:enterFromHallway
  });
  p?.addInteractable?.({
   id:'hotel-suite-balcony-out',kind:'door',pos:suiteBalconyDoor,radius:2.2,once:false,blind:true,
   text:'Step out onto 4th-floor balcony',
   enabled:()=>inside&&p.mode==='walk'&&!p.handsBusy,
   onUse:exitToBalcony
  });
  p?.addInteractable?.({
   id:'hotel-suite-hall-out',kind:'door',pos:suiteHallDoor,radius:2.2,once:false,blind:true,
   text:'Open door to Hotel Hallway',
   enabled:()=>inside&&p.mode==='walk'&&!p.handsBusy,
   onUse:exitToHallway
  });
  p?.addInteractable?.({
   id:'hotel-suite-stash',kind:'intel',pos:stashPos,radius:2.0,once:false,blind:true,
   text:'Take guest envelope (₾120)',
   enabled:()=>inside&&!looted&&p.mode==='walk'&&!p.handsBusy,
   onUse(){
    looted=true;
    g.city?.progression?.award?.('hotel-suite-204',{xp:40,cash:120,district:'rustaveli'});
    g.audio?.play?.('pickup');
    g.ui?.toast?.('Found guest envelope · +₾120 & +40 XP','good');
    g.city?.requestSave?.()
   }
  })
 }

 bus?.on?.('reset',()=>{
  inside=false;
  if(room){room.visible=false;if(room.userData.light)room.userData.light.intensity=0}
  registerDoors()
 });

 return {
  room,balconyMesh,balconyPos,hallwayPos,SUITE_ORIGIN,
  get inside(){return inside},
  enterFromBalcony,enterFromHallway,exitToBalcony,exitToHallway,
  update,
  snapshot:()=>({v:1,looted}),
  restore(s){looted=!!s?.looted}
 }
}

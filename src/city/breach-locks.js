// Breachable Cracked Masonry Weak-Walls (Mine/RPG) & Shootable Brass Padlocks (Quiet Shortcut Gates/Hatches).
// Runtime system (0 static cache invalidation, 0 MB new assets).
//   - ~16 Shootable/Knifeable Brass Padlocks on compound shortcut gates: shoot silently or knife [F] to swing gate wide open.
//   - ~10 Breachable Cracked Masonry Perimeter Panels: blow permanently open with [X] Remote Mine or RPG into floor rubble!
import * as THREE from 'three';

const VIS_R=125,BLAST_PAD=1.8;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const UP=V(0,1,0);

function buildPadlockGate(pos,yaw,mats){
 const grp=new THREE.Group();
 grp.name='padlocked-shortcut-gate';
 grp.position.copy(pos);grp.rotation.y=yaw;
 // Frame posts
 for(const s of [-1,1]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.12,2.25,.12),mats.iron);
  post.position.set(s*.82,1.125,0);grp.add(post)
 }
 // Swinging iron bar gate pivoted at left post (x = -0.76)
 const leaf=new THREE.Group();
 leaf.position.set(-.76,0,0);
 const railTop=new THREE.Mesh(new THREE.BoxGeometry(1.52,.07,.06),mats.iron);railTop.position.set(.76,2.05,0);
 const railMid=new THREE.Mesh(new THREE.BoxGeometry(1.52,.07,.06),mats.iron);railMid.position.set(.76,1.08,0);
 const railBot=new THREE.Mesh(new THREE.BoxGeometry(1.52,.07,.06),mats.iron);railBot.position.set(.76,.14,0);
 leaf.add(railTop,railMid,railBot);
 for(let i=0;i<7;i++){
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1.94,6),mats.iron);
  bar.position.set(.14+i*.205,1.09,0);leaf.add(bar)
 }
 // Gleaming 3D intact brass padlock + shackle at right latch
 const lock=new THREE.Group();
 lock.position.set(1.44,1.08,.07);
 const body=new THREE.Mesh(new THREE.BoxGeometry(.13,.15,.065),mats.brass);
 const shackle=new THREE.Mesh(new THREE.TorusGeometry(.045,.012,6,12,Math.PI),mats.steel);
 shackle.position.set(0,.075,0);
 lock.add(body,shackle);
 leaf.add(lock);
 // Broken padlock state: bent/snapped shackle hanging askew on the latch + split brass body fallen on ground below!
 const brokenLock=new THREE.Group();
 brokenLock.name='broken-padlock';
 const snappedShackle=new THREE.Mesh(new THREE.TorusGeometry(.045,.012,6,10,Math.PI*.72),mats.steel);
 snappedShackle.position.set(1.44,1.11,.07);
 snappedShackle.rotation.set(.35,.25,1.15);
 const brokenLoop=new THREE.Mesh(new THREE.BoxGeometry(.09,.07,.055),mats.brass);
 brokenLoop.position.set(1.42,1.02,.08);
 brokenLoop.rotation.set(.2,.15,-.65);
 brokenLock.add(snappedShackle,brokenLoop);
 leaf.add(brokenLock);
 const brokenFloor=new THREE.Group();
 brokenFloor.name='broken-padlock-floor';
 const halfA=new THREE.Mesh(new THREE.BoxGeometry(.11,.065,.09),mats.brass);
 halfA.position.set(.64,.035,.22);halfA.rotation.set(.1,.65,.22);
 const halfB=new THREE.Mesh(new THREE.BoxGeometry(.065,.055,.07),mats.brass);
 halfB.position.set(.82,.028,.34);halfB.rotation.set(-.15,1.4,.4);
 const looseArc=new THREE.Mesh(new THREE.TorusGeometry(.042,.011,6,10,Math.PI*.8),mats.steel);
 looseArc.position.set(.52,.02,.32);looseArc.rotation.set(Math.PI/2,0,.7);
 brokenFloor.add(halfA,halfB,looseArc);
 brokenLock.visible=false;brokenFloor.visible=false;
 grp.add(leaf,brokenFloor);
 grp.visible=false;
 return {grp,leaf,lock,brokenLock,brokenFloor}
}

function makeCrackedBrickTexture(){
 if(typeof document==='undefined')return null;
 const cv=document.createElement('canvas');cv.width=256;cv.height=256;
 const ctx=cv.getContext('2d');if(!ctx)return null;
 // Mortar background
 ctx.fillStyle='#595046';ctx.fillRect(0,0,256,256);
 // Weathered Tbilisi brick courses
 const rows=16,cols=8,bh=256/rows,bw=256/cols;
 for(let r=0;r<rows;r++){
  const off=(r%2)*(bw*.5);
  for(let c=-1;c<=cols;c++){
   const h=(r*31+c*17)&255;
   const red=126+(h%34)-16,grn=76+(h%22)-10,blu=56+(h%18)-8;
   ctx.fillStyle=`rgb(${red},${grn},${blu})`;
   ctx.fillRect(c*bw+off+2,r*bh+2,bw-3,bh-3)
  }
 }
 // Peeling grey-ochre plaster patches around edges
 ctx.fillStyle='rgba(176,162,142,0.55)';
 ctx.fillRect(0,0,70,256);ctx.fillRect(194,0,62,256);
 ctx.fillRect(60,0,140,42);ctx.fillRect(60,214,140,42);
 // Jagged dark structural fissures radiating from centre weak-point
 ctx.strokeStyle='#151210';ctx.lineCap='round';ctx.lineJoin='round';
 const cracks=[
  [5,[[128,28],[118,68],[134,116],[122,162],[138,224]]],
  [3.5,[[128,116],[94,94],[64,78]]],
  [3.5,[[132,126],[166,144],[196,174]]],
  [2.5,[[122,158],[88,184],[74,218]]],
  [2.5,[[132,76],[162,62],[184,42]]]
 ];
 for(const [w,pts] of cracks){
  ctx.lineWidth=w;ctx.beginPath();
  pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.stroke()
 }
 // Subtle chalk/paint explosive breach stencil ring + cross
 ctx.strokeStyle='rgba(218,86,44,0.82)';ctx.lineWidth=4;
 ctx.beginPath();ctx.arc(128,128,26,0,Math.PI*2);ctx.stroke();
 ctx.beginPath();ctx.moveTo(112,128);ctx.lineTo(144,128);ctx.moveTo(128,112);ctx.lineTo(128,144);ctx.stroke();
 const tex=new THREE.CanvasTexture(cv);
 tex.colorSpace=THREE.SRGBColorSpace;
 return tex
}

function buildCrackedWall(pos,yaw,mats){
 const grp=new THREE.Group();
 grp.name='breachable-cracked-wall';
 grp.position.copy(pos);grp.rotation.y=yaw;
 // Intact cracked masonry panel with concrete lintel, sill, flank pilasters & jagged fissures
 const slab=new THREE.Group();
 const wall=new THREE.Mesh(new THREE.BoxGeometry(2.44,2.40,.34),mats.crackedBrick||mats.brick);
 wall.position.set(0,1.24,0);wall.castShadow=true;wall.receiveShadow=true;slab.add(wall);
 // Concrete sill & top coping stone + side masonry pilasters grounding it cleanly into the perimeter
 const sill=new THREE.Mesh(new THREE.BoxGeometry(2.74,.14,.42),mats.concrete);sill.position.set(0,.07,0);slab.add(sill);
 const cap=new THREE.Mesh(new THREE.BoxGeometry(2.78,.18,.44),mats.concrete);cap.position.set(0,2.50,0);slab.add(cap);
 for(const s of [-1,1]){
  const pil=new THREE.Mesh(new THREE.BoxGeometry(.22,2.48,.40),mats.concrete);
  pil.position.set(s*1.28,1.26,0);slab.add(pil)
 }
 // Recessed 3D loose brick chips & rubble at foot of weak wall
 for(let i=0;i<5;i++){
  const chip=new THREE.Mesh(new THREE.BoxGeometry(.22+(i%2)*.08,.10,.16),mats.brick);
  chip.position.set((i-2)*.38,.05,.24+(i%2)*.09);
  chip.rotation.y=i*.7;slab.add(chip)
 }
 grp.add(slab);

 // Breached jagged frame + scattered floor rubble chunks (visible after explosion!)
 const rubble=new THREE.Group();
 for(const s of [-1,1]){
  const jamb=new THREE.Mesh(new THREE.BoxGeometry(.34,2.45,.38),mats.concrete);
  jamb.position.set(s*1.28,1.225,0);rubble.add(jamb)
 }
 const lintel=new THREE.Mesh(new THREE.BoxGeometry(2.78,.28,.40),mats.concrete);
 lintel.position.set(0,2.52,0);rubble.add(lintel);
 for(let i=0;i<9;i++){
  const ch=new THREE.Mesh(new THREE.BoxGeometry(.28+(i%3)*.12,.16+(i%2)*.08,.24+(i%3)*.09),mats.brick);
  ch.position.set((i-4)*.28,.09,((i*3)%5-2)*.34);
  ch.rotation.set(i*.4,i*.9,i*.25);
  rubble.add(ch)
 }
 rubble.visible=false;
 grp.add(rubble);
 grp.visible=false;
 return {grp,slab,rubble}
}

export function installBreachLocks(g){
 const u=g.world?.uptown;
 if(!u?.survey||g.replayId){
  let archive;
  return {gates:[],walls:[],opened:new Set(),breached:new Set(),unlock:()=>false,breach:()=>false,update(){},snapshot:()=>archive,restore(s){archive=s}}
 }

 const {player:p,scene,bus}=g;
 const opened=new Set(),breached=new Set();
 const gates=[],walls=[];
 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;

 const crackTex=scene?makeCrackedBrickTexture():null;
 const mats=scene?{
  iron:new THREE.MeshStandardMaterial({color:0x30353a,roughness:.58,metalness:.62}),
  brass:new THREE.MeshStandardMaterial({color:0xe5b244,emissive:0x4a3208,emissiveIntensity:.22,roughness:.35,metalness:.78}),
  steel:new THREE.MeshStandardMaterial({color:0xa8aeb4,roughness:.35,metalness:.85}),
  brick:new THREE.MeshStandardMaterial({color:0x8c5944,roughness:.88}),
  concrete:new THREE.MeshStandardMaterial({color:0x8c877c,roughness:.92}),
  crackedBrick:new THREE.MeshStandardMaterial({color:0xffffff,map:crackTex,roughness:.90}),
  crack:new THREE.MeshStandardMaterial({color:0x1b1715,roughness:.95}),
  mark:new THREE.MeshStandardMaterial({color:0xc9422c,roughness:.7})
 }:null;

 function addGate(id,site,lx,lz,relYaw=0){
  const pos=site.at(lx,lz,0);
  const yaw=(site.yaw||0)+relYaw;
  const vis=scene?buildPadlockGate(pos,yaw,mats):null;
  if(vis)scene.add(vis.grp);
  const lockWorld=pos.clone().add(V(.68,1.08,.08).applyAxisAngle(UP,yaw));
  const gate={
   id,siteId:site.id,district:site.district||'rustaveli',pos,yaw,lockWorld,vis,openAmt:0,
   trap:{p:lockWorld,r:.30,hit:()=>unlock(id,'shot')}
  };
  gates.push(gate)
 }

 function addWall(id,site,lx,lz,relYaw=0){
  const pos=site.at(lx,lz,0);
  const yaw=(site.yaw||0)+relYaw;
  const vis=scene?buildCrackedWall(pos,yaw,mats):null;
  if(vis)scene.add(vis.grp);
  walls.push({id,siteId:site.id,district:site.district||'rustaveli',pos,yaw,mid:pos.clone().setY(pos.y+1.25),vis})
 }

 // Place 16 padlocked shortcut gates across Forts (5), Prisons (6) & Military Bases (5)
 for(const f of u.forts||[])addGate('gate-fort-'+f.id,f,-10.2,-3.5,Math.PI/2);
 for(const pr of u.prisons||[])addGate('gate-prison-'+pr.id,pr,-23.0,22.0,0);
 for(const bs of (u.bases||[]).slice(0,5))addGate('gate-base-'+bs.id,bs,-38.0,45.0,0);

 // Place 10 explosive-breachable cracked masonry perimeter walls across Forts (4), Prisons (3) & Bases (3)
 for(const f of (u.forts||[]).slice(0,4))addWall('wall-fort-'+f.id,f,9.5,-6.5,0);
 for(const pr of (u.prisons||[]).slice(0,3))addWall('wall-prison-'+pr.id,pr,20.0,27.0,0);
 for(const bs of (u.bases||[]).slice(0,3))addWall('wall-base-'+bs.id,bs,-22.0,48.0,0);

 function unlock(id,by='shot'){
  const gate=gates.find(q=>q.id===id);
  if(!gate||opened.has(id))return false;
  opened.add(id);
  if(gate.vis?.lock)gate.vis.lock.visible=false;
  if(gate.vis?.brokenLock)gate.vis.brokenLock.visible=true;
  if(gate.vis?.brokenFloor)gate.vis.brokenFloor.visible=true;
  const T=g.weapons?.ball?.traps;
  if(T){const idx=T.indexOf(gate.trap);if(idx>=0)T.splice(idx,1)}
  g.weapons?.fx?.puffs?.(gate.lockWorld,'metal',UP,1.3);
  g.audio?.playAt?.('impact_metal',gate.lockWorld,{volume:.8,pitch:1.2});
  g.ui?.toast?.('Padlock snapped · Shortcut gate unlocked','good');
  bus?.emit?.('city:padlockOpened',{id,siteId:gate.siteId,by,pos:gate.pos.clone()});
  g.city?.requestSave?.();
  return true
 }

 function breach(id,by='player'){
  const w=walls.find(q=>q.id===id);
  if(!w||breached.has(id))return false;
  breached.add(id);
  if(w.vis){w.vis.slab.visible=false;w.vis.rubble.visible=true}
  g.weapons?.fx?.puffs?.(w.mid,'stone',UP,2.4);
  g.weapons?.fx?.impact?.(w.mid,UP,'stone',2.0);
  g.audio?.playAt?.('explosion',w.mid,{volume:.75});
  if(by==='player'){
   g.city?.progression?.award?.('breach:'+id,{xp:40,district:w.district});
   g.ui?.toast?.('Cracked masonry breached · Flank route opened!','good')
  }
  bus?.emit?.('city:wallBreached',{id,siteId:w.siteId,by,pos:w.pos.clone()});
  g.city?.requestSave?.();
  return true
 }

 function armTraps(){
  const T=g.weapons?.ball?.traps;
  if(!T)return;
  for(const gate of gates){
   const idx=T.indexOf(gate.trap);
   if(!opened.has(gate.id)){if(idx<0)T.push(gate.trap)}
   else if(idx>=0)T.splice(idx,1)
  }
 }

 // Knife strike [F] silently snaps brass padlocks too!
 bus?.on?.('player:strike',s=>{
  if(!active()||!s?.from)return;
  for(const gate of gates){
   if(opened.has(gate.id))continue;
   if(gate.lockWorld.distanceTo(s.from)<2.1){s.hit=true;unlock(gate.id,'knife');return}
  }
 });

 // Remote mine [X] or RPG blast permanently breaches cracked masonry walls!
 bus?.on?.('explosion',({pos,radius=6,by})=>{
  if(!active()||!pos)return;
  const r2=(radius+BLAST_PAD)**2;
  for(const w of walls){
   if(!breached.has(w.id)&&w.mid.distanceToSquared(pos)<=r2)breach(w.id,by||'player')
  }
  for(const gate of gates){
   if(!opened.has(gate.id)&&gate.lockWorld.distanceToSquared(pos)<=r2)unlock(gate.id,'blast')
  }
 });

 bus?.on?.('reset',()=>{armTraps()});

 function update(dt){
  if(!(dt>0))return;
  const on=active(),px=p?.pos?.x??0,pz=p?.pos?.z??0;
  if(on)armTraps();

  for(const gate of gates){
   const d2=(gate.pos.x-px)**2+(gate.pos.z-pz)**2;
   const vis=on&&d2<VIS_R*VIS_R;
   if(gate.vis){
    gate.vis.grp.visible=vis;
    const isOpen=opened.has(gate.id);
    if(isOpen){
     if(gate.openAmt<1){
      gate.openAmt=Math.min(1,gate.openAmt+dt*3.2);
      gate.vis.leaf.rotation.y=-gate.openAmt*1.65
     }
     gate.vis.lock.visible=false;
     if(gate.vis.brokenLock)gate.vis.brokenLock.visible=true;
     if(gate.vis.brokenFloor)gate.vis.brokenFloor.visible=true
    }else{
     gate.openAmt=0;gate.vis.leaf.rotation.y=0;gate.vis.lock.visible=true;
     if(gate.vis.brokenLock)gate.vis.brokenLock.visible=false;
     if(gate.vis.brokenFloor)gate.vis.brokenFloor.visible=false
    }
   }
  }
  for(const w of walls){
   const d2=(w.pos.x-px)**2+(w.pos.z-pz)**2;
   if(w.vis){
    w.vis.grp.visible=on&&d2<VIS_R*VIS_R;
    const isB=breached.has(w.id);
    w.vis.slab.visible=!isB;w.vis.rubble.visible=isB
   }
  }
 }

 return {
  gates,walls,opened,breached,
  unlock,breach,update,
  snapshot:()=>({v:1,opened:[...opened],breached:[...breached]}),
  restore(s){
   opened.clear();breached.clear();
   for(const id of Array.isArray(s?.opened)?s.opened.slice(0,32):[])if(typeof id==='string')opened.add(id);
   for(const id of Array.isArray(s?.breached)?s.breached.slice(0,32):[])if(typeof id==='string')breached.add(id)
  }
 }
}

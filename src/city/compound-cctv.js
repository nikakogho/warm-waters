// Open-world Compound Security CCTV Cameras & Live-CRT Guardhouse Monitor Terminals (6 Prisons + 6 Military Bases).
// Reuses world/cameras.js's green phosphor CRT shader (rendered only within 12 m of a terminal for zero perf overhead).
// Systemic integration: shootable via ball.traps, concealed by weapons.smoke, jammed by EMP pulse / generators / blackouts,
// and hackable at the guardhouse CRT terminal to blind all site cameras and tag compound alarm/officer/cache intel.
import * as THREE from 'three';

const D2R=Math.PI/180,RANGE=26,VIS_R=135,CRT_R=12;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const a=V(),b=V(),f=V(),r=V();

const CRT_VS='varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const CRT_FS='varying vec2 u;uniform sampler2D map;uniform float t,on;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec3 c=texture2D(map,u).rgb;float l=dot(c,vec3(.3,.6,.1));l=l/(1.+l)*1.55;float n=h(floor(u*vec2(200.,130.))+floor(t*18.));l=mix(n*.75,l*.92+n*.05,on);l*=.82+.18*sin(u.y*360.);vec2 e=abs(u-.5)*2.;l*=1.-.45*pow(max(e.x,e.y),6.);gl_FragColor=vec4(vec3(.52,.92,.66)*l,1.);}';

export function installCompoundCctv(g){
 const u=g.world?.uptown;
 const prisons=u?.prisons||[],bases=u?.bases||[];
 if((!prisons.length&&!bases.length)||g.replayId){
  let archive;
  return {
   cameras:[],terminals:[],dead:new Set(),hacked:new Set(),
   destroy:()=>false,hack:()=>false,update(){},
   snapshot:()=>archive,restore(s){archive=s}
  }
 }

 const {bus,player:p,scene}=g;
 const dead=new Set(),hacked=new Set();
 const cams=[],terminals=[];
 const active=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.city?.chapters?.inside&&!g.metro?.active;

 // Shared low-poly camera & CRT terminal geometries (0 extra textures, 1 shared 320x200 render target)
 const rt=scene&&g.renderer?new THREE.WebGLRenderTarget(320,200,{type:THREE.HalfFloatType}):null;
 const eye=new THREE.PerspectiveCamera(54,1.6,.15,90);eye.rotation.order='YXZ';
 const crtMat=scene?new THREE.ShaderMaterial({uniforms:{map:{value:rt?.texture||null},t:{value:0},on:{value:1}},vertexShader:CRT_VS,fragmentShader:CRT_FS}):null;
 const boxGeo=scene?new THREE.BoxGeometry(.16,.14,.32):null;
 const hoodGeo=scene?new THREE.BoxGeometry(.20,.025,.38):null;
 const lensGeo=scene?new THREE.BoxGeometry(.11,.10,.03):null;
 const armGeo=scene?new THREE.BoxGeometry(.06,.18,.06):null;
 const ledGeo=scene?new THREE.SphereGeometry(.026,8,6):null;
 const coneGeo=scene?new THREE.ConeGeometry(.42,1,12,1,true).translate(0,-.5,0).rotateX(Math.PI/2):null;
 const bodyMat=scene?new THREE.MeshStandardMaterial({color:0xb4b6aa,roughness:.62,metalness:.25}):null;
 const darkMat=scene?new THREE.MeshStandardMaterial({color:0x1a1e1d,roughness:.45,metalness:.5}):null;
 const deskMat=scene?new THREE.MeshStandardMaterial({color:0x3f473a,roughness:.75,metalness:.2}):null;

 function buildCamMesh(pos){
  if(!scene)return {root:null,head:null,led:null,cone:null};
  const root=new THREE.Group();root.position.copy(pos);
  const arm=new THREE.Mesh(armGeo,darkMat);arm.position.set(0,.08,.08);root.add(arm);
  const head=new THREE.Group();root.add(head);
  const body=new THREE.Mesh(boxGeo,bodyMat);head.add(body);
  const hood=new THREE.Mesh(hoodGeo,bodyMat);hood.position.set(0,.082,-.02);head.add(hood);
  const lens=new THREE.Mesh(lensGeo,darkMat);lens.position.set(0,-.01,-.165);head.add(lens);
  const led=new THREE.Mesh(ledGeo,new THREE.MeshBasicMaterial({color:0x22ff66,toneMapped:false}));
  led.position.set(.055,.045,-.17);head.add(led);
  const cone=new THREE.Mesh(coneGeo,new THREE.MeshBasicMaterial({color:0x38ff7a,transparent:true,opacity:.09,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  cone.position.set(0,-.01,-.18);cone.scale.set(5.5,4.2,11);head.add(cone);
  root.visible=false;
  scene.add(root);
  return {root,head,led,cone}
 }

 function buildTerminalMesh(pos,yaw){
  if(!scene)return null;
  const grp=new THREE.Group();
  grp.name='compound-cctv-terminal';
  grp.position.copy(pos);grp.rotation.y=yaw;
  const stand=new THREE.Mesh(new THREE.BoxGeometry(.82,1.02,.54),deskMat);
  stand.position.set(0,.51,0);stand.castShadow=true;stand.receiveShadow=true;grp.add(stand);
  const topLip=new THREE.Mesh(new THREE.BoxGeometry(.88,.05,.58),darkMat);
  topLip.position.set(0,1.03,0);grp.add(topLip);
  const bezel=new THREE.Mesh(new THREE.BoxGeometry(.64,.44,.38),darkMat);
  bezel.position.set(0,1.28,-.04);grp.add(bezel);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.52,.33),crtMat);
  screen.position.set(0,1.29,.155);grp.add(screen);
  const kbd=new THREE.Mesh(new THREE.BoxGeometry(.44,.035,.16),bodyMat);
  kbd.position.set(0,1.07,.19);kbd.rotation.x=.12;grp.add(kbd);
  const led=new THREE.Mesh(ledGeo,new THREE.MeshBasicMaterial({color:0x36ff7a,toneMapped:false}));
  led.position.set(.25,1.11,.155);grp.add(led);
  grp.visible=false;
  scene.add(grp);
  return grp
 }

 function addSite(kind,s,camDefs,termLocal){
  const siteCams=[];
  camDefs.forEach(([lx,lz,ly,relYaw,pitch,swing],idx)=>{
   const id=`${kind}:${s.id}:cam${idx}`;
   const pos=s.at(lx,lz,ly);
   const yaw=(s.yaw||0)+relYaw;
   const vis=buildCamMesh(pos);
   const cam={
    id,kind,siteId:s.id,district:s.district||'rustaveli',
    pos,baseYaw:yaw,yaw,pitch,fov:66,range:RANGE,swing,
    phase:idx*1.7,meter:0,told:0,sees:false,
    ...vis,
    trap:{p:pos,r:.32,hit:()=>destroy(id)}
   };
   cams.push(cam);siteCams.push(cam)
  });
  const tPos=s.at(termLocal[0],termLocal[1],0);
  const tYaw=(s.yaw||0)+termLocal[2];
  const mesh=buildTerminalMesh(tPos,tYaw);
  terminals.push({id:`${kind}:${s.id}`,kind,siteId:s.id,district:s.district||'rustaveli',pos:tPos,yaw:tYaw,mesh,cams:siteCams,remove:null})
 }

 // Place 2 sweeping cameras + 1 Guardhouse Live-CRT Terminal per Prison and per Military Base.
 for(const s of prisons){
  addSite('prison',s,[
   [-4.5,29.4,4.2,Math.PI,.34,.85],   // Main KPP gatehouse sweep
   [11.5,11.0,4.1,-.75,.32,.95]       // Inner yard / intercom sweep
  ],[7.2,24.2,Math.PI])
 }
 for(const s of bases){
  addSite('base',s,[
   [9.5,43.8,4.1,Math.PI,.30,.90],    // Officer gate lodge sweep
   [-11.5,26.5,4.3,.45,.32,.95]       // Inner HQ / tripod approach sweep
  ],[13.5,42.2,Math.PI])
 }

 function isPowered(cam){
  if(dead.has(cam.id)||hacked.has(cam.siteId))return false;
  if(g.city?.subsurfaceHijack?.blackoutActive?.(cam.district))return false;
  if(g.city?.compoundGenerators?.powerOff?.(cam.kind,cam.siteId))return false;
  if(g.city?.grid?.blackout?.(cam.district))return false;
  if(g.city?.prototypes?.jammed?.(cam.pos))return false;
  if(cam.kind==='prison'){
   const ps=g.city?.prisons?.sites?.find?.(x=>x.id===cam.siteId);
   if(ps&&(ps.captured||ps.fuseCut||ps.blackout))return false
  }
  if(cam.kind==='base'){
   const bs=g.city?.bases?.sites?.find?.(x=>x.id===cam.siteId);
   if(bs&&(bs.captured||bs.powerOff))return false
  }
  return true
 }

 function destroy(id){
  const cam=cams.find(c=>c.id===id);
  if(!cam||dead.has(id))return false;
  dead.add(id);
  cam.meter=0;cam.sees=false;
  if(cam.head)cam.head.rotation.x=-.72;
  g.audio?.playAt?.('impact_metal',cam.pos,{volume:.85});
  g.weapons?.fx?.impact?.(cam.pos,V(0,1,0),'metal',1.2);
  g.ai?.noise?.(cam.pos.clone(),14,'sparks');
  g.ui?.toast?.('Security camera destroyed','good');
  bus?.emit?.('city:cctvDestroyed',{id,siteId:cam.siteId,kind:cam.kind,pos:cam.pos.clone()});
  g.city?.requestSave?.();
  return true
 }

 function hack(siteId){
  const term=terminals.find(t=>t.siteId===siteId);
  if(!term||hacked.has(siteId))return false;
  hacked.add(siteId);
  // Tag nearby compound enemies on HUD as recon intel payoff!
  let tagged=0;
  for(const e of g.ai?.enemies||[]){
   if(!e.alive||e.pos.distanceToSquared(term.pos)>90**2)continue;
   if(!e.tagged){e.tagged=true;if(p?.tagged&&!p.tagged.includes(e))p.tagged.push(e);tagged++}
  }
  g.city?.progression?.award?.('cctv-hack:'+siteId,{xp:60,district:term.district});
  g.audio?.playAt?.('ui_confirm',term.pos,{volume:.9});
  g.ui?.toast?.(`CCTV terminal hacked · Cameras blinded & ${tagged} guards tagged`,'good');
  bus?.emit?.('city:cctvHacked',{siteId,kind:term.kind,tagged});
  g.city?.requestSave?.();
  return true
 }

 function armTraps(){
  const T=g.weapons?.ball?.traps;
  if(!T)return;
  for(const cam of cams)if(!T.includes(cam.trap))T.push(cam.trap)
 }

 bus?.on?.('reset',()=>{
  armTraps();
  for(const term of terminals){
   if(typeof term.remove==='function')term.remove();
   term.remove=null
  }
 });
 bus?.on?.('explosion',({pos,radius=6})=>{
  if(!active()||!pos)return;
  for(const cam of cams)if(!dead.has(cam.id)&&cam.pos.distanceTo(pos)<radius*.95)destroy(cam.id)
 });

 function seesPlayer(cam){
  if(!p?.alive||p.hidden||g.state!=='playing')return 0;
  const target=p.eye?p.eye():V(p.pos.x,p.pos.y+1.55,p.pos.z);
  a.subVectors(target,cam.pos);
  const d=a.length();
  if(d>cam.range||d<.4)return 0;
  f.set(-Math.sin(cam.yaw)*Math.cos(cam.pitch),-Math.sin(cam.pitch),-Math.cos(cam.yaw)*Math.cos(cam.pitch)).normalize();
  r.set(Math.cos(cam.yaw),0,-Math.sin(cam.yaw));
  const z=a.dot(f),x=a.dot(r);
  b.crossVectors(r,f);
  const y=a.dot(b),tan=Math.tan(cam.fov*D2R*.5);
  if(z<=.2||Math.abs(x)>=z*tan||Math.abs(y)>=z*tan*.78)return 0;
  b.copy(target).sub(cam.pos).normalize().multiplyScalar(.3).add(cam.pos);
  if(g.weapons?.smoke?.inside?.(p.pos)||g.weapons?.smoke?.blocks?.(b,target))return 0;
  if(g.city?.steam?.blocks?.(b,target))return 0;
  if(g.physics?.lineOfSight&&!g.physics.lineOfSight(b,target))return 0;
  return d
 }

 let crtT=0,camIdx=0;
 function update(dt){
  if(!(dt>0))return;
  const on=active(),px=p?.pos?.x??0,pz=p?.pos?.z??0;
  if(on)armTraps();

  for(const cam of cams){
   const d2=(cam.pos.x-px)**2+(cam.pos.z-pz)**2;
   const vis=on&&d2<VIS_R*VIS_R;
   if(cam.root)cam.root.visible=vis;
   if(!vis)continue;
   const live=isPowered(cam);
   if(!live){
    cam.sees=false;cam.meter=0;
    if(cam.led)cam.led.material.color.setRGB(.04,.04,.04);
    if(cam.cone)cam.cone.visible=false;
    continue
   }
   cam.phase+=dt*.65;
   cam.yaw=cam.baseYaw+Math.sin(cam.phase)*cam.swing;
   if(cam.head)cam.head.rotation.set(-cam.pitch,cam.yaw,0,'YXZ');
   if(cam.cone)cam.cone.visible=true;

   const d=seesPlayer(cam);
   cam.sees=d>0;
   if(d>0){
    const speed=1.4+(1-d/cam.range)*1.3;
    cam.meter=Math.min(1,cam.meter+dt*speed*(p.crouched?.65:1));
    if(cam.meter>=1){
     cam.meter=0;cam.told=2.2;
     g.ai?.noise?.(p.pos.clone(),28,'alarm');
     g.ui?.toast?.('Spotted by compound CCTV camera!','warn');
     bus?.emit?.('city:cctvSpotted',{id:cam.id,siteId:cam.siteId,pos:p.pos.clone()})
    }
   }else{
    cam.meter=Math.max(0,cam.meter-dt*.55)
   }
   if(cam.told>0)cam.told-=dt;
   const blink=((g.time||0)*(cam.meter>0?6:1.4))%1<.55;
   if(cam.led){
    if(cam.told>0)cam.led.material.color.setRGB(6,.25,.12);
    else if(cam.meter>.05)cam.led.material.color.setRGB(blink?5:.3,blink?2.4:.15,.1);
    else cam.led.material.color.setRGB(.12,blink?2.8:.25,.35)
   }
   if(cam.cone){
    cam.cone.material.color.setHex(cam.told>0?0xff3822:cam.meter>.05?0xffb028:0x38ff7a)
   }
  }

  // Guardhouse Live-CRT Terminals (register interactable lazily when player is within 18 m; render CRT only within 12 m!)
  let nearTerm=null;
  for(const term of terminals){
   const d2=(term.pos.x-px)**2+(term.pos.z-pz)**2;
   const vis=on&&d2<VIS_R*VIS_R;
   if(term.mesh)term.mesh.visible=vis;
   if(on&&d2<18*18&&!hacked.has(term.siteId)){
    if(!term.remove){
     const off=p?.addInteractable?.({
      id:'cctv-term-'+term.siteId,kind:'cctv',pos:term.pos,radius:2.3,hold:1.15,once:false,
      text:'Hack security CRT terminal',
      enabled:()=>active()&&!hacked.has(term.siteId)&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.carrying,
      onUse:()=>hack(term.siteId)
     });
     term.remove=typeof off==='function'?off:null
    }
   }else if(term.remove){
    term.remove();term.remove=null
   }
   if(vis&&d2<CRT_R*CRT_R)nearTerm=term
  }

  if(crtMat){
   crtMat.uniforms.t.value+=dt;
   if(nearTerm&&rt&&g.renderer&&((crtT-=dt)<=0)){
    crtT=.22;
    const live=nearTerm.cams.filter(c=>isPowered(c));
    crtMat.uniforms.on.value=live.length?1:0;
    if(live.length){
     const pick=live[Math.floor((camIdx+=.25))%live.length];
     eye.position.copy(pick.pos);
     eye.rotation.set(-pick.pitch,pick.yaw,0);
     eye.translateZ(-.24);
     eye.updateMatrixWorld();
     const R=g.renderer,prevT=R.getRenderTarget(),au=R.shadowMap.autoUpdate,nu=R.shadowMap.needsUpdate;
     R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=false;
     R.setRenderTarget(rt);R.clear();R.render(g.scene,eye);R.setRenderTarget(prevT);
     R.shadowMap.autoUpdate=au;R.shadowMap.needsUpdate=nu
    }
   }
  }
 }

 return {
  cameras:cams,terminals,dead,hacked,
  destroy,hack,isPowered,update,
  snapshot:()=>({v:1,dead:[...dead],hacked:[...hacked]}),
  restore(s){
   dead.clear();hacked.clear();
   for(const id of Array.isArray(s?.dead)?s.dead.slice(0,32):[])if(typeof id==='string')dead.add(id);
   for(const id of Array.isArray(s?.hacked)?s.hacked.slice(0,16):[])if(typeof id==='string')hacked.add(id)
  }
 }
}

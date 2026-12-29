// The carrier and the army truck without the game: crew, turret, curtain, lamps, damage, far shapes, driven, parked, beside the tank.
// node tools/army-fleet-preview.mjs [old]      writes shots/army-fleet.jpg; `old` draws the code-built models instead
import {chromium} from 'playwright';
import fs from 'node:fs';
const old=process.argv[2]==='old';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.setDefaultTimeout(400000);p.on('pageerror',e=>console.error(e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.error(m.text().slice(0,900)));
 await p.route('**/*',r=>{const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(/^\/assets\/vehicles\/[a-z0-9-]+\.glb$/.test(pathname)&&!old)return r.fulfill({contentType:'model/gltf-binary',path:'.'+pathname});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();return r.fulfill({contentType:'application/javascript',path:'.'+pathname})});
 await p.goto('https://army.invalid/');
 const {jpg,info}=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{loadScans}=await import('./src/vehicles/scans.js');await loadScans();
  const A=await import('./src/vehicles/army.js'),{fleetGeometry}=await import('./src/vehicles/fleet.js'),{trafficLamps}=await import('./src/vehicles/traffic-lamps.js'),{cabGlass}=await import('./src/vehicles/cab.js'),{buildCar}=await import('./src/vehicles/model.js'),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js'),{buildTank}=await import('./src/vehicles/tank-art.js'),{installCrew}=await import('./src/city/crew.js'),{RoomEnvironment}=await import('./lib/addons/environments/RoomEnvironment.js');
  const r=new T.WebGLRenderer({antialias:true}),w=800,h=500,cols=4,rows=5;r.setSize(w,h);r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,w/h,.05,300),env=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture;scene.environment=env;scene.environmentIntensity=.35;scene.background=new T.Color(0xaeb7bf);
  const hemi=new T.HemisphereLight(0xdfe8f2,0x8d8676,1.5),sun=new T.DirectionalLight(0xfff0d8,3);sun.position.set(8,13,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,far:50});sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;scene.add(hemi,sun);
  const road=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({color:0x606268,roughness:.95}));road.rotation.x=-Math.PI/2;road.receiveShadow=true;scene.add(road);
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d');sheet.width=w*cols;sheet.height=h*rows;let n=0;const info={};
  const put=()=>{c.drawImage(r.domElement,n%cols*w,(n/cols|0)*h);n++},draw=(eye,at,fov=35)=>{cam.fov=fov;cam.position.set(...eye);cam.updateProjectionMatrix();cam.lookAt(...at);r.info.reset();r.render(scene,cam);put();return {calls:r.info.render.calls,tris:r.info.render.triangles}};
  const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.74}),bus={on(){},emit(){}};
  const btr=A.carrier(),ural=A.truck(),make=(g,kind)=>{const m=new T.Mesh(g,(A.armyMaterial(kind)||plain).clone());scene.add(m);return m};
  const shade=m=>m.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true});
  const seat=(m,i,kind,to)=>{const p=A.seats(kind)??(kind==='apc'?[[.65,1.572,1.12],[0,2.309,-.052]]:[[.51,1.781,1.56],[-.51,1.781,1.56]]);const q=new T.Mesh(A.bare(fleetGeometry(kind!=='apc'&&i?'helm-passenger':'helm','near')),m.material);q.position.set(...p[i]);to.add(q)};
  // carrier, crewed
  const a=make(btr?.near.hull??fleetGeometry('apc','near'),'apc');let turret=new T.Group();
  if(btr){turret=new T.Mesh(btr.near.turret,a.material);turret.position.z=btr.pivot;a.add(turret)}else a.add(turret);
  seat(a,0,'apc',a);seat(a,1,'apc',turret);const la=trafficLamps(a,'apc');shade(a);
  // truck, crewed
  const b=make(ural?.near??fleetGeometry('shuttle','near'),'shuttle');seat(b,0,'shuttle',b);seat(b,1,'shuttle',b);cabGlass(b,A.cabPanes()??undefined);
  const flap=new T.Mesh(A.curtain()??fleetGeometry('cargo-flap','near'),b.material);flap.position.set(...(ural?A.CURTAIN:[0,3.019,-3.227]));b.add(flap);const lb=trafficLamps(b,'shuttle');
  for(const s of [-1,1]){const q=new T.Mesh(A.bare(fleetGeometry(s>0?'bench-heavy':'bench-rifleman','near')),b.material);q.position.set(s*.52,0,-2.44);b.add(q)}shade(b);b.visible=false;
  info.apc=draw([7.5,3.2,9],[0,1.1,.2]);turret.rotation.y=1.1;draw([-7.5,4.2,-8.5],[0,1.1,-.2]);draw([1.9,3.5,4.6],[.2,2.1,1.2],35);draw([12,1.7,.1],[0,1.2,0]);turret.rotation.y=0;
  a.visible=false;b.visible=true;info.truck=draw([7.5,3.2,9],[0,1.4,.2]);draw([2.6,2.4,5.2],[.1,2.0,1.2],35);flap.scale.y=.065;draw([-3.6,3,-8.5],[0,1.7,-1.5]);draw([1.3,2.3,-6.2],[0,2,-2.6],35);flap.scale.y=1;
  // damage paint
  a.visible=true;a.position.x=3.2;b.position.x=-1.6;a.material.color.setScalar(.35);b.material.color.setScalar(.35);draw([5,4.4,11.5],[.8,1.1,0]);a.material.color.setScalar(1);b.material.color.setScalar(1);
  // far shapes at the place where they take over, seen through a long lens, near above far
  if(btr){a.geometry=btr.far.hull;turret.geometry=btr.far.turret;b.geometry=ural.far;info.far=draw([18,3,42],[.8,1.1,0],10);a.geometry=btr.near.hull;turret.geometry=btr.near.turret;b.geometry=ural.near;info.near=draw([18,3,42],[.8,1.1,0],10)}else n+=2;
  // beside the tank and a man of 1.8 m
  const tank=buildTank();tank.root.position.x=-6.4;scene.add(tank.root);const man=new T.Mesh(new T.CapsuleGeometry(.22,1.36,6,14),plain.clone());man.material.vertexColors=false;man.material.color.set(0x8c7a5c);man.position.set(.9,.9,4.6);scene.add(man);draw([5,3.4,19],[-1.6,1.3,0],38);scene.remove(tank.root,man);
  // night
  hemi.intensity=.12;sun.intensity=.05;scene.environmentIntensity=.02;scene.background.set(0x0a0d14);
  const lit=(l,o={})=>{l.reset(0);const t={speed:o.speed??8,s:0,shift:0,blind:0};for(let i=0;i<14;i++){t.shift+=(o.turn||0)*.05;l.sync(1/30,t,{daylight:0})}};
  lit(la);lit(lb);draw([1.5,1.9,12],[.8,1.2,0]);lit(la,{speed:0});lit(lb,{turn:1});draw([1.2,1.9,-12],[.8,1.2,0]);
  hemi.intensity=1.5;sun.intensity=3;scene.environmentIntensity=.35;scene.background.set(0xaeb7bf);scene.remove(a,b);
  // taken: from outside, then from the seat
  for(const kind of ['shuttle','apc']){
   const kit=variants[kind],view=buildCar({},kind),k=new Body({},kit),e=kit.eye;k.place(new T.Vector3(0,.62,0),0);k.wheels.forEach(q=>q.y=-.27);k.steer=.35;scene.add(view.root);view.sync(k,1);
   info['driven '+kind]=draw([7.4,2.8,-9],[0,1.2,0]);k.ridden=true;view.sync(k,1);
   cam.fov=75;cam.position.set(e[0],e[1]+.62,e[2]);cam.updateProjectionMatrix();cam.rotation.set(-.15,0,0,'YXZ');r.render(scene,cam);put();
   if(kind==='apc'){k.ridden=false;view.sync(k,1);view.burn(true);draw([-7.4,2.8,-9],[0,1.2,0])}scene.remove(view.root)
  }
  // parked, drawn as the world's scans are
  if(btr){let x=-2.2;for(const id of ['army_ural','army_btr']){const s=A.parkedScan(id).parts[0],m=new T.InstancedMesh(s.lods[0],s.material,1);m.setMatrixAt(0,new T.Matrix4().makeTranslation(x,0,0));m.castShadow=m.receiveShadow=true;scene.add(m);x+=4.6}draw([-7,3.6,-10],[0,1.3,0]);draw([0,17,.1],[0,0,0])}
  return {jpg:sheet.toDataURL('image/jpeg',.9).split(',')[1],info}
 });
 fs.mkdirSync('shots',{recursive:true});const out=old?'shots/army-fleet-old.jpg':'shots/army-fleet.jpg';fs.writeFileSync(out,Buffer.from(jpg,'base64'));console.log(out,JSON.stringify(info))
}finally{await browser.close()}

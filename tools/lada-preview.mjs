// The scanned saloon and taxi without the game: traffic near with drivers, far, lamps at night, wreck, driven from outside and from the seat.
// node tools/lada-preview.mjs [old]      writes shots/lada.jpg; `old` draws the cars built in code instead
import {chromium} from 'playwright';
import fs from 'node:fs';
const old=process.argv[2]==='old';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.setDefaultTimeout(300000);p.on('pageerror',e=>console.error(e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.error(m.text().slice(0,900)));
 await p.route('**/*',r=>{const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(/^\/assets\/vehicles\/[a-z0-9-]+\.glb$/.test(pathname)&&!old)return r.fulfill({contentType:'model/gltf-binary',path:'.'+pathname});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();return r.fulfill({contentType:'application/javascript',path:'.'+pathname})});
 await p.goto('https://lada.invalid/');
 const {jpg,info}=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{loadScans}=await import('./src/vehicles/scans.js');await loadScans();
  const {sedan}=await import('./src/vehicles/sedan.js'),{occupant}=await import('./src/vehicles/occupant.js'),{trafficLamps}=await import('./src/vehicles/traffic-lamps.js'),{buildCar}=await import('./src/vehicles/model.js'),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js'),{RoomEnvironment}=await import('./lib/addons/environments/RoomEnvironment.js');
  const r=new T.WebGLRenderer({antialias:true}),w=800,h=500,cols=4,rows=6;r.setSize(w,h);r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,w/h,.05,200),env=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture;scene.environment=env;scene.environmentIntensity=.35;scene.background=new T.Color(0xaeb7bf);
  const hemi=new T.HemisphereLight(0xdfe8f2,0x8d8676,1.5),sun=new T.DirectionalLight(0xfff0d8,3);sun.position.set(5,8,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;scene.add(hemi,sun);
  const road=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0x606268,roughness:.95}));road.rotation.x=-Math.PI/2;road.receiveShadow=true;scene.add(road);
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d');sheet.width=w*cols;sheet.height=h*rows;let n=0;const info={};
  const draw=(eye,at,fov=35)=>{cam.fov=fov;cam.position.set(...eye);cam.updateProjectionMatrix();cam.lookAt(...at);r.info.reset();r.render(scene,cam);c.drawImage(r.domElement,n%cols*w,(n/cols|0)*h);n++;return {calls:r.info.render.calls,tris:r.info.render.triangles}};
  const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.74});
  const street=(color,kind,seed)=>{const g=sedan(color,kind),m=new T.Mesh(g,(g.userData.material||plain).clone());m.castShadow=m.receiveShadow=true;scene.add(m);const o=occupant(m,{seed}),l=trafficLamps(m);return {m,o,l}};
  const a=street(0x596c75,'saloon',2),b=street(0xded7bc,'taxi',3);b.m.visible=false;
  a.o.sync(.1,9);info.near=draw([3.2,1.7,5],[0,.65,.2]);b.o.sync(.1,9);a.m.visible=false;b.m.visible=true;draw([-3.4,1.9,-5],[0,.7,-.2]);
  a.m.visible=true;b.m.visible=false;draw([5.6,1.2,.1],[0,.7,-.1]);draw([2.1,1.45,.9],[.2,1.02,.1],45);
  a.o.sync(.1,1e4);info.far=draw([3.2,1.7,5],[0,.65,.2]);b.m.visible=true;a.m.visible=false;b.o.sync(.1,1e4);draw([5.6,1.2,.1],[0,.7,-.1]);draw([1.6,1.5,-3.6],[.1,.7,-2],30);a.m.visible=true;b.m.visible=false;
  // wreck and a shot-out lamp
  a.o.sync(.1,9);a.m.material.color.setScalar(.3);draw([3.2,1.7,5],[0,.65,.2]);a.m.material.color.setScalar(1);
  // night: head, one shot out, tail, braking with the turn lamp
  hemi.intensity=.12;sun.intensity=.05;scene.environmentIntensity=.02;scene.background.set(0x0a0d14);
  const lit=(q,o)=>{q.l.reset(o.blind||0);const t={speed:o.speed??8,s:0,shift:0,blind:o.blind||0};for(let i=0;i<14;i++){t.shift+=(o.turn||0)*.05;q.l.sync(1/30,t,{daylight:o.day??0})}};
  lit(a,{});draw([1.6,1.3,5],[0,.65,1]);lit(a,{blind:1,turn:1});draw([1.2,1,3.4],[.35,.65,1.7],30);lit(a,{turn:1});draw([1.4,1.2,-4.6],[0,.65,-1]);lit(a,{speed:0});draw([1.2,1,-3.6],[.35,.65,-2],30);
  hemi.intensity=1.5;sun.intensity=3;scene.environmentIntensity=.35;scene.background.set(0xaeb7bf);scene.remove(a.m,b.m);
  // driven
  const {drivenLamps}=await import('./src/vehicles/lada.js'),{createLamps,carLamps}=await import('./src/vehicles/lamps.js');
  for(const [kind,color] of [['sedan',0x596c75],['taxi',undefined]]){
   const kit=variants[kind],view=buildCar({},kind,color),k=new Body({},kit),e=kit.eye;k.place(new T.Vector3(0,.62,0),0);k.wheels.forEach(q=>q.y=-.24);k.steer=kind==='taxi'?.35:0;scene.add(view.root);view.sync(k,1);
   if(kind==='sedan'){info.driven=draw([3.4,1.9,-5.2],[0,.75,0]);draw([-5.8,1.3,.2],[0,.8,0])}else{const l=createLamps(view.lada?drivenLamps():carLamps(kind,kit),-.62);view.root.add(l.mesh);l.set({head:1,rear:1});draw([-3.4,1.9,5.2],[0,.75,0]);view.windows.break(0);view.windows.break(3);draw([-2.6,1.6,-3.4],[0,.95,0]);view.windows.mend()}
   if(kind==='sedan')for(const [y,q] of [[0,-.12],[-1.3,-.2],[2.6,-.2],[0,-.65],[1.35,-.25],[-.7,-.15]]){cam.fov=75;cam.position.set(e[0],e[1]+.62,e[2]);cam.updateProjectionMatrix();cam.rotation.set(q,y,0,'YXZ');r.render(scene,cam);c.drawImage(r.domElement,n%cols*w,(n/cols|0)*h);n++}
   scene.remove(view.root)
  }
  return {jpg:sheet.toDataURL('image/jpeg',.9).split(',')[1],info}
 });
 fs.mkdirSync('shots',{recursive:true});const out=old?'shots/lada-old.jpg':'shots/lada.jpg';fs.writeFileSync(out,Buffer.from(jpg,'base64'));console.log(out,JSON.stringify(info))
}finally{await browser.close()}

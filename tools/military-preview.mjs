// The drivable army truck and carrier: outside, from the seat, looking down, from behind. node tools/military-preview.mjs
import {chromium} from 'playwright';
import fs from 'fs';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{
  const pathname=new URL(r.request().url()).pathname;
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://transport.invalid/');
 const png=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{buildCar}=await import('./src/vehicles/model.js'),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1.8,.05,40);
  scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xfff3ea,0xa3adbf,2));
  const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(-5,5,-4);scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x555860}));road.rotation.x=-Math.PI/2;scene.add(road);
  const w=640,h=360,sheet=document.createElement('canvas');sheet.width=w*4;sheet.height=3*h;r.setSize(w,h);
  const draw=(x,y)=>{r.render(scene,cam);sheet.getContext('2d').drawImage(r.domElement,x*w,y*h)};
  let row=0;const dials=(await import('./src/vehicles/instruments.js')).dashboard();
  for(const [key,kit] of [['shuttle',variants.shuttle],['apc',variants.apc]]){
   const view=buildCar({},key),b=new Body({},kit);b.place(new T.Vector3(0,.62,0),0);scene.add(view.root);b.wheels.forEach(k=>k.y=-.24);view.sync(b,1);
   b.steer=.35;view.sync(b,1);dials({id:key,m:{paint:key},body:b,health:320,view});cam.position.set(-6.4,3.2,-6.6);cam.fov=42;cam.updateProjectionMatrix();cam.lookAt(0,kit.tall?1.28:.9,0);draw(0,row);
   cam.position.set(...kit.eye);cam.position.y+=.62;cam.rotation.set(-.08,0,0);cam.fov=75;cam.updateProjectionMatrix();draw(1,row);
   cam.rotation.set(-.55,0,0);cam.updateProjectionMatrix();draw(2,row);cam.position.set(5.6,2.9,7);cam.fov=42;cam.updateProjectionMatrix();cam.lookAt(0,1.2,0);draw(3,row);
   if(key==='apc'){cam.fov=75;cam.position.set(...kit.eye);cam.position.y+=.62;[[-.08,0],[-.08,.9],[-.08,-.8],[-.6,0]].forEach(([p,y],i)=>{cam.rotation.set(p,y,0,'YXZ');cam.updateProjectionMatrix();draw(i,2)});cam.rotation.order='XYZ'}
   scene.remove(view.root);row++
  }
  return sheet.toDataURL().split(',')[1];
 });
 fs.mkdirSync('shots/veh-020',{recursive:true});fs.writeFileSync('shots/veh-020/preview.png',Buffer.from(png,'base64'));
}finally{await browser.close()}

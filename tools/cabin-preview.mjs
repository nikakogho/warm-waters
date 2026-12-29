// Cabins from the driver's seat (right, back right, back left, ahead and down) and from outside; every second row on a hard bump.
// node tools/cabin-preview.mjs [kind,kind]   writes shots/cabins.jpg
import {chromium} from 'playwright';
import fs from 'node:fs';
const kinds=(process.argv[2]||'sedan,taxi,compact,bus,truck,shuttle').split(',');
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();return r.fulfill({contentType:'application/javascript',path:'.'+pathname})});
 await p.goto('https://cabin.invalid/');
 const jpg=await p.evaluate(async kinds=>{
  const T=await import('./lib/three.module.js'),{buildCar}=await import('./src/vehicles/model.js'),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(75,1.6,.05,40),w=640,h=400;r.setSize(w,h);r.toneMapping=T.ACESFilmicToneMapping;
  scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xeef2f7,0x8d8676,2.6));const sun=new T.DirectionalLight(0xfff0d8,2.4);sun.position.set(5,6,-4);scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:0x606268}));road.rotation.x=-Math.PI/2;scene.add(road);
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d');sheet.width=w*5;sheet.height=h*kinds.length;
  kinds.forEach((kind,row)=>{
   const kit=variants[kind],view=buildCar({},kind),b=new Body({},kit);b.place(new T.Vector3(0,.62,0),0);b.wheels.forEach((k,i)=>k.y=row%2&&1?-.12:-.24);scene.add(view.root);view.sync(b,1);
   const draw=i=>{r.render(scene,cam);c.drawImage(r.domElement,i*w,row*h)},e=kit.eye;
   [[-1.46,-.18],[-2.35,-.35],[2.5,-.3],[0,-.55]].forEach(([y,q],i)=>{cam.fov=75;cam.position.set(e[0],e[1]+.62,e[2]);cam.rotation.set(q,y,0,'YXZ');cam.updateProjectionMatrix();draw(i)});
   cam.fov=40;cam.position.set(4.4,2.6,4.4);cam.updateProjectionMatrix();cam.lookAt(0,1,.4);draw(4);scene.remove(view.root)
  });
  return sheet.toDataURL('image/jpeg',.9).split(',')[1]
 },kinds);
 fs.mkdirSync('shots',{recursive:true});fs.writeFileSync('shots/cabins.jpg',Buffer.from(jpg,'base64'))
}finally{await browser.close()}

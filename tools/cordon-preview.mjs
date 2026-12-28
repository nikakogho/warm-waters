import {chromium} from 'playwright';
import fs from 'fs';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();
 await p.route('**/*',r=>{
  const pathname=new URL(r.request().url()).pathname;
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://transport.invalid/');
 const png=await p.evaluate(async()=>{

  const T=await import('./lib/three.module.js'),{Batch,Colliders}=await import('./src/world/batch.js'),{buildCordon}=await import('./src/city/cordon.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(52,2,.05,75);
  scene.background=new T.Color(0xb0cfe6);scene.add(new T.HemisphereLight(0xfff3ea,0xa3adbf,2));
  const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(-5,5,4);scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.MeshStandardMaterial({color:0x555860}));road.rotation.x=-Math.PI/2;scene.add(road);
  const B=new Batch();
  buildCordon(B,new Colliders(),()=>0,scene);
  B.build(scene,{opaque:new T.MeshStandardMaterial({vertexColors:true})});
  const w=820,h=410,sheet=document.createElement('canvas');sheet.width=w;sheet.height=h*2;r.setSize(w,h);
  const draw=y=>{r.render(scene,cam);sheet.getContext('2d').drawImage(r.domElement,0,y*h)};
  cam.position.set(-301,1.7,-544);cam.lookAt(-300,1.45,-550);draw(0);
  cam.position.set(-147,1.7,-365);cam.lookAt(-136,1.25,-367);draw(1);
  return sheet.toDataURL().split(',')[1]
 });
 fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync('shots/milestones/cordon.png',Buffer.from(png,'base64'))
}finally{await browser.close()}

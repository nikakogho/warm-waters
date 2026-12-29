// Stills of the motorcycle without the game: node tools/bike-preview.mjs [out.jpg]
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const out=process.argv[2]||'shots/bike.jpg';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{
  const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.module.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://bike.invalid/');
 const jpg=await p.evaluate(async()=>{
  const T=await import('three'),{buildCar}=await import('./src/vehicles/model.js'),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1.5,.05,40),w=640,h=427;r.shadowMap.enabled=true;
  scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xfff3ea,0x8a8f9c,1.7));
  const sun=new T.DirectionalLight(0xffffff,2.6);sun.position.set(-4,6,-3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.01;Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3});scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x6a6d73,roughness:1}));road.rotation.x=-Math.PI/2;road.receiveShadow=true;scene.add(road);
  const kit=variants.bike,n=new T.Vector3(0,1,0),ph={bvh:{raycastFirst:q=>{const t=-q.origin.y/q.direction.y;return {distance:t,point:q.origin.clone().addScaledVector(q.direction,t),face:{normal:n},faceIndex:0}},shapecast(){}},surfaces:['stone'],surf:[0]};
  const sheet=document.createElement('canvas');sheet.width=w*3;sheet.height=h*3;r.setSize(w,h);let i=0;
  const shot=(eye,at,fov=34)=>{cam.fov=fov;cam.updateProjectionMatrix();cam.position.set(...eye);cam.up.set(0,1,0);cam.lookAt(...at);r.render(scene,cam);sheet.getContext('2d').drawImage(r.domElement,i%3*w,(i/3|0)*h);i++};
  const view=buildCar({},'bike'),b=new Body(ph,kit);b.place(new T.Vector3(0,.62,0),0);scene.add(view.root);for(let k=0;k<600;k++)b.step();view.sync(b,1);
  shot([-3.6,.95,0],[0,.6,0]);shot([-2.4,1.3,-2.7],[0,.6,0]);shot([2.5,1.2,2.6],[0,.6,0]);shot([0,1,-4],[0,.6,0]);
  // his eyes, upright, then leaning into a left turn seen from the front
  b.ridden=true;for(let k=0;k<300;k++){b.in.throttle=.4;b.step()}view.sync(b,1);view.root.updateMatrixWorld(true);
  const e=new T.Vector3(...kit.eye).applyMatrix4(view.root.matrixWorld),f=new T.Vector3(kit.eye[0],kit.eye[1]-.35,kit.eye[2]-2).applyMatrix4(view.root.matrixWorld);sun.position.add(b.pos);sun.target.position.copy(b.pos);sun.target.updateMatrixWorld();shot(e.toArray(),f.toArray(),75);
  for(let k=0;k<240;k++){b.in.throttle=.4;b.in.steer=1;b.step()}view.sync(b,1);sun.position.set(-4,6,-3).add(b.pos);sun.target.position.copy(b.pos);sun.target.updateMatrixWorld();
  const c=b.pos.clone().addScaledVector(b.B,-4.2).addScaledVector(b.R,.6);shot([c.x,1,c.z],[b.pos.x,.65,b.pos.z]);
  // looking down while riding, stopped with a foot on the ground, and from the side
  const down=(t,ry)=>{const e=view.root.localToWorld(new T.Vector3(...kit.eye)),f=view.root.localToWorld(new T.Vector3(ry,-.25,kit.eye[2]-.75));shot(e.toArray(),f.toArray(),75)};
  b.place(new T.Vector3(0,.62,0),0);b.ridden=true;b.in.steer=0;for(let k=0;k<240;k++){b.in.throttle=.5;b.step()}view.sync(b,1);sun.position.set(-4,6,-3).add(b.pos);sun.target.position.copy(b.pos);sun.target.updateMatrixWorld();down(0,0);
  for(let k=0;k<900;k++){b.in.throttle=b.fwd>.3?-1:0;b.step();if(k>700)view.sync(b,1)}sun.position.set(-4,6,-3).add(b.pos);sun.target.position.copy(b.pos);sun.target.updateMatrixWorld();down(0,-.35);
  shot([b.pos.x-2.3,1.1,b.pos.z-2.0],[b.pos.x,.6,b.pos.z]);
  return sheet.toDataURL('image/jpeg',.88).split(',')[1]
 });
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(jpg,'base64'));console.log(out)
}finally{await browser.close()}

// Street cars with their drivers, without the game. node tools/occupant-preview.mjs [out.jpg]
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const out=process.argv[2]||'shots/veh-013/preview.jpg';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{
  const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://cars.invalid/');
 const {jpg,info}=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{sedan}=await import('./src/vehicles/sedan.js'),{occupant}=await import('./src/vehicles/occupant.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1.6,.05,60),w=640,h=400;r.setSize(w,h);
  r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xdfe9f5,0x77705f,2.2));
  const sun=new T.DirectionalLight(0xfff0d8,3);sun.position.set(5,6,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4});scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x606268}));road.rotation.x=-Math.PI/2;road.receiveShadow=true;scene.add(road);
  const views=[[3.0,1.65,.9,.2,1.05,0],[-2.6,1.65,.3,.3,1.05,0],[1.5,1.6,3.4,.1,1.0,0],[-4.6,2.1,-5.2,0,.7,0]],cars=[[0x596c75,'saloon',0],[0xded7bc,'taxi',2],[0x8b4341,'compact',1],[0x596c75,'saloon',3],[0x8b4341,'compact',4]];
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d'),info=[];sheet.width=w*views.length;sheet.height=h*cars.length;
  cars.forEach(([color,kind,seed],row)=>{
   const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74}),m=new T.Mesh(sedan(color,kind),mat);m.castShadow=m.receiveShadow=true;scene.add(m);
   const t=performance.now(),o=occupant(m,{seed});info.push([kind,+(performance.now()-t).toFixed(1),o.cabin.geometry.attributes.position.count/3+o.head.geometry.attributes.position.count/3]);
   views.forEach((v,i)=>{const look=i<3?new T.Vector3(...v.slice(0,3)):null;for(let n=0;n<60;n++)o.sync(1/30,4,{look:i===2&&row%2?null:look});cam.position.set(...v.slice(0,3));cam.lookAt(...v.slice(3));r.render(scene,cam);c.drawImage(r.domElement,i*w,row*h)});
   scene.remove(m)
  });
  return {jpg:sheet.toDataURL('image/jpeg',.88).split(',')[1],info}
 });
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(jpg,'base64'));console.log(JSON.stringify(info),out)
}finally{await browser.close()}

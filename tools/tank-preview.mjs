// The tank from all sides, without the game. node tools/tank-preview.mjs   -> shots/veh-031/tank.jpg
import {chromium} from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.setDefaultTimeout(200000);p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();return r.fulfill({contentType:'application/javascript',path:'.'+pathname})});
 await p.goto('https://tank.invalid/');
 const {jpg,info}=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{buildTank}=await import('./src/vehicles/tank-art.js');
  const w=900,h=560,r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(36,w/h,.05,80);r.setSize(w,h);r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;
  scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xeef2f7,0x8d8676,1.9));const sun=new T.DirectionalLight(0xfff0d8,3);sun.position.set(6,9,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7});sun.shadow.bias=-.0005;scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:0x77776f}));road.rotation.x=-Math.PI/2;road.receiveShadow=true;scene.add(road);
  const t=buildTank();scene.add(t.root);const sheet=document.createElement('canvas'),c=sheet.getContext('2d');sheet.width=w*2;sheet.height=h*3;
  const views=[[[7,3,8.5],[0,1.1,.8],0,0],[[11.5,1.5,.6],[0,1.2,.6],0,0],[[-6,3.6,-7.5],[0,1.1,-.4],0,0],[[1.5,8.5,5.5],[0,1,.3],.6,0],[[3.6,1.3,5.2],[.4,1.1,1.6],0,-.2],[[4.6,1.1,-2.2],[1,.8,-.6],-.5,0]];let calls=0,tris=0;
  views.forEach(([e,l,y,x],i)=>{t.turret.rotation.y=y;t.barrel.rotation.x=x;t.roll(.31,.17);cam.position.set(...e);cam.lookAt(...l);r.info.reset();r.render(scene,cam);c.drawImage(r.domElement,i%2*w,(i>>1)*h)});
  sun.castShadow=false;r.shadowMap.needsUpdate=true;r.render(scene,cam);calls=r.info.render.calls;tris=r.info.render.triangles;
  return {jpg:sheet.toDataURL('image/jpeg',.9).split(',')[1],info:{calls:calls-1,tris}}
 });
 fs.mkdirSync('shots/veh-031',{recursive:true});fs.writeFileSync('shots/veh-031/tank.jpg',Buffer.from(jpg,'base64'));console.log(JSON.stringify(info))
}finally{await browser.close()}

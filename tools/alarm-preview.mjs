// The three alarms, whole and wrecked, without the game (plain metal, no scanned textures).
// node tools/alarm-preview.mjs      writes shots/alarm-art.jpg
import {chromium} from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.setDefaultTimeout(200000);p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();return r.fulfill({contentType:'application/javascript',path:'.'+pathname})});
 await p.goto('https://alarm.invalid/');
 const {jpg,info}=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),A=await import('./src/world/alarm-art.js'),{Batch}=await import('./src/world/batch.js'),{RoomEnvironment}=await import('./lib/addons/environments/RoomEnvironment.js');
  const r=new T.WebGLRenderer({antialias:true}),w=800,h=600;r.setSize(w,h);r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,w/h,.05,100);scene.background=new T.Color(0xaeb7bf);scene.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture;scene.environmentIntensity=.5;
  const sun=new T.DirectionalLight(0xfff0d8,3);sun.position.set(4,7,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-4,right:4,top:5,bottom:-4});sun.shadow.normalBias=.01;scene.add(sun,new T.HemisphereLight(0xdfe8f2,0x8d8676,1));
  const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:0x77756e,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15});
  m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb*=vColor.rgb;')}; // stored as square roots
  const info={},units={};let x=0;for(const kind of ['post','yard','wall'])for(const broken of [false,true]){const u=A.alarmUnit(kind).finish({opaque:m});u.group.position.x=x;x+=1.6;if(broken)u.smash();scene.add(u.group);units[kind+(broken?'X':'')]=u;let n=0;u.group.traverseVisible(o=>{if(o.isMesh)n+=o.geometry.index?o.geometry.index.count/3:0});info[kind+(broken?' wreck':'')]=n}
  units.wallX.group.position.x=x-1.6;const dark=A.alarmUnit('post').finish({opaque:m});dark.glow(0);dark.group.position.x=-1.6;scene.add(dark.group);
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d');sheet.width=w*3;sheet.height=h*2;let n=0;
  for(const [e,a,f] of [[[3,2.2,10],[3,2,0],46],[[2.2,1.65,.8],[1.6,1.3,-.35],48],[[1.1,1.3,.7],[1.6,1.25,-.35],48],[[5.7,1.5,2.2],[4.9,.9,.2],45],[[8.5,1.5,1],[7.7,1.3,0],50],[[-1.2,1.6,1.2],[-.8,1.4,-.4],75]]){cam.fov=f;cam.position.set(...e);cam.updateProjectionMatrix();cam.lookAt(...a);r.render(scene,cam);c.drawImage(r.domElement,n%3*w,(n/3|0)*h);n++}
  return {jpg:sheet.toDataURL('image/jpeg',.9).split(',')[1],info}
 });
 fs.mkdirSync('shots',{recursive:true});fs.writeFileSync('shots/alarm-art.jpg',Buffer.from(jpg,'base64'));console.log('shots/alarm-art.jpg',JSON.stringify(info))
}finally{await browser.close()}

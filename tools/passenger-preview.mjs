// A companion in every seat, without the game: front, his side, Tako's view ahead and to him, ducked under her shot (motorcycle: from behind).
// node tools/passenger-preview.mjs [kind,kind] [type:variant,..]   writes shots/passenger/preview.jpg
import {chromium} from 'playwright';
import fs from 'node:fs';
const kinds=(process.argv[2]||'sedan,taxi,compact,bus,truck,shuttle,sand,green,bike').split(','),people=(process.argv[3]||'captive:0,captive:1,civilian:1,civilian:2,captive:0,captive:1,civilian:3,captive:2,captive:1').split(',');
const TYPE={js:'application/javascript',json:'application/json',jpg:'image/jpeg',png:'image/png',webp:'image/webp',bin:'application/octet-stream'};
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.setDefaultTimeout(300000);p.on('pageerror',e=>console.error(e.message));p.on('console',m=>m.type()==='error'&&console.error(m.text().slice(0,300)));
 await p.route('**/*',r=>{
  const {pathname}=new URL(r.request().url()),ext=pathname.split('.').pop();
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$|^\/assets\/people\/[A-Za-z0-9_]+\.(json|jpg|png|webp|bin)$/.test(pathname)||!fs.existsSync('.'+pathname))return r.abort();
  return r.fulfill({contentType:TYPE[ext],path:'.'+pathname})
 });
 await p.goto('https://seats.invalid/?gym=1');
 const {jpg,info}=await p.evaluate(async({kinds,people})=>{
  const T=await import('./lib/three.module.js'),{buildCar}=await import('./src/vehicles/model.js'),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js'),{create}=await import('./src/actors/index.js'),{hold,seatOf}=await import('./src/vehicles/passenger.js'),{CAR}=await import('./src/vehicles/tune.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1.5,.05,60),w=600,h=400;r.setSize(w,h);r.toneMapping=T.ACESFilmicToneMapping;
  scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xeef2f7,0x8d8676,2.6));const sun=new T.DirectionalLight(0xfff0d8,2.4);sun.position.set(5,6,-4);scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x606268}));road.rotation.x=-Math.PI/2;scene.add(road);
  const A=await create({scene,camera:cam,physics:{raycast:()=>null},gym:true,mats:null});
  const V=(...a)=>new T.Vector3(...a),sheet=document.createElement('canvas'),c=sheet.getContext('2d'),info=[];sheet.width=w*5;sheet.height=h*kinds.length;
  kinds.forEach((kind,row)=>{
   const kit=variants[kind],view=buildCar({},kind),b=new Body({},kit);b.place(V(0,CAR.ride,0),0);b.ridden=true;b.wheels.forEach(k=>k.y=-.24);scene.add(view.root);view.sync(b,1);
   const seat=seatOf({body:b,m:{paint:kind}}),[type,v]=people[row%people.length].split(':'),a=A.spawn(type,{variant:+v}),o=hold(a,seat),eye=V(...(kit?.eye||CAR.eye));eye.y+=CAR.ride;
   a.root.position.set(seat.hip[0],seat.floor,seat.hip[2]);
   const [x]=seat.hip,y=seat.hip[1]+.35,z=seat.hip[2]-.15,draw=(i,duck=0)=>{o.duck=duck;cam.updateMatrixWorld();for(let n=0;n<20;n++)A.update(1/30);r.render(scene,cam);c.drawImage(r.domElement,i*w,row*h)};
   const from=(p,q,fov)=>{cam.fov=fov;cam.position.set(...p);cam.lookAt(...q);cam.updateProjectionMatrix()};
   const look=(yaw,pitch,dx=0,dy=0)=>{cam.fov=75;cam.position.copy(eye);cam.position.x+=dx;cam.position.y+=dy;cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateProjectionMatrix()};
   from([x+2,y+.55,z-1.9],[x,y-.05,z],36);draw(0);from([x+3.1,y+.05,z],[x,y-.05,z],30);draw(1);
   look(0,kit?.bike?-.95:-.08);draw(2);look(-1.25,-.25);draw(3);if(seat.duck){look(-1.35,-.05,.24,.16);draw(4,1)}else{from([x-2.4,y+.5,z+2],[x,y-.15,z-.1],36);draw(4)}
   o.duck=0;for(let n=0;n<20;n++)A.update(1/30);const head=a.world(4,0,.2,0,V());
   info.push([kind,a.key,{top:+head.y.toFixed(2),roof:kit?.roof,headZ:+head.z.toFixed(2),hands:[a.hand(false,V()),a.hand(true,V())].map(q=>q.toArray().map(n=>+n.toFixed(2)))}]);
   a.dispose();scene.remove(view.root)
  });
  return {jpg:sheet.toDataURL('image/jpeg',.88).split(',')[1],info}
 },{kinds,people});
 fs.mkdirSync('shots/passenger',{recursive:true});fs.writeFileSync('shots/passenger/preview.jpg',Buffer.from(jpg,'base64'));for(const l of info)console.log(JSON.stringify(l))
}finally{await browser.close()}

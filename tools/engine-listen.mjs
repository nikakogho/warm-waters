// Records the engines without the game: start, idle, away through the gears, cruise, lift, brake over a kerb, horn, stop.
// node tools/engine-listen.mjs outdir [other sound module]  -> <kind>.wav and spectrum.png
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const out=process.argv[2]||'shots/engines',mod=process.argv[3]||'sound.js',tag=mod==='sound.js'?'':'old-';fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'msedge',headless:true});
try{
 const p=await b.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.module.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();return r.fulfill({contentType:'application/javascript',path:'.'+pathname})});
 await p.goto('https://engines.invalid/');
 const res=await p.evaluate(async mod=>{
  const T=await import('three'),{createSound}=await import('./src/vehicles/'+mod),{Body}=await import('./src/vehicles/body.js'),{variants}=await import('./src/vehicles/transport.js'),{CAR}=await import('./src/vehicles/tune.js');
  const n=new T.Vector3(0,1,0),up=new T.Vector3(0,1,0),LEN=20,SR=44100,all={},sheet=document.createElement('canvas');sheet.width=1200;sheet.height=4*200;const g=sheet.getContext('2d');let row=0;
  for(const [name,kit] of [['scout',undefined],['saloon',variants.sedan],['truck',variants.truck],['motorcycle',variants.bike]]){
   let kerb=1e9;const ph={bvh:{raycastFirst:r=>{const y=r.origin.z<kerb-.5&&r.origin.z>kerb-6?.12:0,t=(r.origin.y-y)/-r.direction.y;return {distance:t,point:r.origin.clone().addScaledVector(r.direction,t),face:{normal:n},faceIndex:0}},shapecast(){}},surfaces:['stone'],surf:[0]};
   const body=new Body(ph,kit);body.place(new T.Vector3(0,CAR.ride,0),0);body.ridden=true;const car={id:name,body,running:false,engine:1,voice:null},ac=new OfflineAudioContext(1,LEN*SR,SR),fake=new Proxy(ac,{get:(t,k)=>k==='state'?'running':typeof t[k]==='function'?t[k].bind(t):t[k]});
   const cam={matrixWorld:new T.Matrix4()},snd=createSound({audio:{mixer:{ac:fake,bus:()=>ac.destination}},camera:cam}),dt=1/50,log=[];
   const frame=t=>{const I=body.in;car.running=t>.6&&t<18.6;I.throttle=t<3?0:t<11?1:t<12.5?.35:t<14.5?0:t<17?-1:0;if(t>12.6&&kerb>1e8)kerb=body.pos.z-3;for(let i=0;i<2;i++)body.step(1/100);const h=t>17.4&&t<18.1;if(h!==!!car.h){car.h=h;snd.horn?.(car,h)}cam.matrixWorld.setPosition(body.pos);snd.update([car],car,dt);log.push([car.voice?.rpm|0,car.voice?.gear||0,+(body.fwd*3.6).toFixed(0)])};
   for(let t=dt;t<LEN-.1;t+=dt)ac.suspend(t).then(()=>{frame(t);ac.resume()});frame(0);
   const y=(await ac.startRendering()).getChannelData(0);
   // spectrum: time to the right, 40 Hz to 6 kHz upwards on a log scale
   const N=2048,W=1200,H=196,bands=98;for(let x=0;x<W;x+=3){const at=Math.floor(x/W*(y.length-N));for(let k=0;k<bands;k++){const f=40*Math.pow(150,k/bands),w=2*Math.PI*f/SR,c=2*Math.cos(w);let s1=0,s2=0;for(let i=0;i<N;i++){const s=y[at+i]*(.5-.5*Math.cos(2*Math.PI*i/N))+c*s1-s2;s2=s1;s1=s}const m=Math.sqrt(Math.max(0,s1*s1+s2*s2-c*s1*s2))/N*4,q=Math.min(1,Math.max(0,(20*Math.log10(m+1e-9)+78)/66));g.fillStyle=`hsl(${250-q*230},85%,${q*62}%)`;g.fillRect(x,row*200+H-(k+1)*2,3,2)}}
   g.fillStyle='#fff';g.font='16px sans-serif';g.fillText(name,8,row*200+18);row++;
   const rms=(a,b)=>{let s=0;for(let i=a*SR|0;i<(b*SR|0);i++)s+=y[i]*y[i];return +(20*Math.log10(Math.sqrt(s/((b-a)*SR))+1e-9)).toFixed(1)};let peak=0;for(const v of y)peak=Math.max(peak,Math.abs(v));
   const q=new Int16Array(y.length);for(let i=0;i<q.length;i++)q[i]=Math.max(-1,Math.min(1,y[i]))*32767;const u=new Uint8Array(q.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));
   all[name]={wav:btoa(s),idle:rms(2,3),pull:rms(5,10),lift:rms(13.4,14.4),peak:+peak.toFixed(2),gears:Math.max(...log.map(l=>l[1])),rpm:Math.max(...log.map(l=>l[0])),end:rms(19.5,19.9)}
  }
  return {all,png:sheet.toDataURL().split(',')[1]}},mod);
 for(const [n,{wav,...r}] of Object.entries(res.all)){const d=Buffer.from(wav,'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(88200,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40);fs.writeFileSync(path.join(out,tag+n+'.wav'),Buffer.concat([h,d]));console.log((tag+n).padEnd(16),JSON.stringify(r))}
 fs.writeFileSync(path.join(out,tag+'spectrum.png'),Buffer.from(res.png,'base64'))
}finally{await b.close()}

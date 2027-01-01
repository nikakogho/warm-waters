// Loading or entering the line starts a fresh warning, beyond the first portal.
import * as T from 'three';
import {TRAIN,buildLineTrain} from './line-train-art.js';
const END=90,WARN=5,L=TRAIN.length/2,W=TRAIN.width/2,H=TRAIN.height;
const TRANSIT=12+(END+TRAIN.length-78)/16,PERIOD=WARN+TRANSIT+7;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const nose=t=>t<4?-90+16*t:t<8?-26+16*(t-4)-.75*(t-4)**2:t<12?26+10*(t-8)+.75*(t-8)**2:78+16*(t-12);
function timetable(s,time){
 const t=clamp(time-WARN,0,TRANSIT),dir=s.direction;
 s.time=time;s.front=dir*nose(t);s.center=s.front-dir*L;s.tail=s.front-dir*2*L;
 s.speed=16-Math.max(0,4-Math.abs(8-t))*1.5;s.braking=t>=4&&t<8;
 s.phase=time<WARN?'warning':time<WARN+TRANSIT?'moving':'clear';
}
function signal(s,x){
 if(!s.active||s.phase==='clear')return 'safe';
 const t=s.time-WARN,along=s.direction*x;
 if(s.direction*s.tail>along+1.9||nose(t+WARN)<along-1.9)return 'safe';
 return nose(t)>=along-1.9?'blocked':'warning';
}
// Relative motion avoids false positives when crossing ahead of the nose.
const axes=['x','y','z'];
function intersect(a,b,x,y,z){
 let lo=0,hi=1;
 for(const k of axes){
  const r=k==='x'?x:k==='y'?y:z,d=b[k]-a[k];
  if(Math.abs(d)<1e-9){if(Math.abs(a[k])>r)return false;continue}
  const u=(-r-a[k])/d,v=(r-a[k])/d;
  lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
  if(lo>hi)return false
 }
 return true
}
const tempA=new T.Vector3(),tempB=new T.Vector3();
export function lineContact(prev,pos,origin,from,to){
 tempA.copy(prev).sub(origin);tempB.copy(pos).sub(origin);
 tempA.x-=from;tempB.x-=to;
 tempA.y-=H/2;tempB.y-=H/2;
 return intersect(tempA,tempB,L+.3,H/2+.16,W+.3)
}
function cover(origin){
 const box=new T.Box3(),ray=new T.Ray(),p=new T.Vector3(),center=new T.Vector3(),half=new T.Vector3(L,(H-.08)/2,W);
 return {
  set(x){
   center.copy(origin);center.x+=x;center.y+=(H+.08)/2;
   box.min.copy(center).sub(half);box.max.copy(center).add(half)
  },
  occludes(a,b){return intersect(tempA.copy(a).sub(center),tempB.copy(b).sub(center),L,half.y,W)},
  raycast(o,d,max){
   ray.set(o,d);
   if(!ray.intersectBox(box,p))return null;
   const distance=p.distanceTo(o);if(distance>max)return null;
   const normal=new T.Vector3();
   for(const k of axes)if(Math.min(Math.abs(p[k]-box.min[k]),Math.abs(p[k]-box.max[k]))<1e-5){
    normal[k]=d[k]>0?-1:1;break
   }
   return {point:p.clone(),normal,distance,surface:'metal'}
  }
 }
}
// The city's SFX bus owns pause, ducking and volume.
function traction(m){
 const a=m.ac,out=a.createStereoPanner();out.connect(m.sfx);
 const nodes=[];
 function tone(type,hz){
  const osc=a.createOscillator(),gain=a.createGain();
  osc.type=type;osc.frequency.value=hz;gain.gain.value=0;
  osc.connect(gain).connect(out);osc.start();nodes.push(osc);
  return {gain:gain.gain,freq:osc.frequency}
 }
 const low=tone('triangle',72),whine=tone('sine',1200),air=tone('sawtooth',334),bell=tone('square',419);
 const set=(p,v)=>p.setTargetAtTime(v,a.currentTime,.04);
 let next=0;
 return {
  stop(){for(const osc of nodes)osc.stop();out.disconnect()},
  update(s,p,x,z){
   if(a.currentTime<next)return;
   next=a.currentTime+.04;
   const t=s.time,dx=clamp(x,s.center-L,s.center+L)-x,d=Math.hypot(dx,z);
   const level=clamp(t/3,0,1)*clamp((WARN+TRANSIT+3-t)/3,0,1)*28/(28+d);
   const pulse=(t>1&&t<1.65)||(t>1.95&&t<2.35)||(t>7&&t<7.52)||(t>11.2&&t<11.57);
   set(out.pan,(Math.cos(p.yaw)*dx+Math.sin(p.yaw)*z)/(d+2));
   set(air.gain,pulse?.085*level:0);set(bell.gain,pulse?.052*level:0);
   set(whine.gain,s.braking?.039*level:0);set(whine.freq,850+s.speed*31);
   set(low.freq,34+s.speed*2.9);set(low.gain,(.108+.035*Math.cos(t*29))*level)
  }
 }
}
// Red cross or green bar. One batch for six overhead signals.
function lamps(origin,scene){
 const group=new T.Group();group.position.copy(origin);scene.add(group);
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),30),dummy=new T.Object3D();
 mesh.name='Live rail signals';group.add(mesh);
 const color=new T.Color(),crossings=[-36,0,36];let n=0;
 function box(x,y,z,w,h,d,c,r=0){
  dummy.position.set(x,y,z);dummy.rotation.z=r;dummy.scale.set(w,h,d);dummy.updateMatrix();
  mesh.setMatrixAt(n,dummy.matrix);mesh.setColorAt(n++,color.setHex(c))
 }
 for(const x of crossings)for(const z of [-2.8,2.8]){
  box(x,4.51,z,.055,2,.055,0x313030);
  box(x,3.44,z,.87,.91,.14,0x131a21);
  box(x,3.44,z,.14,.76,.164,0x18191a,.78);
  box(x,3.44,z,.14,.76,.168,0x18191a,-.78);
  box(x,3.44,z,.13,.66,.172,0x18191a)
 }
 const beam=new T.Mesh(new T.PlaneGeometry(9,2.8,8,4),new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.42
 }));
 const v=beam.geometry.attributes.position,cols=[];
 for(let i=0;i<v.count;i++){
  const b=Math.max(0,1-(v.getX(i)/4.5)**2-(v.getY(i)/1.4)**2);
  cols.push(b,b*.88,b*.61)
 }
 beam.geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 beam.rotation.x=-Math.PI/2;group.add(beam);
 const prior=[];
 return {
  update(s){
   beam.position.set(s.front+s.direction*5,.08,0);
   beam.visible=s.phase==='moving'&&Math.abs(beam.position.x)<88;
   for(let i=0;i<3;i++){
    const aspect=signal(s,crossings[i]),safe=aspect==='safe';
    const red=safe?0x19191a:aspect==='warning'&&Math.floor(s.time*4)%2?0xa00d05:0xff330d;
    if(prior[i]===red)continue;
    prior[i]=red;
    for(const j of [i*10+2,i*10+7]){
     mesh.setColorAt(j,color.setHex(red));mesh.setColorAt(j+1,color);
     mesh.setColorAt(j+2,color.setHex(safe?0x59ffad:0x20191a))
    }
    mesh.instanceColor.needsUpdate=true
   }
  },
  dispose(){
   group.removeFromParent();mesh.dispose();
   for(const m of [mesh,beam]){m.geometry.dispose();m.material.dispose()}
  }
 }
}

export function createLineTrain(g,line,build=buildLineTrain){
 const origin=line.at(0,0,0),s={active:false,direction:1,pass:0},wall=cover(origin),prev=new T.Vector3();
 let model,light,audio,alerted=false;
 timetable(s,0);
 function reset(){
  if(g.physics.lineTrain===wall)g.physics.lineTrain=undefined;
  model?.root.removeFromParent();model?.dispose();light?.dispose();audio?.stop();
  model=light=audio=null;
  s.active=false;s.pass=0;s.direction=1;alerted=false;timetable(s,0)
 }
 function update(dt){
  if(!(dt>0)||g.state!=='playing')return;
  const p=g.player,pos=p.pos,x=pos.x-origin.x,y=pos.y-origin.y,z=pos.z-origin.z;
  if(!p.alive||Math.abs(x)>97||Math.abs(z)>23||y< -2||y>5.4){if(s.active)reset();return}
  // A checkpoint teleport isn't a journey through the space in between.
  if(s.active&&prev.distanceToSquared(pos)>(3+14*dt)**2)reset();
  if(!s.active){
   s.active=true;prev.copy(pos);
   model=build(g);g.scene.add(model.root);light=lamps(origin,g.scene)
  }
  const before=s.center;
  let time=s.time+dt;
  if(time>=PERIOD){time%=PERIOD;s.direction*=-1;s.pass++;alerted=false}
  timetable(s,time);
  const moving=s.phase==='moving';
  model.root.position.copy(origin);model.root.position.x+=s.center;
  model.root.visible=moving;
  if(moving){
   wall.set(s.center);g.physics.lineTrain=wall;
   model.update(dt,s.direction,s.braking,s.speed)
  }else if(g.physics.lineTrain===wall)g.physics.lineTrain=undefined;
  light.update(s);
  if(!audio&&g.audio?.mixer?.ac?.state==='running')audio=traction(g.audio.mixer);
  audio?.update(s,p,x,z);
  if(!alerted&&Math.abs(z)<5&&signal(s,x)==='warning'){
   g.ui?.toast?.('Train approaching · Get clear of the rails','warn');
   alerted=true
  }
  if(moving&&Math.abs(x)<=72.5&&lineContact(prev,pos,origin,before,s.center)){
   p.damage(1000,{type:'train',from:line.at(s.front,0,1)})
  }
  prev.copy(pos)
 }
 return {state:s,update,reset,dispose:reset,crossing:x=>signal(s,x)}
}

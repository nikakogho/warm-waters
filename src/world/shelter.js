import {broadcastSource} from '../audio/recordings.js';
// Brings the bunker (bunker.js) to life in a world that has a surface above it: doors, lamps, cameras and the man who watches them, loudspeakers, power, padlock, plan.
// Used by the sandbox (stubs/bunker.js, ?gym=bunker) and by the Vera Park map (vera.js). g(x,z): height of the ground; the hatch itself is always at GRASS.
import * as THREE from 'three';
import {hash} from './geo.js';import {alarmUnit} from './alarm-art.js';
import {L} from './textures.js';import {Batch} from './batch.js';import {bunker,GRASS,DOORS} from './bunker.js';import {RoomBatch,createCull} from './bunkercull.js';import {Scans} from './scans.js';import {bunkerMarks,PLATE_ON} from './bunker-art.js';import {wallPlan} from './bunkerplan.js';import {doors} from './doors.js';import {bunkerLight} from './bunkerlight.js';import {bunkerSound} from './bunkersound.js';import {torches} from './torch.js';import {cameras} from './cameras.js';import {createWatch} from '../ai/watch.js';import {broadcast,commotion} from './broadcast.js';import {pierce} from './interior.js';
const Y=GRASS;
// a small building with walls that have openings: [edge n e s w, from, to, y0, y1]; Y: its floor
export function hutBuilder(B,C){
 const hut=(Y,x0,z0,x1,z1,h,lay,col,holes,skin=L.plasterWorn)=>{const t=.2;for(const[k,a,b]of[['n',[x1,z0],[x0,z0]],['w',[x0,z0],[x0,z1]],['s',[x0,z1],[x1,z1]],['e',[x1,z1],[x1,z0]]]){const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,H=holes.filter(q=>q[0]===k).map(q=>q.slice(1)),F=(u,y,o)=>[a[0]+dx*u+dz*o,Y+y,a[1]+dz*u-dx*o];
   pierce(0,len,0,h,H,(p,q,r,s)=>{B.quad(F(...p,0),F(...q,0),F(...r,0),F(...s,0),lay,col,{ao:[.75,.75,1,1]});C.quad('plaster',F(...p,0),F(...q,0),F(...r,0),F(...s,0));const i=v=>[Math.min(len-t,Math.max(t,v[0])),v[1]],m=[i(q),i(p),i(s),i(r)];if(m[0][0]-m[1][0]>.01){B.quad(...m.map(v=>F(...v,-t)),skin,0xc8c4b0,{ao:[.6,.6,.8,.8]});C.quad('plaster',...m.map(v=>F(...v,-t)))}});
   for(const[u0,u1,y0,y1]of H)for(const[u,y,su,sy]of[[u0-.04,y0,.08,y1-y0],[u1+.04,y0,.08,y1-y0],[(u0+u1)/2,y1,u1-u0+.16,.08],...(y0>.1?[[(u0+u1)/2,y0-.08,u1-u0+.16,.08]]:[])]){const p=F(u,y,-t/2);const along=Math.abs(dx)>.5;B.box(p[0],p[1],p[2],along?su:t+.06,sy,along?t+.06:su,L.woodTrim,0x7a8a80,{skip:''});if(sy<.2||su<.2)C.box(y>=1.9?'ceiling':'wood',p[0],p[1],p[2],along?su:t+.02,sy,along?t+.02:su)}}
  B.box((x0+x1)/2,Y+h,(z0+z1)/2,x1-x0+.5,.16,z1-z0+.5,L.metal,0x6a6e68,{skip:''});C.box('ceiling',(x0+x1)/2,Y+h,(z0+z1)/2,x1-x0+.5,.16,z1-z0+.5)};
 return hut}
// Everything that has to be there before the world's batch and colliders are closed.
export function shelter(ctx,G,B,C,{scan,g,cable=[-40.8,10.6]}){const{scene,bus}=ctx,V=(x,z,y=g(x,z))=>new THREE.Vector3(x,y,z),b=(x,z,y=0)=>V(x,z,y),hut=hutBuilder(B,C),hy=g(-95.8,-.8);
 const RB=new RoomBatch(),scans=new Scans(ctx),data=bunker({...G,scan:scans},RB,C,{at:[0,0,0]}),hatch={id:'hatch',x:3.7,y:Y,z:19.2,w:.9,h:1.2,kind:'mesh',start:'locked',wheel:0,alongX:false,side:-1,out:0},D=doors(ctx,G,C,[...data.doors,hatch],data.holes);
 // the guard hut: desk along the north wall, two monitors, telephone
 hut(hy,-97.8,-2.8,-93.8,1.2,2.7,L.woodTrim,0x8fa08c,[['e',1.4,2.5,0,2.1],['s',1,3,1,2]],L.planks);
 B.box(-95.8,hy+.74,-2.2,2.6,.05,.75,L.planks,0x9a7a54,{skip:''});for(const x of[-97,-94.6])B.box(x,hy,-2.2,.06,.74,.7,L.metal,0x3a3c38,{skip:''});C.box('wood',-95.8,hy,-2.2,2.6,.79,.75);for(const x of[-96.2,-95.55])B.box(x,hy+.79,-2.38,.5,.42,.34,L.metal,0x3a3c3a,{skip:''});B.box(-94.8,hy+.79,-2.1,.24,.1,.2,L.metal,0x8a2a1c,{skip:''});
 {const[x,z]=cable,y=g(x,z);B.box(x,y,z,.7,1.25,.35,L.metal,0x6f7a70,{skip:'b'});C.box('metal',x,y,z,.7,1.25,.35)} // cable box: 2 m off the path
 B.box(-8.68,Y+3.05,16.7,.24,.05,.05,L.metal,0x5a5c56,{skip:''}); // arm of the first camera, on the bar
 const yaw=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)),S=(id,type,x,z,tx,tz,y=g(x,z),o={})=>({id,type,pos:V(x,z,y),yaw:yaw(x,z,tx,tz),...o});
 const below=[S('duty','rifleman',-11.4,15.5,-11.5,18,0),S('sleeper','rifleman',-10.8,10.4,-11,8,0,{asleep:true}),S('stores','rifleman',-22.5,24.8,-21.5,21,0),S('green','rifleman',-54.5,19.1,-70,19.1,0,{torch:true,patrol:[b(-52,19.1),b(-83,19.1)]}),
  S('yellow','rifleman',-67.9,30,-67.9,40,0,{torch:true,patrol:[b(-67.9,28),b(-67.9,58),b(-36,63.1)]}),S('firstaid','rifleman',-55.4,49.4,-53.5,50,0),S('engineer','rifleman',-19,71.4,-19,76,-1.5,{patrol:[b(-19,71.6,-1.5),b(-13.4,76.6,-1.5),b(-24.6,75.6,-1.5)]}),
  S('control1','rifleman',-20.4,45.6,-19,45.6,0),S('control2','rifleman',-23.8,49.4,-22,51.6,0),S('beige','rifleman',-9.5,53.1,-26,53.1,0,{patrol:[b(-4,53.1),b(-26,53.1)]}),S('officer','officer',-17.4,56.8,-19,57.6,0)];
 const alarms=[{id:'alarmHut',pos:V(-92.9,2.4),yaw:-Math.PI/2},{id:'alarmDuty',pos:b(-9.4,16.6),yaw:Math.PI/2},{id:'alarmControl',pos:b(-17.2,50.4),yaw:Math.PI}];
 const markers={alarms,cameras:[{id:'cam1',pos:V(-8.45,16.7,Y+3.2),yaw:-1.18,pitch:-.18,fov:50,range:30},{id:'cam2',pos:V(21.2,9.2,Y+4),yaw:2.09,pitch:-.17,fov:40,range:30,swing:{to:-1.396,rest:[3,3],move:8}}],
  watch:{guard:'monitor',seat:V(-95.8,-1.3,hy),yaw:0,hut:V(-95.2,-.2,hy),window:V(-95.8,3.3),alarm:'alarmHut',cable:{pos:V(...cable)}},power:{switch:data.hot.switch.clone().setY(0),sector:1}};
 return{data,D,hut,hy,below,markers,spawn:S,scans,
  // the scans' files; before open()
  async load(){await scans.finish(scene);for(const s of scans.sets)for(const l of s.meshes)for(const m of l)m.name='b:'+m.name},
 // The rest, once meshes can be added. boxes: which alarms get a small wall box here; clock: state of the tape desk; hooks: {desk(), mapped()}
 open(mats,{boxes=alarms,desk=()=>{},onMap=()=>{},ring=()=>{},horns=[],below=()=>(ctx.world?.under?.()||0)>.02}={}){
 // still water: thin dark sheets that throw the lamps back. Fully below ground, so nothing of the park needs them
 const pc=document.createElement('canvas');pc.width=pc.height=128;{const c=pc.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,128,128);c.filter='blur(7px)';c.fillStyle='#fff';c.beginPath();for(let k=0;k<=40;k++){const a=k/40*6.2832,r=44+7*Math.sin(a*3+1)+5*Math.sin(a*5+4);c.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}c.fill()}
 const pa=new THREE.CanvasTexture(pc),sheet={color:0x0d100f,roughness:.07,metalness:0,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1},flood=new THREE.MeshStandardMaterial(sheet),pm=new THREE.MeshStandardMaterial({...sheet,opacity:.62,alphaMap:pa}),pg=new THREE.Group();pg.name='puddles';const cull=createCull(ctx,data,D);for(const m of RB.build(scene,mats))cull.mesh(m);for(const[h,r]of data.scans)cull.add(r,v=>{h.visible=v});for(const d of D.list){const q=DOORS.find(o=>o[0]===d.id);if(q)cull.add(q[1]+'+'+q[2],v=>{d.g.visible=v})}
 for(const[x0,z0,x1,z1,y,k,room]of data.puddles){const n=k>=1?1:Math.max(2,Math.round((x1-x0)*(z1-z0)*k*.22));for(let i=0;i<n;i++){const a=hash(i+x0*7|0,z0*5|0),b=hash(z0*9|0,i+x1|0),r=.35+hash(i,x0|0)*.75,m=new THREE.Mesh(k>=1?new THREE.PlaneGeometry(x1-x0,z1-z0):new THREE.PlaneGeometry(2.3,2.3),k>=1?flood:pm);m.rotation.x=-Math.PI/2;m.renderOrder=1;if(k>=1)m.position.set((x0+x1)/2,y,(z0+z1)/2);else{const l=x1-x0>=z1-z0,s=l?[r*1.7,Math.min(r,(z1-z0)/2)]:[Math.min(r,(x1-x0)/2),r*1.7];m.scale.set(s[0],s[1],1);m.position.set(x0+s[0]+a*Math.max(0,x1-x0-2*s[0]),y+i*.0004,z0+s[1]+b*Math.max(0,z1-z0-2*s[1]))}pg.add(m);cull.add(room,v=>{m.visible=v})}}scene.add(pg);
 // Failed circuits in the west gallery and south return. Keep the control room, entrance and red battery lights.
 for(const l of data.lamps){
  const {x,z}=l.pos;
  if(l.kind==='cage'&&((x<-47&&x>-53&&z<20)||(x<-45&&x>-54&&z>61)))l.power=0;
 }
 const light=bunkerLight(ctx,data,{vols:[{min:V(-93,15,-2.5),max:V(14,23,34.5),when:p=>p.x>.85&&p.x<4&&p.z>17&&p.z<21.5||p.y>7},{min:V(-93,1,-2.5),max:V(98,84,4.5)}],grass:GRASS,sky:[{pos:V(3.4,19.2,25.3),power:9,reach:9}]});light.glass(mats,cull);
 const units=boxes.map(al=>{const u=alarmUnit('wall').finish(mats);u.group.position.copy(al.pos);u.group.rotation.y=al.yaw+(al.id==='alarmDuty'?Math.PI:0);/* its yaw looks at the wall */scene.add(u.group);return[al.id,u]});
 // the padlock on its hasp; gone once it is broken
 const pad=new THREE.Group(),pb=new Batch({chunk:0,name:'padlock'});pb.box(0,-.05,0,.035,.075,.075,L.metalWorn,0xc8b070,{skip:''});for(const z of[-.024,.024])pb.box(0,.02,z,.012,.05,.012,L.metalWorn,0xd0d0c8,{skip:''});pb.box(0,.06,0,.012,.012,.06,L.metalWorn,0xd0d0c8,{skip:''});pb.box(-.03,.02,-.02,.012,.05,.2,L.metal,0x7a6a5a,{skip:''});for(const m of pb.build(null,mats)){m.matrixAutoUpdate=true;pad.add(m)}pad.scale.setScalar(1.75);pad.position.copy(data.hatch.lock);scene.add(pad);
 const watchCams=cameras(ctx,markers.cameras,{screens:[{pos:V(-96.2,-2.205,hy+1.0),yaw:0,w:.42},{pos:V(-95.55,-2.205,hy+1.0),yaw:0,w:.42}]});watchCams.build(mats);
 const cast=broadcast(ctx,{src:broadcastSource,desk:data.hot.mic,horns:[b(-14,18.4,2.2),b(-56,18.4,2.2),b(-67.2,48,2.2),b(-20,52.4,2.2),{pos:V(-8.6,16.6,Y+3),street:true},{pos:V(-93.6,1.4,hy+3),street:true},{pos:V(21.6,9.2,Y+5),street:true},...horns]}),noise=commotion(ctx,cast,{radio:b(-15.4,59.6,1.2),above:V(30,-20,Y),above2:V(-30,40,Y),duty:b(-12.7,15,1),tunnel:b(-28,66,.3),corridor:b(-24,53.1,.2),door:b(-17.5,54.2,1.2)}),torch=torches(ctx),watch=createWatch(ctx,watchCams);
 const plan=wallPlan(b(-5.4,20.17,1.02));scene.add(plan);
 // painted marks on the walls, and an enamel plate high on the corridor side of each named door
 const marks=bunkerMarks();{const by=new Map();for(const q of data.decals){const r=q[9];by.has(r)?by.get(r).push(q):by.set(r,[q])}for(const[r,l]of by){const m=marks.mesh(l);m.name='marks';scene.add(m);cull.add(r,v=>{m.visible=v})}}for(const d of D.list){const i=PLATE_ON[d.id];if(i===undefined)continue;const q=data.doors.find(o=>o.id===d.id),c=data.rooms[/^(C|V|S)/.test(q.a)?q.a:q.b],s=d.alongX?((c[1]+c[3])/2>d.z?1:-1):((c[0]+c[2])/2>d.x?1:-1),m=marks.mesh([['plate'+i,d.w/2,1.7,s*.055,s>0?0:Math.PI,.27,.108]]);d.g.add(m)}
 // what is drawn is settled last, when the camera already stands where the picture is taken from
 const pre=scene.onBeforeRender;scene.onBeforeRender=function(...a){pre?.apply(this,a);cull.update(below());scans.update()};
 let mapped=false,valve=false,dying=0;const power={get on(){return light.on},cut(how='switch'){if(!light.on)return;light.power(false);ctx.audio?.playAt?.('power_down',data.hot.diesel[0],{occlude:false});bus.emit('power:cut',{by:how})},restore(by='player'){if(light.on||valve)return false;light.power(true);ctx.audio?.playAt?.('power_up',data.hot.diesel[0],{occlude:false});bus.emit('power:on',{by});return true}};
 const lockT={p:data.hatch.lock,r:.2,hit:()=>breakLock('shot')},hold=t=>({hold:t,once:false,blind:true});
 function breakLock(how){const d=D.get('hatch');if(!d.locked)return false;d.locked=false;ctx.audio?.playAt?.('lock_snap',data.hatch.lock);const r={wrench:5,kick:18,shot:0}[how];if(r)ctx.player.makeNoise(r,'lock',data.hatch.lock.clone());bus.emit('hatch:broken',{how});D.set(d,true,{quiet:how==='wrench'});return true}
 const bunkerApi={get mapped(){return mapped},data,doors:D,cull,light,power,cams:watchCams,watch,cast,breakLock,get valve(){return valve}};
 return{light,cull,cast,noise,torch,watch,watchCams,plan,power,breakLock,padlock:pad,api:bunkerApi,ambience:bunkerSound(ctx,data,{on:()=>light.on}),get mapped(){return mapped},
  init(){for(const[id,u]of units)ctx.world.addAlarm?.(id,u);light.init();cast.load();ctx.torch=torch;
   bus.on('player:melee',({pos})=>{if(D.get('hatch').locked&&pos.distanceTo(data.hatch.pos)<1.5)breakLock('kick')});
   bus.on('explosion',({pos})=>{if(data.hot.diesel.some(q=>q.distanceTo(pos)<5)){valve=true;power.cut('explosion')}if(pos.distanceTo(data.hatch.pos)<3)breakLock('shot')});
   bus.on('power:switch',({on,by})=>on?power.restore(by):power.cut('switch'));
   bus.on('reset',()=>{const P=ctx.player;watchCams.arm();ctx.weapons.ball?.traps?.push(lockT);D.offer();watch.reset();ring(P);
    const add=o=>P.addInteractable({kind:'job',radius:1.7,...o});
    add({id:'lock',pos:data.hatch.lock.clone().setY(Y-.4),text:'Break the lock',...hold(2.5),enabled:()=>D.get('hatch').locked&&P.pos.x>3.7,onUse:()=>breakLock('wrench')});
    add({id:'plan',pos:b(-5.4,19.9),text:'Take the evacuation plan',enabled:()=>!mapped,onUse:()=>{mapped=true;onMap();plan.visible=false;ctx.audio?.play?.('ui_page')}});
    add({id:'cable',pos:V(cable[0],cable[1]-.2),text:'Cut the camera cable',...hold(2),enabled:()=>!watchCams.list.some(k=>k.cut),onUse:()=>{ctx.audio?.playAt?.('wire_cut',V(cable[0],cable[1]-.2,g(...cable)+1));watchCams.cut()}});
    add({id:'mainoff',pos:b(-37.6,77.8),text:'Throw the main switch',...hold(.6),enabled:()=>light.on,onUse:()=>power.cut('switch')});
    add({id:'mainon',pos:b(-37.6,77.8),text:'Switch the power back on',...hold(.6),enabled:()=>!light.on&&!valve,onUse:()=>power.restore('player')});
    add({id:'maindead',pos:b(-37.6,77.8),text:'Dead',deny:'No current: the engine is off',enabled:()=>!light.on&&valve,onUse(){}});
    add({id:'valve',pos:b(-23.7,76.9,-1.5),text:'Shut the fuel valve',...hold(1.5),enabled:()=>!valve,onUse:()=>{valve=true;dying=4}});
    add({id:'valve2',pos:b(-23.7,76.9,-1.5),text:'Open the fuel valve',...hold(1.5),enabled:()=>valve,onUse:()=>{valve=false;dying=0;if(!light.on)power.restore('player')}});
    add({id:'desk',pos:b(-19.2,57.3),text:'Play the tape over the loudspeakers',...hold(1.5),enabled:()=>light.on&&!cast.playing&&desk('can')!==false,onUse:()=>desk('play')===true||cast.play()});
    add({id:'desk0',pos:b(-19.2,57.3),text:'Dead',deny:'The desk has no power',enabled:()=>!light.on,onUse(){}})})},
  // for checkpoints: what the player has changed down there
  snapshot:()=>({doors:D.list.map(d=>[d.id,!!d.open,!!d.locked]),power:light.on,valve,mapped,cut:watchCams.list.some(k=>k.cut),dead:watchCams.list.filter(k=>k.dead).map(k=>k.id)}),
  restore(s){if(!s)return;for(const[id,open,locked]of s.doors){const d=D.get(id);if(!d)continue;d.locked=locked;if(!!d.open!==open)D.set(d,open,{quiet:true})}if(!s.power)light.power(false,true);valve=s.valve;if(s.mapped){mapped=true;plan.visible=false}if(s.cut)watchCams.cut();for(const id of s.dead){const k=watchCams.get(id);k.dead=true;k.head.rotation.x=-.75}},
  reset(){valve=mapped=false;plan.visible=true;dying=0;light.reset();D.reset();watchCams.reset();torch.reset()},
  update(dt,raw,under){if(dying>0&&(dying-=dt)<=0)power.cut('valve');plan.visible=!mapped&&cull.seen.has('C1');pad.visible=D.get('hatch').locked;D.update(dt);light.update(dt);watchCams.update(dt);watch.update(dt);cast.update(raw);noise.update(dt);torch.update(dt)},
  lateUpdate(dt,raw){torch.lateUpdate(raw)}}}}}

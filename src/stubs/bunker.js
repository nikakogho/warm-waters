// Bunker sandbox: a flat piece of park (hut, bar, low concrete box, two cameras) with the Vera bunker straight below it. ?gym=bunker
// Real player, weapons, soldiers, sound and screens; no map of the park and no mission. Start it with: node tools/bunker.mjs --play
import * as THREE from 'three';
import {FX,hash} from '../world/geo.js';import {buildTextures,L} from '../world/textures.js';import {makeMaterials} from '../world/material.js';import {Batch,Colliders} from '../world/batch.js';import {Scans} from '../world/scans.js';import {Lod} from '../world/lod.js';import {kit} from '../world/kit.js';import {plants} from '../world/nature.js';import {leafTime} from '../core/props.js';
import {bunker,GRASS} from '../world/bunker.js';import {doors} from '../world/doors.js';import {bunkerLight} from '../world/bunkerlight.js';import {bunkerSound} from '../world/bunkersound.js';import {torches} from '../world/torch.js';import {cameras} from '../world/cameras.js';import {createWatch} from '../ai/watch.js';import {broadcast,commotion} from '../world/broadcast.js';import {pierce} from '../world/interior.js';
const Y=GRASS,X0=-128,X1=124,Z0=-40,Z1=60;
export async function create(ctx){const{scene,renderer,bus}=ctx,V=(x,z,y=Y)=>new THREE.Vector3(x,y,z),ground=()=>Y;
 const nx=FX.x1-FX.x0+1,nz=FX.z1-FX.z0+1,G={nx,nz,H:new Float32Array(nx*nz).fill(Y),near:new Float32Array(nx*nz).fill(9),sd:new Float32Array(nx*nz).fill(9),ground,heightAt:ground,coverPts:[],noTree:[],hides:[],bldAt:()=>null,streamDist:()=>99,roadDist:()=>99,deep:0};
 const mats=makeMaterials(await buildTextures(renderer),ctx,G),B=new Batch({chunk:40}),C=new Colliders(),scan=G.scan=new Scans(ctx),K=kit(G,B,C),W=plants(G,B,C);
 // ---- grass and paths, with a hole where the box stands
 const PATH=[[9.2,13.2],[-6.8,11.2],[-90.8,5.2],[-115.8,-4.8]],near=(x,z)=>{let m=99;for(let i=0;i<3;i++){const[a,b]=PATH[i],[c,d]=PATH[i+1],l=(c-a)**2+(d-b)**2,t=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/l));m=Math.min(m,Math.hypot(x-a-t*(c-a),z-b-t*(d-b)))}return m};
 const tile=(a,b,c,d)=>{const p=near((a+c)/2,(b+d)/2)<1.6,s=p||hash(a|0,b|0)>.86;const q=[[a,Y,d],[c,Y,d],[c,Y,b],[a,Y,b]];B.quad(...q,p?L.gravel:s?L.dirt:L.grass,p?0xd0c6b0:s?0xc8bca0:0xb8c08c,{nrm:q.map(()=>[0,1,0]),uv:q.flatMap(v=>[v[0]/3,-v[2]/3])});C.quad(p||s?'dirt':'grass',...q)};
 for(let z=Z0-12;z<Z1+12;z+=2)for(let x=X0-12;x<X1+12;x+=2)if(!(x>=0&&x<4&&z>=16&&z<22))tile(x,z,x+2,z+2);tile(0,16,.7,22);tile(.7,16,3.7,17.8);tile(.7,20.8,3.7,22);tile(3.7,16,4,22);
 // ---- the bunker
 const data=bunker(G,B,C,{at:[0,0,0]}),hatch={id:'hatch',x:3.7,y:Y,z:19.2,w:.9,h:1.2,kind:'mesh',start:'locked',wheel:0,alongX:false,side:-1,out:0},D=doors(ctx,G,C,[...data.doors,hatch]);
 // ---- a small building with walls that have openings: [edge n e s w, from, to, y0, y1]
 const hut=(x0,z0,x1,z1,h,lay,col,holes,skin=L.plasterWorn)=>{const t=.2;for(const[k,a,b]of[['n',[x1,z0],[x0,z0]],['w',[x0,z0],[x0,z1]],['s',[x0,z1],[x1,z1]],['e',[x1,z1],[x1,z0]]]){const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,H=holes.filter(q=>q[0]===k).map(q=>q.slice(1)),F=(u,y,o)=>[a[0]+dx*u+dz*o,Y+y,a[1]+dz*u-dx*o];
   pierce(0,len,0,h,H,(p,q,r,s)=>{B.quad(F(...p,0),F(...q,0),F(...r,0),F(...s,0),lay,col,{ao:[.75,.75,1,1]});C.quad('plaster',F(...p,0),F(...q,0),F(...r,0),F(...s,0));const i=v=>[Math.min(len-t,Math.max(t,v[0])),v[1]],m=[i(q),i(p),i(s),i(r)];if(m[0][0]-m[1][0]>.01){B.quad(...m.map(v=>F(...v,-t)),skin,0xc8c4b0,{ao:[.6,.6,.8,.8]});C.quad('plaster',...m.map(v=>F(...v,-t)))}});
   for(const[u0,u1,y0,y1]of H)for(const[u,y,su,sy]of[[u0-.04,y0,.08,y1-y0],[u1+.04,y0,.08,y1-y0],[(u0+u1)/2,y1,u1-u0+.16,.08],...(y0>.1?[[(u0+u1)/2,y0-.08,u1-u0+.16,.08]]:[])]){const p=F(u,y,-t/2);const along=Math.abs(dx)>.5;B.box(p[0],p[1],p[2],along?su:t+.06,sy,along?t+.06:su,L.woodTrim,0x7a8a80,{skip:''});if(sy<.2||su<.2)C.box(y>=1.9?'ceiling':'wood',p[0],p[1],p[2],along?su:t+.02,sy,along?t+.02:su)}}
  B.box((x0+x1)/2,Y+h,(z0+z1)/2,x1-x0+.5,.16,z1-z0+.5,L.metal,0x6a6e68,{skip:''});C.box('ceiling',(x0+x1)/2,Y+h,(z0+z1)/2,x1-x0+.5,.16,z1-z0+.5)};
 hut(-97.8,-2.8,-93.8,1.2,2.7,L.woodTrim,0x8fa08c,[['e',1.4,2.5,0,2.1],['s',1,3,1,2]],L.planks);
 hut(-20.8,16.2,-8.8,25.2,3.4,L.plaster,0xd8c8a4,[['w',2,3.4,0,2.2],['w',4.6,7.8,.9,2.3],['s',2,4,1,2.2],['s',7.5,9.5,1,2.2],['n',2,4,1,2.2]]);B.box(-22.4,Y+2.7,20.7,3,.07,8,L.cloth,0x8a4a3a,{skip:''});for(const z of[17,24.4]){B.box(-23.7,Y,z,.08,2.7,.08,L.metal,0x5a5a54,{skip:''});C.box('metal',-23.7,Y,z,.1,2.7,.1)}
 B.box(-15,Y,19.6,4.6,1.1,.6,L.planks,0x8a6a48,{skip:'b'});C.box('wood',-15,Y,19.6,4.6,1.1,.6);scan.put('painted_wooden_table',-18.2,Y,21.6,.2,.76);C.box('wood',-18.2,Y,21.6,1.1,.75,.7);scan.put('plastic_monobloc_chair_01',-17.2,Y,22.2,-1,1);
 // the hut: desk along the north wall, two monitors, telephone, chair
 B.box(-95.8,Y+.74,-2.2,2.6,.05,.75,L.planks,0x9a7a54,{skip:''});for(const x of[-97,-94.6])B.box(x,Y,-2.2,.06,.74,.7,L.metal,0x3a3c38,{skip:''});C.box('wood',-95.8,Y,-2.2,2.6,.79,.75);for(const x of[-96.2,-95.55])B.box(x,Y+.79,-2.38,.5,.42,.34,L.metal,0x3a3c3a,{skip:''});B.box(-94.8,Y+.79,-2.1,.24,.1,.2,L.metal,0x8a2a1c,{skip:''});
 // ---- yard: things to hide behind
 const block=(x,z,sx,h,sz,ry=0,lay=L.brick,c=0xd8c0a8,s='brick')=>{B.box(x,Y-.2,z,sx,h+.2,sz,lay,c,{ry,ao:.7});C.box(s,x,Y-.2,z,sx,h+.2,sz,ry)};
 block(-3.6,28.5,7,1.1,.35);block(-10,31,.35,1.1,6);block(12,27,6,1,.35,.3);block(-34,3.4,10,1.2,.4);block(-58,14,.4,1.2,9);block(-74,-3,8,1.2,.4,.1);block(-104,8,.4,1.2,6);block(16,20,.4,.9,5);
 // bin store and gas bottles beside the box, so that it passes for a vent
 for(const[x,z]of[[-1.9,15.2],[-.8,15.2]])scan.put('metal_trash_can',x,Y,z,x,1);C.box('metal',-1.35,Y,15.2,1.7,.9,.6);for(const x of[-1.5,-1.12])C.cyl('metal',x,Y,21.6,.16,1.2,6),B.cyl(x,Y,21.6,.15,1.15,10,L.metal,0xa83a2a);
 for(const[x,z]of[[-.6,17],[-.7,18.6],[-.6,20.2],[1.6,23],[3.4,23.4],[-5.4,29.6],[-1.6,29.4],[8.4,26.2],[-30,4.6],[-46,2.4],[-60,18],[-80,-4.6],[-88,-6],[18,24],[6,31],[-22,34],[-26,28],[-105.4,5]])W.shrub(x,z,.8+hash(x|0,z|0)*.35);
 for(let i=0;i<130;i++){const x=X0+hash(i,1)*(X1-X0),z=Z0+hash(i,2)*(Z1-Z0);if(near(x,z)>3&&Math.hypot(x-2,z-19)>5&&!(x>-23&&x<-7&&z>14&&z<27)&&!(x>-99&&x<-92&&z>-4&&z<3))i%4?W.tuft(x,z,.5,[.7,.7,.45]):W.shrub(x,z,.5)}
 for(const[x,z,s]of[[-28,12.5,.45],[-52,-6,.5],[-66,22,.45],[-84,20,.5],[-40,36,.5],[-12,-8,.5],[14,-10,.45],[34,22,.5],[60,4,.45],[84,34,.5],[24,44,.45],[-108,30,.5]]){scan.put('jacaranda_tree',x,Y-.05,z,x,s);C.cyl('wood',x,Y-.3,z,.28,4,6)}
 K.lamp(21.6,9.2,0);block(-60,-0+46,3.2,.5,3.2,0,L.concrete,0xb0aca0,'stone');K.table(-7,45,.3);
 B.box(-40.8,Y,10.6,.7,1.25,.35,L.metal,0x6f7a70,{skip:'b'});C.box('metal',-40.8,Y,10.6,.7,1.25,.35); // cable box: 2 m off the path
 {const y=Y+3.05;B.box(-8.68,y,16.7,.24,.05,.05,L.metal,0x5a5c56,{skip:''})}
 C.walls('stone',[[X0+1,Z0+1],[X1-1,Z0+1],[X1-1,Z1-1],[X0+1,Z1-1]],Y-4,Y+40);
 const lod=new Lod(ctx,mats),built=B.build(scene,mats);lod.add(built);await scan.finish(scene);D.finish(mats);
 const sun=new THREE.DirectionalLight(0xffd2a0,3.2);sun.position.set(170,72,105);sun.castShadow=true;scene.add(sun,sun.target);const hemi=new THREE.HemisphereLight(0xbcd0e8,0x8a6a4a,1.5);scene.add(hemi);
 // still water: thin dark sheets that throw the lamps back. Fully below ground, so nothing of the park needs them
 const pc=document.createElement('canvas');pc.width=pc.height=128;{const c=pc.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,128,128);c.filter='blur(7px)';c.fillStyle='#fff';c.beginPath();for(let k=0;k<=40;k++){const a=k/40*6.2832,r=44+7*Math.sin(a*3+1)+5*Math.sin(a*5+4);c.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}c.fill()}
 const pa=new THREE.CanvasTexture(pc),sheet={color:0x0d100f,roughness:.07,metalness:0,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1},flood=new THREE.MeshStandardMaterial(sheet),pm=new THREE.MeshStandardMaterial({...sheet,opacity:.62,alphaMap:pa}),pg=new THREE.Group();pg.name='puddles';for(const[x0,z0,x1,z1,y,k]of data.puddles){const n=k>=1?1:Math.max(2,Math.round((x1-x0)*(z1-z0)*k*.22));for(let i=0;i<n;i++){const a=hash(i+x0*7|0,z0*5|0),b=hash(z0*9|0,i+x1|0),r=.35+hash(i,x0|0)*.75,m=new THREE.Mesh(k>=1?new THREE.PlaneGeometry(x1-x0,z1-z0):new THREE.PlaneGeometry(2.3,2.3),k>=1?flood:pm);m.rotation.x=-Math.PI/2;m.renderOrder=1;if(k>=1)m.position.set((x0+x1)/2,y,(z0+z1)/2);else{const l=x1-x0>=z1-z0,s=l?[r*1.7,Math.min(r,(z1-z0)/2)]:[Math.min(r,(x1-x0)/2),r*1.7];m.scale.set(s[0],s[1],1);m.position.set(x0+s[0]+a*Math.max(0,x1-x0-2*s[0]),y+i*.0004,z0+s[1]+b*Math.max(0,z1-z0-2*s[1]))}pg.add(m)}}scene.add(pg);
 const light=bunkerLight(ctx,data,{min:V(-4,2,-2.5),max:V(96,34,28),grass:GRASS,sky:[{pos:V(3.4,19.2,25.3),power:9,reach:9}]});light.glass(mats);
 // ---- markers. Two places that are not joined for soldiers: the park (sector 0) and the bunker (sector 1)
 const yaw=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)),S=(id,type,x,z,tx,tz,y=Y,o={})=>({id,type,pos:V(x,z,y),yaw:yaw(x,z,tx,tz),...o}),b=(x,z,y=0)=>V(x,z,y);
 const spawns=[S('walk1','rifleman',9.2,13.2,-7,11),S('walk2','rifleman',-115.8,-4.8,-90,5),S('monitor','rifleman',-95.8,-1.3,-95.8,-3),S('bar','rifleman',-18.9,20.4,-22,20.4),S('fountain1','rifleman',-104,46,-90,40),S('fountain2','rifleman',-107,49,-100,44),S('lookout','rifleman',112,34,90,30),
  S('duty','rifleman',13.6,15.5,13.5,18,0),S('sleeper','rifleman',14.2,10.4,14,8,0,{asleep:true}),S('control1','rifleman',22.6,11.6,24,11.6,0),S('control2','rifleman',19.2,15.4,21,17.6,0),S('yellow','rifleman',12,5.1,20,5.1,0,{torch:true,patrol:[b(12,5.1),b(53,5.1)]}),S('stores','rifleman',39.6,13.4,38.5,17,0),S('engineer','rifleman',45,25.4,45,30,-1.5,{patrol:[b(45,25.6,-1.5),b(50.6,30.6,-1.5),b(39.4,29.6,-1.5)]}),S('firstaid','rifleman',43.4,5,44.5,5.2,0),S('officer','officer',30.4,15.4,32,14.6,0)];
 const M={playerSpawn:{pos:V(-6,46),yaw:.05},extraction:{pos:V(-6,46)},flag:null,enemySpawns:spawns,reinforcementSpawns:[{pos:V(-120,20)},{pos:V(116,-20)},{pos:b(88.5,5.4)},{pos:b(85,5.4)}],alarms:[{id:'alarmHut',pos:V(-92.9,2.4),yaw:-Math.PI/2},{id:'alarmDuty',pos:b(15.6,16.6),yaw:Math.PI/2},{id:'alarmControl',pos:b(25.8,16.4),yaw:Math.PI}],ammoCrates:[V(-7.6,45.2)],medkits:[V(-4.6,45.4)],explosives:[],intel:[],cover:[...G.coverPts.map(([x,z,n,m])=>({pos:V(x,z),normal:new THREE.Vector3(n,0,m)})),...data.cover],hideZones:[],cages:[],climbs:data.climbs,ziplines:[],cineAnchors:{},
  cameras:[{id:'cam1',pos:V(-8.45,16.7,Y+3.2),yaw:-1.18,pitch:-.18,fov:50,range:30},{id:'cam2',pos:V(21.2,9.2,Y+4),yaw:2.09,pitch:-.17,fov:40,range:30,swing:{to:-1.396,rest:[3,3],move:8}}],
  rounds:[{who:['walk1','walk2'],path:PATH.map(p=>V(...p)),pause:8,speed:1.35,look:V(4,19.2)}],watch:{guard:'monitor',seat:V(-95.8,-1.3),yaw:0,hut:V(-95.2,-.2),window:V(-95.8,3.3),alarm:'alarmHut',cable:{pos:V(-40.8,10.6)}},power:{switch:data.hot.switch.clone().setY(0),sector:1}};
 const alarmBox=al=>{B2.box(al.pos.x,al.pos.y+1.1,al.pos.z,.34,.5,.16,L.metal,0xb04028,{skip:''});B2.box(al.pos.x,al.pos.y,al.pos.z,.07,1.1,.07,L.metal,0x5a5c56,{skip:''})},B2=new Batch({chunk:0,name:'alarms'});M.alarms.forEach(alarmBox);B2.build(scene,mats);
 // the padlock on its hasp; gone once it is broken
 const pad=new THREE.Group(),pb=new Batch({chunk:0,name:'padlock'});pb.box(0,-.05,0,.035,.075,.075,L.metalWorn,0xc8b070,{skip:''});for(const z of[-.024,.024])pb.box(0,.02,z,.012,.05,.012,L.metalWorn,0xd0d0c8,{skip:''});pb.box(0,.06,0,.012,.012,.06,L.metalWorn,0xd0d0c8,{skip:''});pb.box(-.03,.02,-.02,.012,.05,.2,L.metal,0x8a5a40,{skip:''});for(const m of pb.build(null,mats)){m.matrixAutoUpdate=true;pad.add(m)}pad.position.copy(data.hatch.lock);scene.add(pad);
 const watchCams=cameras(ctx,M.cameras,{screens:[{pos:V(-96.2,-2.205,Y+1.0),yaw:0,w:.42},{pos:V(-95.55,-2.205,Y+1.0),yaw:0,w:.42}]});watchCams.build(mats);
 const cast=broadcast(ctx,{src:new URL('../../assets/music/anthem.mp3',import.meta.url),desk:data.hot.mic,horns:[b(14,18.4,2.2),b(44,18.4,2.2),b(30,5.8,2.2),{pos:V(-8.6,16.6,Y+3),street:true},{pos:V(-93.6,1.4,Y+3),street:true},{pos:V(21.6,9.2,Y+5),street:true}]}),noise=commotion(ctx,cast,{radio:b(28.4,12.6,1.2),above:V(30,-20),above2:V(-30,40),duty:b(12.3,15,1),tunnel:b(70,5.4,.3),corridor:b(36,19,.2),door:b(30.5,18,1.2)}),torch=torches(ctx),watch=createWatch(ctx,watchCams),cam=ctx.camera;
 let far=true,valve=false,dying=0,kickT=0;const power={get on(){return light.on},cut(how='switch'){if(!light.on)return;light.power(false);ctx.audio?.playAt?.('power_down',data.hot.diesel[0],{occlude:false});bus.emit('power:cut',{by:how})},restore(by='player'){if(light.on||valve)return false;light.power(true);ctx.audio?.playAt?.('power_up',data.hot.diesel[0],{occlude:false});bus.emit('power:on',{by});return true}};
 const lockT={p:data.hatch.lock,r:.2,hit:()=>breakLock('shot')},hold=t=>({hold:t,once:false,blind:true});
 function breakLock(how){const d=D.get('hatch');if(!d.locked)return false;d.locked=false;ctx.audio?.playAt?.('lock_snap',data.hatch.lock);const r={wrench:5,kick:18,shot:0}[how];if(r)ctx.player.makeNoise(r,'lock',data.hatch.lock.clone());bus.emit('hatch:broken',{how});D.set(d,true,{quiet:how==='wrench'});return true}
 const clash=(p,r)=>D.list.some(d=>!d.open&&Math.hypot(p.x-d.x,p.z-d.z)<r);
 const world={colliders:C.build(),bounds:new THREE.Box3(new THREE.Vector3(X0,-3,Z0),new THREE.Vector3(X1,Y+14,Z1)),heightAt:ground,groundAt:ground,sun,hemi,surfaces:{},steam:[],geo:G,scans:scan,materials:mats,markers:M,raiseFlag(){},
  navSkip:['water','ceiling'],navLinks:[],navAreas:[V(0,40),b(30,19)],sector:p=>p.y<20?1:0,beforeNav:()=>D.prep(),
  under:()=>{const p=cam.position;return Math.min(1,Math.max(0,(Y-.2-p.y)/2.6))},lightAt:p=>light.lightAt(p),powered:()=>light.on,ambience:bunkerSound(ctx,data,{on:()=>light.on}),
  bunker:{data,doors:D,light,power,cams:watchCams,watch,cast,breakLock,get valve(){return valve}},
  init(){light.init();cast.load();ctx.torch=torch;
   bus.on('player:melee',({pos})=>{if(D.get('hatch').locked&&pos.distanceTo(data.hatch.pos)<1.5)breakLock('kick')});
   bus.on('explosion',({pos})=>{if(data.hot.diesel.some(q=>q.distanceTo(pos)<5)){valve=true;power.cut('explosion')}if(pos.distanceTo(data.hatch.pos)<3)breakLock('shot')});
   bus.on('power:switch',({on,by})=>on?power.restore(by):power.cut('switch'));
   bus.on('reset',()=>{if(ctx.ai.debug)ctx.ai.debug.alive++;const P=ctx.player;watchCams.arm();ctx.weapons.ball?.traps?.push(lockT);D.offer();watch.reset();ctx.weapons.give('crossbow');ctx.weapons.select('pistol');
    const add=o=>P.addInteractable({kind:'job',radius:1.7,...o});
    add({id:'lock',pos:data.hatch.lock.clone().setY(Y-.4),text:'Break the lock',...hold(2.5),enabled:()=>D.get('hatch').locked&&P.pos.x>3.7,onUse:()=>breakLock('wrench')});
    add({id:'cable',pos:V(-40.8,10.4),text:'Cut the camera cable',...hold(2),enabled:()=>!watchCams.list.some(k=>k.cut),onUse:()=>{ctx.audio?.playAt?.('wire_cut',V(-40.8,10.4,Y+1));watchCams.cut()}});
    add({id:'mainoff',pos:b(47.4,14.8),text:'Throw the main switch',...hold(.6),enabled:()=>light.on,onUse:()=>power.cut('switch')});
    add({id:'mainon',pos:b(47.4,14.8),text:'Switch the power back on',...hold(.6),enabled:()=>!light.on&&!valve,onUse:()=>power.restore('player')});
    add({id:'maindead',pos:b(47.4,14.8),text:'Dead',deny:'No current: the engine is off',enabled:()=>!light.on&&valve,onUse(){}});
    add({id:'valve',pos:b(40.3,30.9,-1.5),text:'Shut the fuel valve',...hold(1.5),enabled:()=>!valve,onUse:()=>{valve=true;dying=4}});
    add({id:'valve2',pos:b(40.3,30.9,-1.5),text:'Open the fuel valve',...hold(1.5),enabled:()=>valve,onUse:()=>{valve=false;dying=0;if(!light.on)power.restore('player')}});
    add({id:'desk',pos:b(32.2,14.9),text:'Play the tape over the loudspeakers',...hold(1.5),enabled:()=>light.on&&!cast.playing,onUse:()=>cast.play()});
    add({id:'desk0',pos:b(32.2,14.9),text:'Dead',deny:'The desk has no power',enabled:()=>!light.on,onUse(){}})});
   bus.on('power:cut',()=>cast.stop());
   bus.on('state',({state})=>{if(state==='intro'||state==='outro')setTimeout(()=>{if(ctx.state===state)ctx.setState('playing')})})},
  reset(){valve=false;dying=0;light.reset();D.reset();watchCams.reset();torch.reset()},
  update(dt,raw){if(far){far=false;for(const s of[scene,ctx.cine?.bg])s?.traverse(o=>{if(/^(far-|landmarks|gondola)/.test(o.name))o.visible=false})}
   mats.shared.uTime.value+=raw||0;leafTime.value=mats.shared.uTime.value;lod.update();scan.update();if(dying>0&&(dying-=dt)<=0)power.cut('valve');pg.visible=world.under()>.5;pad.visible=D.get('hatch').locked;D.update(dt);light.update(dt);watchCams.update(dt);watch.update(dt);cast.update(raw);noise.update(dt);torch.update(dt)},
  lateUpdate(dt,raw){torch.lateUpdate(raw)}};
 return world}

// Bunker sandbox: a flat piece of park (hut, bar, low concrete box, two cameras) with the Vera bunker straight below it. ?gym=bunker
// Real player, weapons, soldiers, sound and screens; no map of the park and no mission. Start it with: node tools/bunker.mjs --play
import * as THREE from 'three';
import {FX,hash} from '../world/geo.js';import {buildTextures,L} from '../world/textures.js';import {makeMaterials} from '../world/material.js';import {Batch,Colliders} from '../world/batch.js';import {Scans} from '../world/scans.js';import {Lod} from '../world/lod.js';import {kit} from '../world/kit.js';import {plants} from '../world/nature.js';import {leafTime} from '../core/props.js';
import {GRASS} from '../world/bunker.js';import {drawPlan} from '../world/bunkerplan.js';import {shelter} from '../world/shelter.js';
const Y=GRASS,X0=-128,X1=124,Z0=-40,Z1=60;
export async function create(ctx){const{scene,renderer,bus}=ctx,V=(x,z,y=Y)=>new THREE.Vector3(x,y,z),ground=()=>Y;
 const nx=FX.x1-FX.x0+1,nz=FX.z1-FX.z0+1,G={nx,nz,H:new Float32Array(nx*nz).fill(Y),near:new Float32Array(nx*nz).fill(9),sd:new Float32Array(nx*nz).fill(9),ground,heightAt:ground,coverPts:[],noTree:[],hides:[],bldAt:()=>null,streamDist:()=>99,roadDist:()=>99,deep:0};
 const mats=makeMaterials(await buildTextures(renderer),ctx,G),B=new Batch({chunk:40}),C=new Colliders(),scan=G.scan=new Scans(ctx),K=kit(G,B,C),W=plants(G,B,C);
 // ---- grass and paths, with a hole where the box stands
 const PATH=[[9.2,13.2],[-6.8,11.2],[-90.8,5.2],[-115.8,-4.8]],near=(x,z)=>{let m=99;for(let i=0;i<3;i++){const[a,b]=PATH[i],[c,d]=PATH[i+1],l=(c-a)**2+(d-b)**2,t=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/l));m=Math.min(m,Math.hypot(x-a-t*(c-a),z-b-t*(d-b)))}return m};
 const tile=(a,b,c,d)=>{const p=near((a+c)/2,(b+d)/2)<1.6,s=p||hash(a|0,b|0)>.86;const q=[[a,Y,d],[c,Y,d],[c,Y,b],[a,Y,b]];B.quad(...q,p?L.gravel:s?L.dirt:L.grass,p?0xd0c6b0:s?0xc8bca0:0xb8c08c,{nrm:q.map(()=>[0,1,0]),uv:q.flatMap(v=>[v[0]/3,-v[2]/3])});C.quad(p||s?'dirt':'grass',...q)};
 for(let z=Z0-12;z<Z1+12;z+=2)for(let x=X0-12;x<X1+12;x+=2)if(!(x>=0&&x<4&&z>=16&&z<22))tile(x,z,x+2,z+2);tile(0,16,.7,22);tile(.7,16,3.7,17.8);tile(.7,20.8,3.7,22);tile(3.7,16,4,22);
 // ---- the bunker
 const S=shelter(ctx,G,B,C,{scan,g:ground}),{data,D,hut}=S,Sp=S.spawn;
 hut(Y,-20.8,16.2,-8.8,25.2,3.4,L.plaster,0xd8c8a4,[['w',2,3.4,0,2.2],['w',4.6,7.8,.9,2.3],['s',2,4,1,2.2],['s',7.5,9.5,1,2.2],['n',2,4,1,2.2]]);B.box(-22.4,Y+2.7,20.7,3,.07,8,L.cloth,0x8a4a3a,{skip:''});for(const z of[17,24.4]){B.box(-23.7,Y,z,.08,2.7,.08,L.metal,0x5a5a54,{skip:''});C.box('metal',-23.7,Y,z,.1,2.7,.1)}
 B.box(-15,Y,19.6,4.6,1.1,.6,L.planks,0x8a6a48,{skip:'b'});C.box('wood',-15,Y,19.6,4.6,1.1,.6);scan.put('painted_wooden_table',-18.2,Y,21.6,.2,.76);C.box('wood',-18.2,Y,21.6,1.1,.75,.7);scan.put('plastic_monobloc_chair_01',-17.2,Y,22.2,-1,1);
 // ---- yard: things to hide behind
 const block=(x,z,sx,h,sz,ry=0,lay=L.brick,c=0xd8c0a8,s='brick')=>{B.box(x,Y-.2,z,sx,h+.2,sz,lay,c,{ry,ao:.7});C.box(s,x,Y-.2,z,sx,h+.2,sz,ry)};
 block(-3.6,28.5,7,1.1,.35);block(-10,31,.35,1.1,6);block(12,27,6,1,.35,.3);block(-34,3.4,10,1.2,.4);block(-58,14,.4,1.2,9);block(-74,-3,8,1.2,.4,.1);block(-104,8,.4,1.2,6);block(16,20,.4,.9,5);
 // bin store and gas bottles beside the box, so that it passes for a vent
 for(const[x,z]of[[-1.9,15.2],[-.8,15.2]])scan.put('metal_trash_can',x,Y,z,x,1);C.box('metal',-1.35,Y,15.2,1.7,.9,.6);for(const x of[-1.5,-1.12])C.cyl('metal',x,Y,21.6,.16,1.2,6),B.cyl(x,Y,21.6,.15,1.15,10,L.metal,0xa83a2a);
 for(const[x,z]of[[-.6,17],[-.7,18.6],[-.6,20.2],[1.6,23],[3.4,23.4],[-5.4,29.6],[-1.6,29.4],[8.4,26.2],[-30,4.6],[-46,2.4],[-60,18],[-80,-4.6],[-88,-6],[18,24],[6,31],[-22,34],[-26,28],[-105.4,5]])W.shrub(x,z,.8+hash(x|0,z|0)*.35);
 for(let i=0;i<130;i++){const x=X0+hash(i,1)*(X1-X0),z=Z0+hash(i,2)*(Z1-Z0);if(near(x,z)>3&&Math.hypot(x-2,z-19)>5&&!(x>-23&&x<-7&&z>14&&z<27)&&!(x>-99&&x<-92&&z>-4&&z<3))i%4?W.tuft(x,z,.5,[.7,.7,.45]):W.shrub(x,z,.5)}
 for(const[x,z,s]of[[-28,12.5,.45],[-52,-6,.5],[-66,22,.45],[-84,20,.5],[-40,36,.5],[-12,-8,.5],[14,-10,.45],[34,22,.5],[60,4,.45],[84,34,.5],[24,44,.45],[-108,30,.5]]){scan.put('jacaranda_tree',x,Y-.05,z,x,s);C.cyl('wood',x,Y-.3,z,.28,4,6)}
 K.lamp(21.6,9.2,0);block(-60,-0+46,3.2,.5,3.2,0,L.concrete,0xb0aca0,'stone');K.table(-7,45,.3);
 C.walls('stone',[[X0+1,Z0+1],[X1-1,Z0+1],[X1-1,Z1-1],[X0+1,Z1-1]],Y-4,Y+40);
 const lod=new Lod(ctx,mats),built=B.build(scene,mats);lod.add(built);await scan.finish(scene);D.finish(mats);
 const sun=new THREE.DirectionalLight(0xffd2a0,3.2);sun.position.set(170,72,105);sun.castShadow=true;scene.add(sun,sun.target);const hemi=new THREE.HemisphereLight(0xbcd0e8,0x8a6a4a,1.5);scene.add(hemi);
 // ---- markers. Two places that are not joined for soldiers: the park (sector 0) and the bunker (sector 1)
 const b=(x,z,y=0)=>V(x,z,y);
 const spawns=[Sp('walk1','rifleman',9.2,13.2,-7,11),Sp('walk2','rifleman',-115.8,-4.8,-90,5),Sp('monitor','rifleman',-95.8,-1.3,-95.8,-3),Sp('bar','rifleman',-18.9,20.4,-22,20.4),Sp('fountain1','rifleman',-104,46,-90,40),Sp('fountain2','rifleman',-107,49,-100,44),Sp('lookout','rifleman',112,34,90,30),...S.below];
 const M={playerSpawn:{pos:V(-6,46),yaw:.05},extraction:{pos:V(-6,46)},flag:null,enemySpawns:spawns,reinforcementSpawns:[{pos:V(-120,20)},{pos:V(116,-20)},{pos:b(88.5,5.4)},{pos:b(85,5.4)}],ammoCrates:[V(-7.6,45.2)],medkits:[V(-4.6,45.4)],explosives:[],intel:[],cover:[...G.coverPts.map(([x,z,n,m])=>({pos:V(x,z),normal:new THREE.Vector3(n,0,m)})),...data.cover],hideZones:[],cages:[],climbs:data.climbs,ziplines:[],cineAnchors:{},
  rounds:[{who:['walk1','walk2'],path:PATH.map(p=>V(...p)),pause:8,speed:1.35,look:V(4,19.2)}],...S.markers};
 const N=S.open(mats,{ring(){if(ctx.ai.debug)ctx.ai.debug.alive++;ctx.weapons.give('crossbow');ctx.weapons.select('pistol')}});let far=true;
 const world={colliders:C.build(),bounds:new THREE.Box3(new THREE.Vector3(X0,-3,Z0),new THREE.Vector3(X1,Y+14,Z1)),heightAt:ground,groundAt:ground,sun,hemi,surfaces:{},steam:[],geo:G,scans:scan,materials:mats,markers:M,raiseFlag(){},
  navSkip:['water','ceiling'],navLinks:[],navAreas:[V(0,40),b(30,19)],sector:p=>p.y<20?1:0,shun:data.shun,beforeNav:()=>D.prep(),
  under:()=>{const p=ctx.camera.position;return Math.min(1,Math.max(0,(Y-.2-p.y)/2.6))},lightAt:p=>N.light.lightAt(p),powered:()=>N.light.on,ambience:N.ambience,
  // paper maps: the park from the start, the bunker once the plan by the airlock is taken
  sheets:[{title:['Vera Park','ვერის პარკი'],half:130,at:[-2,10],view:{x:-2,z:10,w:256,h:194},span:42,labels:[['Bar',-14.8,20.7],['Guard hut',-95.8,-5]],when:p=>p.y>Y-2,draw(g,X,Z,k){g.fillStyle='#2f3d2c';g.fillRect(X(X0),Z(Z0),(X1-X0)*k,(Z1-Z0)*k);g.strokeStyle='#77665a';g.lineWidth=2.6*k;g.beginPath();PATH.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1])));g.stroke();g.fillStyle='#b9684a';for(const[a,c,d,e]of[[-97.8,-2.8,4,4],[-20.8,16.2,12,9],[-61.6,44.4,3.2,3.2]])g.fillRect(X(a),Z(c),d*k,e*k)}},
   {title:['Shelter','თავშესაფარი'],half:60,at:[46,18],view:{x:46,z:17,w:100,h:76},span:20,labels:[['Way in',2.2,16.4],['Control',21.8,12],['Announcer',30.6,15.4],['Diesel',44,27.4],['Filters',19,24.8],['Tunnel',78,3],['Classroom',55.6,27.4]],when:p=>p.y<=Y-2,known:()=>N.mapped,draw:drawPlan}],
  bunker:N.api,
  init(){N.init();
   // a tape that has started plays to the end, whatever they do to the power (owner)
   bus.on('state',({state})=>{if(state==='intro'||state==='outro')setTimeout(()=>{if(ctx.state===state)ctx.setState('playing')})})},
  reset:N.reset,
  update(dt,raw){if(far){far=false;for(const s of[scene,ctx.cine?.bg])s?.traverse(o=>{if(/^(far-|landmarks|gondola)/.test(o.name))o.visible=false})}
   mats.shared.uTime.value+=raw||0;leafTime.value=mats.shared.uTime.value;lod.update();scan.update();N.update(dt,raw,world.under())},
  lateUpdate(dt,raw){N.lateUpdate(dt,raw)}};
 return world}

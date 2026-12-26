import {Part,box,cyl,lathe,C,screw,THREE} from './common.js';
import {patch} from '../mats.js';
// Things found in the level and fitted to a gun. userData.muzzle / userData.sight replace those of the gun (viewmodel.js fit()).
// at: [x,y,z] of the bore where the tube starts, len: its length forward
export function suppressor(M,at=[0,0,0],len=.17,r=.0175){const p=new Part();p.add(lathe([[0,0],[r*.72,0],[r*.86,-.004],[r*.86,-.018],[r,-.022],[r,-len+.006],[r-.003,-len],[.0062,-len],[.0062,-len+.03],[0,-len+.03]],26),'steel',C.dark);
 for(const z of[-.030,-.036,-len+.022,-len+.016])p.add(lathe([[r,z],[r+.0011,z-.001],[r+.0011,z-.0036],[r,z-.0046]],26),'steel',C.gun);for(let i=0;i<5;i++)p.add(lathe([[r,0],[r+.0011+(i%2)*.0005,-.0007],[r+.0011+(i%2)*.0005,-.0122],[r,-.0128]],26),'cloth',i===3?C.red:C.tapeD,{p:[0,0,-.050-i*.0118],r:[(i%2-.5)*.04,0,i],wear:0});
 const g=p.build(M,'suppressor');g.position.set(...at);g.userData.muzzle=[at[0],at[1],at[2]-len-.005];return g}
// at: top of the gun under the sight; h: height of the dot above it. dot=false: the copy lying in the world
let dotM,glassM;
export function redDot(M,at=[0,0,0],h=.030,front=-.4,dot=true){const p=new Part(),y=h,w=.0155,t=.0135;
 p.add(box(.024,.007,.046,.0018),'steel',C.dark,{p:[0,.0035,0]});p.add(box(.018,Math.max(.004,h-t-.004),.030,.0015),'steel',C.gun,{p:[0,.004+(h-t-.004)/2,.002]});screw(p,-.0125,.0035,.012,.0028,-1);p.add(cyl(.0050,.005,{seg:16}),'steel',C.worn,{p:[.0085,h-t+.001,.014],r:[0,-Math.PI/2,0]});
 for(const s of[-1,1])p.add(box(.0028,t*2,.017,.0009),'steel',C.dark,{p:[s*w,y,-.008]});for(const s of[-1,1])p.add(box(w*2+.0028,.0028,.017,.0009),'steel',C.dark,{p:[0,y+s*t,-.008]});
 const g=p.build(M,'reddot');g.position.set(...at);if(dot){dotM||=patch(new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,.03,.015),transparent:true,depthWrite:false}),'vmdot');glassM||=patch(new THREE.MeshBasicMaterial({color:0x3c5a78,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide}),'vmpane');
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(w*2-.002,t*2-.002),glassM),d=new THREE.Mesh(new THREE.CircleGeometry(.0014,20),dotM);pane.position.set(0,y,-.010);d.position.set(0,y,-.009);for(const m of[pane,d]){m.frustumCulled=false;m.renderOrder=6}d.renderOrder=7;g.add(pane,d);g.userData.dot=d;g.userData.win=[at[0],at[1]+y,w-.003,t-.003]}
 g.userData.sight={rear:[at[0],at[1]+y,at[2]],front:[at[0],at[1]+y,front]};return g}

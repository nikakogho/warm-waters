// The Sunbird. A square-backed service frame with a ribbed top strap,
// a hand-rubbed walnut butt and the owner's brass sun inlay.
import {C,Part,box,ext,cyl,lathe,tube,charm,THREE} from './common.js';

const blue=0x465263,edge=0x77818a,gilt=0xc59658;
const bore=.034,axis=.023,step=Math.PI/3,crane=1.89,offset=.013;
const grip={p:[0,-.044,.042],r:[-.13,0,-Math.PI/2],radius:.015,pose:'grip'};
const support={p:[.002,-.052,.032],r:[-.17,-.27,1.58],radius:.034,pose:'cup'};

function stock(b){
 // Keep the trigger shoe and grip profile shared with the cupped pistol pose.
 b.add(ext([[.012,.008],[.050,.010],[.058,.004],[.056,-.012],[.064,-.045],[.074,-.080],[.040,-.088],[.034,-.082],[.026,-.050],[.018,-.020]],.021,.003,{round:true}),'steel',blue);
 b.add(tube([[0,.006,-.034],[0,-.012,-.037],[0,-.024,-.024],[0,-.025,-.006],[0,-.018,.014],[0,-.015,.023]],.0022,20,6),'steel',blue,{s:[2.4,1,1]});
 b.add(tube([[0,.006,-.006],[0,-.007,-.009],[0,-.016,-.006]],.0024,10,6),'steel',C.worn,{s:[1.6,1,1]});
 for(const s of [-1,1]){
  b.add(ext([[.024,-.008],[.050,-.006],[.060,-.044],[.0685,-.076],[.042,-.082],[.034,-.056]],.008,.003,{round:true}),'wood',C.walnut,{p:[s*.0115,0,0],wear:0});
  b.add(cyl(.006,.0018,{seg:16,c:.00035}),'brass',gilt,{p:[s*.016,-.026,.043],r:[0,-s*Math.PI/2,0]});
  // Engrave the small sun motif into both grip medallions.
  for(let j=0;j<4;j++)b.add(box(.0005,.001,.009,.00017),'brass',0x72502c,
   {p:[s*.0161,-.026,.043],r:[j*Math.PI/4,0,0],wear:0});
  b.add(cyl(.0021,.0006,{seg:10,c:.0002}),'brass',0xeac383,{p:[s*.01655,-.026,.043],r:[0,-s*Math.PI/2,0]});
  for(let i=0;i<7;i++)b.add(box(.0011,.0012,.020,.00025),'wood',C.walnutD,
   {p:[s*.0153,-.044-i*.005,.048+i*.0018],r:[-.23,0,0],wear:0})
 }
 b.add(ext([[.035,-.082],[.073,-.076],[.077,-.082],[.039,-.089]],.024,.0016),'steel',blue);
 b.add(new THREE.TorusGeometry(.004,.00095,5,14),'brass',gilt,{p:[0,-.088,.061],r:[0,Math.PI/2,0]})
}

function frame(b){
 b.add(ext([[-.039,.001],[-.039,.043],[.046,.043],[.053,.034],[.057,.015],[.053,.003],[.031,-.009],[.018,-.011],[.011,-.002],[-.031,-.003]],.021,.0013,
  {holes:[[[-.034,.003],[.009,.003],[.009,.042],[-.034,.042]]]}),'steel',blue);
 // Rounded recoil shield and fine hand-filed checkering on the latch.
 b.add(cyl(.018,.006,{seg:24,r2:.017,c:.0012}),'steel',blue,{p:[0,axis,.015]});
 for(const s of [-1,1]){
  b.add(ext([[.014,.035],[.036,.035],[.049,.026],[.052,.013],[.040,.001],[.016,.001]],.0015,.00055),'steel',edge,{p:[s*.0108,0,0],wear:.22});
  for(const [z,y] of [[.021,.009],[.044,.018]]){
   b.add(cyl(.0024,.0015,{seg:10,c:.0003}),'steel',C.worn,{p:[s*.0124,y,z],r:[0,-s*Math.PI/2,0]});
   b.add(box(.0004,.0007,.0037,.00012),'steel',C.black,{p:[s*.01243,y,z],r:[.52,0,0],wear:0})
  }
  b.add(box(.001,.0013,.024,.00023),'brass',gilt,{p:[s*.0115,.005,.030],wear:0})
 }
 b.add(box(.005,.010,.016,.002),'steel',blue,{p:[-.013,.025,.025],r:[.1,0,0]});
 for(let i=0;i<5;i++)b.add(box(.0009,.008,.001,.0002),'steel',edge,{p:[-.0155,.025,.020+i*.0025],r:[.2,0,0],wear:.22});
 b.add(lathe([[0,-.034],[.0114,-.034],[.0114,-.043],[.0097,-.046],[.0097,-.177],[.0104,-.179],[.0104,-.190],[.009,-.192],[.0054,-.192],[.0054,-.158],[0,-.158]],24),'steel',blue,{p:[0,bore,0]});
 b.add(cyl(.0053,.005,{seg:16}),'steel',C.black,{p:[0,bore,-.16],wear:0});
 b.add(ext([[-.038,.044],[-.038,.003],[-.051,.003],[-.065,.013],[-.147,.013],[-.174,.026],[-.181,.040]],.016,.0016),'steel',blue);
 b.add(cyl(.0038,.076,{seg:12}),'steel',edge,{p:[-.006,.017,-.045]});
 for(const s of [-1,1]){
  b.add(box(.001,.002,.079,.0003),'steel',C.dark,{p:[s*.008,.021,-.105],wear:0});
  b.add(box(.001,.001,.036,.00025),'brass',gilt,{p:[s*.008,.024,-.068],wear:0})
 }
 // Dark hammer recess, radiused shoulders and narrow milled rear tang.
 b.add(ext([[.049,.012],[.058,.014],[.054,.034],[.048,.041],[.045,.041]],.009,.00065),'steel',C.black,{wear:0});
 for(const s of [-1,1]){
  b.add(ext([[.047,.012],[.058,.015],[.054,.034],[.046,.043],[.044,.043]],.0044,.0009),'steel',edge,{p:[s*.00685,0,0],wear:.35});
  b.add(box(.001,.0008,.047,.00022),'steel',edge,{p:[s*.0038,.0473,.012],wear:.15})
 }
 // Vented rib, brass bead and high contrast rear notch.
 for(let j=0;j<5;j++)b.add(box(.007,.005,.012,.00045),'steel',C.dark,{p:[0,.044,-.051-j*.031]});
 b.add(box(.010,.0025,.222,.00065),'steel',blue,{p:[0,.046,-.071]});
 b.add(box(.014,.003,.079,.0006),'steel',blue,{p:[0,.0437,.003]});
 for(const s of [-1,1]){
  b.add(box(.0037,.0065,.008,.0005),'steel',C.dark,{p:[s*.0047,.04945,.041]});
  b.add(box(.0013,.002,.0007,.00024),'brass',gilt,{p:[s*.0047,.050,.04515]})
 }
 b.add(ext([[-.16,.046],[-.16,.0527],[-.171,.0527],[-.178,.046]],.0036,.0005),'steel',C.dark);
 b.add(new THREE.SphereGeometry(.00135,10,6),'brass',0xffd891,{p:[0,.0512,-.1599]})
}

// Shallow scallops between the six chambers, fading into the rear rim.
function fluted(){
 const g=lathe([[0,.005],[.0175,.005],[.0186,.004],[.0186,-.002],[.0186,-.008],[.0186,-.030],[.017,-.032],[0,-.032]],60);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(z>-.007)continue;
  const r=1-.108*Math.max(0,Math.cos(6*Math.atan2(y,x)))**2;
  p.setXY(i,x*r,y*r)
 }
 g.computeVertexNormals();return g
}

function drum(M){
 const c=new Part(),ends=new Part();
 c.add(fluted(),'steel',0x596472);
 c.add(cyl(.004,.002,{c:.00045,seg:12}),'steel',C.worn,{p:[0,0,.0068]});
 for(let i=0;i<6;i++){
  const t=i*step,x=-.011*Math.sin(t),y=.011*Math.cos(t);
  c.add(cyl(.0053,.001,{c:.0002,seg:14}),'steel',C.black,{p:[x,y,.00535],wear:0});
  c.add(box(.004,.0008,.005,.00023),'steel',C.dark,{p:[x*1.69,y*1.69,.001],r:[0,0,t],wear:0});
  // One contiguous slice per round in one brass draw. Empty chambers
  // remain visible beneath the case heads during a partial reload.
  ends.add(cyl(.0049,.0012,{seg:14,c:.00032}),'brass',C.brass,{p:[x,y,.0064]});
  ends.add(cyl(.002,.0006,{seg:9,c:.0002}),'brass',0xe3c998,{p:[x,y,.00675]})
 }
 const cylinder=c.build(M,'cylinder'),cases=ends.build(M,'cartridges').children[0];
 cylinder.add(cases);
 return {cylinder,cases}
}

export function revolver(M){
 const root=new THREE.Group(),b=new Part();stock(b);frame(b);
 root.add(b.build(M,'body'));
 const yoke=new THREE.Group(),arm=new Part(),{cylinder,cases}=drum(M);
 yoke.position.set(-offset,-.002,0);
 arm.add(box(.017,.029,.003,.001),'steel',blue,{p:[.007,.012,-.034],r:[0,0,-.49]});
 arm.add(cyl(.0027,.038,{seg:12}),'steel',C.worn,{p:[0,0,.002]});
 yoke.add(arm.build(M,'crane'),cylinder);root.add(yoke);
 cylinder.position.set(offset,axis+.002,0);
 const spur=new Part();
 spur.add(ext([[-.005,-.006],[.004,.006],[.022,.013],[.020,.007],[.011,.002],[.005,-.006]],.007,.001),'steel',edge);
 for(let i=0;i<4;i++)spur.add(box(.008,.00095,.0013,.0002),'steel',C.dark,{p:[0,.010+i*.0008,.014+i*.002],r:[-.36,0,0]});
 spur.add(box(.010,.0025,.008,.00072),'steel',edge,{p:[0,.010,.017],r:[-.36,0,0]});
 const hammer=spur.build(M,'hammer');hammer.position.set(0,.024,.049);root.add(hammer);
 const ch=charm(M);ch.position.set(0,-.091,.061);ch.scale.setScalar(.8);root.add(ch);
 const shell=new Part();
 shell.add(cyl(.00465,.027,{seg:14,c:.00045}),'brass',C.brass);
 shell.add(cyl(.005,.0012,{seg:14,c:.00032}),'brass',gilt);
 shell.add(cyl(.002,.0006,{seg:9,c:.0002}),'brass',0xe3c998,{p:[0,0,.0004]});
 shell.add(new THREE.SphereGeometry(.0044,10,6),'brass',C.copper,{p:[0,0,-.027],s:[1,1,1.6]});
 const round=shell.build(M,'round');round.visible=false;root.add(round);
 const openCentre=cylinder.position.clone().applyAxisAngle(new THREE.Vector3(0,0,1),crane).add(yoke.position);
 const round0=[openCentre.x,openCentre.y+.011,.0064];
 const stride=cases.geometry.attributes.position.count/6;
 let index=6;
 function setCylinder({open=0,rounds=6,cycle=0,hammer:cock=0,dt=.016}={}){
  const count=Math.max(0,Math.min(6,Math.round(rounds)));
  // Index the next empty chamber beneath the loading hand. Follow a
  // shot's own clock, so changing the render rate cannot add rotations.
  index=count<index||Math.abs(count-index)>1.01?count:Math.min(count,index+dt*7);
  yoke.rotation.z=crane*open;
  cylinder.rotation.z=-yoke.rotation.z-step*(index+cycle);
  cases.geometry.setDrawRange(0,stride*count);cases.visible=count>0;
  hammer.rotation.x=-.43*cock
 }
 setCylinder();
 return {root,parts:{charm:ch,cylinder,hammer,round},round0,setCylinder,grip,support,magHold:{p:[0,-.075,.06]},
  muzzle:[0,bore,-.192],eject:round0,sight:{rear:[0,.0527,.041],front:[0,.0527,-.16]}}
}

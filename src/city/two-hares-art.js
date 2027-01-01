// Stage coordinates are metres from the foot of the cloth, +Y up.
import * as T from 'three';
import {goodsBatch} from './goods-batch.js';
const ink='#10112d',cream='#fff1bf',gold='#ffb754',red='#ef553b',aqua='#62dbcf',tau=2*Math.PI;
const outline=[
 [-.152,-.258],[-.123,-.199],[-.146,-.148],[-.181,-.151],[-.185,-.095],[-.139,-.081],
 [-.113,-.028],[-.048,.008],[-.006,.014],[.004,.081],[-.073,.165],[-.105,.248],[-.061,.245],
 [-.006,.196],[.037,.121],[.016,.218],[.028,.285],[.062,.264],[.081,.201],[.083,.129],
 [.131,.109],[.184,.052],[.172,.028],[.12,.015],[.08,.018],[.063,-.048],[.092,-.098],
 [.146,-.089],[.16,-.116],[.127,-.142],[.058,-.138],[.026,-.116],[.017,-.181],
 [-.026,-.223],[.091,-.236],[.119,-.268],[.097,-.285],[-.118,-.285]
].map(([x,y])=>[x*.74,y*.68]);
function sheet(w,h){
 const c=globalThis.document?.createElement('canvas');
 if(!c)return;
 c.width=w;c.height=h;
 const a=c.getContext?.('2d');return a?.ellipse&&a?.createRadialGradient?a:null
}
function polygon(a,points,fill){
 a.fillStyle=fill;a.beginPath();for(const [x,y] of points)a.lineTo(x,y);a.closePath();a.fill()
}
function disc(a,x,y,r,c){
 a.fillStyle=c;a.beginPath();a.arc(x,y,r,0,tau);a.fill()
}
function line(a,x,y,u,v,w,c){
 a.strokeStyle=c;a.lineWidth=w;a.beginPath();a.moveTo(x,y);a.lineTo(u,v);a.stroke()
}
function type(a,text,y,h,color,width){
 a.save();a.translate(0,y);a.scale(.005,-.005);
 a.fillStyle=color;a.font='bold '+h*200+'px Georgia, serif';a.textAlign='center';a.textBaseline='middle';
 a.fillText(text,0,0,width*200);a.restore()
}
function star(a,x,y,r,c){
 polygon(a,[[x,y+r],[x+r*.22,y+r*.23],[x+r*.74,y],[x+r*.22,y-r*.2],[x,y-r],[x-r*.22,y-r*.2],[x-r*.74,y],[x-r*.22,y+r*.23]],c)
}
function backdrop(a){
 a.setTransform(200,0,0,-200,450,640);
 const sky=a.createLinearGradient(0,3.2,0,0);
 sky.addColorStop(0,'#151331');sky.addColorStop(.46,'#1c4167');sky.addColorStop(1,'#427882');
 a.fillStyle=sky;a.fillRect(-2.25,0,4.5,3.2);
 let seed=118;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<90;i++)star(a,rand()*4.3-2.15,.75+rand()*2.32,.013+.046*rand(),i%3?gold:cream);
 // Mountain ridges and a row of lit balconies.
 for(let i=0;i<9;i++){
  const x=-2.22+i*.55,y=.79+rand()*.48;
  polygon(a,[[x-.88,.44],[x,y],[x+.74,.44]],i%2?'#387f88':'#346679');
  polygon(a,[[x-.19,y-.12],[x,y],[x+.18,y-.11],[x+.04,y-.074],[x-.01,y-.12],[x-.05,y-.062]],'#89cac0')
 }
 for(let i=0;i<16;i++){
  const x=-2.24+i*.28,y=.43+rand()*.33;
  a.fillStyle=i%2?'#302443':'#24203e';a.fillRect(x,0,.29,y);a.fillRect(x+.2,y,.047,.145);
  polygon(a,[[x-.05,y],[x+.12,y+.136],[x+.32,y]],i%3?'#ad4041':'#e07842');
  for(let j=0;j<3;j++)for(let k=0;k<2;k++)if(rand()>.2){
   a.fillStyle=rand()>.3?gold:'#90cac3';a.fillRect(x+.045+j*.078,y-.127-k*.148,.043,.093)
  }
 }
 for(const s of [-1,1]){
  a.save();a.scale(s,1);
  for(const [k,c] of ['#ffbf56','#962e48','#591a3b','#ce3a40'].entries()){
   a.fillStyle=c;a.beginPath();a.moveTo(2.25,3.2);a.lineTo(1.04+k*.19,3.2);
   a.bezierCurveTo(1.5+.17*k,3.13,1.78+.09*k,2.07,1.94+.06*k,1.43);
   a.quadraticCurveTo(1.64+.155*k,.58,1.48+.17*k,0);a.lineTo(2.25,0);a.fill()
  }
  line(a,1.90,1.39,2.22,1.48,.06,gold);line(a,1.924,1.406,1.83,1.20,.019,gold);
  disc(a,1.83,1.18,.054,gold);star(a,1.48,2.58,.154,cream);a.restore()
 }
 polygon(a,[[-1.53,2.918],[1.53,2.918],[1.348,2.76],[1.51,2.575],[-1.5,2.575],[-1.32,2.76]],'#8f243c');
 type(a,'TWO  HARES',2.735,.347,cream,2.54);
 for(let i=-14;i<=14;i++){
  const x=i*.154;polygon(a,[[x-.07,3.19],[x+.07,3.19],[x,3.05+.024*Math.sin(i)]],i%2?gold:red)
 }
 for(let i=0;i<900;i+=3)line(a,i/200-2.25,0,i/200-2.25,3.2,.005,'#f2ffc80b');
 for(let i=0;i<640;i+=4)line(a,-2.25,i/200,2.25,i/200,.005,'#10102212');
 a.setLineDash([.045,.03]);a.lineWidth=.013;a.strokeStyle=cream;a.strokeRect(-2.213,.04,4.426,3.12);a.setLineDash([])
}
function hare(a,x,y,scale,dir,tilt,accent,leap=0){
 a.save();a.translate(x,y);a.rotate(tilt);a.scale(dir*scale,scale);
 // Hinged paws and ears swing as the puppets leap.
 const shape=leap?outline.map(([u,v],i)=>{
  if(i>=9&&i<=18)u-=leap*(v-.07)*.45;
  if(i>=25&&i<=30)v+=leap*(u-.03)*.72;
  if(i>=32)u-=leap*(i===32?.018:i===33||i===37?.042:.105);
  return [u,v]
 }):outline;
 polygon(a,shape,ink);disc(a,.083,.05,.012,cream);
 if(accent){
  polygon(a,[[-.018,.003],[.059,.015],[.056,-.012],[-.017,-.022],[-.096,.01],[-.11,.042]],accent);
  star(a,-.04,-.077,.036,accent)
 }
 a.restore()
}
function glow(a,x,y,r,core){
 const g=a.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,core);g.addColorStop(1,'#ffe49400');disc(a,x,y,r,g)
}
function moon(a,x,y,r,hold){
 glow(a,x,y,r*1.66,'#ffb62eb0');
 disc(a,x,y,r+.031,gold);disc(a,x,y,r,cream);
 for(const [u,v,t] of [[-.56,.33,.18],[-.35,.56,.08],[.6,-.4,.11]])disc(a,x+u*r,y+v*r,t*r,'#ffda96');
 if(hold){
  a.strokeStyle=aqua;a.lineWidth=.074;a.beginPath();a.arc(x,y,r+.055,Math.PI/2,Math.PI/2-tau*hold,true);a.stroke()
 }
}
const clamp=x=>Math.min(1,Math.max(0,x));
// The first view is on foot. Paint the instructions into the travelling
// theatre itself. The car and its lettering give way to the real beams.
function invitation(a,moons){
 for(const [i,m] of moons.entries()){
  const x=moons.length===1||i ? .267 : -.267;
  const light=a.createLinearGradient(0,.42,0,1.42);
  light.addColorStop(0,'#fff7af');light.addColorStop(1,'#ffdd8428');
  polygon(a,[[x-.069,.4],[x+.069,.4],[m.x+.38,m.y],[m.x-.38,m.y]],light)
 }
 // Screen-printed touring car with wheel wells, windows and two bright lamps.
 for(const side of [-1,1]){
  a.fillStyle=ink;a.fillRect(side*.285-.073,.086,.146,.217)
 }
 polygon(a,[[-.385,.182],[-.385,.44],[-.296,.487],[-.214,.677],[.214,.677],[.296,.487],[.385,.44],[.385,.182]],red);
 polygon(a,[[-.232,.494],[-.17,.627],[.17,.627],[.232,.494]],ink);
 line(a,-.359,.209,.359,.209,.038,cream);
 for(const x of [-.273,.273]){
  if(moons.length===1&&x<0){disc(a,x,.392,.078,ink);continue}
  glow(a,x,.392,.268,'#ffd759');disc(a,x,.392,.078,gold);disc(a,x,.392,.061,cream)
 }
 for(const y of [.323,.374])line(a,-.138,y,.138,y,.028,ink)
}
function show(a,f){
 const solo=f.mode==='solo',t=f.play;
 if(t==null){
  const lit=f.shadows.some(p=>p.lit);
  if(!lit&&!f[f.mode])invitation(a,f.moons);
  for(const p of f.shadows)if(p.lit)glow(a,p.beamX,p.beamY,2.24,'#ffdd8999');
  for(const m of f.moons)moon(a,m.x,m.y,m.r,f.steady);
  for(const p of f.shadows)if(p.lit)hare(a,p.x,p.y,p.scale,1,0);
  if(f[f.mode]&&!f.steady)return;
  const text=!lit?'HEADLIGHT THEATRE':f.steady>0?'HOLD STILL':'ROLL · STOP · HOLD';
  polygon(a,[[-1.55,2.551],[1.55,2.551],[1.47,2.384],[1.55,2.218],[-1.55,2.218],[-1.47,2.384]],ink);
  type(a,text,2.368,.232,lit?aqua:gold,2.86);
  return
 }
 // Two hares chase one another round the moon. Alone, a hare catches
 // a falling star and carries it home. The last pose matches the lobby print.
 const run=clamp((t-.08)/.72),phase=tau*run,stop=clamp((t-.80)/.13);
 const chase=Math.sin(Math.PI*run),jump=Math.abs(Math.sin(phase*4));
 const join=clamp(t/.13);
 for(const m of f.moons)moon(a,m.x*(1-join),m.y+.14*join,m.r+(.795-m.r)*join,0);
 for(let i=0;i<(solo?1:2);i++){
  const side=i?1:-1,dir=i?-1:1;
  const x=solo?1.17*Math.sin(phase):side*((1-join)*.64+join*(.34+chase*.92)*Math.cos(phase));
  const y=1.54+.21*jump+(solo?.44*chase:side*.42*Math.sin(phase))+.05*stop;
  if(solo){
   const u=x+.297+.46*(1-join),v=y+.124+.61*(1-join);
   glow(a,u,v,.37,'#ff7423');star(a,u,v,.163,red);star(a,u,v,.087,cream)
  }
  if(Math.abs(x)>.58){a.save();a.globalAlpha=clamp((Math.abs(x)-.58)*2);glow(a,x,y,.74,cream);a.restore()}
  hare(a,x,y,2.04,i&&t<.07?1:dir,-side*.26*jump,i?aqua:red,jump)
 }
 for(let i=0;i<11;i++)star(a,1.42*Math.cos(i*2.4),.8+1.6*((i*.37+t)%1),.07*chase,cream);
 if(stop){
  a.save();a.globalAlpha=stop;
  polygon(a,[[-1.14,.825],[1.14,.825],[1.04,.65],[1.14,.475],[-1.14,.475],[-1.04,.65]],'#922341');
  type(a,solo?'STAR CATCHER':'TOGETHER',.638,.203,cream,1.94);a.restore()
 }
}
function material(a){
 if(!a)return new T.MeshBasicMaterial({color:0x24476e,side:T.DoubleSide});
 const map=new T.CanvasTexture(a.canvas);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 return new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide})
}
export function harePrint(solo){
 const a=sheet(336,272);
 if(a){
  a.setTransform(200,0,0,-200,168,136);
  a.fillStyle=cream;a.fillRect(-.84,-.68,1.68,1.36);
  a.fillStyle='#203557';a.fillRect(-.78,-.405,1.56,1.021);
  moon(a,0,.107,.444,0);
  hare(a,solo?-.065:-.214,.087,1.48,1,0,red);
  if(solo)star(a,.15,.183,.126,red);else hare(a,.214,.087,1.48,-1,0,aqua);
  type(a,solo?'STAR CATCHER':'TOGETHER',-.541,.148,ink,1.48);
  disc(a,0,.612,.041,red)
 }
 return new T.Mesh(new T.PlaneGeometry(.84,.68),material(a))
}
export function hareArt(g,site,x=-18){
 const stage=new T.Group(),pins=new T.Group();
 stage.name='Two Hares';stage.rotation.y=site.yaw;stage.position.copy(site.at(x,18));
 pins.name='Two Hares prints';pins.rotation.y=site.yaw+Math.PI;pins.position.copy(site.at(-3.2,11.65,1.55));
 g.scene.add(stage,pins);
 const pair=harePrint(false),solo=harePrint(true);pair.position.x=-.47;solo.position.x=.47;
 pair.rotation.z=.065;solo.rotation.z=-.055;pair.visible=solo.visible=false;pins.add(pair,solo);
 const bg=sheet(900,640),a=sheet(900,640);
 if(bg)backdrop(bg);
 const cloth=new T.Mesh(new T.PlaneGeometry(4.5,3.2),material(a));
 cloth.name='Moon cloth';cloth.position.y=1.6;stage.add(cloth);
 const rig=goodsBatch(false),wood=0x603323,brass=0xf4b852;
 for(const s of [-1,1]){
  rig.box(2.28*s,1.66,0,.072,3.32,.084,wood);
  rig.box(2.28*s,.054,0,.224,.108,.65,wood);
  rig.box(2.28*s,3.3,0,.113,.16,.113,brass);
  for(let i=0;i<6;i++)rig.box(2.27*s,.133+i*.566,.01,.106,.036,.117,brass)
 }
 rig.box(0,3.228,0,4.72,.069,.073,wood);
 for(const u of [0,1.5]){
  rig.box(u,.04,4.5,.4,.08,.33,wood);
  rig.box(u,.504,4.5,.042,.989,.042,brass)
 }
 const puppet=new T.Shape(outline.map(([u,v])=>new T.Vector2(u,v)));
 const eye=new T.Path();eye.absarc(.083,.05,.012,0,tau,true);puppet.holes.push(eye);
 const card=new T.ExtrudeGeometry(puppet,{depth:.015,bevelEnabled:false});
 card.setIndex(Array.from({length:card.attributes.position.count},(_,i)=>i));
 rig.add(card,0,1.12,4.5,0xa74f28);
 rig.box(1.5,.96,4.5,.26,.14,.134,wood);
 const hardware=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
 const stand=new T.Mesh(rig.finish(),hardware);stand.name='Brass rod and cutout';stage.add(stand);
 const moving=goodsBatch(false);moving.box(0,.1,0,.031,.24,.042,brass);
 moving.box(0,.25,0,.102,.086,.091,0xce351c);
 const lever=new T.Mesh(moving.finish(),hardware);lever.name='Shutter';lever.position.set(1.5,.97,4.5);stage.add(lever);
 let last='',lane=x;
 function update(f){
  pair.visible=f.pair;solo.visible=f.solo;
  stage.visible=!f.folded;if(!stage.visible)return;
  if(lane!==(f.lane??x)){lane=f.lane??x;stage.position.copy(site.at(lane,18))}
  lever.rotation.z=f.shutter?-.86:.86;
  cloth.material.color.setScalar(f.night?1:.47);
  if(!a||!bg)return;
  // Quantise moving ink to a few millimetres. No texture uploads while
  // stationary. The finale uses the cadence of a hand-cranked projector.
  const key=f.play!=null?f.mode+Math.floor(f.play*24*10):
   f.mode+':'+Number(f[f.mode])+':'+Math.round(36*f.steady)+f.shadows.map(p=>p.lit?[p.x,p.y,p.scale,p.beamX,p.beamY].map(n=>Math.round(n*120)).join(','):'').join('/');
  if(key===last)return;
  last=key;a.setTransform(1,0,0,1,0,0);a.drawImage(bg.canvas,0,0);
  a.setTransform(200,0,0,-200,450,640);show(a,f);cloth.material.map.needsUpdate=true
 }
 function dispose(){
  const materials=new Set();
  for(const group of [stage,pins]){
   group.removeFromParent();
   for(const mesh of group.children){
    mesh.geometry.dispose();materials.add(mesh.material)
   }
  }
  for(const m of materials){m.map?.dispose();m.dispose()}
 }
 return {update,stage,pins,dispose}
}

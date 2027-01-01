// West Clinic's brass drop indicators, enamel test cups and cord guides.
// In each cabinet +Z points out from the wall.
import * as T from 'three';
import {goodsBatch} from './goods-batch.js';

const ivory=0xffe8b2,green=0x28736a,iron=0x17272a,gold=0xd79543,wood=0x633a27;
const wards=[0xd84c32,0x2589ae,0xd68e21],pi=Math.PI;
function sheet(){
 const page=document.createElement('canvas');page.width=512;page.height=576;
 const c=page.getContext('2d');
 c.textAlign='center';
 ['ღამის ზარი    /    NIGHT BELL','01','02','03','RELEASE','CUT','REPAIRED','DISCONNECTED','RING'].forEach((t,i)=>{
  c.fillStyle=i===5||i===7?'#94271c':i===4||i===6||i===8?'#22624e':'#15292b';
  c.fillRect(0,i*64,512,64);
  c.fillStyle='#fff2cc';c.font='bold '+(!i?34:48)+'px "Warm Sans", sans-serif';
  c.fillText(t,256,64*i+(!i?44:49),482)
 });
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}
function label(b,i,x,y,z,w,h){
 const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
 for(let j=0;j<4;j++){
  const u=uv.getX(j),v=uv.getY(j);
  uv.setXY(j,i>=1&&i<=3?.4+.2*u:.01+.98*u,1-(i+.04+.92*(1-v))/9)
 }
 b.add(geo,x,y,z,0xffffff,0,0,0,true)
}
function build(g,p,s){
 const root=new T.Group(),map=sheet();
 root.name='Night Bell • Vera';
 const paint=new T.MeshBasicMaterial({vertexColors:true}),text=new T.MeshBasicMaterial({map});
 function mount(b,base,yaw=pi,mat=paint){
  const mesh=new T.Mesh(b.finish(),mat);
  mesh.position.copy(base);mesh.rotation.y=yaw;root.add(mesh);return mesh
 }
 const panel=p.board.clone().setY(p.board.y+.36);
 const brass=()=>goodsBatch(true),board=brass(),type=brass(),flags=[],spoons=[],knots=[],wires=[];
 board.box(0,1.36,0,1.25,.96,.13,wood);
 board.box(0,1.36,.065,1.19,.9,.028,gold);
 board.box(0,1.36,.081,1.15,.86,.022,iron);
 label(type,0,0,1.68,.097,1.11,.14);
 for(let i=0;i<3;i++){
  const x=.365*(1-i),flag=brass();
  board.box(x,1.35,.095,.322,.43,.013,0x050e11);
  board.box(x,1.54,.105,.32,.035,.022,gold);
  label(type,i+1,x,1.411,.109,.253,.172);
  flag.box(x,1.41,.12,.297,.189,.02,wards[i]);
  flag.box(x,1.41,.132,.185,.013,.01,ivory);
  flags.push(mount(flag,panel,pi/2))
 }
 mount(board,panel,pi/2);mount(type,panel,pi/2,text);
 const result=brass();
 label(result,s.outcome==='cut'?7:6,0,1.029,.104,1.04,.127);
 const badge=mount(result,panel,pi/2,text);
 const base=p.cups[1],fixed=brass(),signs=brass();
 fixed.box(0,1.015,.108,2.67,.058,.39,wood);
 fixed.box(0,1.023,.31,2.67,.029,.019,gold);
 for(let i=0;i<3;i++){
  const x=base.x-p.cups[i].x,h=[.165,.184,.15][i],color=wards[i];
  fixed.box(x,1.279,-.03,.72,.52,.068,iron);
  fixed.box(x,1.284,.01,.685,.48,.018,green);
  fixed.box(x,1.128,.022,.65,.158,.012,color);
  label(signs,i+1,x,.914,.06,.275,.143);
  fixed.box(x,.914,.046,.31,.176,.02,gold);
  fixed.vessel(x,1.047,.162,[[.001,0],[.094,0],[.111,.014],[.119,h],[.104,h],[.096,.028],[.001,.028]],ivory,18);
  fixed.ring(x,1.047+h,.162,.113,.009,iron);
  fixed.ring(x+.133,1.047+h*.54,.162,.054,.013,color,0);
  fixed.vessel(x,1.047,.162,[[.115,.05],[.118,.083]],color,18);
  const spoon=brass();
  spoon.box(0,.136,0,.023,.28,.013,ivory);
  spoon.add(new T.SphereGeometry(.037,10,6).scale(1,1.48,.38),0,.296,0,gold);
  const handle=mount(spoon,p.cups[i]);handle.position.z-=.162;handle.position.y+=1.173;
  spoons.push(handle);
  const a=base.x-p.pulls[i].x,b=base.z-p.pulls[i].z,d=base.x-p.cut[i].x;
  fixed.box(a,1.476,b-.071,.6,1.32,.146,wood);
  fixed.box(a,1.476,b+.009,.55,1.269,.025,iron);
  fixed.box(a,1.41,b+.026,.51,.26,.021,green);
  for(const y of [1.28,1.54])fixed.box(a,y,b+.042,.51,.018,.02,ivory);
  // The resting bob covers the top of the guide. Keep the ward on
  // a projecting enamel tab alongside the stripe, clear of its travel.
  fixed.box(a-.443,1.41,b-.044,.36,.28,.119,iron);
  fixed.box(a-.443,1.41,b+.022,.344,.264,.022,color);
  label(signs,i+1,a-.443,1.41,b+.036,.272,.187);
  label(signs,4,a+.148,1.41,b+.043,.194,.074);
  fixed.box(a,1.453,b+.074,.022,1.061,.023,ivory);
  fixed.ring(a,.942,b+.074,.078,.017,gold,0);
  fixed.box(a,1.905,b+.065,.5,.035,.026,color);
  const knot=brass();
  knot.add(new T.SphereGeometry(.064,12,8),0,1.92,.081,0xfb6734);
  knot.box(0,1.92,.142,.104,.017,.009,ivory);
  knots.push(mount(knot,p.pulls[i]));
  const repaired=s.outcome==='fixed'&&s.fault===i;
  fixed.box(d,1.51,b-.079,.387,.59,.15,iron);
  label(signs,repaired?8:5,d,1.29,b+.009,.35,.106);
  fixed.add(new T.CylinderGeometry(.145,.162,.104,20),d,1.605,b+.048,gold,pi/2);
  fixed.ring(d,1.605,b+.102,.129,.01,wood,0);
  const wire=brass();
  wire.box(0,1.526,.13,.018,.221,.021,ivory);
  wire.add(new T.SphereGeometry(.04,10,6),0,1.413,.13,repaired?0x36ca84:0xb03324);
  wires.push(mount(wire,p.cut[i]))
 }
 mount(fixed,base);mount(signs,base,pi,text);
 g.scene.add(root);
 return {
  show(pulse){
   badge.visible=!!s.outcome;
   for(let i=0;i<3;i++){
    const live=i===s.fault,travel=live&&s.pulling?s.travel:0;
    spoons[i].rotation.z=-.09+pulse*(live?.89:.076);
    knots[i].position.y=p.pulls[i].y-(s.outcome==='fixed'&&live?.51:travel);
    knots[i].position.x=p.pulls[i].x+(live&&!s.pulling?.041*pulse:0);
    flags[i].position.y=panel.y-(s.flags[i]?.187:0);
    wires[i].position.y=p.cut[i].y-(live&&s.rewind>0?.13*s.rewind/12:0);
    wires[i].visible=!(s.outcome==='cut'&&live)
   }
  },
  dispose(){
   root.removeFromParent();
   root.children.forEach(m=>m.geometry.dispose());
   paint.dispose();text.dispose();map.dispose()
  }
 }
}

export function nightBellArt(g,points,s){
 let set,phase=-1,last='';
 function dispose(){set?.dispose();set=null;phase=-1}
 function update(){
  const player=g.player?.pos;
  if(g.simOnly||!globalThis.document||!g.scene||!player||
   (player.distanceToSquared(points.board)>25**2&&player.distanceToSquared(points.cups[1])>32**2)){
   if(set)dispose();
   return
  }
  if(last!==s.outcome){dispose();last=s.outcome}
  set??=build(g,points,s);
  const time=s.time||0,cycle=Math.floor(time/4),t=time%4;
  const active=s.started&&!s.outcome;
  if(active&&cycle!==phase&&Math.abs(player.y-points.cups[1].y)<3){
   phase=cycle;
   g.audio?.playAt?.('phone_ring',points.pulls[s.fault],{volume:.41})
  }
  set.show(!s.outcome&&t<1.7?Math.sin(15*t)*(.95-.29*t):0)
 }
 return {update,restore:dispose,dispose}
}

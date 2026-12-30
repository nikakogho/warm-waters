// Four short hydraulic legs carry a low, wedge-front engineering cab.
// One merged batch for the chassis and one for each rigid leg segment.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function walkerArt(){
 const root=new T.Group(),parts=[],legs=[];
 root.name='engineering-walker';
 const olive=0x606435,panel=0x7b7b4e,edge=0x373c2a,black=0x171b18,steel=0x62645c,
  chrome=0xc5c6b1,glass=0x273941,yellow=0xe6ac30,rust=0x785632;
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.26,roughness:.68});
 function add(g,col,x,y,z,rx=0,ry=0,rz=0){
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  const c=new T.Color(col),n=g.attributes.position.count,v=new Uint8Array(n*3);
  for(let i=0;i<n;i++)v.set([255*c.r,255*c.g,255*c.b],i*3);
  g.setAttribute('color',new T.Uint8BufferAttribute(v,3,true));parts.push(g);
 }
 const box=(c,x,y,z,w,h,d,...rot)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,...rot);
 const drum=(c,x,y,z,r,h,...rot)=>add(new T.CylinderGeometry(r,r,h,r<.08?6:r<.15?9:12),c,x,y,z,...rot);
 const pin=(c,x,y,z,r,h)=>drum(c,x,y,z,r,h,0,0,Math.PI/2);
 const take=()=>mergeGeometries(parts.splice(0));
 function mesh(name,geo,material=mat){
  const m=new T.Mesh(geo,material);m.name=name;m.castShadow=m.receiveShadow=true;root.add(m);return m;
 }
 // Sloping armour, inset angled windscreen, black seals, rain visor.
 box(edge,0,1.025,0,1.92,.36,2.86);
 box(olive,0,1.36,-.06,1.87,.48,2.72);
 box(olive,0,1.88,-.23,1.72,.63,2.25);
 box(panel,0,1.88,.994,1.72,.82,.32,-.55);
 box(black,0,1.896,1.18,1.61,.585,.04,-.55);
 box(edge,0,2.205,-.03,1.88,.088,2.11);
 box(panel,0,2.26,-.09,1.79,.048,2.03);
 box(black,0,1.415,1.339,.95,.32,.1);
 for(let i=-5;i<=5;i++)box(steel,i*.08,1.41,1.398,.031,.27,.025);
 // Ribbed armoured rear access hatch and external release wheel.
 box(black,0,1.555,-1.419,1.26,1.21,.086);
 box(panel,0,1.557,-1.468,1.17,1.11,.065);
 box(edge,0,1.887,-1.511,.76,.28,.035);
 for(let i=-1;i<=1;i++)box(black,0,1.887+i*.076,-1.537,.65,.04,.036);
 add(new T.TorusGeometry(.164,.022,6,18),yellow,0,1.402,-1.58);
 drum(steel,0,1.402,-1.56,.057,.15,Math.PI/2);
 for(let i=0;i<3;i++)box(yellow,0,1.402,-1.58,.315,.02,.028,0,0,i*Math.PI/3);
 for(const s of [-1,1]){
  // Oil coolers and upright stack shields frame the stern. The louvres
  // break the top edge, leaving a dark recess behind each raised fin.
  box(edge,s*.795,1.935,-1.407,.323,.479,.218);
  box(black,s*.795,1.931,-1.524,.28,.391,.043);
  for(let i=-2;i<=2;i++)box(olive,s*.795,1.927+i*.073,-1.561,.256,.031,.086,.38);
  drum(steel,s*1.018,1.701,-1.461,.096,.83);
  drum(edge,s*1.018,1.683,-1.461,.117,.612);
  for(const y of [1.422,1.922])drum(panel,s*1.018,y,-1.461,.127,.063);
  drum(rust,s*1.018,2.118,-1.461,.102,.053);
  drum(black,s*1.018,2.148,-1.461,.078,.016);
  // Recessed hatch, latches and scuffed lower kick strip.
  box(edge,s*.473,1.415,-1.511,.034,.516,.035);
  box(steel,s*.424,1.126,-1.516,.163,.065,.049);
  box(olive,s*.327,1.426,-1.508,.182,.365,.023);
  box(black,s*.763,1.233,-1.46,.24,.261,.181);
  box(steel,s*.763,1.232,-1.551,.201,.045,.089);
  box(edge,s*.781,1.742,-1.512,.262,.041,.10);
  box(glass,s*.389,1.917,1.199,.723,.487,.024,-.55);
  box(black,s*.875,1.888,.486,.058,.51,.77);
  box(glass,s*.906,1.888,.486,.024,.419,.681);
  box(olive,s*.884,1.867,-.657,.078,.511,1.03);
  for(let j=-3;j<=3;j++)box(edge,s*.935,1.861,-.651+j*.12,.06,.34,.059,-.24);
  box(panel,s*.965,1.416,-.072,.081,.283,2.42);
  box(edge,s*.965,1.24,-.072,.154,.072,2.55);
  for(let j=-4;j<=4;j++)pin(steel,s*1.011,1.427,j*.27,.027,.044);
  box(black,s*.69,1.453,1.344,.303,.24,.22);
  drum(0xffe6a0,s*.69,1.453,1.46,.094,.047,Math.PI/2);
  box(steel,s*.71,.922,1.586,.195,.26,.58);

  for(let j=-1;j<=1;j+=2)drum(steel,s*.59,1.56+j*.358,-1.505,.055,.248);
  box(edge,s*.795,1.607,-1.413,.213,.37,.118);
  box(0x971f12,s*.795,1.69,-1.482,.133,.122,.046);
  box(yellow,s*.795,1.536,-1.482,.133,.101,.046);
  // Paired smoke ejectors recessed into shoulder housings.
  box(edge,s*.948,1.908,-1.149,.266,.37,.358);
  drum(steel,s*1.04,2.037,-1.166,.112,.467,-.33,0,-s*.24);
  drum(black,s*1.092,2.248,-1.244,.095,.043,-.33,0,-s*.24);
  for(const j of [-1,1])pin(edge,s*.985,1.073,j*.844,.217,.255);
 }
 drum(edge,0,2.303,-.52,.42,.052);
 drum(olive,0,2.335,-.52,.369,.023);
 box(edge,0,1.018,-1.524,1.085,.078,.079);
 box(steel,0,1.05,-1.559,1.09,.02,.034);
 box(edge,0,1.72,-1.518,.955,.029,.051);
 box(steel,0,2.127,-1.519,.565,.032,.082);
 box(olive,0,2.189,-1.213,1.201,.103,.583);
 for(const s of [-1,1])box(olive,s*.801,1.242,-1.282,.354,.188,.371);
 mesh('walker-hull',take());
 // Blade and its sacrificial steel cutting edge. Sheared hazard bands.
 box(edge,0,.814,1.652,2.63,.82,.194,-.12);
 box(steel,0,.421,1.714,2.68,.132,.17);
 box(black,0,.867,1.751,2.60,.352,.022,-.12);
 for(let i=-4;i<=4;i++){
  const g=new T.BoxGeometry(.139,.342,.012),p=g.attributes.position;
  for(let j=0;j<p.count;j++)p.setX(j,p.getX(j)+.55*p.getY(j));
  add(g,yellow,i*.28,.87,1.77,-.12);
 }
 box(olive,0,1.221,1.582,2.66,.074,.20);
 for(let i=-5;i<=5;i++)drum(edge,i*.24,.438,1.80,.023,.025,Math.PI/2);
 for(const s of [-1,1])box(olive,s*1.17,.811,1.651,.083,.74,.235,-.12);
 const blade=mesh('walker-blade',take());
 const lampMat=new T.MeshStandardMaterial({color:yellow,emissive:yellow,emissiveIntensity:.45});
 for(const s of [-1,1])box(yellow,.805*s,2.29,.858,.107,.096,.135);
 mesh('walker-status',take(),lampMat);
 // Leg pivots lie at the top of each link. Pin axes are parallel to X.
 const L=.601;
 for(const upper of [true,false]){
  box(upper?olive:edge,0,-L/2,0,.324,L,.254);
  pin(edge,0,0,0,.18,.384);pin(steel,0,0,0,.127,.419);pin(rust,0,0,0,.054,.428);
  for(const s of [-1,1]){
   drum(steel,s*.176,-.23,0,.059,.312);
   drum(chrome,s*.176,-.452,0,.037,.166);
  }
  if(upper)box(panel,0,-.285,0,.327,.129,.269);
  else box(yellow,0,-.369,0,.33,.058,.259);
  const geo=take();
  if(upper)for(const side of [-1,1])for(const dir of [-1,1])legs.push({side,dir,upper:mesh('walker-thigh',geo)});
  else for(const l of legs)l.lower=mesh('walker-shin',geo);
 }
 box(steel,0,.12,0,.404,.149,.59);
 box(black,0,.049,0,.453,.068,.65);
 for(let j=-2;j<=2;j++)box(edge,0,.025,j*.13,.47,.05,.085);
 pin(olive,0,.19,0,.113,.36);
 const shoe=take();
 for(const l of legs)l.foot=mesh('walker-pad',shoe);
 let jab=0,phase=0,disabled=false,damaged=false;
 function step(dt,speed,turn){
  jab=disabled||!dt?0:Math.max(0,jab-dt);
  blade.position.z=.26*Math.sin(jab*4*Math.PI);
  const rate=disabled?0:Math.abs(speed)+1.12*Math.abs(turn);
  phase=(phase+dt*rate/1.42)%1;
  lampMat.emissiveIntensity=disabled?0:damaged?1:.45;
  for(const {side,dir,upper,lower,foot} of legs){
   const cycle=(phase+(side*dir>0?.5:0))%1;
   const weight=rate?Math.min(1,rate*2):0;
   const swing=Math.max(0,cycle*2-1);
   const slide=(cycle<.5?.5-2*cycle:-.5*Math.cos(swing*Math.PI))*weight;
   const x=side*1.133,z=dir*.844,h=.174*weight*Math.sin(Math.PI*swing);
   const d=rate?slide*.72*(speed-side*turn*1.12)/rate:0;
   const mid=Math.atan2(d,1.073-.19-h),knee=Math.acos(Math.hypot(d,1.073-.19-h)/(2*L));
   const a=mid+dir*knee;
   upper.position.set(x,1.073,z);upper.rotation.x=-a;
   lower.position.set(x,1.073-L*Math.cos(a),z+L*Math.sin(a));lower.rotation.x=-(mid-dir*knee);
   foot.position.set(x,h,z+d);
  }
 }
 step(0,0,0);
 return {root,step,ram(){if(!disabled)jab=.25},disable(v=true){disabled=v;lampMat.color.set(v?edge:damaged?0xff3411:yellow);step(0,0,0)},
  damaged(v){damaged=v;lampMat.emissive.set(v?0xff2410:yellow);lampMat.color.set(disabled?edge:v?0xff3411:yellow)}};
}

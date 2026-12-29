import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {along} from './survey-sites.js';

const ink='#173c3a',teal='#266057',cream='#f5deb0',rust='#ae442d',brass='#d39e55';
const fascia=[0,0,768,128],poster=[0,136,256,372],news=[264,136,248,372],note=[520,136,240,348];
function artwork(){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=512;
 const pen=canvas.getContext('2d');
 function rect(c,...args){pen.fillStyle=c;pen.fillRect(...args)}
 function label(c,font,text,...args){
  pen.fillStyle=c;pen.textAlign='center';pen.font=font;pen.fillText(text,...args)
 }
 function circle(c,x,y,r){pen.fillStyle=c;pen.beginPath();pen.arc(x,y,r,0,2*Math.PI);pen.fill()}
 rect(cream,0,0,768,512);rect(ink,...fascia);
 for(const y of [7,115])rect(brass,10,y,748,4);
 label(cream,'bold 86px serif','პრესა',384,86);
 for(const x of [105,663]){
  for(let i=0;i<3;i++)rect(brass,x-66+10*i,50+i*13,132-i*20,4)
 }
 rect('#e8bd78',8,144,240,356);circle(rust,165,275,65);
 for(let j=0;j<3;j++){
  pen.fillStyle=['#b6623e','#38645e',ink][j];pen.beginPath();pen.moveTo(8,470);
  for(let i=0;i<=120;i++)pen.lineTo(8+i*2,282+j*47+Math.sin(i/21+j*2)*33+Math.sin(i/11)*7);
  pen.lineTo(248,470);pen.fill()
 }
 for(let i=0;i<13;i++){
  const x=8+18*i,y=400-33*Math.sin(i*.43)-i*3;
  rect(ink,x,y,18,465-y);
  for(let j=0;j<3;j++)if((j+i)%4)rect(brass,x+5,y+6+j*13,5,7)
 }
 label(ink,'bold 44px serif','თბილისი',128,199,224);
 label(cream,'bold 19px serif','T B I L I S I',128,457);
 rect('#eee1bd',...news);label(ink,'bold 39px serif','საღამო',388,184);
 rect(rust,272,192,232,6);rect(ink,272,205,232,3);
 pen.drawImage(canvas,12,214,232,216,273,217,113,105);
 for(let i=0;i<4;i++)for(let j=0;j<35;j++){
  if(i<2&&j<14)continue;
  rect(j%7?'#695641':ink,273+i*59,216+j*8,54-(j%7===6?23:0),j%7?3:6)
 }
 rect('#e3cfa2',...note);rect(rust,530,147,220,90);
 label(cream,'bold 40px serif','სტამბა',640,206);
 label(ink,'bold 24px serif','PRINT WORKS',640,275);
 for(let i=0;i<6;i++){
  rect('#917958',541,290+i*30,196,2);
  label(ink,'bold 17px serif',['I','II','III','IV','V','VI'][i],572,312+i*30);
  label(ink,'bold 18px serif',i===5?'9:00 – 14:00':'8:00 – 18:00',668,312+i*30)
 }
 let seed=7;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<4800;i++)rect(i%2?'#edc88440':'#592f1828',rand()*768,rand()*512,rand()*5,rand()*2);
 rect('#fff',536,486,216,26);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}

// Both sites use one soft contact stamp under the feet and canopy.
function shade(){
 const data=new Uint8Array(32*32*4);
 for(let i=0;i<1024;i++){
  const edge=Math.max(Math.abs(i%32-15.5),Math.abs((i>>5)-15.5));
  data[i*4+3]=Math.min(108,Math.max(0,15.5-edge)*13)
 }
 const tex=new T.DataTexture(data,32,32);tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false})
}

export function printSite(line,height,s,paint,shadow){
 const [x,z]=along(line,s,-13.65),[tx,tz]=along(line,s);
 const site=new T.Group();site.rotation.y=Math.atan2(tx-x,tz-z);
 site.name=s===1660?'Evening papers':'Tailor · deliveries';
 site.position.set(x,height(x,z),z);site.updateMatrix();
 const parts=[],shades=[];
 function add(geo,x,y,z,tint,uvRect,rz=0,rx=0){
  const uv=geo.attributes.uv,color=new T.Color(tint),attr=new T.BufferAttribute(new Float32Array(uv.count*3),3);
  for(let i=0;i<uv.count;i++){
   attr.setXYZ(i,color.r,color.g,color.b);
   if(uvRect){
    const [a,b,w,h]=uvRect;
    uv.setXY(i,(a+2+(w-4)*uv.getX(i))/768,1-(b+2+(h-4)*(1-uv.getY(i)))/512)
   }else uv.setXY(i,.82,.024)
  }
  geo.setAttribute('color',attr);parts.push(geo.rotateZ(rz).rotateX(rx).translate(x,y,z))
 }
 const box=(x,y,z,w,h,d,c,rz,rx)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,null,rz,rx);
 const art=(a,x,y,z,w,h,rz,rx)=>add(new T.PlaneGeometry(w,h),x,y,z,'white',a,rz,rx);
 function foot(x,z,w,d){
  const panel=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,.018,z);
  const pos=panel.attributes.position;
  for(let i=0;i<4;i++){
   const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(site.matrix);
   pos.setY(i,height(p.x,p.z)-site.position.y+.018)
  }
  shades.push(panel)
 }
 function planter(cx,cz){
  foot(cx,cz,.94,.91);
  add(new T.CylinderGeometry(.198,.187,.13,10),cx,-.003,cz,'#763a27');
  add(new T.CylinderGeometry(.29,.19,.42,10),cx,.2,cz,'#95462f');
  add(new T.CylinderGeometry(.31,.31,.08,10),cx,.4,cz,'#c57047');
  add(new T.CylinderGeometry(.265,.265,.01,10),cx,.445,cz,'#402f23');
  for(let i=0;i<14;i++){
   const angle=i*2.4,y=.59+.12*Math.sin(i*4),r=.16+Math.sin(i)*.08;
   add(new T.SphereGeometry(1,5,3).scale(.082,.28,.055).rotateZ(-.61).rotateY(-angle),
    cx+Math.cos(angle)*r,y,cz+Math.sin(angle)*r,['#476330','#698840','#899846'][i%3])
  }
 }
 function papers(x,y,z){
  for(let j=0;j<4;j++)box(x,y+.02+j*.04,z,.32+j*.003,.04,.43,j%2?'#d0ba91':'#ebdbb9');
  art(news,x,y+.162,z,.326,.425,0,-Math.PI/2);
  box(x,y+.082,z,.009,.166,.44,'#9d7044');box(x,y+.082,z,.34,.168,.012,'#93633c')
 }
 if(s===1660){
  foot(0,-.1,4.95,2.1);
  for(const i of [-1,1]){
   const x=1.89*i;
   foot(x,-.28,.62,1.7);
   box(x,1.15,-.48,.118,2.38,.118,ink);
   box(x,.078,-.48,.195,.29,.195,teal);
   box(x,1.83,.02,.065,1.39,.065,teal,0,.94);
   box(x,2.24,0,.102,.1,1.59,ink);
   for(const y of [.21,1.39,2.1])box(x,y,-.48,.143,.04,.143,brass)
  }
  box(0,2.34,0,4.27,.115,1.72,teal,0,.08);
  for(let i=-9;i<=9;i++)box(i*.226,2.41,0,.022,.03,1.68,'#50746a',0,.08);
  box(0,2.15,.858,4.28,.29,.067,ink);
  for(const y of [2.01,2.30])box(0,y,.895,4.29,.022,.027,brass);
  art(fascia,0,2.15,.896,1.69,.28);
  for(const i of [-1,1]){
   box(i*1.52,2.15,.895,1.04,.027,.014,brass);
   box(i*.944,2.15,.895,.075,.075,.018,cream,.785)
  }
  // Poster back and clips. Leave the seat side open to the gardens.
  box(-1.02,1.26,-.48,1.72,1.75,.07,teal);
  box(-1.02,1.38,-.432,1.56,1.24,.05,'#826045');
  art(poster,-1.36,1.415,-.401,.73,1.08,.023);
  art(note,-.637,1.465,-.399,.54,.799,-.05);
  for(const cx of [-1.66,-1.08,-.85,-.44])box(cx,cx<-1?1.93:1.84,-.39,.023,.023,.015,brass);
  for(const cx of [-1.7,-.38,.27,1.65]){
   box(cx,.188,.008,.065,.51,.44,ink);
   if(cx>0){
    box(cx,.41,-.046,.08,.05,.775,ink);
    box(cx,.772,-.41,.061,.785,.063,ink)
   }
   foot(cx,0,.36,.68)
  }
  for(let i=0;i<6;i++){
   const wood=['#a75932','#b27040','#884628'][i%3];
   box(.966,.454,-.234+i*.098,1.72,.054,.083,wood);
   box(.966,.65+i*.098,-.37,1.72,.08,.054,wood)
  }
  // Ink-stained counter and a twine-bound second edition.
  box(-1.03,.41,-.04,1.59,.66,.57,ink);
  for(let i=0;i<9;i++)box(-1.72+i*.172,.421,.256,.159,.585,.028,i%3?teal:'#28534b');
  box(-1.03,.752,-.036,1.75,.074,.733,'#75422d');
  papers(-1.603,.79,-.058);papers(-1.22,.79,-.031);
  art(news,-.653,.792,.014,.31,.437,.15,-Math.PI/2);
  planter(-2.39,.052);planter(2.37,-.156)
 }else{
  // Shop returns, on the shutter side clear of the phone, tree and doorway.
  foot(-2.73,.03,1.71,1.06);
  for(const x of [-3.17,-2.29])box(x,-.008,0,.115,.14,.49,'#654733');
  for(let i=0;i<2;i++){
   box(-2.73,.22+i*.398,0,1.08,.385,.614,i?'#835139':'#754827');
   for(let j=0;j<3;j++)box(-2.73,.1+i*.398+j*.127,.323,1.13,.105,.044,['#a66939','#bd854b','#925735'][j]);
   for(const x of [-3.146,-2.314])box(x,.22+i*.398,.35,.072,.382,.036,'#6a4330')
  }
  for(let j=0;j<5;j++){
   const x=-3.14+j*.199,cloth=['#486570',rust,cream,teal,'#c09658'][j];
   add(new T.CylinderGeometry(.09,.091,.674,10),x,.915,0,cloth,null,0,Math.PI/2);
   add(new T.CylinderGeometry(.036,.036,.69,8),x,.915,0,'#62432e',null,0,Math.PI/2);
   add(new T.CylinderGeometry(.094,.094,.054,10),x,.915,.147,cream,null,0,Math.PI/2)
  }
  art(poster,-2.71,.441,.381,.44,.633,-.073);
  planter(-3.71,.043)
 }
 site.add(new T.Mesh(mergeGeometries(parts),paint),new T.Mesh(mergeGeometries(shades),shadow));
 site.children[0].receiveShadow=true;
 return site
}

export function installKerbside(g){
 if(!g.scene||!globalThis.document?.createElement)return;
 const line=g.world.uptown.roads[0];
 const stops=[1660,1574].map(s=>({s,at:along(line,s,-13.65)}));
 let cooldown=0,paint,shadow;
 return dt=>{
  if((cooldown-=dt)>0)return;
  cooldown=.3;
  const pos=g.player.pos;
  for(const q of stops){
   const near=(pos.x-q.at[0])**2+(pos.z-q.at[1])**2<130**2;
   if(near&&!q.site){
    paint??=new T.MeshStandardMaterial({map:artwork(),vertexColors:true,roughness:.87});
    shadow??=shade();
    q.site=printSite(line,(x,z)=>g.world.groundAt(x,z),q.s,paint,shadow);
    g.scene.add(q.site)
   }
   if(q.site)q.site.visible=near
  }
 }
}

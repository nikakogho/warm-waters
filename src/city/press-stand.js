// A shallow news stand and seal locker against the same OSM wall (16743).
// Measured from the Besiki junction. The lateral coordinate is the right
// side of Griboedov South, positive towards the building.
import * as T from 'three';
import {along} from './survey-sites.js';

export function buildPressStand(u,scene){
 if(u.press)return u.press;
 const line=u.lanes.find(l=>l.label==='Griboedov South').points;
 const at=(d,side,h=0)=>{
  const [x,z]=along(line,d,side);
  return new T.Vector3(x,u.ground(x,z)+h,z)
 };
 const stand=at(48,8.62),seal=at(73.6,9.14,1.1),face=at(48,7).sub(stand);
 face.y=0;face.normalize();
 const patrols=[[40,51,65].map(d=>at(d,6.6)),[88,64,48].map(d=>at(d,-6.4))];
 const root=new T.Group();
 root.name='Griboedov · press';root.visible=false;root.position.copy(stand);
 root.rotation.y=Math.atan2(face.x,face.z);
 const locker=new T.Group();
 locker.position.copy(seal).sub(stand).applyAxisAngle(new T.Vector3(0,1,0),-root.rotation.y);
 root.add(locker);scene.add(root);
 const {closed,open,stamp}=display(root,locker);
 open.visible=false;
 return u.press={
  stand,seal,at,face,patrols,guards:patrols.map(row=>row[0].clone()),district:'rustaveli',group:root,
  inside(x,z){
   for(const q of [stand,seal]){
    const a=x-q.x,b=z-q.z;
    if(a*a+b*b<3.6**2&&(a*face.x+b*face.z)<(q===stand?8.62:9.14)-5.1)return true
   }
   return false
  },
  liberate(free,choice){
   closed.visible=!free;open.visible=!!free;
   if(free){
    // Reuse the same four sign vertices for either permanent edition.
    const uv=open.geometry.attributes.uv,dy=choice==='index'?42:0;
    for(let i=0;i<4;i++)uv.setY(i,1-((i<2?129:93)+dy)/384);
    uv.needsUpdate=true
   }
  },
  collect(taken){stamp.visible=!taken},
  update(p){root.visible=(p.x-stand.x)**2+(p.z-stand.z)**2<135**2}
 }
}

// Bake the two states, print samples and the locker plaque together once.
function lettering(){
 if(!globalThis.document?.createElement)return null;
 const c=document.createElement('canvas');c.width=768;c.height=384;
 const g=c.getContext('2d');
 const fill=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const text=(s,x,y,size,width,col)=>{
  g.fillStyle=col;g.font='bold '+size+'px "Noto Sans Georgian", Sylfaen, serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,width)
 };
 const paper='#ffedc5',gold='#eac579',ink='#162c31',red='#942f27';
 fill(0,0,768,384,'white');
 for(const [y,ka,en,bg] of [[0,'პრესა','PRESS',ink],[90,'თავისუფალი პრესა','FREE PRESS','#154c46']]){
  fill(0,y,640,90,bg);
  for(const row of [5,82])fill(5,y+row,630,3,gold);
  text(ka,202,y+43,45,365,paper);text('◆',408,y+45,21,28,gold);
  text(en,518,y+46,30,186,gold)
 }
 for(const [y,ka,en] of [[184,'დახურულია','CLOSED'],[280,'ბეჭედი','PRESS SEAL']]){
  fill(0,y,374,92,red);
  fill(5,y+5,364,82,paper);fill(8,y+8,358,76,red);
  text(ka,187,y+31,36,340,paper);text(en,187,y+66,24,343,gold)
 }
 for(const [y,en] of [[92,'PATROL TIMES'],[134,'NAMES SAFE']]){
  fill(644,y,122,38,paper);text(en,705,y+19,17,114,ink)
 }
 for(let i=0;i<3;i++){
  const x=388+i*126,tint=[red,ink,'#255447'][i];
  fill(x,184,122,192,['#f4dbac','#e7dbc4','#d7d6c1'][i]);
  text(['თბილისი','ხმა','დღე'][i],x+61,201,22,108,tint);
  fill(x+7,217,108,3,tint);
  for(let j=0;j<2;j++)for(let k=0;k<22;k++)
   fill(x+7+j*56,226+k*6,50-(i+j+k)%4*3,2,'#766854');
  fill(x+6,224,110,52,tint);
  for(let j=0;j<7;j++){
   const h=9+((j*7+19*i)%27);
   fill(x+10+j*15,273-h,12,h,'#d3b58d');
   for(let v=0;v+6<h;v+=6)fill(x+14+j*15,267-v,4,4,tint)
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}

// Geometry is combined by visibility state. The locker is 24 metres
// away, so it has its own bounds for frustum culling.
function batch(parent,material,name){
 const positions=[],colors=[],uv=[],index=[],C=new T.Color();
 function quad(a,b,c,d,color,rect){
  const i=positions.length/3;
  positions.push(...a,...b,...c,...d);
  C.set(color);
  for(let v=0;v<4;v++)colors.push(C.r,C.g,C.b);
  const [x,y,w,h]=rect||[660,10,72,72];
  const l=(x+1)/768,r=(x+w-1)/768,t=1-(y+1)/384,f=1-(y+h-1)/384;
  uv.push(l,f,r,f,r,t,l,t);
  index.push(i,i+1,i+2,i,i+2,i+3)
 }
 const front=(x,y,z,w,h,col,rect)=>quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col,rect);
 function box(x,y,z,w,h,d,col){
  const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,t=y+h;
  front(x,y,f,w,h,col);
  quad([r,y,b],[l,y,b],[l,t,b],[r,t,b],col);
  quad([r,y,f],[r,y,b],[r,t,b],[r,t,f],col);
  quad([l,y,b],[l,y,f],[l,t,f],[l,t,b],col);
  quad([l,t,f],[r,t,f],[r,t,b],[l,t,b],col);
  quad([l,y,b],[r,y,b],[r,y,f],[l,y,f],col)
 }
 function finish(){
  const g=new T.BufferGeometry();
  for(const [id,data,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])
   g.setAttribute(id,new T.Float32BufferAttribute(data,n));
  g.setIndex(index);g.computeVertexNormals();
  const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;
  parent.add(m);return m
 }
 return {box,front,quad,finish}
}

// A projecting flag remains visible along the street in both directions.
function flag(b,free){
 const red=0xc52c30,white=0xfff4de;
 function strip(l,r,y,h,color){
  const p=(s,v)=>[1.13+.25*s+.054*Math.sin(11*s),3.78-v-.11*s,.03+.81*s];
  b.quad(p(l,y+h),p(r,y+h),p(r,y),p(l,y),color)
 }
 for(let i=0;i<10;i++){
  const l=i/10,r=(i+1)/10;
  if(!free){
   [white,0x254da0,red].forEach((color,j)=>strip(l,r,j*.18,.18,color));
   continue
  }
  if(i===4||i===5){strip(l,r,0,.54,red);continue}
  for(const y of [0,.33]){
   if(i===2||i===7){
    for(const dy of [0,.131]){
     strip(l,l+.035,y+dy,.079,white);
     strip(l+.035,r-.035,y+dy,.079,red);
     strip(r-.035,r,y+dy,.079,white)
    }
    strip(l,r,y+.079,.052,red)
   }else strip(l,r,y,.21,white)
  }
  strip(l,r,.21,.12,red)
 }
}

function display(root,locker){
 const mat=new T.MeshLambertMaterial({vertexColors:true,map:lettering(),side:T.DoubleSide});
 const wood=0x206361,ink=0x15343b,gold=0xd0a260,paper=0xe3d7b9,alarm=0xac3928;
 const unit=batch(root,mat,'News stand');
 const box=unit.box;
 box(0,-.2,-.55,2.84,3,.92,ink);
 box(0,-.12,-.11,2.89,.21,.19,0x47392b);
 for(let i=0;i<18;i++)box(-1.32+i*.155,.1,-.055,.145,.77,.08,i%2?0x205d58:wood);
 for(const x of [-1.37,1.37]){
  box(x,.07,-.04,.115,2.49,.20,wood);
  box(x,.14,.07,.04,2.29,.018,gold)
 }
 for(const y of [.85,2.31,2.8])box(0,y,-.04,2.94,.068,.24,gold);
 box(0,.92,.006,3,.075,.42,0x916446);
 box(0,2.87,-.25,3.24,.12,1.36,wood);
 box(0,2.99,-.26,3.33,.05,1.45,ink);
 for(let i=-9;i<=9;i++)box(.166*i,2.87,.44,.151,.093,.033,i%2?gold:paper);
 box(1.13,3.04,.03,.045,.84,.045,gold);
 unit.finish();
 function edition(free){
  const b=batch(root,mat,free?'Free press':'Closed press');
  if(free){
   b.front(0,1.40,.154,1.61,.44,0xffffff,[644,92,122,38]);
   b.box(0,1.385,.11,1.64,.47,.08,wood)
  }
  b.front(0,2.393,.014,2.68,.40,0xffffff,[0,free?90:0,640,90]);
  if(free){
   for(let row=0;row<2;row++){
    const y=1.01+row*.61;
    for(let j=0;j<6;j++){
     const x=-1.09+j*.435;
     b.box(x,y,-.027,.37,.57,.11,paper);
     b.front(x,y,.032,.37,.57,0xffffff,[388+((row+j)%3)*126,184,122,192])
    }
    b.box(0,y,.035,2.6,.046,.095,wood)
   }
   for(const x of [-.94,.85])for(let j=0;j<5;j++)
    b.box(x+.012*(j%2),.996+j*.035,.132,.33,.033,.23,j%2?paper:0xb6a88d)
  }else{
   for(let i=0;i<17;i++)b.box(0,1+i*.077,-.011,2.64,.073,.105,i%3?0x596160:0x67716e);
   b.box(0,1.42,.06,1.84,.48,.065,0x42251d);
   b.front(0,1.435,.096,1.8,.45,0xffffff,[0,184,374,92]);
   for(const x of [-.64,.64])b.box(x,1,.076,.063,.22,.1,alarm)
  }
  flag(b,free);return b.finish()
 }
 const closed=edition(false),open=edition(true);
 const cabinet=batch(locker,mat,'Press seal locker');
 cabinet.box(0,-.51,-.21,.92,1.21,.49,ink);
 cabinet.box(0,.69,-.16,1,.06,.59,gold);
 cabinet.front(0,.38,.043,.89,.22,0xffffff,[0,280,374,92]);
 cabinet.box(0,-.37,.05,.69,.67,.04,0x181919);
 cabinet.box(0,-.37,.175,.72,.035,.28,gold);
 for(const x of [-.37,.37]){
  cabinet.box(x,-.45,.06,.031,.78,.06,wood);
  for(const y of [-.433,.307])cabinet.box(x,y,.095,.026,.026,.024,gold)
 }
 cabinet.finish();
 const seal=batch(locker,mat,'Press seal');
 // The confiscated seal sits on a brass shelf. The empty recess
 // remains after collection, so a return trip reads correctly.
 seal.box(0,-.33,.14,.55,.57,.038,alarm);
 seal.box(0,-.33,.237,.35,.047,.152,ink);
 seal.box(0,-.283,.237,.33,.042,.151,gold);
 const rings=[[-.242,.089],[-.20,.089],[-.178,.043],[-.092,.04],
  [-.042,.082],[.063,.094],[.102,.073],[.118,.001]];
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<10;i++){
  const v=(k,n)=>{
   const [y,r]=rings[k],a=n*Math.PI/5;
   return [r*Math.cos(a),y,.228+r*Math.sin(a)]
  };
  seal.quad(v(j,i),v(j,i+1),v(j+1,i+1),v(j+1,i),j<2?gold:0x382523)
 }
 return {open,closed,stamp:seal.finish()}
}

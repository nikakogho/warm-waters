// Counter and dispatch boards share one material. All measures are in the
// local pavement frame. +z faces the kerb, away from the shop wall.
import {BoxGeometry,InstancedMesh,MeshStandardMaterial,Matrix4,Color,Group,CanvasTexture,SRGBColorSpace,Mesh} from 'three';

const ink=0x1a3131,brass=0xc49653,cream=0xf2deae,wood=0x794435,red=0xba4334,white=0xfdf0dd;
function timber(box){
 box(0,.89,0,1.48,.075,.64,wood);
 box(0,.78,0,1.39,.17,.56,ink);
 for(const x of [-.64,.64])for(const z of [-.24,.24])box(x,.34,z,.071,.77,.071,wood);
 for(const x of [-.34,.34]){
  box(x,.8,.29,.624,.117,.024,wood);box(x,.8,.316,.12,.027,.04,brass)
 }
}
function ledger(box){
 timber(box);
 box(0,.94,.08,.7,.03,.4,ink);
 for(const x of [-.16,.16]){
  box(x,.966,.08,.305,.025,.36,cream);
  for(let i=0;i<5;i++)box(x,.982,.015+i*.034,.2,.005,.011,ink)
 }
 box(.23,.986,.2,.054,.006,.052,red);
 box(.45,.96,0,.04,.09,.04,wood);
 box(.45,1.019,0,.073,.035,.073,red);
 box(-.51,.946,.05,.21,.035,.29,white)
}
// A transverse blade above the far drawer reads from either approach along
// the avenue. Both posts stay on the table. No change to the street footprint.
function counter(box,side){
 ledger(box);
 for(const z of [-.22,.22])box(side*.685,1.33,z,.035,.83,.035,ink);
 box(side*.685,1.56,0,.053,.33,.61,brass)
}
function placard(parent,side,geo){
 const c=globalThis.document?.createElement('canvas');
 if(!c)return;
 c.width=256;c.height=128;
 const ctx=c.getContext('2d');
 if(!ctx?.fillText)return;
 ctx.fillStyle=side>0?'#13433c':'#692821';ctx.fillRect(0,0,256,128);
 ctx.textAlign='center';ctx.fillStyle='#ffedc7';
 ctx.font='bold 32px sans-serif';
 ctx.fillText(side>0?'გაქირავება':'ГРАНИТ',128,44,235);
 ctx.font='bold 54px sans-serif';
 ctx.fillText(side>0?'HIRE 47':'ПРЕТЕНЗИИ',128,105,236);
 const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;
 const sign=new Mesh(geo,new MeshStandardMaterial({map,roughness:.85}));
 sign.position.set(side*.685,1.56,0);sign.scale.set(.059,.29,.57);
 parent.add(sign);return sign
}
function radio(box){
 timber(box);
 box(0,1.1,0,.69,.34,.4,ink);
 box(-.14,1.14,.204,.27,.14,.024,cream);
 for(let i=0;i<7;i++)box(.068+.036*i,1.15,.205,.015,.15,.02,brass);
 for(const x of [-.22,-.11,.25])box(x,.99,.228,.06,.06,.06,wood);
 box(.21,1.58,0,.018,.64,.018,ink);
 box(-.28,1.3,.08,.085,.08,.27,wood)
}
function stand(box,c){
 box(0,.63,0,.066,1.31,.07,ink);box(0,.04,0,.57,.09,.37,ink);
 box(0,1.29,0,.82,.67,.077,wood);box(0,1.29,.04,.74,.59,.02,c);
 for(const x of [-.17,.17]){
  box(x,1.28,.06,.29,.41,.02,white);
  for(let j=0;j<5;j++)box(x,1.38-.055*j,.073,.19,.012,.007,ink)
 }
 box(.23,1.13,.076,.07,.07,.01,red)
}
function keys(box){
 stand(box,0xa68852);
 for(const x of [-.21,.12]){
  box(x,1.48,.089,.092,.09,.024,brass);box(x,1.33,.092,.032,.22,.02,brass);
  box(x+.022,1.24,.092,.065,.038,.022,brass)
 }
}
function bouquet(box){
 box(0,.99,-.223,.062,.27,.068,0x4f6b3b);
 for(let i=0;i<7;i++){
  const a=i*2.4;box(Math.sin(a)*.089,1.107+Math.cos(a)*.068,-.224-(i%3)*.037,.081,.078,.073,i%3?white:red)
 }
 box(0,.93,-.259,.035,.16,.02,cream)
}
function ring(box){
 box(.196,.826,.029,.048,.049,.039,brass);
 box(.196,.776,.029,.017,.09,.017,brass);
 box(.211,.746,.029,.027,.023,.018,brass)
}
function camera(box){
 box(0,1.19,-.181,.22,.14,.106,ink);
 box(.018,1.19,-.267,.101,.107,.11,0x282522);
 box(.018,1.19,-.327,.076,.08,.02,0x587484);
 box(-.053,1.274,-.188,.066,.04,.07,white)
}
export function keyArt(g,site,point){
 const geo=new BoxGeometry(),mat=new MeshStandardMaterial({roughness:.78});
 function batch(parent,draw){
  const pieces=[];draw((...a)=>pieces.push(a));
  const m=new InstancedMesh(geo,mat,pieces.length),mx=new Matrix4();
  pieces.forEach(([x,y,z,w,h,d,c],i)=>{
   m.setMatrixAt(i,mx.makeScale(w,h,d).setPosition(x,y,z));m.setColorAt(i,new Color(c))
  });
  m.receiveShadow=true;parent.add(m);return m
 }
 const group=new Group();g.scene.add(group);
 const props=[],signs=[];
 for(const [name,draw] of [['desk',b=>counter(b,1)],['radio',radio],['publish',b=>stand(b,red)],['keys',keys],
  ['hearing',b=>stand(b,ink)],['challenge',b=>counter(b,-1)]]){
  const m=batch(group,draw);
  m.position.copy(point(site[name]));m.rotation.y=name==='challenge'||name==='keys'||name==='hearing'?-.81:-.61;
  m.name=name;props.push(m);
  if(name==='desk'||name==='challenge'){
   const sign=placard(m,name==='desk'?1:-1,geo);if(sign)signs.push(sign)
  }
 }
 return {
  attach(actor,i){if(i===0||i===3||i===4||i===5)return batch(actor.root,i===0?bouquet:i===3?camera:ring)},
  update(s){
   for(const m of props)m.visible=m.name==='challenge'?!!s.review?.accepted&&!s.review.result:
    m.name==='hearing'||m.name==='keys'?s.phase==='exchange'||s.outcome===(m.name==='hearing'?'hearing':'keys'):
    !s.outcome||m.name==='desk'||s.outcome==='published'&&m.name==='publish'
  },
  dispose(){
   for(const m of signs){m.material.map.dispose();m.material.dispose()}
   for(const m of props)m.dispose();
   group.removeFromParent();geo.dispose();mat.dispose()
  }
 }
}

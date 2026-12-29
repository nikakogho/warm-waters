import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One painted panel repeats three times around the jacket. Keep the mark
// legible from any approach, with wear concentrated at the rolling hoops.
function paint(){
 const c=document.createElement('canvas');c.width=384;c.height=544;
 const p=c.getContext('2d');
 let seed=984321;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function rect(color,x,y,w,h){p.fillStyle=color;p.fillRect(x,y,w,h)}
 function text(s,y,font){
  p.font=font;p.textAlign='center';p.fillStyle='#ffdfa1';p.fillText(s,192,y,312)
 }
 rect('#fff',0,0,384,544);
 const fill=p.createLinearGradient(0,0,0,512);
 for(const [t,color] of [[0,'#7c2017'],[.09,'#e63c20'],[.5,'#c32915'],[.85,'#a11b10'],[1,'#441c16']])
  fill.addColorStop(t,color);
 rect(fill,0,0,384,512);
 for(const y of [128,384]){
  rect('#311814',0,y-17,384,36);rect('#16181a',0,y-13,384,25);
  rect('#daa466',0,y-21,384,3);rect('#eb7341',0,y+17,384,3)
 }
 for(let i=0;i<160;i++){
  const x=rnd()*384,y=[0,132,388][i%3]+rnd()*12;
  rect(i%3?'#39140540':'#ffc28422',x,y,1+5*rnd(),8+85*rnd()**3)
 }
 text('საწვავი',82,'bold 47px Sylfaen, sans-serif');
 text('FUEL   •   200 L',454,'bold 30px monospace');
 // Fire pictogram. Draw the outline and flame at atlas resolution.
 p.save();p.translate(192,256);p.scale(.77,.77);p.translate(-192,-256);
 p.save();p.translate(192,256);p.rotate(Math.PI/4);
 for(const [r,tint] of [[104,'#50130f'],[100,'#fff3cb'],[91,'#1b1514'],[84,'#ffe599']])
  rect(tint,-r,-r,2*r,2*r);
 p.restore();
 function shape(color,path){
  p.fillStyle=color;p.beginPath();p.moveTo(...path[0]);
  for(const q of path.slice(1))p.bezierCurveTo(...q);
  p.closePath();p.fill()
 }
 shape('#211b19',[[187,166],[193,205,153,211,160,251],[150,248,145,236,144,223],
  [108,290,172,307,193,307],[254,307,272,253,233,214],[236,236,227,241,223,242],
  [233,215,208,184,187,166]]);
 shape('#ffe599',[[196,233],[189,253,151,282,190,302],[217,308,227,273,207,260],
  [208,273,202,275,201,276],[206,257,199,249,196,233]]);
 rect('#211b19',139,311,106,7);p.restore();
 for(let i=0;i<1900;i++){
  const x=rnd()*384,y=rnd()*506;
  const size=(Math.abs(y%128-4)<14||y>475)?4:.94;
  rect(i%3?'#36181170':'#ffe6b955',x,y,size*(.4+rnd()*2),size*(.5+rnd()))
 }
 const tex=new T.CanvasTexture(c);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=4;
 return tex
}

function shell(burnt){
 const parts=[],segments=24;
 function add(geo,y,tint,painted=false){
  const color=new T.Color(tint),uv=geo.attributes.uv;
  const rgb=new T.BufferAttribute(new Float32Array(uv.count*3),3);
  for(let i=0;i<uv.count;i++){
   rgb.setXYZ(i,color.r,color.g,color.b);
   if(painted)uv.setXY(i,uv.getX(i)*3+.5,(32+512*uv.getY(i))/544);
   else uv.setXY(i,.5,.022)
  }
  geo.setAttribute('color',rgb);parts.push(geo.translate(0,y,0))
 }
 const steel=burnt?0x292421:0x343236;
 function hoop(y,r,h){
  const profile=[[r-.016,-h],[r,-h*.45],[r,h*.45],[r-.016,h]].map(q=>new T.Vector2(...q));
  add(new T.LatheGeometry(profile,segments),y,steel)
 }
 hoop(.028,.396,.026);hoop(.29,.40,.027);
 if(!burnt){
  add(new T.CylinderGeometry(.385,.385,1.05,segments,1,true),.55,0xffffff,true);
  hoop(.81,.40,.027);hoop(1.073,.397,.027);
  add(new T.CylinderGeometry(.382,.382,.017,segments),1.068,0xb72916);
  for(const [x,r] of [[.22,.055],[-.25,.032]]){
   add(new T.CylinderGeometry(r,r,.014,12).translate(x,0,0),1.082,steel);
   add(new T.CylinderGeometry(r*.72,r*.72,.01,6).translate(x,0,0),1.092,0x978573)
  }
 }else{
  // Torn metal above the surviving hoop, charred inside and dented outside.
  const skin=new T.CylinderGeometry(.385,.385,.46,segments,3,true);
  add(skin,.25,0x302a25);
  const pos=skin.attributes.position,rgb=skin.attributes.color;
  for(let i=0;i<pos.count;i++){
   const j=i%(segments+1)%segments,t=Math.sin(13.81*j),top=i<=segments;
   const r=top?.96+.075*t:1+.012*t;
   pos.setXYZ(i,pos.getX(i)*r,pos.getY(i)+(top?.1*t+.055*Math.cos(4.1*j):0),pos.getZ(i)*r);
   const shade=new T.Color(top?0x211d1b:i>2*segments?0x782c1d:0x493028).multiplyScalar(1+.36*t);
   rgb.setXYZ(i,shade.r,shade.g,shade.b)
  }
  skin.computeVertexNormals();
  add(new T.CylinderGeometry(.378,.378,.02,segments),.044,0x171614)
 }
 const result=mergeGeometries(parts);
 for(const part of parts)part.dispose();
 return result
}

let shared;
function resources(){
 const ready=new T.MeshStandardMaterial({map:paint(),vertexColors:true,roughness:.59,metalness:.21});
 const lit=ready.clone();lit.emissive.setHex(0x872006);
 const ash=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.94});
 const full=shell(false),spent=shell(true);
 return {ready:[full,ready],lit:[full,lit],spent:[spent,ash]}
}
export function drumArt(g,pos){
 shared??=resources();
 const mesh=new T.Mesh(...shared.ready);
 mesh.name='Fuel · steel drum';mesh.position.copy(pos);
 mesh.receiveShadow=true;mesh.visible=false;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
 g.scene.add(mesh);
 let previous='ready';
 return (state,distanceSquared)=>{
  mesh.visible=distanceSquared<=110**2;
  if(!mesh.visible||previous===state)return;
  [mesh.geometry,mesh.material]=shared[state];previous=state
 }
}

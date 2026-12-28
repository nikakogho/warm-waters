// A small, reusable, indexed prop batch. UVs share one generated sheet,
// including a reserved white swatch for untextured vertex colours.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function goodsBatch(close){
 const parts=[];
 const add=(shape,x,y,z,color,rx=0,ry=0,rz=0,paint=false)=>{
  const {position:p,uv}=shape.attributes;
  if(!shape.attributes.color){
   const rgb=new Float32Array(p.count*3),c=new T.Color(color);
   for(let i=0;i<p.count;i++)c.toArray(rgb,3*i);
   shape.setAttribute('color',new T.BufferAttribute(rgb,3))
  }
  if(!paint)for(let i=0;i<p.count;i++)uv.setXY(i,.875,.125);
  shape.rotateZ(rz);shape.rotateX(rx);shape.rotateY(ry);shape.translate(x,y,z);
  parts.push(shape)
 };
 const box=(x,y,z,w,h,d,c,...rot)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,...rot);
 const vessel=(x,y,z,profile,c,n=14,...rot)=>add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),close?n:Math.max(6,n>>1)),x,y,z,c,...rot);
 const ring=(x,y,z,r,t,c,rx=Math.PI/2,ry=0,rz=0)=>add(new T.TorusGeometry(r,t,close?7:4,close?22:10),x,y,z,c,rx,ry,rz);
 const label=(x,y,z,w,h,id,ry=0)=>{
  const panel=new T.PlaneGeometry(w,h),uv=panel.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,(id%4+.025+.95*uv.getX(i))/4,(1-Math.floor(id/4)+.025+.95*uv.getY(i))/4);
  add(panel,x,y,z,0xffffff,0,ry,0,true)
 };
 return {close,add,box,vessel,ring,label,finish:()=>mergeGeometries(parts)}
}

export function goodsAtlas(){
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=512;
 const a=sheet.getContext('2d');
 let seed=21898;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 a.fillStyle='#ffffff';a.fillRect(0,0,512,512);
 // Blisters, caramelised patches and pinpricks of flour on the crust.
 a.fillStyle='#edac60';a.fillRect(0,0,512,256);
 for(let i=0;i<280;i++){
  const x=rand()*512,y=rand()*256,r=3+rand()*54;
  const grad=a.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,i%3?'#fff6cc97':'#963512a9');grad.addColorStop(1,'#d78b3400');
  a.fillStyle=grad;a.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let i=0;i<13000;i++){
  const x=rand()*512,y=rand()*256,r=.25+rand()**9*4.1;
  a.fillStyle=i%4?'#fff9d780':'#6f260c97';
  a.beginPath();a.ellipse(x,y,r,.76*r,rand()*.75,0,2*Math.PI);a.fill()
 }
 const labels=[
  ['აფთიაქი','VITAMIN C','#14685e'],['მედი','DRESSINGS','#b24532'],['ჩაი','BLACK TEA','#3b655b'],
  ['ძრავი','10W 40','#a14a21'],['ფქვილი','FLOUR','#98471f'],['წყალი','WATER','#325f82'],['ყავა','COFFEE','#66392a']
 ];
 labels.forEach(([ka,en,ink],i)=>{
  a.save();a.translate(i%4*128,256+Math.floor(i/4)*128);
  a.fillStyle='#fff1cf';a.fillRect(0,0,128,128);a.fillStyle=ink;
  a.fillRect(0,0,128,16);a.fillRect(0,111,128,17);a.fillRect(10,69,108,2);
  a.font='bold 26px sans-serif';a.textAlign='center';a.fillText(ka,64,55,106);
  a.font='bold 19px sans-serif';a.fillText(en,64,96,106);a.restore()
 });
 const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return tex
}

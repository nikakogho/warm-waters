// Original glazed-tile panorama. Repaint the lettering only when the
// restoration changes. The passing train rattles the physical brass clips.
import {BoxGeometry,CanvasTexture,ExtrudeGeometry,Shape,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace} from 'three';

const ink='#132d35',cream='#f0deba',gold='#dca04d',teal='#196a73',red='#ac4c39';
const name='თავისუფლების მოედანი',names='მაია   ·   ლალი   ·   გივი';
export function paintMosaic(c,stage){
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const poly=(color,...pts)=>{
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fill()
 };
 const type=(str,x,y,size,color,width,style='bold')=>{
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font=style+' '+size+'px "Sylfaen","Noto Sans Georgian",sans-serif';
  c.fillText(str,x,y,width)
 };
 rect(ink,0,0,1024,512);rect(teal,16,16,992,480);rect(cream,32,32,960,448);
 // A sunflower rising behind a ridge and a stepped row of balconies.
 for(let i=0;i<17;i++){
  const a=i*Math.PI/17,b=a+.118;
  poly(i%2?gold:'#ebbd75',512,306,512+310*Math.cos(a),306-260*Math.sin(a),
   512+310*Math.cos(b),306-260*Math.sin(b))
 }
 c.fillStyle=red;c.beginPath();c.arc(512,238,100,0,Math.PI*2);c.fill();
 poly(teal,32,92,294,218,446,288,765,202,992,86,992,340,32,340);
 for(const side of [-1,1]){
  c.save();c.translate(512,0);c.scale(side,1);
  for(let j=0;j<5;j++){
   const x=382-90*j,y=138+j*34;
   rect(ink,x,y,96,330-y);rect(j%2?gold:cream,x+5,y+5,86,325-y);
   poly(red,x-6,y,x+48,y-37,x+100,y);
   for(let k=0;k<3;k++)rect(teal,x+14+26*k,y+11,15,34);
   rect(ink,x-3,y+44,99,6);rect(ink,x-3,y+64,99,9);
   for(let k=0;k<9;k++)rect(ink,x+10*k,y+48,4,19)
  }
  c.restore()
 }
 rect(ink,32,316,960,164);
 for(let x=48;x<990;x+=32){
  poly(gold,x-9,48,x,39,x+9,48,x,57);
  poly(gold,x-9,464,x,455,x+9,464,x,473)
 }
 if(stage==='name'||stage==='signatures'){
  const place=stage==='name';
  type(place?name:names,512,376,66,place?cream:gold,880,place?'bold':'italic bold');
  type(place?'FREEDOM SQUARE':'MAIA    /    LALI    /    GIVI',512,430,25,cream,840)
 }else{
  rect('#493e35',76,335,872,112);
  poly(ink,480,326,540,338,498,392,536,421,480,454,512,420,471,397,516,345);
  if(stage==='broken'){
   type('HOLD STILL',510,375,47,cream,760);
   type('RESTORATION   ·   SOUTH WORKSHOP',510,423,24,gold,760)
  }else{
   rect(cream,90,342,844,98);
   if(stage==='proof'){
    type('თავისუფლება',302,375,37,ink,383);type(names,718,375,33,ink,378,'italic bold');
    type('←  PLACE NAME',302,415,22,teal,350);type('SIGNATURES  →',718,415,22,red,350)
   }else type('WAIT FOR THE TRAIN',512,393,34,ink,700)
  }
 }
 // Staggered ceramic joints and uneven fired glaze.
 for(let y=0;y<512;y+=16)for(let x=(y%32?-8:0);x<1024;x+=16){
  rect('rgba(9,27,30,.24)',x,y,16,1);rect('rgba(9,27,30,.24)',x,y,1,16);
  rect('rgba(255,250,212,.18)',x+1,y+1,15,1);
  rect(Math.sin(x*3+y*5)>.2?'rgba(255,240,179,.085)':'rgba(34,12,3,.055)',x+1,y+2,15,14)
 }
}

export function mosaicArt(scene,line){
 const root=new Group(),sheet=document.createElement('canvas');
 root.name='Hold Still';scene.add(root);
 sheet.width=1024;sheet.height=512;
 const pen=sheet.getContext('2d'),map=new CanvasTexture(sheet);
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 function put(name,geometry,material,at){
  const m=new Mesh(geometry,material);
  m.name=name;m.position.copy(at);root.add(m);
  return m
 }
 const glaze=color=>new MeshStandardMaterial({color,roughness:.48,emissive:color,emissiveIntensity:.19});
 put('Tile bed',new BoxGeometry(4.36,2.2,.09),glaze(0x342f29),line.at(43,-6.941,2.81));
 put('Mosaic',new PlaneGeometry(4.28,2.14),new MeshBasicMaterial({map}),line.at(43,-6.887,2.81));
 const clamps=[-1,1].map(d=>put('Brass clip',new BoxGeometry(.09,.29,.044),glaze(0xb98c46),line.at(43+d*1.8,-6.85,2.24)));
 function shard(x,y,z,color,tilt){
  const shape=new Shape();
  shape.moveTo(-.29,-.16);
  for(const [a,b] of [[.31,-.16],[.22,-.04],[.28,.04],[.19,.16],[-.29,.16]])shape.lineTo(a,b);
  shape.closePath();
  const tile=put('Ceramic fragment',new ExtrudeGeometry(shape,{depth:.046,bevelThickness:.006,bevelSize:.005,bevelSegments:1}),glaze(color),line.at(x,z,y+.007));
  tile.rotation.order='YXZ';tile.rotation.x=-Math.PI/2;tile.rotation.y=tilt;
  const stripe=new Mesh(new BoxGeometry(.45,.03,.006),glaze(0xffedb8));
  stripe.position.set(-.03,.062,.047);tile.add(stripe);
  return tile
 }
 const pieces=[shard(10,2,14.93,0x19b7b1,.17),shard(34,2.1,19.85,0xffae39,-.24)];
 let stage='',clock=0;
 return {update(s,passing,dt){
  const next=s.outcome||(s.rubbed?'proof':s.fitted?'sheet':'broken');
  if(stage!==next){stage=next;paintMosaic(pen,next);map.needsUpdate=true}
  clock+=dt;
  for(let i=0;i<2;i++){
   pieces[i].visible=!(s.pieces&(1<<i));
   clamps[i].visible=!s.outcome;
   clamps[i].rotation.z=passing?Math.sin(48*clock+i)*.12:0
  }
 },dispose(){
  root.removeFromParent();map.dispose();
  root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
 }}
}

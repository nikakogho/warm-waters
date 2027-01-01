// Shared pieces of the galleries under Sololaki, Rustaveli and Vera: a passage with mitred bends, and enamel plates.
import {PlaneGeometry,CanvasTexture,Mesh,MeshBasicMaterial,SRGBColorSpace} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {L} from '../world/textures.js';

const TOP=2.95,ink=0x3a3d3a,oak=0x84623f,rust=0x8d5a3f;

// A gallery with mitred bends. Neighbouring stretches share the four corners of their joint, so there is no gap and no step.
export function gallery(B,C,legs,points,first,last,tint){
 const dirs=points.slice(1).map((p,i)=>{const dx=p[0]-points[i][0],dz=p[1]-points[i][1],n=Math.hypot(dx,dz);return {dx:dx/n,dz:dz/n,n}});
 const cuts=points.map((p,i)=>{
  const a=dirs[i-1],b=dirs[i],d=b||a;
  // the plane of the joint: square to the given end, or halfway between the two directions
  let [ex,ez]=!a?first:!b?last:[a.dx+b.dx,a.dz+b.dz];
  const k=ex*d.dx+ez*d.dz;ex/=k;ez/=k;                                       // its line, 1 m to the right of the axis
  return w=>[p[0]-ez*w,p[2],p[1]+ex*w]
 });
 dirs.forEach((d,i)=>{
  const {dx,dz,n}=d,[x,z,y]=points[i],end=points[i+1][2],parts=Math.ceil(n/40);
  legs.push({x,z,dx,dz,n,y,end,tint,stairs:false});
  const pt=(w,s,h=0)=>[x-dz*w+dx*s,y+(end-y)*s/n+h,z+dx*w+dz*s];
  const cut=(j,w,h=0)=>{const q=j===0?cuts[i](w):j===parts?cuts[i+1](w):pt(w,n*j/parts);return [q[0],q[1]+h,q[2]]};
  for(let j=0;j<parts;j++){
   const plane=(p,layer,color)=>{C.quad('stone',...p);B.quad(...p,layer,color)};
   plane([cut(j,-2),cut(j,2),cut(j+1,2),cut(j+1,-2)],L.concrete,0x897e69);
   plane([cut(j,2,TOP),cut(j,-2,TOP),cut(j+1,-2,TOP),cut(j+1,2,TOP)],L.concrete,0x665f53);
   for(const a of [-1,1]){
    const wall=[cut(j,a*2,-.12),cut(j+1,a*2,-.12),cut(j+1,a*2,TOP),cut(j,a*2,TOP)];
    if(a>0)wall.reverse();
    plane(wall,L.brick,0x8b8272)
   }
  }
  B.with(1,()=>{
   for(let j=0;j<parts;j++){
    const s=n*j/parts,t=n*(j+1)/parts;
    for(const a of [-1,1])B.beam(pt(a*1.97,s,1.3),pt(a*1.97,t,1.3),.03,.2,L.paint,tint);
    B.beam(pt(-1.74,s,2.6),pt(-1.74,t,2.6),.2,.2,L.metalWorn,ink);
    B.beam(pt(-1.42,s,2.66),pt(-1.42,t,2.66),.12,.12,L.metalWorn,rust)
   }
   for(let s=7;s<n-3;s+=12){
    for(const a of [-1,1])B.beam(pt(a*1.9,s),pt(a*1.9,s,2.83),.18,.19,L.concrete,0x676050);
    B.beam(pt(-2,s,2.8),pt(2,s,2.8),.21,.17,L.concrete,0x5e625b);
    B.beam(pt(-.6,s,2.66),pt(.6,s,2.66),.19,.08,L.paint,0xffe7ad,{em:.84})
   }
  });
  // Stretchers and sandbags left against one wall: something to pass, and to crouch behind. 2.6 m stay clear beside them.
  if(n>150){
   const [cx,cy,cz]=pt(1.35,n*.5),ry=Math.atan2(-dz,dx);
   const put=(a,h,w,k,layer,color)=>{const px=cx+dx*a,pz=cz+dz*a,py=cy+(end-y)*a/n;C.box('stone',px,py-.02,pz,w,h+.02,k,ry);
    B.with(1,()=>B.box(px,py-.02,pz,w,h+.02,k,layer,color,{ry}))};
   put(-2.4,1.05,1.5,.95,L.planks,oak);put(-.4,.62,1.9,.8,L.cloth,0x9b9274);put(1.9,1.3,.95,1.05,L.planks,0x74603f)
  }
 })
}

// Is a point on a gallery with this centre line? Widens the navigation grid.
export const onLine=(line,a,b,r=2.2)=>line.some((p,i)=>{
 const q=line[i+1];if(!q)return false;
 const dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((a-p[0])*dx+(b-p[1])*dz)/(dx*dx+dz*dz)));
 return Math.hypot(a-p[0]-dx*t,b-p[1]-dz*t)<r
});

// Plates share one texture and one draw. rows: [Georgian, second line]; paint(i): [ground, letters]. Nothing without a document (tests).
export function plateSheet(list,paint){
 if(typeof document==='undefined')return null;
 const sheet=document.createElement('canvas'),rows=list.length;
 sheet.width=512;sheet.height=64*rows;
 const pen=sheet.getContext('2d'),parts=[];
 pen.textAlign='center';
 list.forEach(([ka,en],i)=>{
  const y=i*64,[ground,letters]=paint(i);
  pen.fillStyle=ground;pen.fillRect(0,y,512,64);
  pen.strokeStyle=pen.fillStyle=letters;pen.lineWidth=2;pen.strokeRect(5,y+3,502,58);
  pen.font='bold 30px "Sylfaen",sans-serif';pen.fillText(ka,256,y+30,460);
  pen.font='bold 21px sans-serif';pen.fillText(en,256,y+54,460)
 });
 return {
  face(row,x,y,z,ry,w){
   const plane=new PlaneGeometry(w,w/8),uv=plane.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setY(i,1-(row+.04+.92*(1-uv.getY(i)))/rows);
   parts.push(plane.rotateY(ry).translate(x,y,z))
  },
  hang(scene,name){
   const map=new CanvasTexture(sheet);
   map.colorSpace=SRGBColorSpace;map.anisotropy=4;
   const mesh=new Mesh(mergeGeometries(parts),new MeshBasicMaterial({map}));
   mesh.name=name;scene.add(mesh);return mesh
  }
 }
}

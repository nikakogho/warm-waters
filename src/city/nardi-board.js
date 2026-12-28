import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {startBoard} from './nardi.js';

const V=(...a)=>new T.Vector3(...a),PI=Math.PI;
const W=.72,D=.508,pitch=.054,bed=.888;
const xOf=i=>((i%6+.5)*pitch+.032)*(i<6?-1:1);
const along=i=>i<6?xOf(5-i):xOf(i);
// Own points 1..6 are at the near right, Vano bears off at the far right.
export function point(n,side=1,k=0){
 if(n===25)return V(0,bed+.037+Math.floor(k/4)*.014,side*(.055+k%4*.05));
 if(!n)return V(.402,bed-.003+Math.floor(k/4)*.014,side*(.06+k%4*.05));
 const i=n<=12?12-n:n-13;
 return V(along(i),bed+Math.floor(k/4)*.014,side*(n<=12?1:-1)*(.222-k%4*.05-Math.floor(k/4)*.008))
}
function veneer(){
 const c=document.createElement('canvas');c.width=1024;c.height=768;
 const a=c.getContext('2d');let seed=98;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
 a.translate(512,384);a.scale(1024/W,768/D);
 const wood=a.createLinearGradient(-.36,-.2,.36,.24);
 for(const [s,color] of [[0,'#9d5331'],[.4,'#cf9462'],[.65,'#b57643'],[1,'#96522d']])wood.addColorStop(s,color);
 a.fillStyle=wood;a.fillRect(-.36,-.254,W,D);
 const draw=(x,z,w,h,color)=>{a.fillStyle=color;a.fillRect(x,z,w,h)};
 for(const side of [-1,1]){
  a.save();a.scale(1,side);
  for(let i=0;i<12;i++){
   const x=along(i),ivory=(i%2===0)===(side>0);
   a.fillStyle=ivory?'#f2ddb1':'#283937';a.strokeStyle='#683b26';a.lineWidth=.0014;
   a.beginPath();a.moveTo(x-.025,.25);a.lineTo(x,.044);a.lineTo(x+.025,.25);a.closePath();a.fill();a.stroke();
   for(const [j,r] of [[0,.007],[1,.0048],[2,.003]]){
    a.fillStyle=ivory?'#89552f':'#d8a965';
    a.beginPath();a.arc(x,.191-j*.025,r,0,2*PI);a.fill()
   }
  }
  for(const z of [.244,.044])draw(-.36,z,W,.0014,'#dcbf87');
  a.restore()
 }
 // Bookmatched grain with fine pores. Generated once, only near the table.
 const image=a.getImageData(0,0,c.width,c.height),pixels=image.data;
 // A sine lookup keeps the first approach from doing 4 million trig calls.
 const waveTable=Float32Array.from({length:4096},(_,i)=>Math.sin(i*(2*PI/4096)));
 const sin=t=>waveTable[(t*651.8986469)&4095];
 for(let y=0,j=0;y<c.height;y++){
  const wave=Math.sin(y*.017)*4+Math.sin(y*.061)*1.1;
  for(let x=0;x<c.width;x++,j+=4){
   const u=Math.abs(x-512),t=u+wave+sin(u*.031+y*.006)*7+sin(u*.077-y*.019)*2;
   const mul=(1+.054*sin(t*.55)+.029*sin(t*2.1)+.069*sin(t*.089)+(random()-.55)*.11)*
    (.72+.28*Math.min(1,Math.min(u-33,512-u,y,767-y)/22));
   for(let i=j;i<j+3;i++)pixels[i]*=mul
  }
 }
 a.putImageData(image,0,0);
 a.resetTransform();a.translate(512,384);a.font='bold 32px Georgia';a.textAlign='center';a.textBaseline='middle';
 // Label the points on both sides of the central dice lane.
 for(let i=0;i<12;i++){
  a.fillStyle='#231710';a.fillText(String(12-i),along(i)*1024/W,48);a.fillText(String(13+i),along(i)*1024/W,-48)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
const profile=(points,n=32)=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n);
const tint=(geo,color)=>{
 const a=new Float32Array(geo.attributes.position.count*3),c=new T.Color(color);
 for(let i=0;i<a.length;i+=3)c.toArray(a,i);
 geo.setAttribute('color',new T.BufferAttribute(a,3));return geo
};
const merge=parts=>mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p));
const enamel=(roughness=.5)=>new T.MeshStandardMaterial({vertexColors:true,roughness});
function stillLife(){
 const parts=[];
 const add=(geo,x,y,z,c)=>parts.push(tint(geo,c).translate(x,y,z));
 const box=(x,y,z,w,h,d,c,r)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c);
 const brass=0xd8aa53,walnut=0x582c1b;
 for(let i=0;i<9;i++)box(0,.825,.102*(i-4),1.21,.07,.101,[0x75412a,0x693a22,0x7d4c33,0x80482e][i%4],.004);
 box(0,.87,0,.895,.02,.566,walnut,.006);
 for(const side of [-1,1]){
  for(const i of [-1,1])box(side*.51,.4,i*.34,.065,.8,.065,0x33251d);
  box(side*.203,.878,0,.353,.018,D,0x764629);
  box(side*.016,.89,0,.032,.055,D,walnut,.004);
  box(side*.009,.917,0,.002,.001,D,brass);
  box(side*.37,.89,0,.02,.055,D,walnut,.003);
  box(side*.4,.879,0,.052,.012,D,0x213d38);
  box(side*.441,.89,0,.024,.057,D,walnut,.004);
  box(0,.89,side*.27,.904,.057,.032,walnut,.005);
  for(const d of [.262,.277])box(0,.919,side*d,.892,.001,.0016,brass);
  for(let j=-32;j<=32;j++)add(new T.BoxGeometry(.006,.001,.006).rotateY(PI/4),j*.013,.919,side*.269,j%2?0xf0d598:0x211918);
  box(0,.922,.165*side,.042,.004,.037,brass,.001);
  for(const i of [-1,1])add(new T.CylinderGeometry(.003,.003,.002,8),i*.012,.924,.165*side,walnut);
  box(0,.923,.165*side,.008,.006,.042,0x997347,.002);
  const x=.512*side,z=.17*side;
  add(profile([[0,0],[.064,.001],[.072,.01],[.068,.012],[.055,.006],[0,.006]]),x,.861,z,0xeddbb3);
  add(new T.TorusGeometry(.065,.002,5,32).rotateX(-PI/2),x,.871,z,0x477d80);
  add(profile([[.026,0],[.035,.004],[.032,.014],[.026,.06],[.034,.092],[.034,.094],[.029,.092],[.026,.078],[0,.078]]),x,.868,z,0x328386);
  add(new T.CylinderGeometry(.029,.029,.002,32),x,.95,z,0x471c09);
  add(new T.TorusGeometry(.024,.005,7,28),x+side*.035,.913,z,0x328386);
  add(new T.TorusGeometry(.033,.0016,5,32).rotateX(-PI/2),x,.961,z,brass)
 }
 return new T.Mesh(merge(parts),enamel(.63))
}
function checker(light){
 const base=light?0xffedc7:0x36211d,rim=light?0xbfa270:0x150e10;
 const geo=profile([[0,0],[.022,0],[.024,.001],[.025,.004],[.025,.010],[.024,.012],[.021,.014],[.018,.014],[.016,.012],[.014,.011],[0,.011]]);
 return merge([tint(geo,base),tint(new T.TorusGeometry(.016,.0008,4,32).rotateX(-PI/2).translate(0,.012,0),rim)])
}
function die(){
 const bits=[tint(new RoundedBoxGeometry(.036,.036,.036,3,.004),0xfff7da)];
 for(const [n,x,y] of [[1,-PI/2,0],[6,PI/2,0],[2,0,0],[5,0,PI],[3,0,PI/2],[4,0,-PI/2]]){
  const dots=[];
  if(n%2)dots.push([0,0]);
  for(const i of [-1,1]){
   if(n>=2)dots.push([i,i]);
   if(n>=4)dots.push([i,-i]);
   if(n===6)dots.push([i,0])
  }
  for(const [a,b] of dots)bits.push(tint(new T.CircleGeometry(n===1?.004:.0028,12).translate(a*.0095,b*.0095,.0181)
   .rotateX(x).rotateY(y),n===1?0xbc1b11:0x241a19))
 }
 return merge(bits)
}
function rollAngle(v){return [null,[0,0],[-PI/2,0],[0,PI/2],[0,-PI/2],[PI/2,0],[PI,0]][v]}
function contactMap(){
 const c=document.createElement('canvas');c.width=c.height=64;
 const a=c.getContext('2d'),r=a.createRadialGradient(32,32,10,32,32,32);
 r.addColorStop(0,'#000d');r.addColorStop(.52,'#0009');r.addColorStop(1,'#0000');
 a.fillStyle=r;a.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}
export function nardi(g,[x,z]){
 const root=new T.Group();
 root.position.set(x,g.world.groundAt(x,z),z);root.name='Vera · Nardi';root.visible=false;g.scene.add(root);
 let built=false;
 root.populate=()=>{
  if(built)return;
  built=true;
  root.add(stillLife());
  const field=new T.Mesh(new T.PlaneGeometry(W,D),new T.MeshStandardMaterial({map:veneer(),roughness:.54}));
  field.rotateX(-PI/2);field.position.y=bed;root.add(field);
  const material=enamel(.32);
  const stones=[true,false].map(light=>new T.InstancedMesh(checker(light),material,15));
  const diceGeo=die(),dice=[0,1].map(()=>new T.Mesh(diceGeo,material));
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(.082,.082).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,map:contactMap(),depthWrite:false}),32);
  for(const m of [...stones,...dice,shadows]){
   if(m.isInstancedMesh)m.boundingSphere=new T.Sphere(V(0,.94,0),.6);
   root.add(m)
  }
  const matrix=new T.Matrix4();
  let last;
  root.sync=(s,t=1,move=null)=>{
   if(s===last&&t===1)return;
   last=t===1?s:null;
   let shadow=0;
   const shade=p=>shadows.setMatrixAt(shadow++,matrix.makeTranslation(p.x,bed+.00025,p.z));
   for(let i=0;i<2;i++){
    const side=i?-1:1,positions=s[i?'vano':'you'],pile=stones[i];
    let index=0;
    for(let n=1;n<=25;n++){
     for(let k=0;k<positions[n];k++){
      const p=point(n,side,k);
      if(move&&move.side===side&&n===move.to&&k===positions[n]-1){
       p.lerp(move.origin,1-t);p.y+=.07*Math.sin(t*PI)
      }
      pile.setMatrixAt(index++,matrix.makeTranslation(p.x,p.y,p.z));
      if(!k)shade(p)
     }
    }
    const off=(s.full?15:6)-index;
    for(let k=0;k<off;k++){
     const p=point(0,side,k);
     if(move&&move.side===side&&move.to===0&&k===off-1){
      p.lerp(move.origin,1-t);p.y+=.09*Math.sin(t*PI)
     }
     pile.setMatrixAt(index++,matrix.makeTranslation(p.x,p.y,p.z))
    }
    pile.count=index;pile.instanceMatrix.needsUpdate=true;
    const die=dice[i],v=s.dice[i];
    die.visible=!!v;
    if(v){
     const [a,b]=rollAngle(v),r=move?1:t;
     die.rotation.set(a+4*PI*(1-r),side*.24,b+2*PI*(1-r),'YXZ');
     const bounce=Math.abs(Math.sin(r*3*PI))*(1-r)*.105;
     die.position.set(-.176+.08*i-.105*(1-r),bed+.018+bounce,side*.1*(1-r));
     shade(die.position)
    }
   }
   shadows.count=shadow;shadows.instanceMatrix.needsUpdate=true
  };
  root.sync(root.matches?.[+!!root.matches.full]||{you:startBoard(true),vano:startBoard(true),full:true,dice:[4,2]})
 };
 return root
}

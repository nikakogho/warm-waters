// Skyline landmarks at their true bearings from the baths. Merged into one mesh.
import {coat,bands,towerShape} from '../world/tower-paint.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function builder(){const list=[],M=new THREE.Matrix4(),stack=[new THREE.Matrix4()];
 const B={push(x,y,z,ry=0,s=1){stack.push(stack.at(-1).clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,s,s))));return B},pop(){stack.pop();return B},
  add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);
   M.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)).premultiply(stack.at(-1));g.applyMatrix4(M);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));list.push(g);return B},
  box(c,x,y,z,w,h,d,ry=0){return B.add(new THREE.BoxGeometry(w,h,d),c,x,y+h/2,z,0,ry)},
  cyl(c,x,y,z,r1,r2,h,n=12){return B.add(new THREE.CylinderGeometry(r2,r1,h,n),c,x,y+h/2,z)},
  gable(c,x,y,z,w,h,d,ry=0){const s=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,h)]);return B.add(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,-d/2),c,x,y,z,0,ry)},
  bar(c,a,b,r1,r2=r1,n=6){const A=new THREE.Vector3(...a),D=new THREE.Vector3(...b).sub(A),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),D.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q);A.addScaledVector(D,.5);return B.add(new THREE.CylinderGeometry(r2,r1,D.length(),n),c,A.x,A.y,A.z,e.x,e.y,e.z)},
  build(mat){return new THREE.Mesh(mergeGeometries(list),mat)}};return B}

const GOLD=[1.0,.62,.16],STONE=[.72,.56,.36],STONE2=[.62,.47,.31],DARK=[.10,.09,.09],STEEL=[.62,.64,.68],RED=[.62,.12,.07],WHITE=[.78,.76,.72],ALU=[.70,.71,.72];

function sameba(B,x,y,z){ // Holy Trinity Cathedral: 87 m, stepped cross plan, tall drum, gilded cone
 B.push(x,y-4,z,.0);
 B.box([.55,.49,.42],0,0,0,130,9,104);B.box(STONE2,0,9,0,82,4,68);
 const arm=(w,d,h,g)=>{B.box(STONE,0,13,0,w,h,d);if(w>d)B.gable(GOLD,0,13+h,0,d+1.6,g,w+1,Math.PI/2);else B.gable(GOLD,0,13+h,0,w+1.6,g,d+1)};
 B.box(STONE2,0,13,0,62,14,54);arm(76,20,17,7);arm(21,64,17,7);arm(56,18,30,8);arm(18,48,30,8);B.box(STONE,0,13,0,34,34,34);
 for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const X=a*22,Z=b*19;B.box(STONE,X,27,Z,11,9,11);B.cyl(STONE2,X,36,Z,4,4,7,12);B.add(new THREE.ConeGeometry(5,7,12),GOLD,X,46.5,Z)}
 for(const[X,Z,r]of[[0,32.2,0],[0,-32.2,0],[38.2,0,1],[-38.2,0,1]])for(const o of[-6,0,6])B.box(DARK,X+(r?0:o),18,Z+(r?o:0),r?.5:2,o?8:12,r?2:.5);
 B.cyl(STONE2,0,47,0,13.5,13.5,3,24);B.cyl(STONE,0,50,0,11.6,11.6,21,16);for(let i=0;i<16;i++){const a=i*Math.PI/8;B.add(new THREE.BoxGeometry(1.7,14,.6),DARK,Math.sin(a)*11.6,61,Math.cos(a)*11.6,0,a);const b=a+Math.PI/16;B.add(new THREE.BoxGeometry(.9,20,.9),STONE2,Math.sin(b)*11.9,60.5,Math.cos(b)*11.9,0,b)}
 B.cyl(STONE2,0,71,0,13.2,13.2,1.6,16);B.add(new THREE.ConeGeometry(13,21,16),GOLD,0,83,0);B.add(new THREE.SphereGeometry(1.4,8,6),GOLD,0,94,0);B.box(GOLD,0,94,0,.7,8,.7);B.box(GOLD,0,98.5,0,4,.7,.7);
 B.box(STONE,-62,9,40,11,26,11);B.cyl(STONE2,-62,35,40,5,5,9,12);B.add(new THREE.ConeGeometry(6.2,9,12),GOLD,-62,48.5,40); // bell tower
 B.pop()}

function deda(B,x,y,z,ry){ // Kartlis Deda, 20 m of aluminium: bowl of wine in the left hand, sword in the right. +z is her front.
 B.push(x,y,z,ry,20/17.32);const L=(p,n=18)=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),n);
 B.box([.46,.40,.33],0,-14,0,9,15,8);B.box([.55,.48,.39],0,1,0,6.6,2.6,5.6);const b=3.6;
 B.add(L([[0,0],[2.35,0],[2.1,1],[1.85,4],[1.7,7],[1.45,9],[1.25,10.2],[0,10.2]]),ALU,0,b,0,0,0,0,1,1,.78);
 for(let i=0;i<14;i++){const a=i/14*6.283;B.bar([.60,.61,.63],[Math.sin(a)*2.32,b,Math.cos(a)*1.8],[Math.sin(a)*1.42,b+9.2,Math.cos(a)*1.1],.17,.1,5)} // robe folds
 B.add(L([[1.25,0],[1.15,.5],[1.55,2],[1.95,3.6],[1.5,4.4],[.55,4.8],[.5,5.5],[0,5.5]]),ALU,0,b+10,0,0,0,0,1,1,.66);
 B.add(new THREE.CylinderGeometry(1.34,1.34,.45,18),[.5,.51,.53],0,b+10.3,0,0,0,0,1,1,.72);
 B.add(new THREE.SphereGeometry(.98,16,12),ALU,0,b+16.1,.08,0,0,0,.86,1.12,.95);B.add(L([[1.02,-.25],[1.08,.35],[1,.7],[0,.72]],16),[.6,.61,.63],0,b+16.6,0,0,0,0,.95,1,1.0); // headdress
 B.add(new THREE.CylinderGeometry(.9,1.35,5.6,12,1,true,1.4,3.5),[.6,.61,.63],0,b+13.7,-.35); // veil down the back
 B.bar(ALU,[-1.75,b+13.6,0],[-2.75,b+10.8,.7],.52,.44,10).bar(ALU,[-2.75,b+10.8,.7],[-1.5,b+9.4,2.3],.43,.32,10); // right arm
 B.bar([.75,.76,.78],[-3.4,b+9.2,2.2],[5.6,b+10.1,2.35],.16,.07,6).bar([.5,.42,.25],[-1.95,b+8.6,2.3],[-2.05,b+10.1,2.25],.14); // sword held level across the body
 B.bar(ALU,[1.75,b+13.6,0],[2.9,b+11.9,1.1],.52,.44,10).bar(ALU,[2.9,b+11.9,1.1],[2.7,b+14.6,2.3],.42,.3,10);
 B.add(L([[.12,0],[.65,.25],[1,.75],[.92,.75],[.5,.3],[0,.25]],14),[.72,.66,.5],2.7,b+14.9,2.4);
 B.pop()}

function tvTower(B,x,y,z,H){ // 274 m on Mtatsminda: a lattice mast steadied by two raking legs
 B.push(x,y,z,0);
 const color=c=>new THREE.Color(c).toArray(),radius=h=>h<157?4.3-.01*h:2.25-.014*(h-157);
 const leg=(s,h)=>[s*41*(152-h)/152,h,-25*(152-h)/152];
 for(let i=1;i<bands.length;i++){
  const a=bands[i-1],b=bands[i];
  B.bar(color(coat(a)),[0,a,0],[0,b,0],radius(a),radius(b));
  if(a<132)for(const s of [-1,1])B.bar(color(coat(a)),leg(s,i===1?-14:a),leg(s,b),3.2-.006*a,3.2-.006*b);
 }
 for(const s of [-1,1])B.bar(color(coat(132)),leg(s,132),leg(s,152),2.4,2.25);
 towerShape((y,h,r,t,c)=>B.cyl(color(c),0,y,0,r,t,h,14),(a,b,d,c)=>B.bar(color(c),a,b,d/2),leg);
 B.pop();
 // the big wheel on the park edge
 const X=x-316.6,Z=z+26.3,angle=1.04,c=Math.cos(angle),s=Math.sin(angle);
 const ground=(u,v)=>H(X+u*c+v*s,Z-u*s+v*c);
 const hubBase=Math.max(...[-32,-16,0,16,32].map(u=>ground(u,0)));
 B.push(X,hubBase,Z,angle);B.add(new THREE.TorusGeometry(30,1.1,5,40),WHITE,0,38,0);for(let i=0;i<12;i++){const a=i*Math.PI/6;B.bar(STEEL,[0,38,0],[Math.cos(a)*30,38+Math.sin(a)*30,0],.45,.45,4);B.box(i%2?RED:WHITE,Math.cos(a)*32,36+Math.sin(a)*32,0,3,3,3)}
 for(const u of [-14,14])for(const v of [-5,5]){
  const foot=ground(u,v)-hubBase;
  B.box(STONE2,u,foot-3,v,5,4,5);
  B.bar(STEEL,[u,foot,v],[0,38,Math.sign(v)*2],1.2);
 }
 B.bar(STEEL,[0,38,-3],[0,38,3],2.4);B.pop()}

function compactBridge(B){ // Bridge of Peace: glass bow over the river, 150 m
 const x0=-307,x1=-158,z=-535,y=3;for(let i=0;i<30;i++){const t=(i+.5)/30,x=x0+(x1-x0)*t,h=4+8*Math.sin(Math.PI*t);B.box([.6,.6,.6],x,y+4*Math.sin(Math.PI*t),z,5.2,.7,7);
  B.add(new THREE.CylinderGeometry(9,9,5.05,10,1,true,-1.15,2.3),i%2?[.42,.60,.62]:[.55,.72,.72],x,y+h-5+3*Math.sin(Math.PI*t),z,0,0,Math.PI/2)}}

export function peaceBridge(B){
 // The traced pedestrian way turns at the east bank. Keep a continuous
 // deck beneath an airy saddle of blue glazing and separate steel ribs.
 const n=24,span=t=>-308.4+161*t,z=x=>x<-193.2?-532.1-(x+308.4)*5.6/115.2:-537.7-(x+193.2)*1.4/45.8;
 const wave=t=>Math.sin(Math.PI*t);
 const foot=(t,d=0,h=0)=>[span(t),.35+4.6*wave(t)+h,z(span(t))+d];
 const roof=(t,v)=>foot(t,v*(5.8+4.3*wave(t)),4.4+6.3*wave(t)-v*v*(1.85+2.65*wave(t)));
 const pos=[],edge=[.76,.77,.70],dark=[.13,.19,.19];
 function quad(a,b,c,d){pos.push(...a,...b,...c,...a,...c,...d)}
 for(let i=0;i<n;i++){
  const a=i/n,b=(i+1)/n;
  for(let j=-4;j<4;j++)quad(roof(a,j/4),roof(a,(j+1)/4),roof(b,(j+1)/4),roof(b,j/4));
  for(const s of [-1,1]){
   const p=roof(a,s),q=roof(b,s);
   B.bar(edge,p,q,.18,.18,3);
   if(i%2===0){
    const r=roof(a,0),m=roof(a,s*.5);
    B.bar(edge,p,m,.11,.11,3);B.bar(edge,m,r,.11,.11,3)
   }
   // Leave open air between the walkway and canopy.
   B.bar(dark,foot(a,3*s),foot(b,3*s),.44,.44,4);
   if(i%4===0||i===n-1)B.bar(edge,foot(a,2.85*s),roof(a,s*.86),.13,.13,4)
  }
  const p=foot(a),q=foot(b);
  B.add(new THREE.BoxGeometry(6.79,.55,6),STONE,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,0,.04,Math.atan2(q[1]-p[1],q[0]-p[0]))
 }
 for(const t of [.31,.84])for(const s of [-1,1]){
  const [x,h,d]=foot(t,2.6*s);
  B.bar(STONE2,[x,-8,d],[x,h,d],.9,.56,5)
 }
 const glass=new THREE.BufferGeometry();
 glass.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));glass.computeVertexNormals();
 B.add(glass,[.19,.39,.44])
}
// Skyline stand-ins only. One beside a street fills the view and has no walls to stop you.
function churches(B,H,road){ // conical domes that stud the old town
 const ch=(x,z,s,roof=[.42,.40,.36],c=STONE)=>{if(road?.(x,z)<60)return;const y=H(x,z);B.push(x,y-2,z,.0,s);B.box(c,0,0,0,20,13,13);B.gable(roof,0,13,0,14,4,21,Math.PI/2);B.box(c,0,0,0,9,17,18);B.gable(roof,0,17,0,9.6,4,19);B.cyl(c,0,17,0,4.2,4.2,11,12);B.add(new THREE.ConeGeometry(5,8,12),roof,0,32,0);B.box(GOLD,0,36,0,.3,2.4,.3);B.box(GOLD,0,37.2,0,1.3,.3,.3);for(let i=0;i<8;i++){const a=i*Math.PI/4;B.add(new THREE.BoxGeometry(.8,6,.3),DARK,Math.sin(a)*4.2,23,Math.cos(a)*4.2,0,a)}B.pop()};
 ch(-276,-354+0,1.05);ch(-762,-949,.7);ch(394,-786,.7);ch(-690,-470,.75,[.42,.17,.1]);ch(-1010,-1090,1.1);ch(720,-420,.6);
 ch(-1905,-960,.6)} // St David's below the TV tower

// OSM monument at 41.68802 N, 44.80466 E, projected from the Royal Bath.
// The plinth extends into the ridge. The aluminium figure itself is 20 metres.
export const DEDA={x:-515,z:14};
export function kartlisDeda(ground){
 const {x,z}=DEDA,B=builder();
 deda(B,x,ground(x,z),z,Math.PI-.75);
 const m=B.build(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
 m.name='Kartlis Deda';
 return m
}
// Separate sky proxy so a connected summit can switch both landmarks
// together without hiding the rest of Tbilisi.
export function mastSkyline(H){
 const b=builder();
 tvTower(b,-2152,331.4,-851.5,H);
 const mesh=b.build(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
 mesh.name='survey-mast-skyline';
 return mesh
}
export function landmarks(H,omitTower=false,omitDeda=false,road=null){const B=builder();sameba(B,473,41,-1043);if(!omitDeda)deda(B,DEDA.x,H(DEDA.x,DEDA.z),DEDA.z,Math.PI-.75);if(!omitTower)tvTower(B,-2152,H(-2152,-851.5)-4,-851.5,H);if(road)peaceBridge(B);else compactBridge(B);churches(B,H,road);
 const m=B.build(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x0}));m.name='landmarks';return m}

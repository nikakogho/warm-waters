// Lazy player equipment. The curved cells, risers and lines are batched in
// one vertex-coloured canopy. Keep both hands on the corresponding controls.
export function makeRig(T,root){
 const group=new T.Group(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0);root.add(group);
 function batch(){
  const xyz=[],rgb=[],c=new T.Color();
  const quad=(a,b,d,e,color)=>{
   c.setHex(color);
   for(const p of [a,b,d,d,e,a]){xyz.push(...p);rgb.push(c.r,c.g,c.b)}
  };
  const finish=()=>{
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   g.computeVertexNormals();
   const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}));
   m.renderOrder=5;group.add(m);return m
  };
  return {quad,finish}
 }
 const cell=batch(),suit=batch();
 const arc=(x,u,billow=0)=>[x,5.15-.092*x*x-.48*u*u+billow,1.55*u-.4];
 for(let i=-5;i<5;i++){
  const shade=i===-5||i===4||i===0||i===-1?0xc04924:Math.abs(i+.5)<2?0xede5ce:0x475e63;
  for(let j=-3;j<3;j++)for(let k=0;k<3;k++){
   const corner=(a,b)=>arc((i+a/3)*.82,b/3,a===1||a===2?-.1:0);
   cell.quad(corner(k,j),corner(k+1,j),corner(k+1,j+1),corner(k,j+1),shade)
  }
 }
 for(const d of [-1,1]){
  const strip=(a,b,w,color)=>{
   const point=(p,s)=>[p[0]+w*s,p[1],p[2]];
   cell.quad(point(a,-1),point(a,1),point(b,1),point(b,-1),color)
  };
  const grip=[.345*d,.025,-.46],fork=[.45*d,.83,-.52];
  strip(grip,fork,.018,0x293231);
  strip([.345*d,-.108,-.46],grip,.017,0xe5822f);
  for(let i=0;i<=5;i++)for(const z of [-.9,.9])strip(fork,arc(d*.82*i,z),.0036,0xe2d5bb);
  suit.quad([.14*d,-.62,-.09],[.15*d,-.51,-.25],[.55*d,-.25,-.48],[.72*d,-.22,.08],0x224154);
  suit.quad([.15*d,-.51,-.25],[.17*d,-.51,-.29],[.55*d,-.25,-.5],[.55*d,-.25,-.48],0xd18a38)
 }
 const canopy=cell.finish(),fabric=suit.finish();
 return {group,pose(f,arms,camera){
  group.visible=true;
  group.quaternion.copy(camera.quaternion).invert().multiply(turn.setFromAxisAngle(up,f.heading));
  arms.group.quaternion.copy(group.quaternion);
  const q=f.inflation,t=Math.min(1,q*2.8);
  canopy.visible=q>.04;fabric.visible=q<.23;
  canopy.scale.set(.45+.55*q,.24+.76*q,.7+.3*q);
  for(const side of ['left','right']){
   const h=arms[side],sign=side==='left'?-1:1;
   h.pos.set(sign*(.565-.22*t),-.245+.27*t-.04*sign*f.bank*(1-t),-.52+.06*t);
   h.hold(t>.6?'fist':'palmDown',h.pos);
   h.fingers(t>.6?'grip':'flat')
  }
 }}
}
const rigs=new WeakMap();
export function flightHands(T,root,flight,arms,camera){
 let rig=rigs.get(root);
 if(!flight?.active){if(rig)rig.group.visible=false;return false}
 if(!rig){rig=makeRig(T,root);rigs.set(root,rig)}
 rig.pose(flight,arms,camera);
 return true
}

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
 const cell=batch(),suit=batch(),open=new T.Quaternion();
 // Curl the longer fingers farther around the narrow lower end than a rifle grip.
 const toggleGrip={index:[1.17,1.38,1.06,0],middle:[1.23,1.42,1.15,0],
  ring:[1.21,1.43,1.05,0],pinky:[1.13,1.15,.75,0]};
 const handX=.345,handY=.025,handZ=-.46;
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
  // Padded toggles run along the thumb axis of the closed hand. The wider
  // riser stops above the glove instead of passing through the curled fingers.
  const x=handX*d,fork=[.45*d,.83,-.52];
  strip([x,handY+.066,handZ],fork,.015,0x293231);
  const loop=(i,h,r)=>[x+r*Math.cos(i*Math.PI/4),handY+h,handZ+r*Math.sin(i*Math.PI/4)];
  const band=(h,r,k,s,c)=>{
   for(let i=0;i<8;i++)cell.quad(loop(i,h,r),loop(i,k,s),loop(i+1,k,s),loop(i+1,h,r),c)
  };
  band(-.073,0,-.071,.013,0x292622);
  band(-.071,.013,-.065,.013,0x463a2e);
  band(-.065,.013,-.062,.012,0xd2b479);
  band(-.062,.012,-.045,.009,0xae421e);
  band(-.045,.009,.052,.012,0xa54420);
  band(.052,.012,.063,.013,0xe4792c);
  band(.063,.013,.070,.015,0x453b30);
  band(.070,.015,.071,0,0x292622);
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
  canopy.scale.set(.8+.2*q,.24+.76*q,.95+.05*q);
  for(const side of ['left','right']){
   const h=arms[side],sign=side==='left'?-1:1;
   const reach=t*t*(3-2*t),a=1-reach;
   h.pos.set(sign*(.565*a+handX*canopy.scale.x*reach),(-.245-.04*sign*f.bank)*a+handY*canopy.scale.y*reach,-.52*a+handZ*canopy.scale.z*reach);
   h.hold('palmDown',h.pos);
   open.copy(h.quat);
   h.hold('verticalGrip',h.pos);
   h.quat.slerp(open,a);
   h.fingers(toggleGrip);h.fingers('flat',Math.min(1,2*a))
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

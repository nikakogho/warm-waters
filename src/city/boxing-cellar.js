// Club Chala. Everything below is local to the sparring scene, including the
// light rig. No simulation, renderer state, shadow maps or city geometry.
import * as T from 'three';

const PI=Math.PI,V=(...p)=>new T.Vector3(...p);
const grout=0x435452,copper=0x925536,verdigris=0x285658,iron=0x313b40,cream=0xe2c595;
const red=0xa73d30,blue=0x28618a,brass=0xcf9b54,leather=0x723a2b;
const up=V(0,1,0);
function surface(w,h,paint){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const c=cv.getContext('2d');
 let seed=42;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
 paint(c,rand);
 // Dry mortar, scuffed paint. Fade pigment irregularly across the entire sheet.
 const im=c.getImageData(0,0,w,h),data=im.data;
 for(let j=0;j<data.length;j+=4){
  const k=.89+rand()*.19;
  data[j]*=k;data[j+1]*=k;data[j+2]*=k
 }
 c.putImageData(im,0,0);
 const t=new T.CanvasTexture(cv);
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 return t
}
function brick(c,r){
 c.fillStyle='#927366';c.fillRect(0,0,512,512);
 for(let row=0;row<16;row++)for(let x=-(row%2)*64;x<512;x+=128){
  const y=row*32;
  c.fillStyle='#663930';c.fillRect(x,y+1,126,31);
  c.fillStyle='hsl('+(10+r()*12)+' 42% '+(40+r()*18)+'%)';c.fillRect(x+1,y+2,124,28);
  c.fillStyle='#ffda9f55';c.fillRect(x+2,y+2,122,2);
  for(let i=0;i<52;i++){
   c.fillStyle=r()>.4?'#3d261d29':'#ffdbb130';
   c.fillRect(x+1+r()*117,y+r()*29,r()*9,r()*3)
  }
 }
}
function faience(c){
 const star=(radius,fill)=>{
  c.beginPath();
  for(let i=0;i<16;i++){
   const t=i*PI/8,r=i%2?radius*.55:radius;
   c.lineTo(r*Math.cos(t),r*Math.sin(t))
  }
  c.closePath();c.fillStyle=fill;c.fill()
 };
 c.fillStyle='#154353';c.fillRect(0,0,256,256);
 for(let x=0;x<256;x+=128)for(let y=0;y<256;y+=128){
  c.save();c.translate(x+64,y+64);
  c.fillStyle='#238c94';c.fillRect(-62,-62,124,124);
  star(73,'#f5dd96');star(62,'#143952');star(42,'#2e9899');star(25,'#f4e7b4');star(15,'#bd582e');
  for(const a of [-45,45])for(const b of [-45,45]){
   c.translate(a,b);star(20,'#f8e6b9');star(14,'#194363');c.translate(-a,-b)
  }
  c.restore()
 }
}
function paintType(c,s,x,y,size,color){
 c.font='900 '+size+'px "Warm Sans", "Noto Sans Georgian", sans-serif';
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y)
}
function prints(c,r){
 // A hand-lettered enamel sign, a neighbourhood fight bill and the gauge face.
 c.fillStyle='#153c3f';c.fillRect(0,0,512,256);
 c.strokeStyle='#d6c194';c.lineWidth=4;c.strokeRect(10,10,492,236);
 paintType(c,'ჭალა',256,109,106,'#f5e4af');
 paintType(c,'C H A L A     •     T B I L I S I',256,201,23,'#9dded0');
 for(const x of [49,463]){
  c.fillStyle='#bd633d';c.beginPath();c.moveTo(x,75);c.lineTo(x-13,112);c.lineTo(x,149);c.lineTo(x+13,112);c.fill()
 }
 c.save();c.translate(0,264);
 c.fillStyle='#ebd39d';c.fillRect(0,0,180,244);
 c.fillStyle='#233539';c.fillRect(6,6,168,57);
 paintType(c,'კრივი',90,34,39,'#e8cc87');
 c.translate(89,137);c.rotate(.39);
 c.fillStyle='#a72e21';c.beginPath();c.roundRect(-46,-59,81,96,30);c.fill();
 c.fillRect(-37,35,66,25);
 c.fillStyle='#661c21';c.beginPath();c.roundRect(11,-23,33,56,15);c.fill();
 c.fillStyle='#ebd39d';c.fillRect(-35,40,62,5);c.restore();
 paintType(c,'A B A N O T U B A N I',90,489,14,'#172d38');
 c.fillStyle='#efe1b3';c.fillRect(204,277,210,210);
 for(let i=-12;i<=12;i++){
  c.save();c.translate(309,382);c.rotate(i*.18);c.fillStyle='#272d2e';c.fillRect(-2,-90,4,i%3?10:17);c.restore()
 }
 c.save();c.translate(309,382);c.rotate(.47);c.fillStyle='#9b1c15';c.fillRect(-4,-69,8,87);c.restore();
 for(let i=0;i<1100;i++){
  c.fillStyle='#694f3140';c.fillRect(r()*512,r()*512,1+r()*7,r()*2)
 }
}
function canvasFloor(c,r){
 c.fillStyle='#485e6b';c.fillRect(0,0,512,512);
 c.strokeStyle='#c3aa7a';c.lineWidth=4;c.strokeRect(17,17,478,478);
 for(const radius of [116,108]){
  c.beginPath();c.arc(256,256,radius,0,2*PI);c.stroke()
 }
 paintType(c,'ჭალა',256,246,58,'#c6b38d');
 paintType(c,'T B I L I S I',256,301,17,'#c6b38d');
 for(let i=0;i<3800;i++){
  c.fillStyle='#273a4b29';c.fillRect(r()*512,r()*512,1+r()*4,r()*2)
 }
 const v=c.createRadialGradient(256,256,92,256,256,324);
 v.addColorStop(0,'#1d171100');v.addColorStop(1,'#090f1eac');c.fillStyle=v;c.fillRect(0,0,512,512)
}

// All shapes use the same indexed buffers per finish, independent of the
// number of rope bindings, radiator ribs, etc. No throwaway scene graph.
function batch(root,name,map=null,lit=true){
 const pos=[],norm=[],uv=[],rgb=[],idx=[];
 const col=new T.Color(),point=V(),normal=new T.Matrix3(),m=new T.Matrix4();
 function add(g,color,at,scale,q=new T.Quaternion(),rect=[0,0,1,1]){
  const {position:p,normal:n,uv:t}=g.attributes,first=pos.length/3;
  col.set(color);m.compose(V(...at),q,V(...scale));normal.getNormalMatrix(m);
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(point.x,point.y,point.z);
   point.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();norm.push(point.x,point.y,point.z);
   rgb.push(col.r,col.g,col.b);
   uv.push(rect[0]+t.getX(i)*rect[2],rect[1]+t.getY(i)*rect[3])
  }
  for(const v of g.index.array)idx.push(v+first)
 }
 function build(){
  const g=new T.BufferGeometry();
  for(const [key,a,k] of [['position',pos,3],['normal',norm,3],['color',rgb,3],['uv',uv,2]])
   g.setAttribute(key,new T.Float32BufferAttribute(a,k));
  g.setIndex(idx);
  const options={vertexColors:true,map,side:T.DoubleSide};
  const mat=lit?new T.MeshStandardMaterial({...options,roughness:.75}):new T.MeshBasicMaterial(options);
  const mesh=new T.Mesh(g,mat);mesh.name=name;root.add(mesh);return mesh
 }
 return {add,build}
}

export function cellar(scene){
 const root=new T.Group();root.name='Chala · bath vault';scene.add(root);
 const solid=batch(root,'Ropes and fittings',surface(128,128,(c,r)=>{
  c.fillStyle='#fff';c.fillRect(0,0,128,128);
  for(let i=0;i<650;i++){
   c.fillStyle='#735b4428';c.fillRect(r()*128,r()*128,1,1+r()*7)
  }
 })),bulbs=batch(root,'Filaments',null,false),
  walls=batch(root,'Firebrick',surface(512,512,brick)),
  tiles=batch(root,'Glazed tile',surface(256,256,faience)),
  paper=batch(root,'Enamel and paper',surface(512,512,prints)),
  floor=batch(root,'Ring canvas',surface(512,512,canvasFloor));
 // Soft contacts on the brickwork and a slight halo below each practical.
 // This single alpha batch reuses one tiny radial falloff for both.
 const soft=batch(root,'Lamp haze and static contacts',surface(128,128,c=>{
  const v=c.createRadialGradient(64,64,1,64,64,63);
  v.addColorStop(0,'#fffb');v.addColorStop(.48,'#fff6');v.addColorStop(1,'#fff0');
  c.fillStyle=v;c.fillRect(0,0,128,128)
 }),false);
 const turn=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry(),pipe=new T.CylinderGeometry(1,1,1,10),
  drum=new T.CylinderGeometry(1,1,1,20),rim=new T.TorusGeometry(1,.09,5,20);
 const box=(x,y,z,w,h,d,c,q)=>solid.add(cube,c,[x,y,z],[w,h,d],q);
 const cyl=(x,y,z,r,h,c,q)=>solid.add(drum,c,[x,y,z],[r,h,r],q);
 function rod(a,b,r,c){
  const v=V(...b).sub(V(...a)),length=v.length();
  solid.add(pipe,c,V(...a).lerp(V(...b),.5).toArray(),[r,length,r],new T.Quaternion().setFromUnitVectors(up,v.normalize()))
 }
 const toZ=turn(PI/2),toX=turn(0,0,PI/2);
 // Barrel vault with seven courses of dressed voussoirs.
 const vault=new T.CylinderGeometry(1,1,1,36,1,true,-PI/2,PI);
 walls.add(vault,0xc3aba7,[0,2,0],[5.4,12.8,2.65],turn(-PI/2),[0,0,8,8]);
 box(0,-.48,0,11,.2,13,0x243437);
 for(const s of [-1,1]){
  walls.add(flat,0xb09880,[0,2.15,s*6.4],[10.8,5.1,1],turn(0,s===1?PI:0),[0,0,7,3]);
  walls.add(flat,0x9f897a,[s*5.4,.8,0],[12.8,2.4,1],turn(0,-s*PI/2),[0,0,8,1.5]);
  tiles.add(flat,0x849799,[0,.55,s*6.37],[10.8,1.85,1],turn(0,s===1?PI:0),[0,0,11,1.9]);
  tiles.add(flat,0x849799,[s*5.37,.55,0],[12.8,1.85,1],turn(0,-s*PI/2),[0,0,13,1.9]);
  box(0,1.5,s*6.32,10.8,.09,.17,cream);
  box(s*5.31,1.5,0,.16,.09,12.8,cream)
 }
 for(let z=-6.22;z<=6.3;z+=2.075){
  for(let j=0;j<24;j++){
   const a=(j+.5)*PI/24;
   const span=Math.hypot(5.34*Math.sin(a),2.59*Math.cos(a))*PI/24;
   box(5.34*Math.cos(a),2+2.59*Math.sin(a),z,span-.009,.17,.25,
    [0x95674c,0xb7815d,0x9b7356][j%3],turn(0,0,-Math.atan2(2.59*Math.cos(a),5.34*Math.sin(a))))
  }
  for(const s of [-1,1]){
   box(s*5.25,.81,z,.3,2.4,.3,0x90664b);box(s*5.24,1.93,z,.43,.24,.47,0xb88259)
  }
 }
 const shadow=(x,y,w,h)=>soft.add(flat,0x180f10,[x,y,-6.29],[w,h,1]);
 shadow(0,2.44,15,1.38);shadow(0,2.88,5.3,2.55);
 for(const s of [-1,1]){
  shadow(s*4.7,1.1,1.65,6.22);shadow(s*4.95,.12,6.2,2.7);
  shadow(s*2.68,.15,5.4,1.7)
 }
 // The old main crosses the room behind the club sign and feeds a low
 // header. Cap and bands sit proud of the worn copper jacket.
 for(const y of [2.42,2.74]){
  cyl(0,y,-5.9,.103,9.65,copper,toX);
  for(const x of [-4,-2.2,0,2.2,4])cyl(x,y,-5.9,.136,.09,verdigris,toX)
 }
 for(const s of [-1,1]){
  const x=s*4.69;
  cyl(x,1.28,-5.86,.19,3.54,copper);
  for(const y of [.42,1.2,2.19,2.99])cyl(x,y,-5.86,.22,.09,verdigris);
  cyl(x,1.48,-5.58,.067,.51,brass,toZ);
  solid.add(rim,red,[x,1.48,-5.31],[.3,.3,.3]);
  for(let k=0;k<6;k++)rod([x,1.48,-5.31],[x+.3*Math.sin(k*PI/3),1.48+.3*Math.cos(k*PI/3),-5.31],.018,red);
  // Keep the left bench clear of the grille.
  const bench=s<0?-1.08:3,length=s<0?1.24:2.26;
  for(let k=0;k<4;k++)box(bench,.13,-5.21+.13*k,length,.075,.117,0x905030);
  for(const dx of [-.37,.37])box(bench+length*dx,-.135,-5.01,.13,.51,.45,iron)
 }
 cyl(4.69,2.13,-5.57,.25,.25,brass,toZ);
 paper.add(new T.CircleGeometry(.217,28),0xffffff,[4.69,2.13,-5.44],[1,1,1],undefined,[.4,.06,.407,.4]);
 box(0,3.03,-5.64,2.95,1.52,.15,brass);
 paper.add(flat,0xffffff,[0,3.03,-5.555],[2.86,1.43,1],undefined,[.005,.506,.99,.49]);
 for(const s of [-1,1])rod([s*1.12,3.73,-5.65],[s*1.12,4.6,-5.65],.022,iron);
 const poster=turn(0,0,-.047);
 box(2.6,1.52,-6.1,.92,1.23,.065,iron,poster);
 paper.add(flat,0xffffff,[2.6,1.52,-6.064],[.89,1.2,1],poster,[.006,.013,.34,.467]);
 // Old changing-room grille, with cool daylight seeping down the stair.
 box(-2.72,.91,-6.15,1.71,2.63,.35,grout);
 bulbs.add(flat,0x326266,[-2.72,.88,-5.96],[1.44,2.39,1]);
 for(let j=0;j<11;j++){
  const x=-2.72-.39+j*.085;
  box(x,1.99-j*.158,-5.942,.72,.048,.02,grout)
 }
 for(let j=0;j<10;j++)box(-3.45+j*.162,.9,-5.92,.046,2.52,.06,iron);
 for(let j=0;j<5;j++)box(-2.72,.16+.47*j,-5.91,1.56,.052,.06,iron);
 // A hand-wound practice bell on a wooden striking block.
 box(3.65,1.42,-6.04,.68,.84,.12,leather);
 solid.add(new T.SphereGeometry(1,24,14),brass,[3.65,1.53,-5.98],[.273,.273,.112]);
 cyl(3.65,1.53,-5.84,.041,.055,iron,toZ);
 rod([3.53,1.13,-5.94],[3.79,1.21,-5.91],.031,brass);
 // Leather heavy bag with sling.
 const bx=-3.72,bz=-4.14;
 cyl(bx,1.1,bz,.256,1.48,leather);
 for(const y of [.43,.55,1.66,1.79])cyl(bx,y,bz,.265,.052,0x271e20);
 for(const s of [-1,1])rod([bx+.21*s,1.79,bz],[bx,2.34,bz],.022,iron);
 rod([bx,2.34,bz],[bx,3.82,bz],.022,brass);
 // Four individually tied ropes with reinforced corners.
 box(0,-.204,0,6,.39,6,0x203744);
 floor.add(flat,0xffffff,[0,0,0],[6,6,1],turn(-PI/2));
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   const x=2.89*s,z=2.89*t,team=t*s>0?blue:red;
   cyl(x,.56,z,.083,1.87,iron);
   cyl(x,1.48,z,.094,.06,brass);
   cyl(x*.95,.86,z*.95,.14,1.18,team);
   for(const y of [.38,1.33])cyl(x*.95,y,z*.95,.143,.055,cream)
  }
  for(const j of [0,1]){
   const point=(x,y)=>j?[x,y,s*2.75]:[s*2.75,y,x];
   for(const [i,y] of [.38,.69,1,1.31].entries()){
    rod(point(-2.8,y),point(2.8,y),.024,[blue,cream,cream,red][i]);
    for(const t of [-1,1])rod(point(2.32*t,y),point(2.7*t,y),.034,iron)
   }
   for(const t of [-1,1])box(...point(t*1.34,.844),.063,1,.065,cream)
  }
 }
 // Warm pools under the pendants, blue ambient fill on the gloves.
 const shade=new T.CylinderGeometry(.092,.345,.26,24,1,true);
 for(const s of [-1,1]){
  const x=s*2.53,z=-3.46;
  rod([x,3.04,z],[x,4.38,z],.017,iron);
  solid.add(shade,verdigris,[x,3.07,z],[1,1,1]);
  cyl(x,2.94,z,.348,.03,brass);cyl(x,3.24,z,.082,.13,iron);
  bulbs.add(drum,0xffe0a0,[x,2.916,z],[.326,.029,.326]);
  bulbs.add(drum,0xffffff,[x,2.886,z],[.167,.047,.167]);
  soft.add(flat,0xffd57f,[x,2.85,z+.18],[1.3,1.15,1]);
  const light=new T.PointLight(s<0?0xffb977:0xffd493,14,6.6,2);
  light.position.set(x,2.8,z);root.add(light)
 }
 const key=new T.DirectionalLight(0xffe2be,1.85);
 key.position.set(-3,5,3);root.add(key,key.target,new T.HemisphereLight(0xc7e1ff,0x947275,1.16));
 for(const b of [solid,bulbs,walls,tiles,paper,floor])b.build();
 const veil=soft.build().material;
 veil.transparent=true;veil.depthWrite=false;veil.forceSinglePass=true;
 return ()=>{
  scene.remove(root);
  root.traverse(o=>{
   if(!o.isMesh)return;
   o.geometry.dispose();o.material.map?.dispose();o.material.dispose()
  })
 }
}


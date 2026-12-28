// Each breakable window owns a named part of the collision mesh.
import * as THREE from 'three';
export function panes(ctx,list,scene,mats){const{bus}=ctx,by=new Map(),v=new THREE.Vector3(),f=new THREE.Vector3();if(!list.length)return{reset(){},smash(){},mark:()=>[],restore(){},list:[]};
 const shard=()=>{const c=document.createElement('canvas');c.width=128;c.height=192;const g=c.getContext('2d');g.fillStyle='#fff';let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;const side=(n,fn)=>{for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,m=a+R()*(b-a),h=.03+R()*R()*.24;g.beginPath();g.moveTo(...fn(a,-.02));g.lineTo(...fn(b,-.02));g.lineTo(...fn(m,h));g.fill()}};side(7,(a,h)=>[a*128,h*192]);side(7,(a,h)=>[a*128,192-h*192]);side(9,(a,h)=>[h*128,a*192]);side(9,(a,h)=>[128-h*128,a*192]);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;return t};
 const glass=new THREE.MeshStandardMaterial({color:0x9fb4b4,roughness:.06,metalness:0,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false}),jag=glass.clone();jag.alphaMap=shard();jag.alphaTest=.12;jag.opacity=.42;
 // A whole district shares four instanced batches. Mullions and panes disappear
 // together. A broken window keeps its rim and shows jagged glass instead.
 const frame=new THREE.MeshStandardMaterial({roughness:.7});
 const plank=new THREE.BoxGeometry(1,1,.04),plane=new THREE.PlaneGeometry(1,1);
 const batch=(geometry,material,n)=>{
  const m=new THREE.InstancedMesh(geometry,material,list.length*n);
  m.castShadow=material===frame;m.frustumCulled=false;
  scene.add(m);return m;
 };
 const rim=batch(plank,frame,4),sash=batch(plank,frame,2);
 const whole=batch(plane,glass,1),broken=batch(plane,jag,1);
 const M=new THREE.Matrix4(),scale=new THREE.Matrix4(),colour=new THREE.Color();
 for(const p of list){
  const pos=new THREE.Vector3(...p.at),n=new THREE.Vector3(Math.sin(p.ry),0,Math.cos(p.ry));
  by.set(p.part,{...p,pos,n,broken:false});
 }
 function redraw(){
  let r=0,s=0,a=0,b=0;
  for(const p of by.values()){
   const {w,h}=p;
   M.makeRotationY(p.ry).setPosition(p.pos);
   colour.set(p.col);
   const bar=(mesh,index,x,y,sx,sy)=>{
    scale.makeScale(sx,sy,1).setPosition(x,y,0).premultiply(M);
    mesh.setMatrixAt(index,scale);mesh.setColorAt(index,colour);
   };
   for(const side of [-1,1]){
    bar(rim,r++,side*(w/2-.025),0,.05,h);
    bar(rim,r++,0,side*(h/2-.025),w,.05);
   }
   if(!p.broken){
    bar(sash,s++,0,0,.05,h);bar(sash,s++,0,h*.2,w,.045);
   }
   scale.makeScale(w,h,1).premultiply(M);
   if(p.broken)broken.setMatrixAt(b++,scale);else whole.setMatrixAt(a++,scale);
  }
  for(const [m,n] of [[rim,r],[sash,s],[whole,a],[broken,b]]){
   m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;
   if(m.instanceColor)m.instanceColor.needsUpdate=true;
  }
 }
 redraw();
 const smash=(part,point,loud=1)=>{const p=by.get(part);if(!p||p.broken)return false;p.broken=true;redraw();ctx.physics.setPart(part,false);
  const fx=ctx.weapons?.fx;for(let i=0;i<5;i++){v.copy(p.pos);v.x+=(Math.random()-.5)*p.w*.7*p.n.z;v.z-=(Math.random()-.5)*p.w*.7*p.n.x;v.y+=(Math.random()-.5)*p.h*.7;fx?.impact(v,i%2?p.n:f.copy(p.n).negate(),'glass',1.2)}
  bus.emit('impact',{point:(point||p.pos).clone(),normal:p.n.clone(),surface:'glass'});bus.emit('noise',{pos:p.pos.clone(),radius:16*loud,kind:'glass'});bus.emit('glass:break',{part,pos:p.pos});return true};
 const near=(c,r)=>{for(const p of by.values())if(!p.broken&&p.pos.distanceTo(c)<r)smash(p.part,p.pos)};
 bus.on('explosion',({pos,radius=6})=>{if(pos)near(pos,radius*1.7)});
 bus.on('player:mantle',()=>{const P=ctx.player;f.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));for(const p of by.values()){v.copy(p.pos).sub(P.pos).setY(0);if(!p.broken&&v.dot(f)>0&&v.length()<1.6&&Math.abs(v.x*f.z-v.z*f.x)<p.w*.6)smash(p.part,p.pos,.8)}});
 return{smash,hit:smash,mark:()=>[...by.values()].filter(p=>p.broken).map(p=>p.part),restore(l){for(const k of l||[]){const p=by.get(k);if(p&&!p.broken){p.broken=true;ctx.physics.setPart(k,false)}}redraw()},list:[...by.values()],reset(){for(const p of by.values())if(p.broken){p.broken=false;ctx.physics.setPart(p.part,true)}redraw()}}}

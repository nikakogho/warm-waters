import {seatedTags} from '../city/seated-tags.js';
// Binoculars with tagging, and the thrown rock (hold to see the arc, release to throw).
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ZOOMS=[2.5,4,7],DWELL=.65,ROCKS=5,REFILL=14,RG=13;
export function createGadgets(ctx,P,move,view){const{THREE,bus,input,physics,scene}=ctx,V=()=>new THREE.Vector3(),o=V(),d=V(),a=V(),b=V(),q=new THREE.Quaternion(),m=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1);
 let zi=1,held=0,opened=false,cand=null,dwell=0,refill=0,cd=0,scan=0;
 const seated=P.seatedTags=seatedTags(ctx,P);
 // ---- binoculars
 function open(){if(P.binoculars||P.mode!=='walk'&&P.mode!=='zip'&&!P.ski?.calm)return;P.binoculars=true;zi=0;P.binocZoom=ZOOMS[0];P.sprinting=false;P.rockAim=false;P.setHands();bus.emit('player:binoculars',{on:true,zoom:P.binocZoom})}
 P.dropBinoculars=()=>{seated.clear();if(!P.binoculars)return;P.binoculars=false;P.tagProgress=0;cand=null;P.setHands();bus.emit('player:binoculars',{on:false})};
 P.tag=e=>{if(!e||e.tagged||!e.alive)return false;e.tagged=true;P.tagged.push(e);e.actor?.highlight?.(true);bus.emit('enemy:tagged',{enemy:e});return true};
 const clear=(from,to)=>!ctx.city?.steam?.blocks?.(from,to)&&physics.lineOfSight(from,to);
 function centred(max,tan){ctx.camera.getWorldPosition(o);ctx.camera.getWorldDirection(d);let best=null,bs=1;for(const e of ctx.ai?.enemies||[]){if(!e.alive||e.tagged)continue;a.copy(e.pos);a.y+=1.2;b.copy(a).sub(o);const f=b.dot(d);if(f<2||f>max)continue;const off=Math.sqrt(Math.max(0,b.lengthSq()-f*f)),lim=.55+f*tan;if(off/lim<bs){b.copy(e.pos);b.y+=1.62;if(clear(o,a)||clear(o,b)){bs=off/lim;best=e}}}return best}
 function tagging(dt){const w=ctx.weapons,scoped=!P.binoculars&&w?.aiming&&(w.zoom>=3||w.scope);if(!P.binoculars&&!scoped){seated.clear();P.tagProgress=0;P.tagTarget=null;cand=null;return}
  const tan=Math.tan(ctx.camera.fov*Math.PI/360)*.09;let c=centred(450,tan);
  if(ctx.city){
   const depth=seated.sample(o,d,dt,input.pressed('fire')||!!cand&&dwell+dt>=DWELL);
   if(c&&a.copy(c.pos).sub(o).dot(d)<depth)seated.occlude();
   else if(depth<Infinity)c=seated.focus?.tagged||scoped&&(input.down('fire')||input.pressed('fire'))?null:seated.focus
  }
  if(c!==cand){cand=c;dwell=0}else if(c)dwell+=dt;P.tagTarget=cand;P.tagProgress=cand?clamp(dwell/DWELL,0,1):0;
  if(cand&&(dwell>=DWELL||(P.binoculars&&input.pressed('fire')))){if(cand===seated.focus)seated.tag();else P.tag(cand);cand=null;dwell=0;P.tagProgress=0}}
 function binoc(dt){if(input.pressed('binoculars')){held=0;if(P.binoculars){P.dropBinoculars();opened=false}else{open();opened=P.binoculars}}else if(input.down('binoculars'))held+=dt;
  if(input.released('binoculars')&&opened&&held>.45){P.dropBinoculars();opened=false}
  if(!P.binoculars)return;if(input.pressed('sprint')||input.pressed('reload')||input.pressed('slot1')||input.pressed('slot2')||input.pressed('nextWeapon'))return P.dropBinoculars();
  let z=zi;if(input.wheel<0)z++;if(input.wheel>0)z--;if(input.pressed('aim'))z=(zi+1)%ZOOMS.length;z=clamp(z,0,ZOOMS.length-1);if(z!==zi){zi=z;P.binocZoom=ZOOMS[z];bus.emit('player:binoculars',{on:true,zoom:P.binocZoom})}}
 // ---- rock
 const DOTS=26,arc=new THREE.InstancedMesh(new THREE.SphereGeometry(.045,6,4),new THREE.MeshBasicMaterial({color:0xffe2a8,transparent:true,opacity:.75,depthWrite:false,fog:false}),DOTS);arc.frustumCulled=false;arc.visible=false;scene.add(arc);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.28,.36,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffc46b,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide,fog:false}));ring.visible=false;scene.add(ring);
 const rockG=new THREE.IcosahedronGeometry(.055,1),rp=rockG.attributes.position;for(let i=0;i<rp.count;i++){const k=.8+.35*Math.abs(Math.sin(rp.getX(i)*97+rp.getY(i)*61+rp.getZ(i)*43));rp.setXYZ(i,rp.getX(i)*k*1.15,rp.getY(i)*k*.85,rp.getZ(i)*k)}rockG.computeVertexNormals();
 const rockM=new THREE.MeshStandardMaterial({color:0x8d7a66,roughness:.95,flatShading:true}),pool=[];for(let i=0;i<3;i++){const r=new THREE.Mesh(rockG,rockM);r.visible=false;scene.add(r);pool.push({mesh:r,vel:V(),live:false,b:0,t:0})}
 const p=V(),v=V(),up=new THREE.Vector3(0,1,0);
 function launch(op,ov){ctx.camera.getWorldPosition(op);ctx.camera.getWorldDirection(d);ov.copy(d).multiplyScalar(18);ov.y+=4;ov.addScaledVector(P.vel,.35);d.set(Math.cos(P.yaw),0,-Math.sin(P.yaw));op.addScaledVector(d,.16);op.y-=.08}
 function preview(){launch(p,v);let n=0,hit=null;const h=.022;for(let i=0;i<150&&!hit;i++){a.copy(v).multiplyScalar(h);const l=a.length();hit=physics.raycast(p,a,l);if(!hit){p.add(a);v.y-=RG*h}if(i%5===4&&n<DOTS){m.compose(p,q,one);arc.setMatrixAt(n++,m)}}arc.count=n;arc.instanceMatrix.needsUpdate=true;arc.visible=true;ring.visible=!!hit;if(hit){ring.position.copy(hit.point).addScaledVector(hit.normal,.03);ring.quaternion.setFromUnitVectors(up,hit.normal);P.rockLanding.copy(hit.point)}}
 function throwRock(){const r=pool.find(r=>!r.live)||pool[0];launch(r.mesh.position,r.vel);r.live=true;r.b=0;r.t=0;r.mesh.visible=true;P.rocks--;cd=.55;P.throwT=.35;bus.emit('player:throw',{kind:'rock',pos:P.pos})}
 function rocks(dt){cd-=dt;P.throwT=Math.max(0,P.throwT-dt);if(P.rocks<ROCKS){refill+=dt;if(refill>REFILL){refill=0;P.rocks++}}else refill=0;
  const can=P.mode==='walk'&&P.healing<=0&&!P.binoculars;
  if(input.pressed('throwRock')&&can&&cd<=0){if(P.rocks>0){P.rockAim=true;P.setHands()}else ctx.ui?.toast?.('No stones. Give it a moment.','info')}
  if(P.rockAim){if(!can||input.pressed('aim')||input.pressed('melee')){P.rockAim=false;P.setHands()}else if(!input.down('throwRock')){P.rockAim=false;throwRock();P.setHands()}}
  if(P.rockAim)preview();else if(arc.visible||ring.visible)arc.visible=ring.visible=false;
  for(const r of pool)if(r.live){r.t+=dt;let left=dt;const pos=r.mesh.position;for(let i=0;i<3&&left>1e-4;i++){a.copy(r.vel).multiplyScalar(left);const l=a.length();if(l<1e-5)break;const h=physics.shot(pos,a,l);
     const en=r.b===0?ctx.ai?.raycast?.(pos,a.clone().normalize(),h?h.distance:l):null;if(en){r.b=1;ctx.ai.noise?.(en.point.clone(),10,'rock');bus.emit('impact',{point:en.point.clone(),normal:a.clone().normalize().negate(),surface:'dirt',by:'rock'});r.vel.multiplyScalar(-.15)}
     if(!h){pos.add(a);left=0;break}pos.copy(h.point).addScaledVector(h.normal,.03);left*=1-h.distance/l;const vn=r.vel.dot(h.normal);r.vel.addScaledVector(h.normal,-1.35*vn).multiplyScalar(.55);r.b++;
     if(r.b<=2){ctx.ai?.noise?.(pos.clone(),r.b===1?17:6,'rock');bus.emit('impact',{point:h.point.clone(),normal:h.normal.clone(),surface:h.surface,by:'rock'});if(r.b===1)P.lastRock=pos.clone()}
     if(r.b>5||(h.normal.y>.7&&r.vel.lengthSq()<.5)){r.vel.set(0,0,0);r.t=Math.max(r.t,5);break}}
    if(r.t<5)r.vel.y-=RG*dt;r.mesh.rotation.x+=dt*r.vel.length()*2;if(r.t>9||pos.y<-80){r.live=false;r.mesh.visible=false}}}
 return{reset(){seated.reset();P.binoculars=false;P.binocZoom=ZOOMS[0];P.tagProgress=0;P.tagTarget=null;P.tagged.length=0;P.rocks=ROCKS;P.rockAim=false;P.throwT=0;P.lastRock=null;cand=null;dwell=refill=cd=held=0;opened=false;arc.visible=ring.visible=false;for(const r of pool){r.live=false;r.mesh.visible=false}},
  update(dt){if(P.mode==='walk'||P.mode==='zip'||P.ski?.calm)binoc(dt);else if(P.binoculars)P.dropBinoculars();tagging(dt);rocks(dt)}}}

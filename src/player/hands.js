import {cableHands} from './cable-rig.js';
import {flightHands} from './flight-rig.js';
// The player's own arms for things that are not guns: takedown, shove, rock, binoculars, bandage, climbing, cable.
// Arm mesh and finger poses come from the actors team's createArms; here we only choreograph it.
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createArms} from '../actors/arms.js';import {B} from '../actors/bones.js';
export function createHands(ctx,P){const{THREE,camera}=ctx,root=new THREE.Group();root.name='player-hands';camera.add(root);const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const arms=createArms(THREE);root.add(arms.group);arms.group.traverse(o=>{if(o.isMesh)o.renderOrder=6});
 const col=(g,hex)=>{g=g.index?g.toNonIndexed():g;const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
 const mk=(g,rough=.8,metal=0)=>{const x=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:metal}));x.frustumCulled=false;x.renderOrder=6;x.visible=false;root.add(x);return x};
 // khanjali: waisted grip, brass guard, long double-edged blade. Blade along +y of the prop.
 const blade=new THREE.CylinderGeometry(.0165,.021,.17,4,1).translate(0,.145,0),tip=new THREE.ConeGeometry(.0165,.07,4).translate(0,.265,0);for(const g of[blade,tip])g.scale(1,1,.26);
 const knife=mk(mergeGeometries([col(new THREE.CylinderGeometry(.014,.012,.05,10).translate(0,.022,0),0x3a2417),col(new THREE.CylinderGeometry(.012,.0165,.05,10).translate(0,-.028,0),0x3a2417),col(new THREE.SphereGeometry(.0185,10,8).translate(0,-.058,0),0xb98d3c),col(new THREE.BoxGeometry(.05,.012,.02).translate(0,.052,0),0xb98d3c),col(blade,0xd3dade),col(tip,0xe4eaee)]),.35,.45);
 const rock=mk(col(new THREE.IcosahedronGeometry(.036,1).scale(1.1,.85,1),0x8d7a66),1);
 const wrap=mk(mergeGeometries([col(new THREE.CylinderGeometry(.026,.026,.055,16),0xf2e8d5),col(new THREE.CylinderGeometry(.01,.01,.057,10),0x7a6a58)]),.95);
 const bino=mk(mergeGeometries([-1,1].flatMap(s=>[col(new THREE.CylinderGeometry(.031,.037,.12,18).rotateX(Math.PI/2).translate(s*.037,0,-.01),0x2c332c),col(new THREE.TorusGeometry(.036,.004,6,18).translate(s*.037,0,-.07),0x171a1a),col(new THREE.CylinderGeometry(.02,.022,.045,14).rotateX(Math.PI/2).translate(s*.034,0,.07),0x15181a)]).concat(col(new THREE.BoxGeometry(.032,.02,.07),0x3a4238))),.6);
 // pose = [pos, finger direction, thumb direction, finger preset]
 const tq=new THREE.Quaternion(),probe={};const poses=new Map();
 const pose=(name,s,p,f,t,g)=>{const a=arms[s];a.orient(V(...f),V(...t));poses.set(name+s,{p:V(...p),q:a.quat.clone(),g})};
 const both=(name,p,f,t,g)=>{pose(name,'right',p,f,t,g);const m=v=>[-v[0],v[1],v[2]];pose(name,'left',m(p),m(f),m(t),g)};
 both('hid',[.3,-.62,-.22],[0,0,-1],[-.4,1,0],'relaxed');
 pose('td0','left',[-.17,-.13,-.42],[.35,.35,-1],[.2,1,0],'open');pose('td0','right',[.27,-.12,-.3],[-.1,.3,-1],[-.5,1,0],'knife');
 pose('td1','left',[-.02,-.07,-.46],[1,.1,-.35],[.1,1,.1],'mag');pose('td1','right',[.15,-.12,-.36],[-1,.15,-.1],[-.25,.25,-1],'knife');
 pose('td2','left',[-.04,-.13,-.44],[1,.0,-.3],[.1,1,.2],'mag');pose('td2','right',[.07,-.2,-.5],[-1,0,-.1],[-.12,-.2,-1],'knife');
 // slash: s0 right to left, s1 back again; a drawn-back start, the cut, the follow-through
 pose('s1a','right',[.34,-.02,-.36],[.25,.35,-1],[-.5,1,.1],'knife');pose('s1b','right',[.03,-.09,-.52],[-.75,.2,-.65],[-.5,.35,-.85],'knife');pose('s1c','right',[-.2,-.2,-.42],[-1,.0,-.25],[-.8,-.1,-.5],'knife');
 pose('s0a','right',[-.16,-.03,-.4],[-1,.2,-.2],[-.75,.5,-.3],'knife');pose('s0b','right',[.06,-.1,-.54],[-.5,.15,-.85],[.1,.35,-1],'knife');pose('s0c','right',[.34,-.2,-.4],[.2,.1,-1],[.8,.2,-.6],'knife');
 pose('open','right',[.21,-.25,-.37],[-.35,.8,-.5],[-.8,-.3,.3],'relaxed');
 pose('low','right',[.235,-.25,-.44],[-.3,.3,-1],[-.35,1,-.25],'knife');
 pose('guard','left',[-.2,-.24,-.34],[.45,.7,-.55],[.8,-.3,.3],'relaxed');both('grab',[.17,-.2,-.5],[-.1,.85,-.5],[-1,.1,-.1],'grip');
 pose('aim','right',[.25,-.02,-.24],[-.2,1,.25],[-1,0,-.2],'rock');pose('aim','left',[-.2,-.19,-.42],[.15,.35,-1],[.6,1,0],'relaxed');pose('throw','right',[.06,-.03,-.55],[-.1,.1,-1],[-1,.2,0],'open');
 pose('heal','left',[-.06,-.2,-.38],[1,.1,-.25],[.1,1,.1],'fist');pose('heal','right',[.06,-.16,-.36],[-.7,.1,-.7],[-.1,1,0],'pinch');
 both('bino',[.08,-.035,-.2],[-.35,.35,-1],[-.7,-.2,.6],'mag');both('hang',[.17,.04,-.42],[-.1,1,-.25],[-1,0,0],'grip');pose('carry','left',[-.20,-.185,-.38],[-.75,-.2,-.65],[.65,.1,-.75],'relaxed');both('ledge',[.19,-.1,-.42],[0,.1,-1],[-1,.15,0],'flat');
 const cur={left:null,right:null};for(const s of['left','right'])cur[s]={p:poses.get('hid'+s).p.clone(),q:poses.get('hid'+s).q.clone()};
 const go=(s,name,k,dx=0,dy=0,dz=0)=>{const w=poses.get(name+s),c=cur[s],a=arms[s];tmp.copy(w.p);tmp.x+=dx;tmp.y+=dy;tmp.z+=dz;c.p.lerp(tmp,k);c.q.slerp(w.q,k);a.pos.copy(c.p);a.quat.copy(c.q);a.fingers(w.g,Math.min(1,k*1.3))},tmp=V(0,0,0);
 // Solve in the ladder frame. The hands alternate every rung, one locked through
 // the other's whole swing. Distance drives the phase so reversing retraces the reach.
 const up=V(0,1,0),turn=new THREE.Quaternion(),frame=arms.group;
 function climbHands(ladder){
  const {first,step,end}=ladder.rungs,last=Math.max(0,Math.ceil((end-first.y)/step-1e-6)-1);
  const height=P.pos.y+1.62,phase=Math.max(0,(height-first.y)/step),i=Math.floor(phase);
  const u=Math.min(1,Math.max(0,(phase-i-.07)/.86)),t=u*u*(3-2*u);
  const lift=Math.sin(t*Math.PI),moving=i%2?'right':'left';
  // Keep the anchor fixed even during head bob, roll and the exit onto the roof.
  tq.copy(camera.quaternion).invert();
  frame.position.copy(first).setY(height).sub(camera.position).applyQuaternion(tq);
  frame.quaternion.copy(tq).multiply(turn.setFromAxisAngle(up,P.faceYaw));
  for(const side of ['left','right']){
   const hand=arms[side],sign=side==='left'?-1:1,from=Math.min(last,Math.max(0,i-1)),to=Math.min(last,i+1);
   const swing=side===moving && from!==to ? lift : 0;
   const rung=side===moving ? from+(to-from)*t : Math.min(i,last);
   hand.pos.set(sign*(.145+.024*swing),first.y+step*rung-height,.096*swing);
   hand.shoulder.set(sign*.19,-.24,.46);
   hand.orient(tmp.set(0,.72+swing*.35,-.7),ax.set(-sign,0,0));
   hand.fingers('grip').fingers('relaxed',swing);
  }
  ax.set(1,0,0)
 }
 // The palms plant on the edge in world space even if the player looks away.
 function plantHands(hold){
  const reach=Math.min(1,P.mantleT/(hold.vault?.09:.16));
  const press=Math.min(1,(hold.vault?.46:.61)-P.mantleT);
  tq.copy(camera.quaternion).invert();
  frame.quaternion.copy(tq).multiply(turn.setFromAxisAngle(up,hold.yaw));
  tmp.copy(hold.at).sub(camera.position).applyAxisAngle(up,-hold.yaw);
  for(const side of ['left','right']){
   const hand=arms[side],sign=side==='left'?-1:1;
   const weight=Math.min(reach,Math.max(0,press*6+(side==='right'?.16:0)));
   hand.pos.set(sign*.22,-.63,-.17).lerp(ax.set(tmp.x+sign*.21,tmp.y,tmp.z),weight);
   hand.pos.y+=.11*Math.sin(reach*Math.PI);
   hand.orient(ax.set(0,0,-1),up.set(-sign,.07,0));
   up.set(0,1,0);hand.fingers('flat');
  }
  ax.set(1,0,0)
 }
 let hidWant=null,binT=0;
 // Weapons are hidden exactly while our hands are busy.
 P.setHands=()=>{
  // The seat owns the sidearm while driving, even if a bandage started on foot finishes here.
  if(P.mode==='drive')return;
  const w=P.mode==='flight'||P.binoculars||P.unarmed||P.mode==='scene'||P.mode==='takedown'||P.mode==='struggle'||P.mode==='climb'||P.mode==='turret'||(P.mode==='zip'&&!P.zipGun)||(P.mode==='mantle'&&P.bigMantle)||!!P.carrying||P.rockAim||P.throwT>0||P.shoveT>0||P.healing>0||(P.ski?.active&&!P.ski.gunOut);if(w!==hidWant){hidWant=w;ctx.weapons?.setHidden?.(!!w)}};
 const put=(m,arm,x,y,z,rx,ry,rz)=>{m.visible=true;m.position.copy(arm.pos);m.quaternion.copy(arm.quat);tmp.set(x,y,z).applyQuaternion(arm.quat);m.position.add(tmp);if(rx||ry||rz){m.quaternion.multiply(tq.setFromEuler(eu.set(rx||0,ry||0,rz||0)))}},eu=new THREE.Euler(),ax=V(1,0,0);
 return{root,arms,poses,reset(){hidWant=null;binT=0;P.bigMantle=false;for(const s of['left','right']){const h=poses.get('hid'+s);cur[s].p.copy(h.p);cur[s].q.copy(h.q)}root.visible=false;ctx.weapons?.setHidden?.(false)},
  update(dt){frame.position.set(0,0,0);frame.quaternion.identity();arms.right.shoulder.set(.2,-.36,.16);arms.left.shoulder.set(-.2,-.36,.16);const t=P.tdT||0,br=Math.sin(ctx.time*1.7)*.004,E=k=>1-Math.exp(-k*dt);knife.visible=rock.visible=wrap.visible=false;let use=true,k=E(13);
   const riding=cableHands(THREE,root,P,arms,camera);
   if(flightHands(THREE,root,P.flight,arms,camera)||riding)use=true;
   else if(P.mode==='climb'&&P._.move.activeClimb?.rungs)climbHands(P._.move.activeClimb);
   else if(P.mode==='takedown'){k=E(24);const n=t<.3?'td0':t<.45?'td1':t<.74?'td2':'hid';go('left',n,k);go('right',n,k);put(knife,arms.right,0,0,0)}
   // arm over his legs: fixed to the body, so undo the camera's pitch
   else if(P.carrying){const w=poses.get('carryleft'),c=cur.left,A=arms.left,on=P._.carry.phase==='carry';if(on){tq.setFromAxisAngle(ax,-P.pitch);tmp.copy(w.p);tmp.y+=br*.6;c.p.lerp(tmp.applyQuaternion(tq),E(22));c.q.slerp(tq.multiply(w.q),E(22));A.pos.copy(c.p);A.quat.copy(c.q);A.fingers(w.g,k);A.shoulder.applyAxisAngle(ax,-P.pitch)}else go('left','hid',k);go('right','hid',k)}
   else if(P.shoveT>0){const u=P.shoveT,n='s'+(P.slash||0);k=E(38);go('right',u>.31?n+'a':u>.23?n+'b':u>.1?n+'c':'hid',u>.1?k:E(16));go('left',u>.1?'guard':'hid',E(18));put(knife,arms.right,0,0,0)}
   // both hands on his rifle: they follow the gun itself
   else if(P.mode==='struggle'&&P.grip){k=E(26);const A=P.grip.enemy.actor,m=A.rig.gun?.muzzle;if(m){camera.updateMatrixWorld();for(const[s,q]of[['right',.62],['left',-.22]]){const w=poses.get('grab'+s),c=cur[s],R=arms[s];camera.worldToLocal(A.world(B.weapon,m[0],m[1]-.01,m[2]*q,tmp));tmp.z+=.05;c.p.lerp(tmp,k);c.q.slerp(w.q,k);R.pos.copy(c.p);R.quat.copy(c.q);R.fingers(w.g,k)}}}
   else if(P.mode==='scene'&&P.scene?.hands)use=P.scene.hands({go,poses,cur,arms,E,camera},dt);
   else if(P.throwT>0){k=E(26);go('right',P.throwT>.17?'throw':'hid',k);go('left','hid',k)}
   else if(P.rockAim){go('right','aim',k,0,br);go('left','aim',k,0,-br);put(rock,arms.right,0,.005,-.02)}
   else if(P.healing>0){const w=P.healing*22,out=P.healing>.86;go('left',out?'hid':'heal',k,0,br);go('right',out?'hid':'heal',E(22),out?0:Math.cos(w)*.055,out?0:Math.sin(w)*.055,out?0:Math.sin(w)*.02);if(!out)put(wrap,arms.right,0,0,-.02)}
   else if(P.binoculars){go('left','bino',k,0,-.3*(1-binT));go('right','bino',k,0,-.3*(1-binT))}
   else if(P.mode==='climb'){const s=Math.sin(P.pos.y*3.4)*.14;go('left','hang',k,0,s);go('right','hang',k,0,-s)}
   else if(P.mode==='mantle'&&P._.move.hold){if(P.mantleT<.64)plantHands(P._.move.hold);else use=false}
   else if(P.mode==='mantle'&&P.bigMantle&&P.mantleT<.82){go('left','ledge',E(22),0,-P.mantleT*.32);go('right','ledge',E(22),0,-P.mantleT*.32)}
   else if(P.ski?.posed)use=P.ski.hands({root,arms},dt);
   else{use=false;go('left','hid',k);go('right','hid',k)}
   binT+=((P.binoculars?1:0)-binT)*E(11);bino.visible=binT>.04&&!(P.binoculars&&binT>.9);if(bino.visible){bino.position.set(0,-.34+.31*binT,-.22+.03*binT);bino.rotation.x=(1-binT)*.8}
   const seen=(use||cur.left.p.y>-.5||cur.right.p.y>-.5)&&!(P.binoculars&&binT>.9);root.visible=seen&&P.alive;if(root.visible)arms.update();P.setHands()}};
}

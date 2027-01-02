// Watching cameras. All of it is data, so any mission can place them:
//  markers.cameras: [{id,pos,yaw,pitch,fov (degrees, full width),range,swing:{to (yaw offset, radians),rest:[at the start, at the far end],move (seconds)},lamp}]
// A camera has a meter: full after 1.5 s at 8 m and 3.5 s at 30 m, x 1.7 for a crouching player, empty again in 2 s. It has no consequences of its own:
// a full meter is announced as 'camera:seen' {camera,what:'player'|'body',pos}, and somebody has to be watching (ai/watch.js).
// For the player: the lens turns with a motor sound, a lamp blinks green, then amber and faster as the meter fills, red when he has been seen, dark when it is dead.
// Off: shot, hit by a blast, or its cable cut (cut(id|all) / mend()). screens: [{pos,yaw,w}] show the picture of the live cameras in turn.
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch} from './batch.js';
const D2R=Math.PI/180,RATE=[8,1.5,30,3.5],V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function cameras(ctx,list,{screens=[]}={}){const{bus,physics,scene}=ctx,a=V(),b=V(),f=V(),r=V(),lampG=new THREE.SphereGeometry(.022,8,6);
 const K=list.map((m,i)=>{const g=new THREE.Group(),head=new THREE.Group(),lamp=new THREE.Mesh(lampG,new THREE.MeshBasicMaterial({color:0x20ff60,fog:false}));g.name='camera:'+m.id;g.position.copy(m.pos);g.add(head);lamp.position.set(.05,.075,-.155);head.add(lamp);scene.add(g);return{m,id:m.id,g,head,lamp,yaw:m.yaw,pitch:m.pitch||0,phase:0,meter:0,bodyT:0,dead:false,cut:false,sees:false,told:0,pos:m.pos,trap:{p:m.pos,r:.2,hit:()=>api.destroy(m.id)},get live(){return !this.dead&&!this.cut}}});
 // the picture: one small target, drawn a few times a second and only when the player is near a screen
 const rt=new THREE.WebGLRenderTarget(320,200,{type:THREE.HalfFloatType}),eye=new THREE.PerspectiveCamera(50,1.6,.1,120),sm=new THREE.ShaderMaterial({uniforms:{map:{value:rt.texture},t:{value:0},on:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D map;uniform float t,on;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec3 c=texture2D(map,u).rgb;float l=dot(c,vec3(.3,.6,.1));l=l/(1.+l)*1.5;float n=h(floor(u*vec2(200.,130.))+floor(t*18.));l=mix(n*.8,l*.9+n*.05,on);l*=.8+.2*sin(u.y*400.);vec2 e=abs(u-.5)*2.;l*=1.-.5*pow(max(e.x,e.y),6.);gl_FragColor=vec4(vec3(.62,.85,.72)*l*.9,1.);}'});eye.rotation.order='YXZ';
 const S=screens.map(s=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(s.w||.4,(s.w||.4)*.625),sm);m.position.copy(s.pos);m.rotation.y=s.yaw;scene.add(m);return m});let picT=0,cur=0,curT=0,blast=null;
 const cone=(k,p)=>{a.subVectors(p,k.pos);const d=a.length();if(d>k.m.range||d<.3)return 0;f.set(-Math.sin(k.yaw)*Math.cos(k.pitch),Math.sin(k.pitch),-Math.cos(k.yaw)*Math.cos(k.pitch));r.set(Math.cos(k.yaw),0,-Math.sin(k.yaw));const z=a.dot(f),x=a.dot(r);b.crossVectors(r,f);const y=a.dot(b),t=Math.tan(k.m.fov*D2R/2);return z>.1&&Math.abs(x)<z*t&&Math.abs(y)<z*t*.75?d:0};
 // the lens sits just in front of the housing, clear of the wall it hangs on
 const sees=(k,p)=>{const d=cone(k,p);if(!d)return 0;b.copy(p).sub(k.pos).normalize().multiplyScalar(.25).add(k.pos);if(ctx.weapons?.smoke?.blocks?.(b,p))return 0;return physics.lineOfSight(b,p)?d:0};
 const api={list:K,screens:S,get:id=>K.find(k=>k.id===id),picture:rt,
  build(mats){for(const k of K){const B=new Batch({chunk:0,name:'camera'});B.box(0,-.06,.0,.12,.12,.3,L.metal,0xb9b8ac,{skip:''});B.box(0,.062,-.02,.15,.012,.36,L.metal,0x9a998e,{skip:''});B.box(0,-.045,-.155,.09,.09,.02,L.metal,0x141614,{skip:''});for(const m of B.build(null,mats)){m.matrixAutoUpdate=true;k.head.add(m)}const Q=new Batch({chunk:0,name:'camera'});Q.box(0,.07,.05,.05,.16,.05,L.metal,0x6a6c64,{skip:''});for(const m of Q.build(null,mats)){m.matrixAutoUpdate=true;k.g.add(m)}}},
  destroy(id){const k=api.get(id);if(!k||k.dead)return;k.dead=true;k.meter=0;k.head.rotation.x=-.75;ctx.audio?.playAt?.('impact_metal',k.pos);ctx.audio?.playAt?.('relay',k.pos,{pitch:.6});ctx.weapons?.fx?.impact?.(k.pos,V(0,1,0),'metal',1);bus.emit('camera:dead',{id:k.id,pos:k.pos.clone(),camera:k})},
  cut(on=true){for(const k of K)k.cut=on;bus.emit(on?'camera:cut':'camera:mended',{})},
  reset(){for(const k of K){Object.assign(k,{yaw:k.m.yaw,phase:0,meter:0,bodyT:0,dead:false,cut:false,sees:false,told:0});k.head.rotation.set(k.pitch,k.yaw,0,'YXZ')}picT=0},
  arm(){const T=ctx.weapons.ball?.traps;if(T)for(const k of K)if(!T.includes(k.trap))T.push(k.trap)}, // after every reset: the list of things shots can hit is emptied then
  // where the lens points t seconds into its round
  yawAt(k,t){const s=k.m.swing;if(!s)return k.m.yaw;const T=s.rest[0]+s.rest[1]+2*s.move,q=((t%T)+T)%T,e=u=>u*u*(3-2*u);return k.m.yaw+s.to*(q<s.rest[0]?0:q<s.rest[0]+s.move?e((q-s.rest[0])/s.move):q<s.rest[0]+s.move+s.rest[1]?1:1-e((q-s.rest[0]-s.move-s.rest[1])/s.move))},
  update(dt){const P=ctx.player,A=ctx.ai?.debug;for(const k of K){if(!k.live){k.sees=false;k.meter=0;k.lamp.material.color.setRGB(.03,.03,.03);if(k.motor){k.motor.stop?.();k.motor=null}continue}
    k.phase+=dt;const y=api.yawAt(k,k.phase),mv=Math.abs(y-k.yaw)>1e-5;k.yaw=y;k.head.rotation.set(k.pitch,k.yaw,0,'YXZ');if(mv&&!k.motor){k.motor=ctx.audio?.playAt?.('cam_motor',k.pos,{fade:.1});if(!k.motor?.live)k.motor=null}else if(!mv&&k.motor){k.motor.stop?.(.15);k.motor=null}
    let d=0;if(P.alive&&ctx.state==='playing'&&!P.hidden){a.copy(P.pos);const top=P.eye();d=sees(k,top);if(!d){const mid=top.clone();mid.y=P.pos.y+(top.y-P.pos.y)*.55;d=sees(k,mid)}}k.sees=d>0;
    if(d){const T=RATE[1]+(RATE[3]-RATE[1])*Math.min(1,Math.max(0,(d-RATE[0])/(RATE[2]-RATE[0])));k.meter=Math.min(1,k.meter+dt/(T*(P.crouched?1.7:1)))}else k.meter=Math.max(0,k.meter-dt/2);
    if(k.meter>=1){k.meter=0;k.told=1.6;bus.emit('camera:seen',{camera:k,what:'player',pos:P.pos.clone()})}k.told-=dt;
    // a body in the picture
    let body=null;for(const q of A?.bodies||[])if(!q.found&&!q.carried&&!q.onCamera&&sees(k,V(q.pos.x,q.pos.y+.3,q.pos.z))){body=q;break}k.bodyT=body?k.bodyT+dt:0;if(k.bodyT>2){k.bodyT=0;bus.emit('camera:seen',{camera:k,what:'body',pos:body.pos.clone(),body})}
    const c=k.lamp.material.color,t=ctx.time*(k.meter>0?4+k.meter*8:1),bl=(t%1)<.5;if(k.told>0)c.setRGB(6,.3,.1);else if(k.meter>.02){bl?c.setRGB(5,2.4,.1):c.setRGB(.25,.12,.02);if((k.beepT=(k.beepT||0)-dt)<=0){k.beepT=.5-.34*k.meter;ctx.audio?.playAt?.('cam_beep',k.pos,{pitch:1+k.meter*.5})}}else{bl?c.setRGB(.2,2.6,.5):c.setRGB(.02,.25,.06)}}
   sm.uniforms.t.value+=dt;
   if(S.length&&P.pos.distanceToSquared(S[0].position)<150&&(picT-=dt)<=0){picT=.16;curT-=picT;const live=K.filter(k=>k.live);sm.uniforms.on.value=live.length?1:0;if(curT<=0){curT=5;cur++}const k=live[cur%Math.max(1,live.length)];if(k)api.shoot(k)}},
  shoot(k){eye.position.copy(k.pos);eye.rotation.set(k.pitch,k.yaw,0);eye.translateZ(-.2);eye.fov=2*Math.atan(Math.tan(k.m.fov*D2R/2)/1.6)/D2R;eye.updateProjectionMatrix();eye.updateMatrixWorld();const R=ctx.renderer,o=R.getRenderTarget(),au=R.shadowMap.autoUpdate,n=R.shadowMap.needsUpdate;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=false;R.setRenderTarget(rt);R.setClearColor(0x9fb0c0,1);R.clear();R.render(scene,eye);R.setRenderTarget(o);R.shadowMap.autoUpdate=au;R.shadowMap.needsUpdate=n}};
 bus.on('explosion',({pos,radius=6})=>{for(const k of K)if(!k.dead&&k.pos.distanceTo(pos)<radius*.8)api.destroy(k.id)});
 return api}

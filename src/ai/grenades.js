import {Vector3} from 'three';
import {TYPES,d2,rnd} from './types.js';import {warm} from '../core/warm.js';
const d=new Vector3();
// Enemy grenades: thrown at players who sit still behind the same cover. Announced by a shout, 3 s fuse, bounce, visible.
export class Grenades{
 constructor(A){this.A=A;this.live=[];const{THREE}=A.ctx;this.geo=new THREE.SphereGeometry(.07,8,6);this.mat=new THREE.MeshStandardMaterial({color:0x3f4a30,emissive:0xff3010,emissiveIntensity:0,roughness:.6});warm(A.ctx,new THREE.Mesh(this.geo,this.mat))}
 reset(){for(const g of this.live)g.mesh.removeFromParent();this.live.length=0;this.left=this.A.D.grenades;this.cd=this.A.D.grenadeCooldown*.4;this.anchor=null;this.camp=0}
 update(dt){const A=this.A,S=A.squad;this.cd-=dt;if(this.live.length)this.mat.emissiveIntensity=Math.sin(A.t*22)>0?3:0;
  // camping: the garrison's idea of where you are has not moved for a while
  if(A.level==='combat'&&S.known){if(!this.anchor||d2(this.anchor,S.pos)>5){this.anchor=(this.anchor||new Vector3()).copy(S.pos);this.camp=0}else this.camp+=dt}else this.camp=0;
  if(this.left>0&&this.cd<=0&&this.camp>9&&A.t-S.t<14)this.tryThrow();
  for(let i=this.live.length-1;i>=0;i--){const g=this.live[i];g.fuse-=dt;
   if(!g.rest){g.vel.y-=11*dt;d.copy(g.vel).multiplyScalar(dt);const L=d.length();const h=L>1e-4&&A.ctx.physics.shot(g.pos,d,L+.08);
    if(h){g.pos.copy(h.point).addScaledVector(h.normal,.09);const vn=g.vel.dot(h.normal);g.vel.addScaledVector(h.normal,-1.35*vn).multiplyScalar(.5);if(Math.abs(vn)>1)A.ctx.audio.playAt?.('grenade_bounce',g.pos,{volume:.7});if(g.vel.length()<.5&&h.normal.y>.6)g.rest=true}else g.pos.add(d)}
   g.mesh.position.copy(g.pos);
   if(g.fuse<=0){g.mesh.removeFromParent();this.live.splice(i,1);A.ownBlast=true;A.ctx.weapons.explode?.(g.pos.clone(),5.5,80*A.D.enemyDamage,{by:'enemy'});A.ownBlast=false}}}
 nearest(pos,maxDist=2.4){let best=null,bestD=maxDist;for(const g of this.live){if(g.fuse<=.12)continue;if(Math.abs(g.pos.y-pos.y)>1.9)continue;const hd=Math.hypot(g.pos.x-pos.x,g.pos.z-pos.z);if(hd<bestD){bestD=hd;best=g}}return best}
 throwBack(g,origin,vel){const i=this.live.indexOf(g);if(i<0)return null;this.live.splice(i,1);g.mesh.removeFromParent();const A=this.A,fuse=Math.max(.45,g.fuse);const thrown=A.ctx.weapons.ball?.throw?.('grenade',origin,vel,null,{fuse,returned:true})||null;A.ctx.bus.emit('grenade:returned',{pos:origin.clone(),fuse});A.ctx.bus.emit('player:throw',{kind:'grenade',pos:origin.clone(),returned:true});return thrown}
 tryThrow(){if(this.A.P.grapple||this.A.ctx.world.play?.holdFire)return;const A=this.A,T=A.squad.pos;let best=null,bs=1e9;for(const e of A.enemies){if(!e.alive||e.aid||e.state!=='combat'||e.phase==='duck'||e.type==='sniper'||e.stagger>0||e.reload>0)continue;const D=d2(e.pos,T);if(D<11||D>32)continue;const s=Math.abs(D-20)+Math.random()*6;if(s<bs){bs=s;best=e}}
  if(!best){this.cd=1.5;return}const e=best,from=e.eye.clone();from.y+=.25;
  const to=T.clone();to.x+=rnd(-1.3,1.3);to.z+=rnd(-1.3,1.3);
  for(const tm of[1.25,1.7,2.1]){const v=new Vector3((to.x-from.x)/tm,(to.y-from.y+5.5*tm*tm)/tm,(to.z-from.z)/tm);if(v.length()>24)continue;
   // sample the arc against the world
   let ok=true;const p=from.clone(),q=new Vector3();for(let k=1;k<=6&&ok;k++){const s=tm*k/6.6;q.set(from.x+v.x*s,from.y+v.y*s-5.5*s*s,from.z+v.z*s);ok=A.los(p,q);p.copy(q)}
   if(!ok)continue;const mesh=new A.ctx.THREE.Mesh(this.geo,this.mat);mesh.position.copy(from);A.ctx.scene.add(mesh);
   e.actor.play?.('throw');e.busyT=1;const g={pos:from,vel:v,fuse:3.1,mesh,rest:false};this.live.push(g);A.bark(e,'grenade',true);A.ctx.bus.emit('grenade:thrown',{by:'enemy',pos:g.pos,fuse:g.fuse,enemy:e});
   this.left--;this.cd=A.D.grenadeCooldown;this.camp=3;return}
  this.cd=2.5}}

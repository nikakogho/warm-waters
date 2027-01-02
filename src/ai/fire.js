import {Vector3} from 'three';
import {TYPES,clamp,rnd,wrap,yawTo,d3} from './types.js';
// Shooting. The hit roll is made here; the ray is then aimed at the player's visible body or past it, so misses are visible, fair near-misses.
const dir=new Vector3(),aim=new Vector3(),side=new Vector3(),m=new Vector3(),t=new Vector3();
export const hasToken=e=>e.token>0;
export function askToken(A,e){if(e.token>0)return true;if(e.tokenCd>0)return false;let n=0;for(const q of A.enemies)if(q.alive&&q.token>0)n++;
 if(n>=A.D.tokens)return false;e.token=e.type==='heavy'?rnd(4,6):rnd(2.6,4.2);return true}
export function dropToken(e,cd=rnd(.9,1.8)){if(e.token>0){e.token=0;e.tokenCd=cd}}
const weaponSpec=e=>e.sidearm==='pistol'?TYPES.officer:TYPES[e.type];
export function hitChance(A,e,d){const P=A.P,T=weaponSpec(e),k=clamp(e.ramp,0,1);
 let p=T.acc*A.D.enemyAccuracy*(.04+.96*Math.pow(k,1.5));
 p*=1/(1+(d/(e.type==='sniper'?140:48))**2);p*=.45+.55*e.sees;p*=1/(1+P.speed*(e.type==='sniper'?.1:.085));if(P.crouched)p*=.85;if(e.speed>.6)p*=.6;if(e.dazzle>A.t)p*=.3;
 if(d<6)p=Math.max(p,T.acc*.9*k);return clamp(p,0,.92)}
export function shoot(A,e,{hit,suppress=false,damage}){const P=A.P,T=weaponSpec(e),M=e.actor.muzzle?.();if(M)m.copy(M);else m.copy(e.eye);
 if(suppress)t.copy(e.mem.pos).setY(e.mem.pos.y+rnd(.7,1.5));else t.copy(e.sees>=.6?P.chest:P.eye);
 dir.subVectors(t,m);const d=dir.length()||1;side.set(-dir.z,0,dir.x).normalize();
 if(hit){t.x+=rnd(-.08,.08);t.y+=rnd(-.1,.06);t.z+=rnd(-.08,.08)}
 else{const w=(suppress?rnd(.5,1.6):rnd(.65,1.35)+d*.008*(1-clamp(e.ramp,0,1)))*(Math.random()<.5?-1:1);t.addScaledVector(side,w);t.y+=rnd(-.35,.55)}
 dir.subVectors(t,m).normalize();e.shots++;A.stats.shots++;if(hit)A.stats.hits++;
 A.ctx.weapons.enemyFire?.(m.clone(),dir.clone(),{damage:hit?(damage??T.dmg)*A.D.enemyDamage:(damage??T.dmg)*A.D.enemyDamage*.5,type:T.weapon,enemy:e});
 if(!e.fireAnim){e.fireAnim=true;}e.actor.play?.('fire');A.lastFight=A.t}
export function friendInWay(A,e,to){aim.subVectors(to,e.eye);const L=aim.length();aim.divideScalar(L||1);for(const q of A.enemies){if(q===e||!q.alive)continue;t.subVectors(q.eye,e.eye);const s=t.dot(aim);if(s<.4||s>L-1)continue;if(t.lengthSq()-s*s<.3)return true}return false}
// Runs every frame for enemies in combat. canShoot is decided by the behaviour (standing at the peek spot, not running...).
export function fireControl(A,e,dt,canShoot){if(e.sidearm==='knife'){e.burst=0;return}const T=weaponSpec(e),P=A.P,D=A.D;
 if(e.token>0&&(e.token-=dt)<=0){e.token=0;e.tokenCd=rnd(.8,1.8)}e.tokenCd-=dt;e.burstCd-=dt;
 if(e.reload>0){e.reload-=dt;if(e.reload<=0)e.mag=T.mag;return}
 const sees=e.sees>0;
 if(sees){if(!e.had){e.had=true;if(A.t-e.lostT>1.2)e.react=D.reaction*rnd(.8,1.35)}e.react-=dt;if(e.react<=0)e.ramp=Math.min(1,e.ramp+dt/D.ramp)}
 else{if(e.had){e.had=false;e.lostT=A.t}e.ramp=Math.max(0,e.ramp-dt*.45)}
 if(P.grapple){e.burst=0;return} // his friend is in the way
 if(e.stagger>0||!P.active)return;
 if(e.type==='sniper'&&sniper(A,e,dt,canShoot))return;
 if(!canShoot){e.burst=0;return}
 const d=d3(e.eye,e.mem.pos);if(Math.abs(wrap(yawTo(e.pos,e.mem.pos)-e.yaw))>.3)return;
 if(e.burst>0){e.shotT-=dt;while(e.shotT<=0&&e.burst>0){e.shotT+=1/T.rate;e.burst--;e.mag--;const real=sees&&!e.suppress;shoot(A,e,{hit:real&&Math.random()<hitChance(A,e,d),suppress:!sees})}
  if(e.burst<=0){e.burstCd=rnd(...T.gap)*(d<9?.7:1)*(e.suppress?1.8:1);e.bursts++}
  if(e.mag<=0){e.burst=0;e.reload=e.type==='heavy'?4:2.3;dropToken(e,2.5);e.actor.play?.('reload');A.bark(e,'reload')}return}
 if(e.burstCd>0)return;
 if(sees){if(e.react>0)return;e.suppress=!askToken(A,e);if(e.suppress&&Math.random()>.35){e.burstCd=rnd(.5,1);return}}
 else{const age=A.t-A.squad.t;if(age>5||A.t-e.mem.t>6||e.suppressN<=0||Math.random()>.6){e.burstCd=rnd(.5,1.1);return}e.suppressN--;e.suppress=true;A.bark(e,'suppress')}
 if(friendInWay(A,e,sees?P.chest:e.mem.pos)){e.burstCd=.4;return}
 if(sees)e.suppressN=3;e.burst=Math.round(rnd(...T.burst));e.shotT=0}
// Sniper: a visible charge with growing glint; break line of sight or run sideways to spoil it.
function sniper(A,e,dt,canShoot){const D=A.D,d=d3(e.eye,A.P.pos);if(e.sees>0&&d<14){e.charge=0;return false}
 e.coolS-=dt;if(e.sees>0&&canShoot&&e.react<=0&&e.coolS<=0){if(e.charge===0)A.bark(e,'sniper');e.charge+=dt/D.sniperCharge;e.ramp=1;
  if(e.charge>=1){e.charge=0;e.coolS=rnd(2,3.2);const hit=Math.random()<hitChance(A,e,d);shoot(A,e,{hit});e.shotsHere++}}
 else e.charge=Math.max(0,e.charge-dt*1.2);return true}

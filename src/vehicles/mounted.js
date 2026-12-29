// The machine gun on the roll bar of the green scouts. An invented design. One gun per car: k.mount {belt, heat, jam, cd}.
// The player side (seat, view, hands) is in driver.js; soldiers use their ordinary fire control and only the shot leaves from here.
import * as THREE from 'three';
import {CAR,MOUNT} from './tune.js';

export const armed=paint=>paint==='green';
export const freshGun=()=>({belt:MOUNT.belt,heat:0,jam:false,cd:0,idle:9});
// one simulation step of the gun; returns the number of shots that leave it
export function cycle(m,dt,trigger){
 m.cd-=dt;m.idle+=dt;
 if(m.idle>MOUNT.rest)m.heat=Math.max(0,m.heat-MOUNT.cool*dt);
 if(m.jam&&m.heat<=MOUNT.ready)m.jam=false;
 let n=0;
 while(trigger&&!m.jam&&m.belt>0&&m.cd<=0&&n<4){
  m.cd=Math.max(m.cd,-dt)+MOUNT.rate;m.belt--;m.idle=0;n++;
  m.heat=Math.min(1,m.heat+MOUNT.heat);
  if(m.heat>=1)m.jam=true
 }
 if(m.cd<0)m.cd=0;
 return n
}
export const saveGun=k=>k.mount&&k.mount.belt!==MOUNT.belt?k.mount.belt:undefined;
export function restoreGun(k,belt){if(!k.mount)return;Object.assign(k.mount,freshGun());if(Number.isInteger(belt)&&belt>=0&&belt<=MOUNT.belt)k.mount.belt=belt}

// post and gun; heights above the ground like the rest of model.js, the gun around its own pivot, muzzle towards -Z
export function gunParts({G,slab,cyl,tube}){
 const DK=0x1f201e,ST=0x5b5d5c,GR=0x4b5540,WD=0x5b3b24,R=[Math.PI/2,0,0],[,y,z]=MOUNT.pivot;
 const post=[cyl([0,y+CAR.ride-.05,z],.028,.12,ST),cyl([0,1.645,z],.05,.05,DK),slab(0,y+CAR.ride-.005,z,.075,.03,.12,DK,.008)];
 const gun=[
  slab(0,.055,.04,.075,.12,.46,DK,.012),slab(0,.122,.03,.062,.022,.34,ST,.006),
  cyl([0,.065,-.36],.032,.36,DK,R),cyl([0,.065,-.63],.017,.34,ST,R),cyl([0,.065,-.82],.024,.07,DK,R),
  slab(0,.133,-.50,.008,.085,.012,DK,.002),slab(-.017,.150,.13,.010,.044,.016,DK,.002),slab(.017,.150,.13,.010,.044,.016,DK,.002),
  // belt box on the left, belt over the feed
  slab(-.135,-.01,.02,.13,.17,.25,GR,.012),slab(-.065,.085,.02,.07,.016,.07,0xa98a45,.004),
  // spade grips behind the receiver
  slab(0,.03,.285,.20,.022,.03,DK,.006),slab(0,.085,.285,.20,.022,.03,DK,.006)
 ];
 for(let i=0;i<5;i++)gun.push(cyl([0,.065,-.24-i*.055],.039,.014,ST,R));
 for(const s of [-1,1])gun.push(cyl([s*MOUNT.grip[0],.03,MOUNT.grip[2]],.017,.13,WD));
 return {post,gun}
}

// Rounds and heat, while he stands behind it.
export function gauge(){
 const el=document.createElement('div');
 el.style.cssText='position:fixed;right:4.2vh;bottom:4.2vh;display:none;text-align:right;color:#f3e9d2;font:600 30px/1 "Warm Sans",sans-serif;text-shadow:0 1px 4px #000a;pointer-events:none;z-index:3';
 el.innerHTML='<span></span><small style="font-size:13px;opacity:.8"> rounds</small><div style="width:150px;height:5px;margin:7px 0 0 auto;background:#0007;border-radius:3px"><i style="display:block;height:5px;border-radius:3px;transform-origin:0 0"></i></div>';
 document.body.append(el);
 const num=el.querySelector('span'),bar=el.querySelector('i');let last='';
 return m=>{
  const s=m?m.belt+'|'+Math.round(m.heat*40)+'|'+m.jam:'';
  if(s===last)return;last=s;
  el.style.display=m?'block':'none';if(!m)return;
  num.textContent=m.belt;bar.style.transform='scaleX('+m.heat+')';bar.style.background=m.jam?'#d8442a':m.heat>.7?'#d97b2f':'#d9a441'
 }
}

// Player behind the gun. aim: relative yaw (left positive) and pitch, already applied to k.view.mount.
export function createGunner(ctx,S){
 const V=()=>new THREE.Vector3(),o=V(),d=V(),m=V(),r=V(),u=V(),b=V(),def={id:'lmg',name:'Mounted gun',suppressed:false,...MOUNT.def};
 let bloom=0;
 return {
  reset(){bloom=0},
  update(k,dt,trigger,steady){
   const g=k.mount,was=g.jam,n=cycle(g,dt,trigger),fx=ctx.weapons.fx;
   bloom=Math.max(0,bloom-dt*3);
   for(let i=0;i<n;i++){
    const cam=ctx.camera;cam.getWorldPosition(o);cam.getWorldDirection(d);cam.matrixWorld.extractBasis(r,u,b);
    const sp=(MOUNT.spread[steady?1:0]+MOUNT.bloom*bloom+MOUNT.shake*Math.min(1,k.body.speed/12))*Math.PI/180,a=Math.random()*6.283,q=Math.sqrt(Math.random())*Math.tan(sp);
    d.addScaledVector(r,Math.cos(a)*q).addScaledVector(u,Math.sin(a)*q).normalize();
    k.view.mount.localToWorld(m.set(...MOUNT.muzzle));bloom=Math.min(1,bloom+.14);
    ctx.stats.shots=(ctx.stats.shots||0)+1;
    ctx.bus.emit('shot',{by:'player',pos:o.clone(),dir:d.clone(),loudness:MOUNT.loud,weapon:'lmg',suppressed:false,mounted:k.id});
    S.fire(()=>ctx.weapons.ball.fire(def,o.clone(),d.clone(),m.clone()));
    fx.muzzle(m,d,{big:1.2,light:false});b.copy(m).addScaledVector(d,.35);fx.light(b,10,.05);
    k.view.mount.localToWorld(b.set(.07,.06,.02));fx.casing?.(b.clone(),r.clone().multiplyScalar(1.6+Math.random()).addScaledVector(u,1+Math.random()*.6).add(k.body.vel),1.1);
    ctx.player.addRecoil?.((MOUNT.kick+Math.random()*.12)*Math.PI/180,(Math.random()-.5)*.32*Math.PI/180);k.view.recoil=.03
   }
   if(g.jam&&!was){ctx.ui?.toast?.('Too hot · let the barrel cool','warn');k.view.mount.localToWorld(b.set(0,.1,-.4));for(let i=0;i<6;i++)fx.P(b.x,b.y,b.z,(Math.random()-.5)*.4,.6+Math.random()*.5,(Math.random()-.5)*.4,.9+Math.random()*.7,.05,.4,.75,.76,.78,.25,0,Math.random()*4|0,-.05,1.2)}
   if(g.belt===0&&n)ctx.ui?.toast?.(ctx.city?'Empty belt · Park near the garage to buy ammunition':'The belt is empty','warn');
   return n
  }}
}

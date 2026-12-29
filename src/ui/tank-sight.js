import {Vector3} from 'three';
import {h,text,attr,xf,clamp} from './dom.js';

// Created on first entry. Lives under the mission HUD so pause, map and
// cinematic visibility follow the other instruments.
export function tankSight(g){
 const host=document.querySelector('#ui .hud')||document.getElementById('ui');
 const node=(tag,name,...kids)=>h(tag,{class:name},...kids);
 const style=h('style',{},`
 .tank-hud{position:absolute;inset:0;pointer-events:none;color:var(--paper);font-variant-numeric:tabular-nums}
 .tank-hud .ts-mark{position:absolute;left:0;top:0;width:5.6rem;height:5.6rem;margin:-2.8rem;will-change:transform}
 .tank-hud .ts-mark svg{display:block;width:100%;height:100%;overflow:visible}
 .tank-hud .ts-tag{position:absolute;top:100%;left:50%;transform:translateX(-50%);background:#100e0bdd;padding:.25rem .65rem;white-space:nowrap;font-weight:800;font-size:.85rem}
 .tank-hud .ts-tag:empty{display:none}
 .tank-hud[data-state="reload"] .ts-mark,.tank-hud[data-state="reload"] .ts-round{color:#ffc258}
 .tank-hud:is([data-state="empty"],[data-state="blocked"]) .ts-mark,.tank-hud .ts-critical{color:#ff8466}
 .tank-hud .ts-block{display:none}
 .tank-hud[data-state="blocked"] .ts-block{display:block}
 .tank-hud[data-state="blocked"] .ts-point{display:none}
 .tank-hud .ts-panel{position:absolute;bottom:1.6rem;right:1.6rem;font-size:clamp(.72rem,1.13vw,1rem);background:linear-gradient(95deg,#121518c9,#101013ed);padding:.6em .9em .7em;border-left:.18em solid var(--saffron)}
 .tank-hud .ts-row,.tank-hud .ts-keys{display:flex;gap:1.25em;align-items:center;justify-content:space-between}
 .tank-hud .ts-row{font-weight:700}
 .tank-hud .ts-row b{font-size:1.45em}
 .tank-hud .ts-row small{font-size:.77em;letter-spacing:.06em}
 .tank-hud .ts-gauge{height:.21em;background:#fff3;margin:.24em 0 .63em}
 .tank-hud .ts-gauge i{display:block;height:100%;background:currentColor;transform-origin:left}
 .tank-hud .ts-gauge:not(.ts-critical){color:var(--turq)}
 .tank-hud .ts-keys{font-size:.9em;font-weight:600;gap:.9em}
 .tank-hud .ts-keys span{white-space:nowrap}
 .tank-hud .ts-keys kbd{margin-right:.38em}
 .tank-hud .ts-speed{min-width:5.6em;text-align:right}
 .tank-hud .ts-round{display:flex;gap:.24em;align-items:center}
 .tank-hud .ts-round i{width:.39em;height:1.05em;border:1px solid currentColor;border-radius:40% 40% 0 0}
 .tank-hud .ts-round i:first-child{margin-left:.22em}
 `);
 // A hollow centre stays readable on both white sky and dark brick.
 const ticks='M2 44h28m28 0h28M16 40v8m8-7v6m40-6v6m8-7v8M44 56v19m-4-12h8m-10 8h12';
 const tag=node('div','ts-tag'),mark=node('div','ts-mark',h('div',{html:`
 <svg viewBox="0 0 88 88" fill="none" stroke="currentColor" stroke-width="2">
  <path d="${ticks}" stroke="#100f0c" stroke-width="4" opacity=".85"/>
  <path d="${ticks}"/>
  <path class="ts-point" d="M37 51l7-7 7 7" stroke="#100f0c" stroke-width="5"/>
  <path class="ts-point" d="M37 51l7-7 7 7" stroke-width="2.5"/>
  <path class="ts-block" d="M36 36l16 16m0-16L36 52" stroke="#100f0c" stroke-width="6"/>
  <path class="ts-block" d="M36 36l16 16m0-16L36 52" stroke-width="3"/>
 </svg>`}),tag);
 const hull=h('b'),fill=h('i'),gauge=node('div','ts-gauge',fill),count=h('b'),speed=h('b');
 const rounds=Array.from({length:6},()=>h('i')),key=(k,t)=>h('span',{},h('kbd',{},k),t);
 const panel=node('div','ts-panel',
  node('div','ts-row',h('span',{},h('small',{},'HULL '),hull),
   node('span','ts-round',count,rounds),node('span','ts-speed',speed,h('small',{},' km/h'))),
  gauge,node('div','ts-keys',key('LMB','Fire'),key('RMB','Aim'),key('Space','Handbrake'),key('E','Exit')));
 const root=node('div','tank-hud',style,mark,panel),aim=new Vector3();
 root.hidden=true;host.append(root);
 let last=-1,critical=false;
 return {
  update(velocity,hp,shells,reload,point,blocked){
   if(root.hidden)root.hidden=false;
   const life=clamp(hp/300,0,1),kmh=Math.round(velocity*3.6);
   text(speed,kmh<0?'R '+(-kmh):String(kmh));text(hull,Math.ceil(life*100)+'%');
   xf(fill,'scaleX('+life.toFixed(3)+')');
   if(critical!==(life<=.25)){
    critical=!critical;gauge.classList.toggle('ts-critical',critical);hull.classList.toggle('ts-critical',critical)
   }
   if(last!==shells){
    last=shells;text(count,String(shells));
    for(let i=0;i<6;i++)rounds[i].style.background=i<shells?'currentColor':'transparent'
   }
   // Project the barrel's first collision rather than the camera ray. A
   // behind-camera collision must never mirror onto a false target.
   const cam=g.camera;
   cam.updateMatrixWorld();
   if(point)aim.copy(point).applyMatrix4(cam.matrixWorldInverse);
   const front=!!point&&aim.z<0;
   if(front)aim.applyMatrix4(cam.projectionMatrix);
   const visible=front&&Math.abs(aim.x)<1&&Math.abs(aim.y)<1;
   const state=blocked?'blocked':!shells?'empty':reload>0?'reload':'ready';
   attr(root,'data-state',state);
   text(tag,blocked?'BARREL BLOCKED':!visible?'OFF SCREEN':!shells?'NO SHELLS':reload>0?'RELOAD  '+(Math.ceil(reload*10)/10).toFixed(1)+' s':'');
   if(!visible){
    if(!mark.firstChild.hidden)mark.firstChild.hidden=true;
    xf(mark,'translate3d('+innerWidth/2+'px,'+innerHeight*.54+'px,0)')
   }else{
    if(mark.firstChild.hidden)mark.firstChild.hidden=false;
    xf(mark,'translate3d('+((1+aim.x)*innerWidth/2).toFixed(1)+'px,'+((1-aim.y)*innerHeight/2).toFixed(1)+'px,0)')
   }
  },
  hide(){root.hidden=true}
 }
}

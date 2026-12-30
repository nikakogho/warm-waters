import{activeGoals,freeSlot,goalIcon,nearbyGoal}from'./objective-layout.js';
// World-anchored markers (tagged enemies, objectives) and the compass strip. DOM is pooled; only transforms change per frame.
import{h,text,cls,xf,op,wrap}from'./dom.js';import{icon}from'./ornament.js';
export const TYPE={rifleman:'Rifleman',heavy:'Heavy',sniper:'Sniper',officer:'Officer'};
const PXDEG=.26,SPAN=57; // rem per degree, half-width in degrees shown
export function createMarkers(ctx,root){
 const v=new ctx.THREE.Vector3(),layer=h('div',{class:'markers'});root.append(layer);const E=[],O=[];
 const strip=h('div',{class:'strip'}),pips=h('div',{class:'pips'}),compass=h('div',{class:'compass'},h('div',{class:'win'},strip,pips),h('i',{class:'needle'}));root.append(compass);
 for(let d=-180;d<=540;d+=15){const n=((d%360)+360)%360,nm={0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'}[n];strip.append(h('span',{class:nm?(nm.length===1?'card4':'card8'):'deg',style:`left:${(d*PXDEG).toFixed(2)}rem`},nm||''))}
 const mkE=()=>{const ic=h('div',{class:'chip'}),nm=h('b'),ds=h('span'),e=h('div',{class:'mk enemy'},ic,h('div',{class:'lbl'},nm,ds)),pip=h('i',{class:'pip foe'});layer.append(e);pips.append(pip);return{e,ic,nm,ds,pip,type:''}};
 const mkO=()=>{const ds=h('span'),tx=h('b'),ar=h('i',{class:'arr'}),chip=h('div',{class:'chip'}),e=h('div',{class:'mk obj'},ar,chip,h('div',{class:'lbl'},tx,ds)),pip=h('i',{class:'pip goal'});layer.append(e);pips.append(pip);return{e,ds,tx,ar,pip,chip}};
 let u=16,W=1,H=1,yawKey='';const used=[],goals=[],bearings=[],rows=[];
 // Fills P with screen position; returns false when behind the camera.
 const proj=(x,y,z,P)=>{v.set(x,y,z).applyMatrix4(ctx.camera.matrixWorldInverse);P.z=v.z;P.cx=v.x;P.cy=v.y;v.applyMatrix4(ctx.camera.projectionMatrix);P.x=(v.x+1)*W/2;P.y=(1-v.y)*H/2;return P.z<-.1};
 const P={},pipAt=(pip,p,on,goal)=>{const pl=ctx.player,a=on?wrap(Math.atan2(p.x-pl.pos.x,-(p.z-pl.pos.z))+pl.yaw)*180/Math.PI:999,vis=on&&Math.abs(a)<SPAN;op(pip,vis?1:0);if(!vis)return;
  let offset=a*PXDEG*u;
  if(goal){
   if(goal.optional)offset=freeSlot(offset,bearings,1.5*u,-14.4*u,14.4*u);
   bearings.push(offset);
  }
  xf(pip,`translateX(${offset.toFixed(1)}px)`)};
 return{compass,fit(rem){u=rem;W=innerWidth;H=innerHeight;yawKey=''},
  update(full,optic=0){const OS=Math.min(W/1600,H/900),RO=(optic===1?355:372)*OS,seen=()=>!optic||(optic===2?Math.hypot(P.x-W/2,P.y-H/2)<RO:Math.min(Math.hypot(P.x-W/2-245*OS,P.y-H/2),Math.hypot(P.x-W/2+245*OS,P.y-H/2))<RO);const pl=ctx.player,cam=ctx.camera;cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();used.length=0;
   const deg=(((-pl.yaw*180/Math.PI)%360)+360)%360;if(yawKey!==(yawKey=deg.toFixed(2)))xf(strip,`translateX(${(-deg*PXDEG*u).toFixed(1)}px)`);
   let n=0;const en=ctx.ai?.enemies||[];
   const aboard=pl.seatedTags?.markers();
   for(let i=0;i<en.length+(aboard?.length||0);i++){
    const seat=i>=en.length,e=seat?aboard[i-en.length]:en[i];if(!seat&&(!e.alive||!e.tagged))continue;const m=E[n]||(E[n]=mkE());n++;
    const kind=seat?'seated':e.type;
    if(m.type!==kind){m.type=kind;m.ic.innerHTML=icon(seat?'rifleman':kind);cls(m.e,'seated',seat)}
    text(m.nm,seat?e.label:TYPE[e.type]||'Soldier');
    const front=proj(e.pos.x,e.pos.y+(seat?3.5:2.15),e.pos.z,P),vis=front&&P.x>-20&&P.x<W+20&&P.y>0&&P.y<H&&seen(),dist=Math.hypot(e.pos.x-pl.pos.x,e.pos.y-pl.pos.y,e.pos.z-pl.pos.z);
    op(m.e,vis?1:0);cls(m.e,'combat',e.state==='combat');cls(m.e,'wary',e.state!=='combat'&&(e.awareness>.25||/susp|search|invest/.test(e.state||'')));
    pipAt(m.pip,e.pos,true);if(!vis)continue;text(m.ds,Math.round(dist)+' m');const c=Math.hypot(P.x-W/2,P.y-H/2);let clash=false;for(const q of used)if(Math.abs(q[0]-P.x)<5.4*u&&Math.abs(q[1]-P.y)<2.4*u){clash=true;break}
    used.push([P.x,P.y]);cls(m.e,'named',c<H*.16&&!clash);cls(m.e,'bare',clash);xf(m.e,`translate(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px)`);cls(m.e,'mid',dist>45&&dist<=110);cls(m.e,'far',dist>110)}
   for(let i=n;i<E.length;i++){op(E[i].e,0);op(E[i].pip,0)}
   // ADS keeps the bearings on the compass and distances at the periphery.
   // Hide objective chips and labels that would cross the sight itself.
   // Binoculars still show the full reconnaissance view.
   const aiming=optic!==1&&!!ctx.weapons?.aiming;
   const sight=aiming?Math.max(H*.16,8*u):0;
   n=0;bearings.length=0;const ob=activeGoals(goals,ctx.story?.objectives);
   for(let i=0;i<ob.length;i++){const o=ob[i];
    if(ctx.city&&!full&&Math.hypot(o.pos.x-pl.pos.x,o.pos.z-pl.pos.z)>140)continue;
    const m=O[n]||(O[n]=mkO());n++;
    const dist=Math.hypot(o.pos.x-pl.pos.x,o.pos.y-pl.pos.y,o.pos.z-pl.pos.z),front=proj(o.pos.x,o.pos.y+2.4,o.pos.z,P);let x=P.x,y=P.y;const mx=4.5*u,top=7*u,bot=H-13*u;let out=!front||x<mx||x>W-mx||y<top||y>bot;
    if(out){let dx=P.cx,dy=-P.cy;if(!front&&Math.abs(dx)<.01)dx=.01;if(!front)dy=Math.max(dy,Math.abs(P.z)*.3);const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const cy=(top+bot)/2,k=Math.min(Math.abs(dx)>1e-3?(W/2-mx)/Math.abs(dx):1e9,Math.abs(dy)>1e-3?(bot-top)/2/Math.abs(dy):1e9);x=W/2+dx*k;y=cy+dy*k;xf(m.ar,`rotate(${Math.atan2(dy,dx).toFixed(2)}rad)`)}
    const symbol=goalIcon(o.id);
    if(symbol!==m.symbol){m.symbol=symbol;m.chip.innerHTML=m.pip.innerHTML=icon(symbol)}
    const nearby=!full&&dist<18&&nearbyGoal(o.id);
    const named=!aiming&&!out&&(full||!!nearby||Math.hypot(x-W/2,y-H/2)<H*.14);
    if(m.optional!==!!o.optional){
     m.optional=!!o.optional;m.e.style.zIndex=m.pip.style.zIndex=m.optional?'0':'1';
     cls(m.e,'opt',m.optional);cls(m.pip,'opt',m.optional);
    }
    // Keep distance labels clear of the next star without measuring DOM text.
    rows.length=0;let gap=3.4;
    for(let j=0;j<n-1;j++){
     const q=O[j];if(!q.visible||Math.abs(q.x-x)>=(named&&q.named?14:named||q.named?9:4)*u)continue;
     rows.push(q.y);gap=Math.max(gap,named||q.named?5.4:out||q.out?4.2:3.4);
    }
    if(rows.length)y=freeSlot(y,rows,gap*u,top,bot);
    m.x=x;m.y=y;m.named=named;m.out=out;m.visible=dist>=2.5&&(!aiming||Math.abs(x-W/2)>sight||Math.abs(y-H/2)>sight);
    cls(m.e,'edge',out);cls(m.e,'named',named);text(m.ds,Math.round(dist)+' m');text(m.tx,nearby||o.short||o.text||'');
    op(m.e,!m.visible?0:o.optional&&!full&&dist>60?.55:1);xf(m.e,`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`);pipAt(m.pip,o.pos,true,o)}
   for(let i=n;i<O.length;i++){op(O[i].e,0);op(O[i].pip,0)}}}}

// One small canvas in the middle of the screen: crosshair, hit marker, damage arcs, awareness blades.
// It is redrawn only when something in it moved.
import{surface,clamp,wrap,rem}from'./dom.js';import{C}from'./ornament.js';
export function createReticle(ctx,root){
 const S=surface('reticle'),{g}=S;root.append(S.c);let R=1,key='',hit=0,hitKind='',alpha=0,shown=true;
 const dmg=[],spotted=new Map(),{bus}=ctx;
 bus.on('weapon:hit',e=>{hitKind=e.killed?'kill':e.part==='head'?'head':'body';hit=e.killed?.34:.2});
 bus.on('enemy:killed',e=>{if(e.by==='player'&&hit<=0&&!e.stealth){hitKind='kill';hit=.34}spotted.delete(e.enemy)});
 bus.on('player:damaged',e=>{if(ctx.state!=='playing')return;const p=e.from?.isVector3?e.from.clone():null;if(!p&&e.angle==null)return;for(const d of dmg)if(p&&d.p&&d.p.distanceToSquared(p)<9){d.t=1.3;d.a=Math.min(1,d.a+.25);return}dmg.push({p,ang:e.angle,t:1.3,a:clamp(.55+(e.amount||8)/40,.55,1)});if(dmg.length>6)dmg.shift()});
 bus.on('enemy:alert',e=>{if(e.level==='combat'&&e.enemy)spotted.set(e.enemy,1.4)});
 const angleTo=p=>{const P=ctx.player,dx=p.x-P.pos.x,dz=p.z-P.pos.z;return wrap(Math.atan2(dx,-dz)+P.yaw)};
 const line=(a,b,c,d)=>{g.moveTo(a,b);g.lineTo(c,d)};
 const ink=(w,col)=>{g.strokeStyle='rgba(15,10,8,.75)';g.lineWidth=w+2.5*R;g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke()};
 // A blade: a low pointed arch aimed at the watcher, filling from the middle outwards.
 function blade(ang,fill,col,scale,al){const r=7.6*rem16(),half=.165,H=(.42*scale+.24)*rem16();g.save();g.rotate(ang);g.globalAlpha=al;
  const path=k=>{const e=half*k,x=Math.sin(e)*r,y=-Math.cos(e)*r,t=-r-H*(.55+k*.9);g.beginPath();g.arc(0,0,r,-Math.PI/2-e,-Math.PI/2+e);g.quadraticCurveTo(x*.72,y-H*.75*k,0,t);g.quadraticCurveTo(-x*.72,y-H*.75*k,-x,y);g.closePath()};
  path(1);g.fillStyle='rgba(15,10,8,.62)';g.fill();g.strokeStyle='rgba(244,234,216,.85)';g.lineWidth=1.3*R;g.stroke();if(fill>.02){path(clamp(fill,.12,1));g.fillStyle=col;g.fill()}g.restore()}
 let u=16;const rem16=()=>u;
 return{fit(){u=rem();R=u/16;const n=2*Math.round(12*u);S.fit(n,n);key=''},reset(){dmg.length=0;spotted.clear();hit=0},
  update(dt,overlay){const P=ctx.player,W=ctx.weapons||{};hit-=dt;
   for(let i=dmg.length;i--;)if((dmg[i].t-=dt)<=0)dmg.splice(i,1);for(const[e,t]of spotted)t<=dt||!e.alive?spotted.delete(e):spotted.set(e,t-dt);
   const hide=W.holstered||W.aiming||P.sprinting||P.handsBusy||overlay||(P.mode&&P.mode!=='walk'&&!P.ski?.gunOut);alpha=clamp(alpha+(hide?-1:1)*dt*8,0,1);
   const fov=ctx.camera.fov*Math.PI/360,gap=clamp(Math.tan(W.spread??.012)/Math.tan(fov)*innerHeight/2,2.5*R,5*u);
   let k=(alpha*20|0)+'|'+(gap*2|0)+'|'+(hit>0?(hit*60|0)+hitKind:''),any=hit>0||alpha>0,busy=dmg.length>0;
   const E=ctx.ai?.enemies||[];for(let i=0;i<E.length;i++){const e=E[i];if(e.alive&&(e.awareness>.03||spotted.has(e))){busy=true;break}}
   const gr=ctx.ai?.grenades||[];let danger=false;for(let i=0;i<gr.length;i++)if(gr[i].fuse>0&&gr[i].pos&&gr[i].pos.distanceToSquared(P.pos)<81){danger=busy=true}
   if(busy)k+=ctx.time.toFixed(3)+P.yaw.toFixed(3);if(k===key)return;key=k;
   const s=S.s;g.setTransform(1,0,0,1,0,0);if(shown)g.clearRect(0,0,S.c.width,S.c.height);shown=any||busy;if(!shown)return;g.setTransform(s,0,0,s,S.w/2*s,S.h/2*s);g.lineCap='butt';
   if(alpha>0){g.globalAlpha=alpha;const L=.5*u,a=gap,b=gap+L;g.beginPath();line(a,0,b,0);line(-a,0,-b,0);line(0,a,0,b);line(0,-a,0,-b);ink(1.8*R,C.paper);
    g.beginPath();g.moveTo(0,-2.2*R);g.lineTo(2.2*R,0);g.lineTo(0,2.2*R);g.lineTo(-2.2*R,0);g.closePath();g.fillStyle='rgba(15,10,8,.75)';g.fill();g.beginPath();g.arc(0,0,1.1*R,0,7);g.fillStyle=C.paper;g.fill();g.globalAlpha=1}
   if(hit>0){const kill=hitKind==='kill',t=clamp(hit/(kill?.34:.2),0,1),a=(kill?.62:.5)*u+(1-t)*.35*u,b=a+(kill?.75:.5)*u,c=.7071;g.globalAlpha=Math.min(1,t*2);g.beginPath();for(const[x,y]of[[1,1],[1,-1],[-1,1],[-1,-1]])line(x*a*c,y*a*c,x*b*c,y*b*c);ink((kill?3:2.2)*R,kill?C.red:hitKind==='head'?C.saffron:'#fff');g.globalAlpha=1}
   for(const d of dmg){const a=d.p?angleTo(d.p):d.ang,r=9.8*u;g.save();g.rotate(a);g.globalAlpha=d.a*clamp(d.t/.7,0,1);g.beginPath();g.arc(0,0,r,-Math.PI/2-.42,-Math.PI/2+.42);g.quadraticCurveTo(0,-r*.985,Math.sin(-.42)*r,-Math.cos(.42)*r);g.closePath();g.fillStyle=C.red;g.fill();g.strokeStyle='rgba(15,10,8,.7)';g.lineWidth=1.5*R;g.stroke();g.restore()}
   for(let i=0;i<E.length;i++){const e=E[i];if(!e.alive)continue;const sp=spotted.get(e),aw=e.awareness||0;if(sp){blade(angleTo(e.pos),1,C.red,1.7,clamp(sp/.5,0,1))}
    else if(aw>.03&&e.state!=='combat')blade(angleTo(e.pos),aw,aw>.7?'#ef6a2a':C.saffron,.8+aw*.7,clamp(aw*6,0,1))}
   if(danger)for(const n of gr){if(!(n.fuse>0)||!n.pos||n.pos.distanceToSquared(P.pos)>=81)continue;const a=angleTo(n.pos),r=5.6*u,q=.85*u*(1+.13*Math.sin(ctx.time*22)),x=Math.sin(a)*r,y=-Math.cos(a)*r;g.globalAlpha=1;
    g.save();g.translate(x,y);g.save();g.rotate(a);g.beginPath();g.moveTo(-q*.62,-q*1.05);g.lineTo(0,-q*1.75);g.lineTo(q*.62,-q*1.05);g.closePath();g.fillStyle=C.red;g.fill();g.restore();g.beginPath();g.arc(0,0,q,0,7);g.fillStyle=C.red;g.fill();g.strokeStyle=C.paper;g.lineWidth=1.6*R;g.stroke();
    g.fillStyle=C.paper;g.beginPath();g.arc(-q*.05,q*.16,q*.42,0,7);g.fill();g.fillRect(-q*.2,-q*.55,q*.3,q*.35);g.fillRect(-q*.2,-q*.6,q*.62,q*.15);g.restore()}
   g.globalAlpha=1}}}

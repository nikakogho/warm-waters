// Views of the ski sandbox on one sheet (run by tools/snow.mjs --shot name [--views a,b]). Real input, real frames; returns a JPEG data url.
const P=g.player,I=g.input,W=g.world,S=P.ski,B=S.B,Q=W.snow,W2=g.weapons,H=1/60,ALL=['forward','back','left','right','jump','aim','fire','sprint','interact'],keys=(...k)=>{for(const a of ALL)I.set(a,k.includes(a))},V=(x,y,z)=>new THREE.Vector3(x,y,z);
const draw=(n=1)=>{for(let i=0;i<n;i++)g.step(H*.5,H)},run=(s,...k)=>{keys(...k);const r=g.render;g.render=()=>{};for(let t=0;t<s;t+=H)g.step(H*.5,H);g.render=r},at=(z,u,v,dir=Math.PI)=>{const x=Q.line(z)+u;P.teleport(V(x,W.heightAt(x,z),z));P.yaw=dir;P.pitch=-.1;S.put(true);B.vel.set(-Math.sin(dir)*v,0,-Math.cos(dir)*v)},walk=(x,z,yaw,pitch)=>{S.put(false);P.teleport(V(x,W.heightAt(x,z),z));P.yaw=yaw;P.pitch=pitch};
const go=(z,sec,o={})=>{for(let t=0;t<sec;t+=H){const zz=P.pos.z+7+P.speed*.75,x=Q.line(zz)+(o.off||0),w=Math.atan2(-(x-P.pos.x),-(zz-P.pos.z));let e=Math.atan2(Math.sin(w-B.dir),Math.cos(w-B.dir));keys(...(e>.07?['left']:e<-.07?['right']:[]),...(P.speed>(o.top||99)?['back']:['forward']));const r=g.render;g.render=()=>{};g.step(H*.5,H);g.render=r}};
g.settings.quality='ultra';g.bus.emit('settings',g.settings);g.startMission('rebel',{skipIntro:true});P.godMode=true;run(.5);
const ALLV={
 top(){at(-408,0,2);run(1)},
 tuck(){at(-165,0,13);go(0,3.2)},
 carve(){at(96,0,17);run(.4);run(.75,'left')},
 powder(){at(-150,36,12,Math.PI-.15);run(.9,'right');run(.7,'left');P.pitch=-.25;draw()},
 jump(){const j=Q.jumps[1],k=26,x=j.x-j.s*k,z=j.z-j.c*k;at(z,x-Q.line(z),16,Math.atan2(-j.s,-j.c));for(let i=0;i<200&&(B.grounded||P.pos.z<j.z+3);i++)run(.017)},
 tracks(){at(-225,30,11,Math.PI);for(let i=0;i<4;i++)run(.8,i%2?'left':'right');run(.6);const x=P.pos.x,z=P.pos.z;walk(x+2.5,z+2,.25,-.22);run(.8)},
 cord(){walk(Q.line(130)+2,130,Math.PI+.5,-.35);run(.6)},
 wall(){at(24,0,17);run(.42,'back','left')},
 pistol(){at(-140,0,12);keys('aim');run(.9,'aim')},
 rifle(){W2.give?.('ak');at(-140,0,12);W2.select('ak');run(1.2,'aim')},
 lift(){const p=Q.lift.loadPos;P.teleport(V(p.x+1.4,W.heightAt(p.x+1.4,p.z),p.z));S.put(true);P.yaw=Math.PI/2;run(.3);run(.1,'interact');keys();for(let i=0;i<900&&P.mode!=='lift';i++)run(.02);run(26);P.yaw+=2.2;P.pitch=-.12;draw()},
 base(){walk(-22,420,.75,.03);run(.6)},
 station(){walk(-68,408,.9,.12);run(.6)},
 forest(){walk(Q.line(-60)+34,-60,Math.PI-.5,.02);run(.6)},
 spray(){at(110,0,19);run(.6,'back','left')},
 sprayR(){at(110,0,19);run(.6,'back','right')},
 sprayLate(){at(110,0,19);run(1.1,'back','left')},
 ...Object.fromEntries([['flipA',.22,'back'],['flipB',.45,'back'],['nose',.45,'fire'],['safety',.45,'aim'],['spin',.35,'left'],['calmFlip',.42,'back']].map(([n,s,k])=>[n,()=>{g.settings.skiComfort=n==='calmFlip';const j=Q.jumps[1],q=j.run+12,x=j.x-j.s*q,z=j.z-j.c*q;at(z,x-Q.line(z),20,Math.atan2(-j.s,-j.c));B.dir=P.yaw;P.pitch=-.12;let h=0;for(let i=0;i<300&&h<s;i++){const a=!B.grounded&&P.pos.z>j.z-1&&B.airT>.13;if(a)h+=H;run(.016,...(a?['jump',k]:[]))}}])),
 gela(){const p=Q.man.actor.root.position;P.teleport(V(p.x-2.6,W.heightAt(p.x-2.6,p.z+1.2),p.z+1.2));P.yaw=-Math.PI/2+.35;S.put(true);P.pitch=-.32;run(1.2)},
 back(){const p=Q.man.actor.root.position;P.teleport(V(p.x-2.6,W.heightAt(p.x-2.6,p.z),p.z));S.put(true);Q.man.take();at(-165,0,10);run(1.6)},
 backCarve(){Q.man.take();at(96,0,14);run(.3);run(.8,'left')},
 backPistol(){Q.man.take();at(-140,0,9);run(1.3,'aim')},
 home(){const p=V(-37.5,0,398.5);Q.man.take();P.teleport(V(p.x-1.5,W.heightAt(p.x-1.5,p.z-3),p.z-3));S.put(true);Q.man.put();P.yaw=Math.PI-.4;P.pitch=-.3;run(1.6)},
 pines(){const t=Q.pines.items.flat().filter(q=>Math.abs(q.x)<90&&q.z>-120&&q.z<100).sort((a,b)=>b.h-a.h)[3];walk(t.x-3.6,t.z-2.6,-2.2,.16);run(.5)},
 carve2(){at(-150,36,14,Math.PI-.3);run(.5,'left');run(.75,'right');P.pitch=-.35;draw()},
 steps(){walk(-30,384,.1,-.5);run(3,'forward');P.yaw+=Math.PI;P.pitch=-.4;run(.3)}};
const list=VIEWS?VIEWS.split(','):Object.keys(ALLV).slice(0,8),cw=800,ch=450,cols=list.length>1?2:1,c=document.createElement('canvas');c.width=cw*cols;c.height=ch*Math.ceil(list.length/cols);const x=c.getContext('2d');x.font='18px sans-serif';
for(let i=0;i<list.length;i++){const n=list[i];g.settings.skiComfort=false;g.startMission('rebel',{skipIntro:true});P.godMode=true;run(.1);ALLV[n]();const kk=[...I.held||[]];draw(3);keys();x.drawImage(g.renderer.domElement,(i%cols)*cw,(i/cols|0)*ch,cw,ch);x.fillStyle='#000a';x.fillRect((i%cols)*cw,(i/cols|0)*ch,90,24);x.fillStyle='#fff';x.fillText(n,(i%cols)*cw+6,(i/cols|0)*ch+18)}
return c.toDataURL('image/jpeg',.88);

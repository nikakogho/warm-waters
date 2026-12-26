// four views of the driving sandbox on one sheet: at the wheel, outside, chase with the pistol out, explosion (run by drive.mjs --shot)
const w=960,h=540,cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;const c2=cv.getContext('2d'),cam=g.camera,R=W.road.pts,n=R.length;let k=0;
const grab=()=>{g.render();c2.drawImage(g.renderer.domElement,(k%2)*w,(k>>1)*h,w,h);k++},vis=(s,h2=1/60)=>{const m=Math.round(s/h2);for(let i=0;i<m;i++)g.step(h2*.5,h2)};
const from=(p,at)=>{const hr=P._.hands.root.visible;P._.hands.root.visible=false;cam.position.copy(p);cam.rotation.set(0,0,0);cam.lookAt(at);cam.updateMatrixWorld();grab();P._.hands.root.visible=hr};
const onRoad=(car,i)=>{const p=R[(i+n)%n],q=R[(i+1+n)%n];put(car,p.x,p.z,Math.atan2(-(q.x-p.x),-(q.z-p.z)))};
g.hold=true;start();quiet();onRoad(me,S.crew.near(V(105,0,132))-22);step(.4);drive();P.pitch=-.12;keys('forward');step(1.6);keys('forward','left');vis(.35);grab();
keys('forward');step(.4);keys('left','jump');vis(.55);{const b=me.body,p=b.pos.clone().addScaledVector(b.B,-4.6).addScaledVector(b.R,-3.4);p.y+=1.7;from(p,b.pos.clone().setY(b.pos.y+.3))}
start();for(const e of g.ai.enemies)if(!e.ride)e.pt=1e9;const T=S.crew.teams[0];onRoad(me,T.i-14);step(.2);drive();me.health=foe.health=1e9;const bot={car:me,i:S.crew.near(me.body.pos),dir:1,back:0,backS:1,stuck:0,laps:0,run:0},ctl=S.driver.control;S.driver.control=dt=>S.crew.follow(bot,15,dt);
let t=0;while(t<60){step(.1);t+=.1;const l=foe.body.pos.clone().sub(me.body.pos),z=l.dot(me.body.B);if(t>26&&l.length()<8&&z<0)break}
for(let i=0;i<50;i++){const l=T.gunner.pos.clone().setY(T.gunner.pos.y+1).sub(P.eye());P.yaw=Math.atan2(-l.x,-l.z);P.pitch=Math.atan2(l.y,Math.hypot(l.x,l.z));keys('aim');vis(1/60)}keys();grab();S.driver.control=ctl;
start();quiet();onRoad(me,S.crew.near(V(-40,0,143)));step(.6);P.teleport(me.body.pos.clone().add(V(-9,0,-6)));step(.2);S.damage(me,1e5,'player');vis(.22);{const b=me.body.pos.clone();from(b.clone().add(V(-7,1.2,-5)),b)}
return cv.toDataURL('image/png')

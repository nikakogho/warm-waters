// Things that break, on the real map: bullets, knife, kick, thrown stone, blast; colliders, sight, the soldiers' ears, stacks, the plank door, saves and restart, cost.
export async function run(g){const{THREE,input,player:P,ai,physics:ph,world:W,weapons,story:S}=g,K=W.breakables,V=(x,y,z)=>new THREE.Vector3(x,y,z),out=[],draw=g.render;g.render=()=>{};
 const step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x))),ev=[],heard=[],off=[g.bus.on('object:break',e=>ev.push('break '+e.kind)),g.bus.on('object:crack',e=>ev.push('crack '+e.kind)),g.bus.on('door:kick',()=>ev.push('kick')),g.bus.on('noise',e=>heard.push(e))];
 const au=ai.update;ai.update=()=>{};const of=k=>K.items.filter(i=>i.kind===k&&!i.broken&&!i.off),mid=i=>i.pos.clone().setY(i.pos.y+i.half[1]);
 // a free place to stand d metres away with a clear view
 const face=p=>{const e=P.eye(),dx=p.x-e.x,dz=p.z-e.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(p.y-e.y,Math.hypot(dx,dz))};
 const stand=(i,d)=>{const m=mid(i),R=Math.hypot(...i.half);for(let a=0;a<6.28;a+=.2){const n=V(m.x+Math.cos(a)*d,i.pos.y,m.z+Math.sin(a)*d),y=W.groundAt(n.x,n.z);if(Math.abs(y-i.pos.y+(i.kind==='lamp'?3.2:0))>1.3)continue;const e=V(n.x,y+1.62,n.z),h=ph.raycast(e,m.clone().sub(e),20);if(h&&!(i.part&&h.part===i.part)&&h.distance<e.distanceTo(m)-R)continue;P.teleport(V(n.x,y+.05,n.z));step(.3);if(Math.hypot(P.pos.x-n.x,P.pos.z-n.z)>.25)continue;face(m);step(.1);return true}return false};
 const shoot=()=>{if(weapons.current)weapons.current.mag=Math.max(weapons.current.mag||0,8);face(shoot.at);input.tap('fire');step(.5)};
 try{P.godMode=true;weapons.select('pistol');step(1);const kinds={},home=P.pos.clone();for(const i of K.items)kinds[i.kind]=(kinds[i.kind]||0)+1;log('placed on the map',kinds.crate>=6&&kinds.bottle>3&&kinds.lamp>5&&kinds.jar>1&&kinds.door>=1&&K.items.some(i=>i.id==='inner'),kinds);
  {const b=of('bottle').find(b=>stand(b,4));shoot.at=mid(b);for(let n=0;n<4&&!b.broken;n++)shoot();log('a shot breaks a bottle',b.broken&&ev.includes('break bottle')&&heard.some(e=>e.kind==='break'),ev)}
  // ---- crate: cracks, then pieces; its collider and what it hides go with it
  {const c=of('crate').find(i=>typeof i.on==='object'&&stand(i,3)),low=c.on,m=mid(c),e=P.eye(),_=0;ev.length=0;log('a crate stops sight',!ph.lineOfSight(e,m.clone().add(m.clone().sub(e).multiplyScalar(.3))));const on=ph.parts.get(c.part).on;shoot.at=m;let n=0,cracked=false;while(!c.broken&&n<9){shoot();n++;cracked||=c.stage>0}
   log('crate: cracks first, breaks after a few shots',on&&c.broken&&cracked&&n>=3&&n<=6&&ev[0]==='crack crate',[n,ev]);log('nothing in the way any more',!ph.parts.get(c.part).on&&ph.raycast(e,m.clone().sub(e),e.distanceTo(m)+.1)?.part!==c.part);log('the lower one still stands',!low.broken&&ph.parts.get(low.part).on)}
  {const c=of('crate').find(i=>typeof i.on==='object'&&!i.on.broken);K.smash(c.on);step(.1);const hang=!c.broken;step(.6);log('the upper one comes down and breaks',hang&&c.broken)}
  // ---- hands and feet
  {const c=of('crate').find(i=>typeof i.on!=='object'&&stand(i,1.25)),x=mid(c);let n=0;while(!c.broken&&n<8){face(x);input.tap('melee');step(.6);n++}log('[F] breaks a crate, slowly',n>=2&&n<8,n)}
  {const b=of('box').sort((p,q)=>p.pos.distanceTo(home)-q.pos.distanceTo(home)).find(i=>stand(i,1.1));if(b){let n=0;while(!b.broken&&n<5){face(mid(b));input.tap('melee');step(.6);n++}log('a small box: one or two kicks',b.broken&&n<=2,[n,b.id])}}
  {const j=of('jar').find(i=>stand(i,2)),d=mid(j).sub(P.eye()),e=P.eye();ph.shot(e,d,4,12);const s=j.stage;ph.shot(e,d,4,12);log('a jar: a stone cracks it, a second one breaks it',s>0&&j.broken,[s,j.hp])}
  // ---- blast
  {const c=of('crate')[0],p=c.pos.clone().add(V(1,.3,0)),n=K.items.filter(i=>i.broken).length;g.bus.emit('explosion',{pos:p,radius:7,by:'player'});step(1.5);log('an explosion clears the place',c.broken&&K.items.filter(i=>i.broken).length>n+1,K.items.filter(i=>i.broken).length-n)}
  // ---- lamp
  {const l=of('lamp').find(l=>stand(l,5));shoot.at=mid(l);for(let n=0;n<5&&!l.broken;n++)shoot();log('a lamp can be shot out',l.broken&&l.light.off,l.id)}
  // ---- the soldiers hear it
  {ai.update=au;const e=ai.enemies.find(e=>e.alive&&e.type==='rifleman'),b=of('bottle')[0],n=g.nav.nearest(b.pos,3);P.teleport(W.markers.playerSpawn.pos.clone());e.pos.copy(n);e.eye.copy(n).y+=1.6;e.path=null;e.gy=n.y;step(.3);K.smash(b);step(1.5);log('a soldier near by goes to look',/suspicious|investigate|search/.test(e.state),e.state);ai.update=()=>{}}
  // ---- the door
  const D=()=>K.items.find(i=>i.id==='inner');{const d=D(),q=d.door;P.teleport(d.pos.clone().add(V(0,.05,1.2)));step(.4);face(mid(d));step(.2);const shut=!ph.lineOfSight(P.eye(),mid(d).add(V(0,0,-1)));const text=P.promptText;ev.length=0;input.tap('melee');step(.7);log('[F] kicks the door in',shut&&/Open the door/.test(text||'')&&q.open&&!d.broken&&d.stage>0&&ev.includes('kick')&&!ph.parts.get(d.part).on,[shut,text,ev,d.stage])}
  {const d=D();K.hurt(d,200);step(.2);log('shot to pieces it is gone',d.broken&&!d.door.g.visible)}
  // ---- saves
  {const n=K.items.filter(i=>i.broken).map(i=>i.id),c=of('crate')[0];K.hurt(c,40);W.glass.smash(W.glass.list[0].part);const s=JSON.parse(JSON.stringify(S.checkpoint.snapshot('test')));s.story.phase=g.mission.objectives.find(o=>o.type!=='tag').id;g.startMission('rebel',{skipIntro:true});step(.2);log('a restart mends everything',!K.items.some(i=>i.broken||i.stage)&&[...K.items].every(i=>!i.part||ph.parts.get(i.part).on)&&!W.geo.lampsLit.some(l=>l.off));
   g.startMission('rebel',{from:s});step(.2);const m=K.items.filter(i=>i.broken).map(i=>i.id);log('a save remembers it, cracks and panes too',n.length>5&&n.join()===m.join()&&c.stage===1&&W.glass.list[0].broken,[n.length,m.length,c.stage]);g.startMission('rebel',{skipIntro:true});step(.2)}
  // ---- api and cost
  {const n=K.items.length,q=K.add({kind:'bottle',pos:P.pos.clone().add(V(1,0,0))});step(.1);const ok=!!q&&K.items.length===n+1;K.smash(q);g.reset();log('world.breakables.add: there, and gone after a restart',ok&&K.items.length===n);g.startMission('rebel',{skipIntro:true});step(.2)}
  {for(const i of K.items)if(!i.broken&&i.pos.distanceTo(P.pos)<1e9)K.smash(i);let t=performance.now();for(let i=0;i<60;i++)W.breakables.update(1/60);const ms=(performance.now()-t)/60;t=performance.now();for(let i=0;i<300;i++)W.breakables.update(1/60);const rest=(performance.now()-t)/300;t=performance.now();const o=P.eye(),d=V(0,0,-1);for(let i=0;i<500;i++)K.through(o,d,60);const sh=(performance.now()-t)/500;log('cheap',ms<1.5&&rest<.1&&sh<.2,{flying:+ms.toFixed(3),still:+rest.toFixed(3),shot:+sh.toFixed(3)})}
  log('errors',!g.errors.length,g.errors.slice(0,2));g.startMission('rebel',{skipIntro:true})
 }catch(e){out.push('FAIL threw '+e.stack)}
 input.clear();ai.update=au;g.render=draw;for(const f of off)f?.();return out}

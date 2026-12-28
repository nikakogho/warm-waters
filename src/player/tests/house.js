// The enterable house on the baths map: routes through its doors, walls and glass for bullets, sight and hands, a guard who comes in, reset.
export async function run(g){const{THREE,input,player:P,ai,physics:ph,world:W,nav}=g,V=(x,y,z)=>new THREE.Vector3(x,y,z),out=[],draw=g.render;g.render=()=>{};
 const step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x))),links=nav.nodes.filter(n=>n.link&&n.x>4&&n.x<15&&n.z>46&&n.z<58);
 const panes=W.glass.list.filter(p=>p.part.startsWith('glass#622.')),whole=()=>panes.every(p=>!p.broken&&ph.parts.get(p.part).on),y=panes[0]&&links[0].y,room=V(10,y,54.6),back=V(9.5,y,48.7),lane=V(2,y,53),south=V(9,y,59),within=p=>p.x>6.4&&p.x<14.2&&p.z>47.2&&p.z<56&&Math.abs(p.y-y)<.6;
 const au=ai.update;ai.update=()=>{};P.godMode=true;
 log('two doors, an inner door, three windows',links.length===6&&panes.length===3,[links.length,panes.length]);
 const via=(a,b)=>{const p=nav.path(a,b);return p&&p.filter(q=>q.link).length};log('path: lane to front room',!!nav.path(lane,room));log('path: lane to back room',!!nav.path(lane,back));log('path: south to back room',!!nav.path(south,back));
 // every leg of a path must be free of walls at chest height
 const clear=(a,b)=>{const p=nav.path(a,b);if(!p)return false;for(let i=1;i<p.length;i++)if(!ph.lineOfSight(p[i-1].clone().setY(p[i-1].y+1.1),p[i].clone().setY(p[i].y+1.1))){bad.push([p[i-1],p[i]].map(q=>q.toArray().map(v=>+v.toFixed(2))));return false}return true},bad=[];const plank=W.breakables?.items.find(i=>i.kind==='door');if(plank)ph.setPart(plank.part,false);log('no path leg crosses a wall',clear(lane,room)&&clear(lane,back)&&clear(south,back),bad);if(plank)ph.setPart(plank.part,true);
 const at=(p,d,h=0)=>p.pos.clone().addScaledVector(p.n,d).add(V(0,h,0));
 for(const p of panes)log('glass stops hands, not eyes '+p.part,ph.raycast(at(p,1),p.n.clone().negate(),2)?.surface==='glass'&&ph.lineOfSight(at(p,1),at(p,-1)));
 log('walls stop sight',!ph.lineOfSight(V(5,y+1.5,50.8),V(8,y+1.5,50.8)));
 // a real shot from outside
 {const p=panes[1],s=at(p,2.2);P.teleport(V(s.x,W.groundAt(s.x,s.z)+.05,s.z));step(.4);const e=P.eye();P.yaw=Math.atan2(-(p.pos.x-e.x),-(p.pos.z-e.z));P.pitch=Math.atan2(p.pos.y+.3-e.y,2.2);step(.2);const heard=[],off=g.bus.on('noise',n=>heard.push(n.kind));input.tap('fire');step(.4);off?.();log('a shot breaks the pane',p.broken,g.weapons.current.id);log('breaking glass is heard',heard.includes('glass'));log('the hole is open',!ph.raycast(at(p,.6),p.n.clone().negate(),1.4));log('the others hold',panes.filter(q=>q.broken).length===1)}
 {g.bus.emit('explosion',{pos:at(panes[2],1.5),radius:6,by:'test'});step(.1);log('a blast breaks a pane',panes[2].broken)}
 g.startMission('rebel',{skipIntro:true});step(.2);P.godMode=true;log('restart puts the glass back',whole());
 // in through a closed window
 {const p=panes[2],s=at(p,1);P.teleport(V(s.x,W.groundAt(s.x,s.z)+.05,s.z));step(.4);P.yaw=Math.atan2(p.n.x,p.n.z);P.pitch=0;input.set('forward',1);for(let i=0;i<4&&!within(P.pos);i++){input.tap('jump');step(.8)}input.set('forward',0);log('climb in through the window',within(P.pos)&&p.broken,P.pos.toArray().map(v=>+v.toFixed(1)))}
 // walk out of the back door and in at the front, on foot
 {P.teleport(V(8,y+.05,54));P.yaw=Math.PI;step(.2);input.set('forward',1);step(2.2);input.set('forward',0);log('walk out of the south door',P.pos.z>56.6&&!within(P.pos),P.pos.toArray().map(v=>+v.toFixed(1)))}
 // a guard in the lane hears something inside and comes to look
 g.startMission('rebel',{skipIntro:true});step(.2);P.godMode=true;P.teleport(g.world.markers.playerSpawn.pos.clone());ai.update=au;
 {const e=ai.enemies.find(e=>e.type==='rifleman'&&e.alive);e.pos.copy(nav.nearest(lane));e.eye.copy(e.pos).y+=1.6;e.path=null;step(.5);let inn=false;for(let k=0;k<3&&!inn;k++){g.bus.emit('noise',{pos:back.clone().add(V(0,.3,0)),radius:18,kind:'rock'});for(let t=0;t<12&&!inn;t+=.1){step(.1);inn=ai.enemies.some(e=>e.alive&&within(e.pos))}}log('a guard comes in to look',inn,[e.state,e.pos.toArray().map(v=>+v.toFixed(1))])}
 log('errors',g.errors.length===0,g.errors.slice(0,3));ai.update=au;P.godMode=false;g.render=draw;return out}

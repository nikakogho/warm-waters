// Local platforms and cars, x along the rails, +z towards the street. Colours are
// baked into batches here so there is no coupling to the outdoor shadow atlas.
import * as T from 'three';

const cube=new T.BoxGeometry().toNonIndexed();
// Fixed light spacing: two rows on the platform, a single central strip in cars.
// Evaluate falloff per fragment so broad panels can remain a single box.
function lit(car){
 const m=new T.MeshBasicMaterial({vertexColors:true});
 m.customProgramCacheKey=()=>car?'rail.car':'rail.hall';
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 metroPos;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmetroPos=position;');
  shader.fragmentShader='varying vec3 metroPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=metroPos;
   float lamp, energy;
   ${car?`
    float z=abs(p.z);
    float v=abs(mod(p.x+1.,2.)-1.);
    energy=.14+.88*(.54+.46*smoothstep(.05,2.2,p.y))*(1.-.34*v*v)*(1.-.25*z);
    lamp=step(2.47,p.y)*step(p.y,2.566)*step(z,.265);
    energy+=step(p.y,.081)*.16*(1.-smoothstep(.17,.78,z));
    if(p.y<.07&&p.y>0.)energy*=.72+.28*smoothstep(.004,.013,abs(fract(p.x*2.)-.5));`
   :`
    vec2 lampXZ=vec2(abs(mod(p.x+3.,6.)-3.),min(abs(p.z-3.3),abs(p.z-7.5)));
    float h=abs(p.y-4.35);
    vec3 delta=vec3(lampXZ.x,h,lampXZ.y*.48);
    lamp=step(h,.132)*step(lampXZ.x,1.61)*step(lampXZ.y,.159);
    energy=.105+5.9/(3.4+dot(delta,delta));
    energy*=.58+.42*smoothstep(-.3,.58,p.y);
    energy+=step(p.z,-2.2)*smoothstep(.8,2.2,p.y)*.14;
    if(p.z>7.8&&p.y<.7)energy*=.65;
    if(p.y>5.1)energy*=.56;
    if(abs(p.z)>1.89&&abs(p.z)<2.14&&p.y>1.)lamp=1.;`}
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    outgoingLight=outgoingLight*vec3(.96,1.,1.06)*(energy+.043*(grain-.5));
    outgoingLight+=vec3(1.,.94,.7)*lamp;
    outgoingLight*=1.-.65*smoothstep(4.,31.,length(vViewMetro));
    #include <opaque_fragment>`);
  shader.vertexShader='varying vec3 vViewMetro;\n'+shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvViewMetro=mvPosition.xyz;');
  shader.fragmentShader='varying vec3 vViewMetro;\n'+shader.fragmentShader;
 };
 return m;
}
function batch(parent,car=false){
 const positions=[],colors=[],c=new T.Color();
 function box(x,y,z,w,h,d,color,r=0){
  const co=Math.cos(r),si=Math.sin(r),{position:p,normal:n}=cube.attributes;
  c.set(color);
  for(let i=0;i<36;i++){
   const a=p.getX(i)*w,b=p.getY(i)*h;
   positions.push(x+a*co-b*si,y+b*co+a*si,z+p.getZ(i)*d);
   const f=.76+.24*(n.getY(i)*co+n.getX(i)*si)-.16*Math.abs(n.getX(i))+.1*p.getY(i);
   colors.push(c.r*f,c.g*f,c.b*f);
  }
 }
 box.finish=()=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  parent.add(new T.Mesh(g,lit(car)));
 };
 return box;
}
function paint(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function panel(group,map,x,y,z,w,h,rot=0){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
 m.position.set(x,y,z);m.rotation.y=rot;group.add(m);return m;
}
// Single illuminated bilingual fascia, projected onto the street canopy.
export function doorSign(scene,door,y,station){
 const t=paint(1024,96,(c,w,h)=>{
  c.fillStyle=station.id==='stairs'?'#11454b':'#703020';c.fillRect(0,0,w,h);
  c.fillStyle='#e34132';c.fillRect(0,h-5,w,5);
  c.beginPath();c.arc(64,46,40,0,Math.PI*2);c.fill();
  c.fillStyle='#fff6df';c.textAlign='center';c.font='900 64px "Warm Sans", sans-serif';c.fillText('M',64,69);
  c.font='700 44px "Warm Sans", sans-serif';c.fillText(station.ka,340,60,431);
  c.font='600 34px "Warm Sans", sans-serif';c.fillText(station.en.toUpperCase(),754,59,344);
  c.fillStyle='#ffd188';c.fillText('M1',963,59);
 });
 const m=panel(scene,t,door.x+1.94*Math.sin(door.yaw),y+3.735,door.z+1.94*Math.cos(door.yaw),9.82,.86,door.yaw);
 m.name='Metro entrance '+station.en
}
export function sign(group,station){
 const b=batch(group);
 b(0,1.48,0,.085,3,.085,0x2f4143);b(0,2.48,0,1.07,1.09,.135,0x27383a);b(0,.18,0,.2,.52,.2,0x394042);b.finish();
 const t=paint(512,512,(c,w,h)=>{
  c.fillStyle='#07364b';c.fillRect(0,0,w,h);c.fillStyle='#ed5038';c.beginPath();c.arc(256,165,143,0,Math.PI*2);c.fill();
  c.textAlign='center';c.fillStyle='#fff7e4';c.font='900 218px "Warm Sans"';c.fillText('M',256,242);
  c.font='700 36px "Warm Sans"';c.fillText(station.ka,256,385,470);
  c.font='600 38px "Warm Sans"';c.fillText(station.en.toUpperCase(),256,459,470);
 });
 panel(group,t,0,2.48,.071,1,1);panel(group,t,0,2.48,-.071,1,1,Math.PI);
}
function station(group,s,shared){
 const b=batch(group),teal=s.id==='stairs',accent=teal?0x2e847d:0xb85b39;
 const name=paint(1024,160,(c,w,h)=>{
  c.fillStyle=teal?'#11454b':'#703020';c.fillRect(0,0,w,h);
  c.fillStyle='#ffebc3';c.textAlign='center';c.font='700 63px "Warm Sans"';c.fillText(s.ka,w/2,75,w-80);
  c.font='600 31px "Warm Sans"';c.fillText(s.en.toUpperCase().split('').join(' '),w/2,133);
  c.fillStyle='#f99465';c.fillRect(0,0,16,h);c.fillRect(w-16,0,16,h);
 });
 // Platform slabs with warm pools under pendant lamps and polished tile seams.
 const ground=shared.ground??=paint(768,1024,(c,w,h)=>{
  c.fillStyle='#382e2c';c.fillRect(0,0,w,h);
  for(let i=0;i<12;i++)for(let j=0;j<16;j++){
   c.fillStyle=['#6c6460','#6c615a','#817265','#756a60','#776a60'][(i*29+j*19+i*j)%5];c.fillRect(i*64+1,j*64+1,62,62);
  }
  const g=c.createRadialGradient(384,420,30,384,420,620);
  g.addColorStop(0,'#fff9d85a');g.addColorStop(.6,'#5d494319');g.addColorStop(1,'#0b0d17ce');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#160e106b';c.fillRect(0,0,w,14);
 });ground.wrapS=T.RepeatWrapping;ground.repeat.x=7;
 const floor=panel(group,ground,0,.001,5.6,42,8);floor.rotation.x=-Math.PI/2;
 b(0,-.5,5.6,42,1,8,0x3b3736);b(0,.006,2,42,.01,.16,0xf5bb39);b(0,.006,1.68,42,.01,.15,0xebe3c5);
 b(0,2,9.6,42,8,.2,0x5d534d);b(0,2,-2.56,42,8,.2,0x574c49);
 b(0,5.48,3.5,42,.45,12.5,0x564c48);
 for(const side of [-1,1]){
  b(side*21,2,5.65,.3,7,8,0x40383a);b(side*21,4.4,0,.3,2.8,3.6,0x292529);
 }
 for(const z of [9.39,-2.36]){
  for(let i=0;i<4;i++)b(0,3.61+i*.12,z,42,.062,.16,0x382f29);
  b(0,.37,z,42,.74,.19,accent);b(0,3.24,z,42,.21,.19,accent);
  b(0,3.85,z,42,.78,.10,accent);
  for(let i=-20;i<=20;i++){
   b(i,1.94,z,.985,2.32,.12,[0xb5aa9a,0x9b948a,0xb7a899,0xada394][(i+20)%4]);
   b(i,.81,z,.96,.06,.18,0xe2ae68);
  }
 }
 const arrow=shared.arrow??=paint(1024,160,(c,w,h)=>{
  c.fillStyle='#18222a';c.fillRect(0,0,w,h);c.fillStyle='#f3a452';c.fillRect(0,0,167,h);
  c.fillStyle='#0a1720';c.font='bold 114px sans-serif';c.textAlign='center';c.fillText('→',82,115);
  c.fillStyle='#ffedcc';c.font='700 54px "Warm Sans"';c.fillText('გასასვლელი    /    EXIT',576,100,741);
 });
 for(let x=-18;x<=18;x+=6){
  const label=x%12===0?name:arrow;
  panel(group,label,x,1.93,-2.25,label===name?5.2:3,.81);
  panel(group,label,x,1.93,9.17,label===name?5.2:3,.81,Math.PI);
  for(const z of [3.3,7.5]){
   b(x,4.91,z,.05,.75,.05,0x191b1b);b(x,4.5,z,3.29,.11,.39,0x593d2d);b(x,4.4,z,3.2,.14,.31,0xfff5c8);
  }
 }
 for(let x=-21;x<=21;x+=6){
  b(x,2.08,6.86,.65,4.16,.65,teal?0xc9beaa:0xb18069);
  for(const [y,w,h,c] of [[.23,.92,.46,0x514843],[.52,.81,.13,accent],[3.58,.75,.17,accent],[3.76,.9,.16,0xe8b663],[3.93,1.13,.18,0xcab99b]])b(x,y,6.86,w,h,w,c);
  for(const j of [-1,1])b(x+j*1.33,4.64,6.86,3.2,.44,.79,0xb5a793,j*.44);
  b(x,5.2,3.5,.24,.41,12,0xc1ac91);
 }
 for(let x=-12;x<=12;x+=12){
  for(const j of [-1,1])b(x+j*.89,.24,8.42,.16,.5,.52,0x392e2e);
  for(let j=0;j<5;j++)b(x,.51,8.16+.13*j,2.4,.1,.117,0xb7774b);
  for(let j=0;j<3;j++)b(x,.68+.145*j,8.74,2.4,.12,.08,0x965330);
 }
 b.finish();
}

function car(group,route){
 const b=batch(group,true);
 b(0,.005,0,18,.11,2.92,0x716968);b(0,-.33,0,17.9,.56,2.8,0x161f25);
 b(0,2.72,0,18,.24,2.94,0xeee4c4);b(0,2.57,0,17.9,.06,1.1,0xc8bfa9);
 for(let x=-8;x<=8;x+=2){
  b(x,2.52,0,1.78,.07,.5,0xfffae0);
  b(x,2.43,.69,.036,.45,.04,0xded9cc);b(x,2.43,-.69,.036,.45,.04,0xded9cc);
 }
 for(const j of [-1,1]){
  b(8.94*j,1.32,0,.15,2.6,2.94,0xc7b99e);b(8.84*j,1.19,0,.07,2.32,1,0x736c63);
  b(8.79*j,1.65,0,.06,.93,.78,0x0d1c24);
  b(0,2.4,j*1.46,18,.4,.1,0xe8d7aa);b(0,2.22,j*1.51,18,.06,.05,0xcc4e35);
  b(0,2.21,j*.69,17.9,.047,.05,0xc8c4c2);
  for(const x of [-4,-3,-2,2,3,4]){
   for(const i of [-1,1])b(x+.052*i,2.095,j*.69,.023,.25,.033,0xb98d5e,.38*i);
   b(x,1.98,j*.69,.21,.042,.044,0xf3ae4e);
  }
  const glass=new T.MeshBasicMaterial({color:0x5099b0,opacity:.16,transparent:true,depthWrite:false,side:T.DoubleSide});
  for(const x of [-3,3]){
   const pane=new T.Mesh(new T.PlaneGeometry(4.24,.93),glass);pane.position.set(x,1.56,1.43*j);group.add(pane);
  }
  for(const x of [-7.92,-3,3,7.92]){
   const w=Math.abs(x)>4?1.08:2.16;
   b(x,.56,j*1.44,w*2,1.09,.13,0x246582);b(x,.88,j*1.525,w*2,.11,.05,0xffd799);
   for(let k=0;k<4;k++)b(x,.21+k*.14,j*1.523,w*2,.043,.035,0x15425e);
   b(x,2.12,j*1.45,w*2,.19,.13,0xe3d6b8);
   for(const k of [-1,0,1])b(x+(w-.13)*k,1.57,j*1.44,.22,1.04,.13,0xd5cbad);
   for(const y of [1.09,2.03])b(x,y,j*1.45,w*2,.06,.16,0x22373b);
   if(w<1.1)continue;
   b(x,.3,j*1.1,3.79,.42,.51,0x514743);
   for(let i=-2;i<=2;i++){
    b(x+i*.735,.55,j*1.07,.72,.14,.53,0x984739);b(x+i*.735,.85,j*1.29,.72,.53,.12,0xb55c46);
   }
   for(const k of [-1,1])b(x+1.96*k,1.29,j*.84,.056,2.49,.056,0xd1cdbb);
  }
  for(const x of [-6,0,6])for(const k of [-1,1]){
   const d=new T.Group();group.add(d);d.position.set(x,0,j*1.4);const a=batch(d,true);
   a(.42*k,.55,0,.82,1.1,.09,0x1b4b67);a(.42*k,.89,j*.05,.82,.095,.03,0xe4bb82);
   a(.42*k,2.09,0,.82,.22,.09,0x236082);
   const pane=new T.Mesh(new T.PlaneGeometry(.67,.88),glass);pane.position.set(.42*k,1.54,0);d.add(pane);
   for(const p of [.05,.781])a(k*p,1.5,0,.1,1,.09,0x194964);
   a(k*.024,1.12,j*.05,.05,2.2,.02,0x17272e);a.finish();
   if(j>0)d.userData.door={k,x};
  }
 }
 panel(group,route,0,2.41,1.524,3,.31);
 panel(group,route,0,2.41,1.39,3,.31,Math.PI);
 b.finish();
}
export function railway(origin,dest){
 const scene=new T.Scene(),train=new T.Group(),doors=[],distance=174;
 scene.background=new T.Color(0x0d1018);
 const shared={},halls=[origin,dest].map(s=>{
  const group=new T.Group();scene.add(group);station(group,s,shared);return group
 });
 const b=batch(scene);
 for(let x=-70;x<220;x+=2){
  b(x,-.86,0,.33,.21,3.1,0x302d2b);
  if(Math.abs(x)<21||Math.abs(x-distance)<21)continue;
  for(const j of [-1,1]){
   b(x,1,j*2.22,.22,5,.3,0x302f2f);
   if(x%8===0)b(x,1.51,j*2.025,.23,.75,.11,x%24===0?0xd47a3e:0xe8dbc3);
  }
 }
 for(const j of [-1,1]){
  b(75,-.74,j*.77,290,.12,.12,0x766b56);
  b(97,1,j*2.5,152,.05,.04,0x6c4831);
 }
 b.finish();
 const route=paint(1024,104,()=>{});
 function depart(i){
  halls[i].position.x=0;halls[1-i].position.x=distance;
  const stop=i?origin:dest,c=route.image.getContext('2d'),{width:w,height:h}=route.image;
  c.fillStyle='#112733';c.fillRect(0,0,w,h);c.fillStyle='#ffc15a';c.font='700 57px "Warm Sans"';c.textAlign='center';
  c.fillText(stop.ka+'    /    '+stop.en.toUpperCase(),512,72,970);
  route.needsUpdate=true
 }
 // Reuse all mesh buffers across coaches and both directions. Independent
 // group transforms keep the doors animated without duplicating geometry.
 const middle=new T.Group();car(middle,route);
 scene.add(train);
 for(const i of [-1,0,1]){
  const coach=i?middle.clone():middle;coach.position.x=i*18.18;train.add(coach);
  for(const d of coach.children)if(d.userData.door)doors.push({d,...d.userData.door})
 }
 return {scene,train,distance,depart,open(q){for(const {d,k,x} of doors)d.position.x=x+.77*k*q}};
}

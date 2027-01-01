// Civilian traffic cars. One indexed, vertex-coloured mesh per car, drawn with
// the traffic's shared material. Local +Z is forward, Y starts on the road.
// sedan(colour, 'saloon' | 'taxi' | 'compact'). Shapes are invented: no real
// makes. Wheel centres, tyre radius and the outer box match the driving rules
// in src/city/life.js, which also owns collision.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {modernScan,modernCar} from './modern.js';
import {lada,ladaCar} from './lada.js';

export const WHEEL={x:.827,z:1.37,r:.326};
const ink=0x1b1c1d,rubber=0x232324,chrome=0xb4b9b8,seam=0x17181a,both=[-1,1];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);

// len: half length without bumpers. w: half width. nose/deck: heights of the
// bonnet's front edge and the boot's rear edge. cowl, top, back, tail: windscreen
// base and top, rear window top and base along z.
export const SHAPES={
 saloon:{len:2.115,w:.898,belt:.925,nose:.795,deck:.885,roof:1.425,cowl:.83,top:.27,back:-.72,tail:-1.2,
  tuck:.745,crown:.05,bow:.085,doors:[.72,-.17,-1.0],lamps:'twin',caps:'dish'},
 taxi:{len:2.13,w:.9,belt:.945,nose:.865,deck:.925,roof:1.475,cowl:.86,top:.46,back:-1.0,tail:-1.31,
  tuck:.8,crown:.035,bow:.04,doors:[.75,-.16,-1.02],lamps:'square',caps:'steel'},
 compact:{len:1.98,w:.896,belt:.9,nose:.735,deck:.8,roof:1.45,cowl:.97,top:.3,back:-1.02,tail:-1.79,
  tuck:.7,crown:.085,bow:.16,doors:[.79,-.36],lamps:'round',caps:'baby'}
};

// open: the same car without its painted-on glass, lined inside. The panes and
// the cabin's measures go into userData for src/vehicles/occupant.js.
export function sedan(color,variant='saloon',{open:clearGlass=false,wheels=true}={}){
 if(modernScan(variant))return modernCar(variant,color,{open:clearGlass});
 const S=SHAPES[variant];
 if(!S)throw Error('Unknown car: '+variant);
 // the real model, when its file is there; the lines below are the saloon and taxi without it
 if(lada(variant))return ladaCar(color,variant,{open:clearGlass,wheels});
 const parts=[],panes=[],paint=new T.Color(color),rgb=c=>c instanceof T.Color?c:new T.Color(c);
 const shade=(c,k)=>rgb(c).clone().multiplyScalar(k);
 function keep(geo,tint){
  const p=geo.attributes.position,a=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)rgb(typeof tint==='function'?tint(p.getX(i),p.getY(i),p.getZ(i)):tint).toArray(a,i*3);
  geo.setAttribute('color',new T.BufferAttribute(a,3));geo.deleteAttribute('uv');parts.push(geo)
 }
 // A sheet of points, smooth within itself and facing `out`.
 function sheet(rows,tint,out){
  const n=rows[0].length,index=[],g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
  for(let i=0;i+1<rows.length;i++)for(let j=0;j+1<n;j++){
   const a=i*n+j,b=a+1,c=a+n,d=c+1;index.push(a,c,b,b,c,d)
  }
  g.setIndex(index);g.computeVertexNormals();
  let dot=0;const q=g.attributes.normal;
  for(let i=0;i<q.count;i++)dot+=q.getX(i)*out[0]+q.getY(i)*out[1]+q.getZ(i)*out[2];
  if(dot<0){for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];g.setIndex(index);g.computeVertexNormals()}
  keep(g,tint)
 }
 const box=(x,y,z,w,h,d,c,[rx=0,ry=0,rz=0]=[])=>keep(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c);
 function bar(a,b,w,h,c){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),m=new T.Matrix4().lookAt(q,p,new T.Vector3(0,1,0));
  keep(new T.BoxGeometry(w,h,p.distanceTo(q)).applyMatrix4(m).translate(...p.add(q).multiplyScalar(.5).toArray()),c)
 }
 const disc=(x,y,z,r,d,c,n=14)=>keep(new T.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2).translate(x,y,z),c);

 // ---- the lower body: side profile, plan taper and wheel openings
 const {len,w,belt,cowl,tail,roof,bow}=S,sill=.285,arch=.402,end=len-bow;
 const half=z=>w*(1-.095*clamp((Math.abs(z)-1.25)/(len-1.25))**2.2);
 const ridge=z=>{ // height of the shoulder
  if(z>cowl)return mix(belt,S.nose,((z-cowl)/(len-cowl))**1.7);
  return z<tail?mix(belt,S.deck,((tail-z)/(len+tail||1))**1.5):belt
 };
 const swell=y=>{const t=clamp((y-sill)/(belt-sill));return .955+.045*Math.sin(Math.PI*Math.min(1,.13+t*.93))-.02*t*t};
 const open=z=>{const d=arch-Math.abs(Math.abs(z)-WHEEL.z);return d<=0?sill:Math.max(sill,WHEEL.r+Math.sqrt(Math.max(0,arch*arch-(Math.abs(z)-WHEEL.z)**2)))};
 const skin=(z,y)=>half(z)*swell(y);
 const stations=[-end,end,cowl,tail,0,-.45,.45];
 for(const s of both){for(let i=0;i<=10;i++)stations.push(s*WHEEL.z+arch*Math.cos(Math.PI*i/10));stations.push(s*(WHEEL.z+arch+.004),s*(WHEEL.z-arch-.004))}
 const zs=[...new Set(stations.map(v=>+clamp(v,-end,end).toFixed(4)))].sort((a,b)=>a-b);
 // Panels darken towards the road, as painted steel does under an open sky.
 const coat=(x,y)=>shade(paint,.62+.38*ease(clamp((y-.25)/.5)));
 const push=(x,z)=>Math.sign(z)*bow*(1-Math.min(1,Math.abs(x)/skin(z,ridge(z)-.03))**2)*clamp((Math.abs(z)-end+.5)/.5)**2;
 for(const s of both){
  sheet(zs.map(z=>{const a=open(z),b=ridge(z)-.03;return [0,.2,.42,.64,.84,1].map(t=>{const y=mix(a,b,t);return [s*skin(z,y),y,z]})}),coat,[s,0,0]);
  // rolled shoulder, then the flat of the bonnet and the boot
  sheet(zs.map(z=>{const y=ridge(z),x=skin(z,y-.03);return [[x,y-.03],[x-.012,y-.012],[x-.045,y]].map(([u,v])=>[s*u,v,z+push(u,z)])}),paint,[s,1,0]);
  for(const k of both){
   const ring=Array.from({length:13},(_,i)=>{const a=Math.PI*i/12;return [k*WHEEL.z+Math.cos(a)*arch,WHEEL.r+Math.sin(a)*arch]}).filter(([,y])=>y>=sill-.001);
   sheet(ring.map(([z,y])=>[[s*skin(z,y),y,z],[s*.5,y,z]]),ink,[0,-1,0]);
   sheet(ring.map(([z,y])=>{const r=1.055,Z=k*WHEEL.z+(z-k*WHEEL.z)*r,Y=WHEEL.r+(y-WHEEL.r)*r,x=skin(z,y);return [[s*(x+.012),y,z],[s*(x+.004),Y,Z]]}),coat,[s,0,0])
  }
  box(s*(w*.955-.03),sill-.012,0,.06,.05,2*(WHEEL.z-arch)-.02,ink)
 }
 const lid=(from,to)=>{const n=6,rows=[];for(let i=0;i<=n;i++){const z=mix(from,to,i/n),y=ridge(z),x=skin(z,y-.03)-.045;rows.push([-1,-.8,-.4,0,.4,.8,1].map(u=>[u*x,y+.022*(1-u*u)+(Math.abs(u)===.8?.004:0),z+push(u*x,z)]))}sheet(rows,paint,[0,1,0])};
 lid(cowl-.1,end);lid(tail+.1,-end);
 const belly=(y,top)=>.022*Math.sin(Math.PI*clamp((y-sill)/(top-.03-sill)));
 for(const k of both){
  const z=k*end,top=ridge(z);
  sheet([sill+.03,.44,.6,.74,top-.03,top-.012,top].map((y,i)=>{const x=i>4?skin(z,top-.03)-[0,0,0,0,0,.012,.045][i]:skin(z,y);return [-1,-.94,-.75,-.4,0,.4,.75,.94,1].map(u=>[u*x,y+(i===6?.022*(1-u*u):0),z+(i>4?push(u*x,z):k*(bow*(1-u*u)+belly(y,top)*(1-u**8)))])}),coat,[0,0,k])
 }
 box(0,.4,0,1.06,.3,2*end-.1,ink);box(0,.31,0,1.62,.06,1.72,ink);

 // ---- the cabin: glass panels, then painted pillars and roof over them
 const low=skin(0,belt)-.05,high=S.tuck,rail=roof-.045;
 const glass=(x,y)=>new T.Color(0x18242b).lerp(new T.Color(0x6f8791),.75*(1-clamp((y-belt)/(rail-belt)))**1.6);
 const wind=.07,screen=(zb,zt,k)=>[0,.33,.67,1].map(t=>[-1,-.6,0,.6,1].map(u=>[u*mix(low,high,t),mix(belt-.01,rail+.01,t),mix(zb,zt,t)-k*wind*u*u]));
 const pane=(rows,out)=>clearGlass?panes.push({rows,out}):sheet(rows,glass,out);
 // through an open window the far side is seen from within
 const frame=(rows,tint,out)=>{sheet(rows,tint,out);if(clearGlass)sheet(rows.map(r=>r.map(([x,y,z])=>[x-Math.sign(x)*.012,y,z])),0x24282a,out.map(v=>-v))};
 pane(screen(cowl,S.top,1),[0,.6,1]);pane(screen(tail,S.back,-1),[0,.6,-1]);
 const front=t=>mix(cowl,S.top,t)-wind,rear=t=>mix(tail,S.back,t)+wind;
 const edge=(s,t,z,o=0)=>[s*(mix(low,high,t)+o),mix(belt,rail,t),z];
 for(const s of both){
  pane([0,.35,.7,1].map(t=>[0,.25,.5,.75,1].map(k=>edge(s,t,mix(front(t),rear(t),k)))),[s,.3,0]);
  const pillar=(a,b,c,d,o=.011)=>frame([[edge(s,0,a,o),edge(s,0,b,o)],[edge(s,1,d,o),edge(s,1,c,o)]],paint,[s,.3,0]);
  pillar(front(0)+.015,front(0)-.055,front(1)-.055,front(1)+.015);
  const [,mid,last]=S.doors;
  frame([[edge(s,0,mid+.035,.008),edge(s,0,mid-.035,.008)],[edge(s,1,mid+.035,.008),edge(s,1,mid-.035,.008)]],ink,[s,.3,0]);
  if(variant==='saloon')pillar(rear(0)+.2,rear(0)-.02,rear(1)-.02,rear(1)+.07);
  if(variant==='taxi'){pillar(rear(0)+.055,rear(0)-.02,rear(1)-.02,rear(1)+.055);sheet([[edge(s,0,-.86,.009),edge(s,0,-.905,.009)],[edge(s,1,-.86,.009),edge(s,1,-.905,.009)]],ink,[s,.3,0])}
  if(variant==='compact')pillar(rear(0)+.36,rear(0)-.02,rear(1)-.02,rear(1)+.16);
  // screen surrounds, roof gutter, waist trim
  bar([s*(low+.004),belt,cowl-wind+.006],[s*(high+.004),rail,S.top-wind+.006],.036,.03,paint);
  bar([s*(low+.004),belt,tail+wind-.006],[s*(high+.004),rail,S.back+wind-.006],.04,.03,paint);
  bar([s*(high+.012),rail+.004,S.top-wind],[s*(high+.012),rail+.004,S.back+wind],.026,.022,variant==='compact'?paint:chrome);
  bar([s*(low+.01),belt+.006,cowl-wind-.02],[s*(low+.01),belt+.006,tail+wind+.02],.022,.018,variant==='compact'?ink:chrome);
  // the driver and front seats, seen dimly through the glass
  if(!clearGlass)for(const [z,t0,t1,r] of [[.03,.02,.42,.12],[-.62,.02,.34,.13]]){
   if(variant==='compact'&&z<0)continue;
   sheet([[edge(s,t0,z+r,.003),edge(s,t0,z-r,.003)],[edge(s,t1,z+r*.75,.003),edge(s,t1,z-r*.8,.003)]],0x10171b,[s,.3,0])
  }
 }
 const cap=variant==='taxi'?new T.Color(0xe9e4d2):variant==='compact'?new T.Color(0xd9d3c2):paint;
 {const a=S.top-.012,b=S.back+.012,rows=[];
  for(let i=0;i<=6;i++){const t=i/6,z=mix(a,b,t),e=1-(2*t-1)**4;
   rows.push([-1,-.93,-.6,0,.6,.93,1].map(u=>[u*(high+.012),rail+(Math.abs(u)===1?0:.028+S.crown*(1-u*u)*(.45+.55*e))*(i===0||i===6?.55:1),z-(i===0?1:i===6?-1:0)*wind*u*u*.95-(i>0&&i<6?(1-t*2)*wind*u*u*.9:0)]))}
  sheet(rows,cap,[0,1,0])}

 // ---- everything small: seams, handles, mirrors, lamps, bumpers
 const strip=(s,line,t,c,o=.003)=>{for(let i=0;i+1<line.length;i++){
  const [z0,y0]=line[i],[z1,y1]=line[i+1],l=Math.hypot(z1-z0,y1-y0),n=[-(y1-y0)/l*t/2,(z1-z0)/l*t/2],P=(z,y,k)=>[s*(skin(z+n[0]*k,y+n[1]*k)+o+.002),y+n[1]*k,z+n[0]*k];
  sheet([[P(z0,y0,1),P(z0,y0,-1)],[P(z1,y1,1),P(z1,y1,-1)]],c,[s,0,0])
 }};
 const lift=y=>Array.from({length:8},(_,i)=>mix(y,belt-.035,i/7));
 for(const s of both){
  for(const [i,z] of S.doors.entries()){
   const y=Math.max(sill+.03,open(z)+.03),line=lift(y).map(v=>[z,v]);
   strip(s,line,.011,seam);
   if(i+1<S.doors.length||variant==='compact'&&i===0){
    const h=S.doors[i+1]+.17;
    box(s*(skin(h,belt-.11)+.012),belt-.11,h,.022,.026,.13,variant==='compact'?ink:chrome)
   }
  }
  strip(s,[0,.25,.5,.75,1].map(t=>[mix(S.doors[0],Math.max(-.95,S.doors.at(-1)),t),sill+.035]),.009,seam);
  if(variant!=='compact')strip(s,[-1.99,-1.83,-1.2,-.4,.4,1.2,1.83,1.99].filter(z=>Math.abs(z)<end).map(z=>[z,.766]),.024,variant==='taxi'?ink:chrome,.008);
  else strip(s,[-.9,-.3,.3,.9].map(z=>[z,.5]),.07,ink,.006);
  if(variant==='taxi')for(let i=0;i<24;i++)for(const r of [0,1])if((i+r)%2===0){const z=.86-i*.078;strip(s,[[z,.8+r*.047],[z-.078,.8+r*.047]],.047,ink,.004)}
  // mirror on a stalk, turned slightly to the driver
  const mz=cowl-.24,mx=low+.085;
  bar([s*(low+.01),belt+.035,mz],[s*mx,belt+.075,mz+.02],.022,.022,ink);
  box(s*mx,belt+.105,mz+.02,.12,.092,.07,variant==='compact'?ink:paint,[0,s*.15,0]);
  box(s*mx,belt+.105,mz-.017,.1,.072,.006,0x8fa2ab,[0,s*.15,0]);
  // fuel flap and the rear quarter's vent
  if(s>0)strip(s,[[-1.62,.79],[-1.75,.79]],.1,shade(paint,.86),.0035);
 }
 // shut lines of the bonnet and the boot
 const over=([a,c],t)=>{const line=Array.from({length:9},(_,i)=>[mix(a[0],c[0],i/8),mix(a[1],c[1],i/8)]);for(let i=0;i+1<line.length;i++){const [a,b]=[line[i],line[i+1]].map(([x,z])=>{const y=ridge(z),q=skin(z,y-.03)-.045;return [x*q,y+.022*(1-x*x)+.0045,z+push(x*q,z)]});bar(a,b,t,.003,seam)}};
 for(const s of both){over([[s*.9,cowl+.03],[s*.9,end-.03]],.01);if(variant!=='compact')over([[s*.88,tail-.05],[s*.88,-end+.03]],.01)}
 over([[-.88,cowl+.045],[.88,cowl+.045]],.05); // air intake below the wipers
 for(const x of [-.38,.16])bar([x,belt+.028,cowl+.004],[x+.36,belt+.12,mix(cowl,S.top,.17)+.01],.013,.012,ink);
 const face=(x,k,y)=>{const u=Math.min(1,Math.abs(x)/skin(k*end,y));return k*(end+bow*(1-u*u)+belly(y,ridge(k*end))*(1-u**8))};
 // a panel that follows the curved nose
 const band=(X,y,h,o,c)=>sheet([-h/2,h/2].map(d=>[-1,-.75,-.5,0,.5,.75,1].map(u=>[u*X,y+d,face(u*X,1,y)+o])),c,[0,0,1]);
 // where the lamps are, for src/vehicles/traffic-lamps.js. s>0 is the driver's left
 const burn=[],lens=(role,x,y,z,w,h,dir=1)=>burn.push({role,x,y,z,w,h,dir}),side=s=>s>0?'left':'right';
 const amber=0xd5781d,red=0x8f1c16,clear=0xf1ead2;
 function lamp(x,y,r){const z=face(x,1,y);disc(x,y,z-.004,r*1.16,.07,chrome,16);disc(x,y,z+.02,r,.036,shade(clear,.8),16);disc(x,y,z+.04,r*.55,.006,clear,12)}
 const ny=S.nose-.125;
 if(S.lamps==='twin'){
  band(.72,ny,.185,.012,ink);
  for(const s of both){lamp(s*.635,ny,.075);lamp(s*.465,ny,.062);lens('head',s*.635,ny,face(.635,1,ny)+.048,.07,.07);lens('head',s*.465,ny,face(.465,1,ny)+.048,.058,.058);lens(side(s),s*.775,ny,face(.775,1,ny)+.018,.032,.055)}
  for(let i=0;i<6;i++)band(.37,ny-.066+i*.0265,.01,.02,chrome);
  for(const s of both)box(s*.775,ny,face(.775,1,ny)-.012,.07,.12,.05,amber);
 }else if(S.lamps==='square'){
  band(.735,ny,.2,.012,ink);
  for(const s of both){const z=face(.6,1,ny);box(s*.585,ny,z+.02,.25,.165,.05,chrome);box(s*.585,ny,z+.042,.222,.138,.016,clear);box(s*.585,ny,z+.0515,.222,.008,.002,0xb9b6a6);box(s*.765,ny,face(.77,1,ny)+.0,.085,.165,.06,amber);lens('head',s*.585,ny,z+.057,.105,.063);lens(side(s),s*.765,ny,face(.77,1,ny)+.036,.038,.075)}
  for(let i=0;i<9;i++)box(-.36+i*.09,ny,face(-.36+i*.09,1,ny)+.02,.018,.15,.014,chrome);
  band(.4,ny,.016,.03,chrome);
 }else{
  for(const s of both){const z=face(.6,1,ny);disc(s*.6,ny+.01,z-.04,.124,.13,paint,18);lamp(s*.6,ny+.01,.092);box(s*.77,ny,face(.77,1,ny)-.004,.05,.10,.04,amber);lens('head',s*.6,ny+.01,face(.6,1,ny+.01)+.048,.085,.085);lens(side(s),s*.77,ny,face(.77,1,ny)+.024,.023,.046)}
  for(let i=0;i<4;i++)band(.25-.025*Math.abs(i-1.5),ny-.05+i*.026,.013,.005,ink);
  disc(0,ny+.055,face(0,1,ny)+.006,.032,.014,chrome,12);
 }
 const ty=S.deck-.15;
 for(const s of both){
  if(variant==='compact'){const z=face(.69,-1,ty-.09)-.034;lens(side(s),s*.69,ty+.03,z,.038,.038,-1);lens('rear',s*.69,ty-.055,z,.038,.038,-1);lens('back',s*.69,ty-.14,z,.036,.036,-1);for(const [i,c] of [amber,red,0xd8d3c6].entries())disc(s*.69,ty+.03-i*.085,face(.69,-1,ty-.09)-.008,.041,.04,c,14)}
  else{
   const wide=variant==='taxi'?.24:.34,x=.73-wide/2,z=face(x,-1,ty);
   lens('rear',s*(x-wide*.16),ty,z-.03,wide*.32,.056,-1);lens(side(s),s*(x+wide*.35),ty,z-.028,wide*.14,.056,-1);
   lens('back',s*(x-wide*.36),ty-.036,z-.034,wide*.12,.02,-1);
   box(s*x,ty,z+.008,wide+.03,.15,.05,chrome);
   box(s*(x-wide*.16),ty,z-.014,wide*.66,.122,.02,red);box(s*(x+wide*.35),ty,z-.012,wide*.29,.122,.02,amber);
   box(s*(x-wide*.36),ty-.036,z-.026,wide*.24,.04,.004,0xded9cc)
  }
 }
 // bumpers follow the plan curve; blank plates carry no country's design
 for(const k of both){
  const y=.44,steel=variant==='compact'?0x3a3c3d:chrome,X=w*.985,z=u=>k*(end+bow*(1-Math.min(1,Math.abs(u)/w)**2)*1.05+.05);
  const from=WHEEL.z+arch+.018,side=[[X,from],[X,end-.1],[X-.006,end-.03],[X-.035,end+.02],[X-.085,end+.05+bow*.19]].filter(([,b],i)=>!i||b>from+.01).map(([a,b])=>[a,k*b]);
  const path=[...side.map(([a,b])=>[-a,b]),...[-.72,-.36,0,.36,.72].map(u=>[u*w,z(u*w)]),...side.slice().reverse()];
  const out=path.map((_,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],n=[b[1]-a[1],a[0]-b[0]],l=Math.hypot(...n)*(n[1]*k<0||Math.abs(n[1])<1e-6&&n[0]*path[i][0]<0?-1:1);return [n[0]/l,n[1]/l]});
  sheet([[-.062,-.07],[-.066,-.014],[-.05,.012],[0,.022],[.05,.012],[.066,-.014],[.062,-.07]].map(([dy,o])=>path.map(([a,b],i)=>[a+out[i][0]*o,y+dy,b+out[i][1]*o])),(_,v)=>shade(steel,v<y-.03?.55:1),[0,0,k]);
  if(variant!=='compact')for(const s of both)box(s*.4,y,z(.4)+k*.018,.05,.15,.03,ink);
  const py=k>0?y-.005:variant==='compact'?.58:.6,pz=k>0?z(0)+.036:face(0,-1,py)-.008;
  box(0,py,pz,.46,.112,.01,ink);box(0,py,pz+k*.006,.444,.097,.004,0xe6e2d3);
  for(const [i,q] of [.028,.028,.02,.028,.028].entries())box(-.15+i*.075,py,pz+k*.0085,q,.052,.002,0x2a2b2c);
 }
 keep(new T.CylinderGeometry(.024,.024,.24,10).rotateX(Math.PI/2).translate(-.48,.268,-len+.02),0x5b5a57);
 if(variant==='taxi'){
  const y=roof+S.crown+.05,z=-.1;
  box(0,y-.035,z,.62,.02,.16,ink);box(0,y+.035,z,.54,.12,.13,0xe8a92c);
  for(const k of both)for(let i=0;i<8;i++)for(const r of [0,1])if((i+r)%2===0)box(-.2275+i*.065,y+.012+r*.046,z+k*.066,.065,.046,.004,ink)
 }
 if(variant==='saloon')bar([.66,belt+.01,cowl+.12],[.71,belt+.62,cowl-.12],.007,.007,0x55585a);

 // ---- wheels: tyre with a rounded shoulder and a dished steel rim
 const {r}=WHEEL,turn=(line,n,c,s,z)=>keep(new T.LatheGeometry(line.map(([a,b])=>new T.Vector2(a,b)),n).rotateZ(-s*Math.PI/2).translate(s*WHEEL.x,r,z),c);
 const rim=S.caps==='steel'?0x3b3d3e:S.caps==='baby'?0xc9c3b2:0x9b9f9f;
 if(wheels)for(const s of both)for(const k of both){
  const z=k*WHEEL.z;
  turn([[.2,-.078],[r-.022,-.08],[r,-.058],[r,.058],[r-.022,.08],[.232,.084],[.213,.07]],22,rubber,s,z);
  turn([[.216,.068],[.208,.079],[.192,.074],[.184,.046],[.11,.036],[.085,.052],[0,.056]],18,(x,y,q)=>{const d=Math.hypot(y-r,q-z);return d>.12&&d<.188?shade(rim,.6):rim},s,z);
  const X=s*(WHEEL.x+.062);
  if(S.caps==='dish')turn([[.15,.05],[.142,.068],[.07,.074],[0,.08]],18,chrome,s,z);
  if(S.caps==='baby')turn([[.078,.05],[.07,.072],[0,.08]],14,chrome,s,z);
  if(S.caps==='steel'){turn([[.045,.05],[.04,.08],[0,.083]],10,chrome,s,z);for(let i=0;i<5;i++){const a=i*Math.PI*.4;box(X,r+Math.cos(a)*.072,z+Math.sin(a)*.072,.014,.02,.02,chrome)}}
  else for(let i=0;i<8;i++){const a=i*Math.PI/4;box(s*(WHEEL.x+.046),r+Math.cos(a)*.166,z+Math.sin(a)*.166,.004,.026,.026,ink,[-a,0,0])}
 }
 const merged=mergeGeometries(parts);parts.forEach(p=>p.dispose());
 merged.computeBoundingBox();merged.computeBoundingSphere();
 lens('pool',0,.10,end+3.5,1.75,3.3);
 merged.userData={color,variant,lamps:burn};
 if(clearGlass)merged.userData.cabin={panes,low,high,belt,rail,cowl,tail,top:S.top,back:S.back,two:variant==='compact'};
 return merged
}

// Minimap and full map, drawn once from the real footprints and then only rotated and blitted.
import{h,surface,cls}from'./dom.js';import{C,starPoints}from'./ornament.js';
const HALF=330,PX=screen.height*(devicePixelRatio||1)>1200?5:3.2; // metres each side, baked pixels per metre
const BATH=/bath|abano|აბანო/i,HOLY=/church|cathedral|mosque|synagogue|monastery|sioni|metekhi/i;
const ROADW={primary:11,secondary:9,tertiary:7,residential:5.5,unclassified:5.5,pedestrian:5,living_street:5,service:3.6,footway:2,path:1.6,steps:2.4,track:2.2,cycleway:1.8};
function bake(geo){const c=document.createElement('canvas');c.width=c.height=HALF*2*PX;const g=c.getContext('2d'),X=v=>(v+HALF)*PX;
 const trace=(p,close)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),X(q[1])):g.moveTo(X(q[0]),X(q[1])));if(close)g.closePath()},near=p=>p.some(q=>Math.abs(q[0])<HALF+20&&Math.abs(q[1])<HALF+20);
 g.fillStyle='#2a211c';g.fillRect(0,0,c.width,c.height);g.lineJoin=g.lineCap='round';
 for(const a of geo.green||[])if(a.area&&a.pts.length>2){trace(a.pts,1);g.fillStyle='#2f3d2c';g.fill()}
 for(const w of geo.water||[]){if(w.area){trace(w.pts,1);g.fillStyle='#1b6d7c';g.fill()}else{trace(w.pts);g.strokeStyle='#1b6d7c';g.lineWidth=4*PX;g.stroke()}}
 for(const r of geo.roads||[]){if(!near(r.pts))continue;trace(r.pts);g.strokeStyle=r.cls==='steps'?'#c08a4e':'#77665a';g.lineWidth=(ROADW[r.cls]||4)*PX*.8;if(r.cls==='steps')g.setLineDash([2.4*PX,1.6*PX]);g.lineCap=r.cls==='steps'?'butt':'round';g.stroke();g.setLineDash([])}
 for(const b of geo.buildings||[]){if(!near(b.poly))continue;trace(b.poly,1);const n=b.name||'';g.fillStyle=BATH.test(n)?C.tile:HOLY.test(n)?'#e9d9b8':'#b9684a';g.fill();g.strokeStyle='#1a1310';g.lineWidth=1.2;g.stroke()}
 return c}
const LABELS=[['Narikala',-150,16],['Royal Bath',18,12],['Chreli Abano',-6,85],['Juma Mosque',-55,107],['Leghvtakhevi',-150,152],['Mtkvari',120,-150],['Metekhi',33,-218]];
export async function createMap(ctx,root){
 let geo=ctx.world?.geo;if(!geo?.buildings)try{geo=await(await fetch('src/world/geo-data.json')).json()}catch{geo={}}
 const base=bake(geo),mini=surface('mini'),big=surface('big'),star=new Path2D('M'+starPoints(1,0).split(' ').join('L')+'Z');
 const mm=h('div',{class:'minimap'},mini.c,h('i',{class:'rim'})),bm=h('div',{class:'bigmap'},h('header',{},h('b',{},'Abanotubani'),h('span',{class:'ka',lang:'ka'},'აბანოთუბანი'),h('span',{class:'close'},h('kbd',{},'M'),' Close')),big.c,
  h('footer',{},h('span',{},h('i',{class:'k bath'}),'Baths'),h('span',{},h('i',{class:'k holy'}),'Places of worship'),h('span',{},h('i',{class:'k goal'}),'Objective'),h('span',{},h('i',{class:'k foe'}),'Tagged soldier'),h('span',{},h('i',{class:'k step'}),'Stairs')));root.append(mm,bm);
 let acc=1,open=false,span=55;
 const arrow=(g,s)=>{g.beginPath();g.moveTo(0,-s);g.lineTo(s*.72,s*.8);g.lineTo(0,s*.42);g.lineTo(-s*.72,s*.8);g.closePath();g.fillStyle=C.paper;g.strokeStyle=C.ink;g.lineWidth=s*.24;g.stroke();g.fill()};
 // rot: map rotation; k: screen px per metre; cx,cz: world centre
 function dots(g,k,u,rot,cx,cz,edge){const co=Math.cos(rot),si=Math.sin(rot),place=(p,cl)=>{const x=(p.x-cx)*k,y=(p.z-cz)*k;let a=x*co-y*si,b=x*si+y*co;const l=Math.hypot(a,b);if(l>edge){if(!cl)return null;a*=edge/l;b*=edge/l}return[a,b]};
  for(const e of ctx.ai?.enemies||[]){if(!e.alive||!e.tagged)continue;const q=place(e.pos);if(!q)continue;g.save();g.translate(q[0],q[1]);g.rotate(rot-(e.yaw||0));g.beginPath();g.moveTo(0,0);g.arc(0,0,u*.95,-Math.PI/2-.5,-Math.PI/2+.5);g.closePath();g.fillStyle='rgba(244,234,216,.38)';g.fill();g.beginPath();g.arc(0,0,u*.27,0,7);g.fillStyle=C.red;g.strokeStyle=C.paper;g.lineWidth=u*.09;g.fill();g.stroke();g.restore()}
  for(const o of ctx.story?.objectives||[]){if(o.state!=='active'||typeof o.pos?.x!=='number')continue;const q=place(o.pos,true);g.save();g.translate(q[0],q[1]);const s=u*(o.optional?.38:.55);g.scale(s,s);g.fillStyle=o.optional?C.ice:C.saffron;g.strokeStyle=C.ink;g.lineWidth=.32;g.stroke(star);g.fill(star);g.restore()}}
 function drawMini(u){const{g,s,w}=mini,P=ctx.player,k=w/2/span,yaw=P.yaw;g.setTransform(s,0,0,s,w/2*s,w/2*s);g.clearRect(-w,-w,w*2,w*2);g.save();g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,r=w/2*1.0823;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.clip();g.fillStyle='#2a211c';g.fillRect(-w,-w,w*2,w*2);
  g.rotate(yaw);g.drawImage(base,-(P.pos.x+HALF)*k,-(P.pos.z+HALF)*k,HALF*2*k,HALF*2*k);g.rotate(-yaw);dots(g,k,u,yaw,P.pos.x,P.pos.z,w/2-u*.75);
  g.restore();arrow(g,u*.5);const nx=Math.sin(yaw)*(w/2-u*.62),ny=-Math.cos(yaw)*(w/2-u*.62);g.beginPath();g.arc(nx,ny,u*.52,0,7);g.fillStyle=C.ink;g.fill();g.fillStyle=C.paper;g.font=`700 ${u*.72}px ${getFont()}`;g.textAlign='center';g.textBaseline='middle';g.fillText('N',nx,ny+u*.04)}
 let font='';const getFont=()=>font||(font=getComputedStyle(root).fontFamily);
 const VIEW={x:-40,z:-2,w:300,h:290};
 function drawBig(u){const{g,s,w,h:hh}=big,k=Math.max(w/VIEW.w,hh/VIEW.h),P=ctx.player;g.setTransform(s,0,0,s,w/2*s,hh/2*s);g.drawImage(base,-(VIEW.x+HALF)*k,-(VIEW.z+HALF)*k,HALF*2*k,HALF*2*k);
  g.font=`600 ${u*.86}px ${getFont()}`;g.textAlign='center';g.lineJoin='round';for(const[t,x,z]of LABELS){const X=(x-VIEW.x)*k,Y=(z-VIEW.z)*k;g.strokeStyle='rgba(15,10,8,.85)';g.lineWidth=u*.26;g.strokeText(t,X,Y);g.fillStyle=C.paper;g.fillText(t,X,Y)}
  dots(g,k,u*1.15,0,VIEW.x,VIEW.z,1e4);g.save();g.translate((P.pos.x-VIEW.x)*k,(P.pos.z-VIEW.z)*k);g.rotate(-P.yaw);arrow(g,u*.75);g.restore()}
 let u=16;return{el:mm,get open(){return open},toggle(v=!open){if(v!==open)ctx.audio?.play?.('ui_page');open=v;cls(bm,'on',open);acc=1},fit(r){u=r;mini.fit(Math.round(10.4*u),Math.round(10.4*u));const hh=Math.min(innerHeight-15.2*u,48*u); // leaves room for subtitles underneath
  const W=Math.round(Math.min(hh*1.32,innerWidth*.6)),Y=Math.round(hh),pad=Math.round(u),bar=Math.round(2.9*u);big.fit(W,Y);bm.style.setProperty('--pad',pad+'px');bm.style.setProperty('--bar',bar+'px');bm.style.left=Math.round((innerWidth-W)/2)-pad+'px';bm.style.top=Math.max(Math.round(1.6*u),Math.round((innerHeight-Y)/2)-bar-Math.round(3*u))+'px';font='';acc=1},
  update(dt){acc+=dt;if(acc<(open?.05:.032))return;acc=0;if(open)drawBig(u);else drawMini(u)}}}

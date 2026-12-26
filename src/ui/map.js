// Minimap and full map, drawn once from the real footprints and then only rotated and blitted.
// A map is one or more sheets {title:[en,ka],half,at:[x,z],view:{x,z,w,h},labels:[[text,x,z]],keys:[css class],draw(g,X,Z,px),when(pos),known()}. The first whose `when` holds is shown;
// while `known` is false the player has not found it yet and sees none. A world of its own (test worlds, the bunker) brings world.sheets; without them it has no map at all.
import{h,surface,cls}from'./dom.js';import{C,starPoints}from'./ornament.js';
import{MAP}from'../world/maps/index.js';
const PX=screen.height*(devicePixelRatio||1)>1200?5:3.2; // metres each side, baked pixels per metre
const BATH=/bath|abano|აბანო/i,HOLY=/church|cathedral|mosque|synagogue|monastery|sioni|metekhi/i;
const ROADW={primary:11,secondary:9,tertiary:7,residential:5.5,unclassified:5.5,pedestrian:5,living_street:5,service:3.6,footway:2,path:1.6,steps:2.4,track:2.2,cycleway:1.8};
function bake(S){const c=document.createElement('canvas');c.width=c.height=S.half*2*PX;const g=c.getContext('2d'),X=v=>(v-S.at[0]+S.half)*PX,Z=v=>(v-S.at[1]+S.half)*PX;g.fillStyle='#2a211c';g.fillRect(0,0,c.width,c.height);g.lineJoin=g.lineCap='round';S.draw(g,X,Z,PX);return c}
export const town=(geo,HALF,CX,CZ)=>(g,X,Z)=>{
 const trace=(p,close)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));if(close)g.closePath()},near=p=>p.some(q=>Math.abs(q[0]-CX)<HALF+20&&Math.abs(q[1]-CZ)<HALF+20);
 for(const a of geo.green||[])if(a.area&&a.pts.length>2){trace(a.pts,1);g.fillStyle='#2f3d2c';g.fill()}
 for(const w of geo.water||[]){if(w.area){trace(w.pts,1);g.fillStyle='#1b6d7c';g.fill()}else{trace(w.pts);g.strokeStyle='#1b6d7c';g.lineWidth=4*PX;g.stroke()}}
 for(const r of[...geo.roads||[],...MAP.roads||[]]){if(!near(r.pts))continue;trace(r.pts);g.strokeStyle=r.cls==='steps'?'#c08a4e':'#77665a';g.lineWidth=(ROADW[r.cls]||4)*PX*.8;if(r.cls==='steps')g.setLineDash([2.4*PX,1.6*PX]);g.lineCap=r.cls==='steps'?'butt':'round';g.stroke();g.setLineDash([])}
 for(const b of geo.buildings||[]){if(!near(b.poly))continue;trace(b.poly,1);const n=b.name||'';g.fillStyle=BATH.test(n)?C.tile:HOLY.test(n)?'#e9d9b8':'#b9684a';g.fill();g.strokeStyle='#1a1310';g.lineWidth=1.2;g.stroke()}}
export async function createMap(ctx,root){
 let sheets=ctx.world?.sheets;if(!sheets&&ctx.world?.MAP){let geo;try{geo=await(await fetch('src/world/geo-data.json')).json()}catch{geo={}}const at=MAP.mapAt||[0,0];
  sheets=[{title:MAP.title,half:MAP.mapHalf,at,view:MAP.mapView,labels:MAP.labels,keys:MAP.id==='abanotubani'?['bath','holy','step']:['holy','step'],draw:town(geo,MAP.mapHalf,...at)}]}
 sheets||=[];for(const s of sheets)if(!s.when&&!s.known)s.base=bake(s); // the others are drawn when first needed
 let sheet=null;const mini=surface('mini'),big=surface('big'),star=new Path2D('M'+starPoints(1,0).split(' ').join('L')+'Z');
 const mm=h('div',{class:'minimap'},mini.c,h('i',{class:'rim'}));let name,nameKa;const keys={},key=(k,t)=>keys[k]=h('span',{},h('i',{class:'k '+k}),t),bm=h('div',{class:'bigmap'},h('header',{},name=h('b',{}),nameKa=h('span',{class:'ka',lang:'ka'}),h('span',{class:'close'},h('kbd',{},'M'),' Close')),big.c,
  h('footer',{},key('bath','Baths'),key('holy','Places of worship'),key('goal','Objective'),key('foe','Tagged soldier'),key('step','Stairs')));root.append(mm,bm);
 let acc=1,open=false,span=55;
 function pick(){const s=sheets.find(q=>(!q.when||q.when(ctx.player.pos))&&(!q.known||q.known()))||null;if(s===sheet)return s;sheet=s;mm.style.display=s?'':'none';if(!s){if(open){open=false;cls(bm,'on',false)}return s}s.base||=bake(s);name.textContent=s.title[0];nameKa.textContent=s.title[1];for(const k of['bath','holy','step'])keys[k].style.display=(s.keys||[]).includes(k)?'':'none';span=s.span||55;return s}
 const arrow=(g,s)=>{g.beginPath();g.moveTo(0,-s);g.lineTo(s*.72,s*.8);g.lineTo(0,s*.42);g.lineTo(-s*.72,s*.8);g.closePath();g.fillStyle=C.paper;g.strokeStyle=C.ink;g.lineWidth=s*.24;g.stroke();g.fill()};
 // rot: map rotation; k: screen px per metre; cx,cz: world centre
 function dots(g,k,u,rot,cx,cz,edge){const co=Math.cos(rot),si=Math.sin(rot),place=(p,cl)=>{const x=(p.x-cx)*k,y=(p.z-cz)*k;let a=x*co-y*si,b=x*si+y*co;const l=Math.hypot(a,b);if(l>edge){if(!cl)return null;a*=edge/l;b*=edge/l}return[a,b]};
  for(const e of ctx.ai?.enemies||[]){if(!e.alive||!e.tagged)continue;const q=place(e.pos);if(!q)continue;g.save();g.translate(q[0],q[1]);g.rotate(rot-(e.yaw||0));g.beginPath();g.moveTo(0,0);g.arc(0,0,u*.95,-Math.PI/2-.5,-Math.PI/2+.5);g.closePath();g.fillStyle='rgba(244,234,216,.38)';g.fill();g.beginPath();g.arc(0,0,u*.27,0,7);g.fillStyle=C.red;g.strokeStyle=C.paper;g.lineWidth=u*.09;g.fill();g.stroke();g.restore()}
  for(const o of ctx.story?.objectives||[]){if(o.state!=='active'||typeof o.pos?.x!=='number')continue;const q=place(o.pos,true);g.save();g.translate(q[0],q[1]);const s=u*(o.optional?.38:.55);g.scale(s,s);g.fillStyle=o.optional?C.ice:C.saffron;g.strokeStyle=C.ink;g.lineWidth=.32;g.stroke(star);g.fill(star);g.restore()}}
 function drawMini(u){const{g,s,w}=mini,P=ctx.player,k=w/2/span,yaw=P.yaw;g.setTransform(s,0,0,s,w/2*s,w/2*s);g.clearRect(-w,-w,w*2,w*2);g.save();g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,r=w/2*1.0823;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.clip();g.fillStyle='#2a211c';g.fillRect(-w,-w,w*2,w*2);
  g.rotate(yaw);g.drawImage(sheet.base,-(P.pos.x-sheet.at[0]+sheet.half)*k,-(P.pos.z-sheet.at[1]+sheet.half)*k,sheet.half*2*k,sheet.half*2*k);g.rotate(-yaw);dots(g,k,u,yaw,P.pos.x,P.pos.z,w/2-u*.75);
  g.restore();arrow(g,u*.5);const nx=Math.sin(yaw)*(w/2-u*.62),ny=-Math.cos(yaw)*(w/2-u*.62);g.beginPath();g.arc(nx,ny,u*.52,0,7);g.fillStyle=C.ink;g.fill();g.fillStyle=C.paper;g.font=`700 ${u*.72}px ${getFont()}`;g.textAlign='center';g.textBaseline='middle';g.fillText('N',nx,ny+u*.04)}
 let font='';const getFont=()=>font||(font=getComputedStyle(root).fontFamily);
 function drawBig(u){const VIEW=sheet.view,{g,s,w,h:hh}=big,k=Math.max(w/VIEW.w,hh/VIEW.h),P=ctx.player;g.setTransform(s,0,0,s,w/2*s,hh/2*s);g.fillStyle='#2a211c';g.fillRect(-w,-hh,w*2,hh*2);g.drawImage(sheet.base,-(VIEW.x-sheet.at[0]+sheet.half)*k,-(VIEW.z-sheet.at[1]+sheet.half)*k,sheet.half*2*k,sheet.half*2*k);
  g.font=`600 ${u*.86}px ${getFont()}`;g.textAlign='center';g.lineJoin='round';for(const[t,x,z]of sheet.labels||[]){const X=(x-VIEW.x)*k,Y=(z-VIEW.z)*k;g.strokeStyle='rgba(15,10,8,.85)';g.lineWidth=u*.26;g.strokeText(t,X,Y);g.fillStyle=C.paper;g.fillText(t,X,Y)}
  dots(g,k,u*1.15,0,VIEW.x,VIEW.z,1e4);g.save();g.translate((P.pos.x-VIEW.x)*k,(P.pos.z-VIEW.z)*k);g.rotate(-P.yaw);arrow(g,u*.75);g.restore()}
 let u=16;return{el:mm,get open(){return open},toggle(v=!open){if(v&&!pick())return;if(v!==open)ctx.audio?.play?.('ui_page');open=v;cls(bm,'on',open);acc=1},fit(r){u=r;mini.fit(Math.round(10.4*u),Math.round(10.4*u));const hh=Math.min(innerHeight-15.2*u,48*u); // leaves room for subtitles underneath
  const W=Math.round(Math.min(hh*1.32,innerWidth*.6)),Y=Math.round(hh),pad=Math.round(u),bar=Math.round(2.9*u);big.fit(W,Y);bm.style.setProperty('--pad',pad+'px');bm.style.setProperty('--bar',bar+'px');bm.style.left=Math.round((innerWidth-W)/2)-pad+'px';bm.style.top=Math.max(Math.round(1.6*u),Math.round((innerHeight-Y)/2)-bar-Math.round(3*u))+'px';font='';acc=1},
  update(dt){acc+=dt;if(acc<(open?.05:.032))return;acc=0;if(!pick())return;if(open)drawBig(u);else drawMini(u)}}}

// Weigh recorder, printed strip and north platform inspection switches.
// One lazily painted sheet. All labels use the same coach order in both directions.
import * as T from 'three';
import {goodsBatch} from './goods-batch.js';

const marks=['CIRCLE','TRIANGLE','SQUARE'],colors=['#ffcc49','#ff682d','#72d5ff'];
const ink='#102229',paper='#f2e7c6',red='#a22821',green='#a6eac8';
function draw(c,s){
 const rect=(col,...p)=>{c.fillStyle=col;c.fillRect(...p)};
 const text=(str,x,y,size,w,col=paper)=>{
  c.fillStyle=col;c.font='bold '+size+'px "Warm Sans",sans-serif';
  c.textAlign='center';c.fillText(str,x,y,w)
 };
 function symbol(x,y,i,r){
  c.fillStyle=colors[i];c.beginPath();
  if(!i)c.arc(x,y,r,0,Math.PI*2);
  else if(i===1){c.moveTo(x,y-r);c.lineTo(x+r,y+r);c.lineTo(x-r,y+r)}
  else c.rect(x-r,y-r,2*r,2*r);
  c.fill()
 }
 const done=s.outcome==='inspection',choice=done?s.trace.findIndex(w=>w>18):-1;
 const ready=s.trace.every(Boolean);
 rect(ink,0,0,1024,512);
 text(done?'INSPECTION ORDER':ready?'PASS COMPLETE':s.armed?'●   RECORDING':'WEIGH OFFICE',256,54,42,456,done?colors[0]:green);
 rect('#466467',19,71,474,2);
 for(let i=0;i<3;i++){
  const x=100+156*i,w=s.trace[i];
  symbol(x,112,i,26);
  text(marks[i],x,170,24,142);
  for(let j=0;j<6;j++)rect('#214246',x-68,194+30*j,136,2);
  rect('#9ca49b',x-69,254,138,3);
  if(w){
   rect(colors[i],x-29,344-w*5,58,w*5);
   rect(ink,x-18,346-w*5,36,3)
  }
  text(w?w+' t':'—',x,404,45,143,w>18?colors[0]:paper)
 }
 rect(paper,17,427,478,65);
 text(done?marks[choice]+'   /   INSPECT':'DECLARED   18  /  18  /  18 t',256,472,32,451,done?red:ink);
 // North wall. The disputed declaration is crossed out only after acceptance.
 rect(paper,518,5,501,137);
 text('ГРАНИТ   /   EMPTY',768,53,37,477,ink);
 text('18 t        18 t        18 t',768,113,43,461,ink);
 if(done){
  rect(red,534,94,469,7);rect(red,552,14,433,53);
  text('INSPECT   /   '+marks[choice],768,54,34,406,paper)
 }
 for(let i=0;i<3;i++){
  const x=597+170*i;
  rect(choice===i?red:'#263c43',x-78,154,158,184);
  symbol(x,216,i,45);
  text(marks[i],x,308,27,146)
 }
 rect(paper,517,350,503,158);
 text('M1    /    038    •    t',768,400,32,435,ink);
 rect(ink,543,415,451,3);
 for(let i=0;i<3;i++)text(marks[i]+' '+(s.trace[i]||'–'),597+i*170,469,23,151,ink)
}
function build(g,points){
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
 const ctx=sheet.getContext('2d'),map=new T.CanvasTexture(sheet);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const parts=goodsBatch(false),labels=goodsBatch(false),slip=goodsBatch(false);
 const {scale,printer,buttons}=points;
 const metal=0x30494e,brass=0xbba166,dark=0x122129;
 function label(p,dy,dz,w,h,x,y,sx,sy,batch=labels,tilt=0){
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,(x+uv.getX(i)*sx)/1024,1-(y+(1-uv.getY(i))*sy)/512);
  batch.add(geo,p.x,p.y+dy,p.z+dz,0xffffff,tilt,0,0,true)
 }
 parts.box(scale.x,scale.y+1.189,scale.z+.049,1.534,1.476,.098,dark);
 parts.box(scale.x,scale.y+1.189,scale.z+.096,1.454,1.42,.035,brass);
 label(scale,1.19,.119,1.402,1.366,3,3,506,506);
 for(let i=0;i<3;i++){
  const p=buttons[i];
  parts.box(p.x,p.y+1.22,p.z-.134,.79,1.19,.292,metal);
  parts.box(p.x,p.y+1.22,p.z+.021,.73,1.12,.042,dark);
  label(p,1.392,.048,.647,.746,519+i*170,154,157,182);
  parts.add(new T.CylinderGeometry(.121,.121,.082,12),p.x,p.y+.822,p.z+.081,brass,Math.PI/2);
  parts.add(new T.CylinderGeometry(.086,.086,.073,12),p.x,p.y+.822,p.z+.136,colors[i],Math.PI/2)
 }
 const mid=buttons[1];
 parts.box(mid.x,mid.y+2.243,mid.z-.12,2.64,.777,.28,dark);
 label(mid,2.24,.03,2.542,.702,518,6,499,135);
 const {x,y,z}=printer;
 parts.box(x,y+1.135,z-.085,.94,.27,.403,metal);
 parts.box(x,y+1.194,z+.12,.806,.065,.028,dark);
 for(const k of [-1,1])parts.box(x+.414*k,y+1.29,z-.089,.04,.05,.34,brass);
 parts.box(x-.594,y+1.029,z,.197,.058,.3,0xe7dcbe,0,.13);
 label(printer,1.121,.239,.711,.301,518,350,499,157,slip,-.974);
 const root=new T.Group(),flat=new T.MeshBasicMaterial({map,toneMapped:false});
 const paint=new T.MeshBasicMaterial({vertexColors:true});
 const ticket=new T.Mesh(slip.finish(),flat);
 root.name='Count • inspection and weigh recorder';
 root.add(new T.Mesh(parts.finish(),paint),new T.Mesh(labels.finish(),flat),ticket);
 g.scene.add(root);
 let stamp;
 return {
  refresh(s){
   const key=[s.armed,s.printed,s.outcome,...s.trace].join('/');
   if(stamp===key)return;
   stamp=key;draw(ctx,s);map.needsUpdate=true;
   ticket.visible=!s.printed&&s.trace.every(Boolean)
  },
  dispose(){
   root.removeFromParent();
   for(const m of root.children)m.geometry.dispose();
   flat.dispose();paint.dispose();map.dispose()
  }
 }
}
export function lineTrace(g,line,s,points){
 const rail=line.at(0,0,0);
 let set;
 function dispose(){set?.dispose();set=null}
 function update(){
  const p=g.player?.pos;
  // The visit controller can remain active elsewhere in the city. Use the
  // same railhead and 5.6 m ceiling as the built passage.
  const local=!g.simOnly&&globalThis.document&&g.scene&&g.city?.underLine?.active&&p&&
   Math.abs(p.x-rail.x)<=100&&Math.abs(p.z-rail.z)<=30&&p.y<rail.y+5.6;
  if(!local){if(set)dispose();return}
  set??=build(g,points);set.refresh(s)
 }
 return {update,restore:dispose,dispose}
}

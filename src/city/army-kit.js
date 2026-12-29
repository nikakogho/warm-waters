// What a checkpoint is made of that the scans do not have: the sign over the road, the hut, the arms, notices and flags.
// Everything is instanced over all places at once: eleven draw calls for the whole city, one shared canvas for the prints.
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {LEG} from './army-sites.js';
import {L} from '../world/textures.js';
import {dynamicGeometry} from '../vehicles/fleet.js';

const build=fn=>{const b=new Batch({chunk:0});fn(b);return dynamicGeometry(b)};
const GREEN=0x59604a,IRON=0x3a423c,CREAM=0xe9e1ca,RED=0xb23426,both=[-1,1];
export const BOARD=[15.4,1.62,4.72];        // width, height, underside of the sign over the road
export const ARM=7.1;

function print(c){
 const p=c.getContext('2d');
 const text=(s,x,y,size,color,w,o={})=>{p.fillStyle=color;p.textAlign=o.left?'left':'center';p.textBaseline='middle';p.font=(o.weight||'bold')+' '+size+'px "Noto Sans Georgian","Noto Sans",sans-serif';p.fillText(s,x,y,w)};
 const flag=(x,y,w,h)=>['#f4f4f0','#1f3f94','#c3271f'].forEach((q,i)=>{p.fillStyle=q;p.fillRect(x,y+i*h/3,w,h/3+1)});
 // 0: over the road, occupied
 p.fillStyle='#e9e1ca';p.fillRect(0,0,2048,216);p.fillStyle='#8f2a20';p.fillRect(8,8,2032,200);
 flag(36,38,210,140);
 text('СТОП · КОНТРОЛЬ',1130,76,104,'#fff4dd',1560);text('ПРЕДЪЯВИТЕ ДОКУМЕНТЫ  ·  4-я БРИГАДА «ГРАНИТ»  ·  г. ТИФЛИС',1130,165,50,'#f3dcb4',1640);
 // 1: the same board in a free district: a bed sheet over it, painted by hand
 p.fillStyle='#8f2a20';p.fillRect(0,216,2048,216);p.fillStyle='#f3efe2';p.beginPath();p.moveTo(26,230);p.lineTo(2024,224);p.lineTo(2030,420);p.lineTo(18,426);p.fill();
 p.strokeStyle='#d6cfbb';p.lineWidth=5;for(const x of [480,1010,1540]){p.beginPath();p.moveTo(x,228);p.lineTo(x+9,422);p.stroke()}
 text('თავისუფალი თბილისი',1024,292,112,'#b7202a',1840);text('გზა ღიაა  ·  ჩაი უფასოა',1024,384,54,'#2b2f33',1500);
 // 2: ahead of the checkpoint
 const sign=(x,y)=>{p.fillStyle='#e9e1ca';p.fillRect(x,y,340,460);p.fillStyle='#b23426';p.beginPath();p.arc(x+170,y+160,140,0,7);p.fill();p.fillStyle='#f7f3e6';p.beginPath();p.arc(x+170,y+160,106,0,7);p.fill();text('40',x+170,y+168,128,'#1c1e1b',190);text('КПП 60 м',x+170,y+352,68,'#1c1e1b',310);text('ПРИГОТОВИТЬ',x+170,y+402,36,'#1c1e1b',310);text('ДОКУМЕНТЫ',x+170,y+438,36,'#1c1e1b',310)};
 sign(0,440);
 // 3: notice under the street lamps
 p.fillStyle='#efe8d2';p.fillRect(350,440,330,460);p.fillStyle='#8f2a20';p.fillRect(350,440,330,92);text('ПРИКАЗ',515,488,62,'#fff4dd',300);
 text('КОМЕНДАНТСКИЙ',515,574,38,'#1c1e1b',310);text('ЧАС',515,622,52,'#1c1e1b',300);text('19:30 — 06:00',515,688,48,'#b23426',310);p.fillStyle='#77705f';for(let i=0;i<4;i++)p.fillRect(382,736+i*24,266-(i===3?110:0),6);text('Комендант г. Тифлиса',515,868,28,'#1c1e1b',300,{weight:'normal'});
 // 4: the same frame afterwards
 p.fillStyle='#f6f2e4';p.fillRect(700,440,330,460);p.fillStyle='#b7202a';p.fillRect(847,456,36,250);p.fillRect(716,563,298,36);
 for(const [x,y] of [[780,508],[950,508],[780,652],[950,652]]){p.fillRect(x-22,y-6,44,12);p.fillRect(x-6,y-22,12,44)}
 text('სახლში ვართ',865,762,46,'#1c1e1b',310);text('სუფრა · კვირას',865,822,38,'#1c1e1b',310);text('ყველა მოდის',865,870,36,'#b7202a',310);
 // 5: on the hut, in the days of tea
 p.fillStyle='#e6c75f';p.fillRect(1050,440,420,240);text('ჩაი',1260,530,120,'#7a2418',380);text('შაქარი თქვენი',1260,634,42,'#3a2a1a',380);
 // 6: on the hut, in the days of papers
 p.fillStyle='#e9e1ca';p.fillRect(1050,690,420,210);p.fillStyle='#8f2a20';p.fillRect(1062,702,396,186);text('КПП',1260,770,104,'#fff4dd',360);text('ПРОПУСКА',1260,850,46,'#fff4dd',360);
}
const CELL=[[0,0,2048,216],[0,216,2048,216],[0,440,340,460],[350,440,330,460],[700,440,330,460],[1050,440,420,240],[1050,690,420,210]];
// a printed sheet facing +Z, seen from the front only
function sheet(i,w,h,x=0,y=0,z=0,ry=0){
 const g=new T.PlaneGeometry(w,h),[a,b,c,d]=CELL[i],uv=g.attributes.uv;
 for(let k=0;k<uv.count;k++)uv.setXY(k,(a+uv.getX(k)*c)/2048,1-(b+(1-uv.getY(k))*d)/1024);
 return g.rotateY(ry).translate(x,y,z)
}
function join(list){
 const g=new T.BufferGeometry(),index=[];let n=0;
 for(const k of ['position','normal','uv'])g.setAttribute(k,new T.Float32BufferAttribute(list.flatMap(q=>[...q.attributes[k].array]),list[0].attributes[k].itemSize));
 for(const q of list){index.push(...[...q.index.array].map(i=>i+n));n+=q.attributes.position.count}
 g.setIndex(index);return g
}

function frame(B){
 const [w,h,y]=BOARD;
 for(const e of both){
  B.box(e*LEG,-.3,0,.24,y+h+1.5,.24,L.metal,GREEN);B.box(e*LEG,-.1,0,.5,.45,.5,L.concrete,0x9c9484);
  B.beam([e*LEG,y-.9,0],[e*7.7,y+.05,0],.1,.1,L.metal,GREEN);
  // loudspeakers, one towards each approach
  for(const f of both){B.box(e*LEG,3.55,f*.22,.12,.12,.3,L.metal,IRON);B.at(e*LEG,3.6,f*.36,f>0?0:Math.PI,()=>{for(let i=0;i<8;i++){const a=i*Math.PI/4,b=a+Math.PI/4,k=(t,r,z)=>[Math.cos(t)*r,Math.sin(t)*r,z];B.quad(k(a,.09,0),k(b,.09,0),k(b,.3,.42),k(a,.3,.42),L.metal,0x8d9180);B.quad(k(b,.09,.02),k(a,.09,.02),k(a,.29,.42),k(b,.29,.42),L.metal,0x4c5147)}})}
  // the arm turns on this post
  B.box(e*7.8,-.2,0,.3,1.3,.3,L.metal,0x8a8a80);B.box(e*7.8,1.1,0,.36,.14,.36,L.metal,RED)
 }
 for(const v of [y+.08,y+h-.08])B.box(0,v-.06,0,LEG*2,.13,.15,L.metal,GREEN);
 for(let i=-4;i<=4;i++)B.box(i*2.2,y,0,.09,h,.1,L.metal,GREEN);
 // the back of the boards
 B.box(0,y+.03,0,w+.1,h-.06,.05,L.metal,IRON)
}
function hut(B){
 B.box(0,-.25,0,1.75,.35,1.75,L.concrete,0x9c9484);
 B.box(0,.1,0,1.5,.95,1.5,L.metal,GREEN);
 for(const x of both)for(const z of both)B.box(x*.7,1.05,z*.7,.12,1.15,.12,L.metal,GREEN);
 B.box(0,1.05,0,1.3,1.1,1.3,L.metal,0x232a2c);
 for(const [x,z,w,d] of [[0,.66,1.3,.03],[0,-.66,1.3,.03],[.66,0,.03,1.3],[-.66,0,.03,1.3]])B.box(x,1.12,z,w,.96,d,L.metal,0x7e99a0);
 B.box(0,2.18,0,2,.1,2,L.metal,IRON);B.box(0,2.28,0,1.5,.12,1.5,L.metal,GREEN);
 for(let i=0;i<5;i++)B.box(-.6+i*.3,.12,.765,.15,.3,.02,L.metal,i%2?CREAM:RED)
}
// from its pivot towards the middle of the road, +X
function arm(B){
 const n=9;for(let i=0;i<n;i++)B.box((i+.5)*ARM/n,-.075,0,ARM/n,.15,.07,L.metal,i%2?CREAM:RED,{skip:''});
 B.box(-.42,-.2,0,.55,.4,.22,L.metal,0x4c5147,{skip:''});
 B.cyl(ARM*.55,.0,0,.24,.05,12,L.metal,RED);B.box(ARM-.2,-.45,0,.05,.4,.05,L.metal,IRON,{skip:''})
}
const time={value:0};
// the cloth of world/interact.js, for many at once
function cloth(map){
 const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.9});
 m.customProgramCacheKey=()=>'street-flag';
 m.onBeforeCompile=s=>{s.uniforms.uTime=time;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
float fw=transformed.x/2.7,fp=instanceMatrix[3].x+instanceMatrix[3].z;
transformed.z+=fw*(.32*sin(transformed.x*2.4-uTime*5.+fp)+.12*sin(transformed.x*5.+transformed.y*2.-uTime*8.+fp));transformed.y-=fw*fw*.25;`)};
 return m
}
function banner(draw){const c=document.createElement('canvas');c.width=384;c.height=256;draw(c.getContext('2d'));return c}
const russia=p=>['#f4f4f0','#1f3f94','#c3271f'].forEach((q,k)=>{p.fillStyle=q;p.fillRect(0,k*85.4,384,86)});
const georgia=p=>{p.fillStyle='#f6f3ea';p.fillRect(0,0,384,256);p.fillStyle='#c8202a';p.fillRect(166,0,52,256);p.fillRect(0,102,384,52);for(const x of [83,301])for(const y of [51,205]){p.fillRect(x-30,y-8,60,16);p.fillRect(x-8,y-30,16,60)}};

export function armyKit(scene,{gates,lamps}){
 const tex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 const page=document.createElement('canvas');page.width=2048;page.height=1024;print(page);
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.78}),paper=new T.MeshStandardMaterial({map:tex(page),roughness:.85});
 const flagShape=new T.PlaneGeometry(2.7,1.8,10,4).translate(1.35,0,0),[w,h,y]=BOARD;
 const over=i=>join([sheet(i,w,h-.12,0,y+h/2,.09),sheet(i,w,h-.12,0,y+h/2,-.09,Math.PI)]);
 const onHut=i=>join([sheet(i,1.1,i===5?.63:.55,0,2.62,.1),sheet(i,1.1,i===5?.63:.55,0,2.62,-.1,Math.PI)]);
 const pole=build(B=>{B.box(0,0,0,.08,2.2,.08,L.metal,0x8a8a80);B.box(0,1.5,-.03,1.02,1.36,.03,L.metal,IRON)});
 const make=(name,geo,mat,n)=>{const m=new T.InstancedMesh(geo,mat,n);m.name='Army '+name;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.matrixAutoUpdate=false;m.receiveShadow=true;m.raycast=()=>{};
  // one instance far below the street keeps the shader and the buffers ready from the first frame
  m.setMatrixAt(0,NONE);m.count=1;scene.add(m);return m};
 const NONE=new T.Matrix4().makeTranslation(0,-500,0),G=gates.length;
 const s={frame:make('frame',build(frame),paint,G+1),hut:make('hut',build(hut),paint,G+1),arm:make('arm',build(arm),paint,G*2+1),pole:make('sign post',pole,paint,G*2+1),
  boardRu:make('board',over(0),paper,G+1),boardGe:make('free board',over(1),paper,G+1),sign:make('sign',sheet(2,1,1.35,0,2.18,.055),paper,G*2+1),
  order:make('order',sheet(3,.72,1),paper,lamps+1),poster:make('poster',sheet(4,.72,1),paper,lamps+1),
  hutRu:make('hut sign',onHut(6),paper,G+1),hutGe:make('tea sign',onHut(5),paper,G+1),
  ru:make('flag',flagShape,cloth(tex(banner(russia))),lamps+G*2+1),ge:make('free flag',flagShape,cloth(tex(banner(georgia))),lamps+G*2+1)};
 s.frame.castShadow=s.hut.castShadow=true;
 return {
  // {name:[matrix,...]}
  fill(lists){for(const [k,m] of Object.entries(s)){const l=lists[k];if(!l)continue;l.forEach((q,i)=>m.setMatrixAt(i,q));if(!l.length)m.setMatrixAt(0,NONE);m.count=Math.max(1,l.length);m.instanceMatrix.needsUpdate=true}},
  wind(dt){time.value+=dt}
 }
}

// Boards, flags and one list: everything printed at the depots is on one canvas. Russian while they are at work, painted by hand after.
import * as T from 'three';
const W=1024,H=1024;
export const CELL={ru:[0,0,384,256],ge:[384,0,384,256],supply:[0,258,512,170],tower:[512,258,512,170],lockup:[0,430,512,170],reserve:[512,430,512,170],list:[0,602,240,330],home:[242,602,780,170]};
function paint(c){
 const p=c.getContext('2d');
 const rect=(k,x,y,w,h)=>{p.fillStyle=k;p.fillRect(x,y,w,h)};
 const text=(s,x,y,size,color,w,weight='bold')=>{p.fillStyle=color;p.textAlign='center';p.textBaseline='middle';p.font=weight+' '+size+'px "Noto Sans Georgian","Noto Sans",sans-serif';p.fillText(s,x,y,w)};
 ['#f4f4f0','#1f3f94','#c3271f'].forEach((q,i)=>rect(q,0,i*85.4,384,86));
 rect('#f6f3ea',384,0,384,256);rect('#c8202a',550,0,52,256);rect('#c8202a',384,102,384,52);
 for(const x of [467,685])for(const y of [51,205]){rect('#c8202a',x-30,y-8,60,16);rect('#c8202a',x-8,y-30,16,60)}
 const board=([x,y,w,h],color,a,b)=>{rect('#e9e1ca',x,y,w,h);rect(color,x+8,y+8,w-16,h-16);text(a,x+w/2,y+66,58,'#fff4dd',w-50);text(b,x+w/2,y+124,34,'#f3dcb4',w-50)};
 board(CELL.supply,'#8f2a20','СКЛАД БОЕПРИПАСОВ','НЕ КУРИТЬ · СТОЙ, СТРЕЛЯЮ');
 board(CELL.tower,'#33475a','УЗЕЛ СВЯЗИ','НЕ ВЛЕЗАЙ · УБЬЁТ');
 board(CELL.lockup,'#4a4f45','ПУНКТ ЗАДЕРЖАНИЯ','4-я БРИГАДА «ГРАНИТ» · СВИДАНИЙ НЕТ');
 board(CELL.reserve,'#4d5b3a','РЕЗЕРВ · ДЕЖУРНОЕ ОТДЕЛЕНИЕ','ТИХО! ЛЮДИ СПЯТ');
 // the list of names is only lines: nobody should be able to read one
 {const [x,y,w]=CELL.list;rect('#efe8d2',...CELL.list);text('СПИСОК',x+w/2,y+36,38,'#8f2a20',w-30);text('задержанных',x+w/2,y+70,24,'#1c1e1b',w-30);
  for(let i=0;i<9;i++){rect('#4c4a44',x+22,y+104+i*24,110-(i*37)%44,7);rect('#77705f',x+150,y+104+i*24,62-(i*23)%26,7);if(i%4===1)rect('#b23426',x+16,y+106+i*24,204,3)}}
 {const [x,y,w,h]=CELL.home;rect('#f3efe2',x,y,w,h);text('ყველა სახლშია',x+w/2,y+h/2,112,'#b7202a',w-60)}
}
let shared=null;
export function printPaint(){
 if(shared)return shared;
 const c=document.createElement('canvas');c.width=W;c.height=H;paint(c);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 return shared=new T.MeshStandardMaterial({map:t,roughness:.86,side:T.DoubleSide,name:'depot prints'})
}
// Sheets in world coordinates in one geometry. A flag hangs in folds from its pole, x runs away from it
export function printGeometry(list){
 const pos=[],uv=[],index=[];
 for(const {cell,x,y,z,yaw,w,h,flat=false} of list){
  const [a,b,c,d]=CELL[cell],flag=cell==='ru'||cell==='ge',nx=flag?9:1,ny=flag?2:1,s=Math.sin(yaw),k=Math.cos(yaw),n=pos.length/3;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,m=flag?u*w:(u-.5)*w,o=flag?.16*u*Math.sin(u*7.5+v*.7):0,q=v*h-(flag?u*u*.22*h:0);
   if(flat)pos.push(x+m*k+(v-.5)*h*s,y,z-m*s+(v-.5)*h*k);else pos.push(x+m*k+o*s,y+q,z-m*s+o*k);
   uv.push((a+2+u*(c-4))/W,1-(b+2+(flat?v:1-v)*(d-4))/H)
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=n+j*(nx+1)+i,r=q+nx+1;if(flat)index.push(q,r,q+1,q+1,r,r+1);else index.push(q,q+1,r,q+1,r+1,r)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();return g
}

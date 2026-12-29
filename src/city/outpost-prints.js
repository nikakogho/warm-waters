// Boards and flags of the mini outposts, on one canvas: Russian while the men are there, a painted sheet over it afterwards.
import * as T from 'three';
const W=1024,H=512;
const CELL={ru:[0,0,384,256],ge:[384,0,384,256],post:[0,258,512,190],home:[514,258,508,190]};
function paint(c){
 const p=c.getContext('2d'),rect=(k,x,y,w,h)=>{p.fillStyle=k;p.fillRect(x,y,w,h)};
 const text=(s,x,y,size,color,w)=>{p.fillStyle=color;p.textAlign='center';p.textBaseline='middle';p.font='bold '+size+'px "Noto Sans Georgian","Noto Sans",sans-serif';p.fillText(s,x,y,w)};
 ['#f4f4f0','#1f3f94','#c3271f'].forEach((q,i)=>rect(q,0,i*85.4,384,86));
 rect('#f6f3ea',384,0,384,256);rect('#c8202a',550,0,52,256);rect('#c8202a',384,102,384,52);
 for(const x of [467,685])for(const y of [51,205]){rect('#c8202a',x-30,y-8,60,16);rect('#c8202a',x-8,y-30,16,60)}
 {const [x,y,w,h]=CELL.post;rect('#e9e1ca',x,y,w,h);rect('#8f2a20',x+8,y+8,w-16,h-16);text('ПОСТ',x+w/2,y+60,84,'#fff4dd',w-60);text('СТОЙ · ПРОХОД ЗАКРЫТ',x+w/2,y+118,38,'#f3dcb4',w-50);text('4-я БРИГАДА «ГРАНИТ»',x+w/2,y+158,27,'#f3dcb4',w-50)}
 {const [x,y,w,h]=CELL.home;rect('#f3efe2',x,y,w,h);text('ჩვენი ქუჩა',x+w/2,y+72,92,'#b7202a',w-40);text('შემოდით · ჩაი დგას',x+w/2,y+148,42,'#2b2f33',w-60)}
}
const time={value:0};
export const wind=dt=>{time.value+=dt};
let shared=null;
export function printPaint(){
 if(shared)return shared;
 const c=document.createElement('canvas');c.width=W;c.height=H;paint(c);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const board=new T.MeshStandardMaterial({map:t,roughness:.86,side:T.DoubleSide,name:'outpost prints'}),flag=board.clone();
 // x runs from the pole into the wind
 flag.customProgramCacheKey=()=>'outpost-flag';
 flag.onBeforeCompile=s=>{s.uniforms.uTime=time;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
float fw=transformed.x/2.,fp=modelMatrix[3].x+modelMatrix[3].z;
transformed.z+=fw*(.24*sin(transformed.x*2.9-uTime*5.+fp)+.09*sin(transformed.x*6.+transformed.y*2.-uTime*8.+fp));transformed.y-=fw*fw*.2;`)};
 return shared={board,flag}
}
// a sheet facing +z; a flag hangs to the right of its pole, its lower edge at 0
export function sheet(cell,w,h){
 const [a,b,c,d]=CELL[cell],flag=cell==='ru'||cell==='ge',g=new T.PlaneGeometry(w,h,flag?10:1,flag?3:1),uv=g.attributes.uv;
 for(let k=0;k<uv.count;k++)uv.setXY(k,(a+2+uv.getX(k)*(c-4))/W,1-(b+2+(1-uv.getY(k))*(d-4))/H);
 return g.translate(flag?w/2:0,h/2,0)
}

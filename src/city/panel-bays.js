// Closed balcony modules in the backdrop shader's plain trim channel.
// Two 3.2 m storeys remain clear below every stack. No additional draw.
import {bays} from './panel-geometry.js';

export function panelBays(id,i,a,b,count,storeys,positions,vertex,indices,height){
 let slots;
 if(id===65275424&&i===21)slots=[2,5];
 else if(id===190599806&&i===0)slots=[3,8];
 else return;
 const length=Math.hypot(b[0]-a[0],b[2]-a[2]),ux=(b[0]-a[0])/length,uz=(b[2]-a[2])/length;
 const width=length/count;
 for(const column of slots){
  // On a steep terrace omit the whole low bay rather than burying its sill.
  let grade=-Infinity;
  for(const offset of [-1,0,1])for(const d of [0,1.3]){
   const s=(column+offset)*width;
   grade=Math.max(grade,height(a[0]+ux*s-uz*d,a[2]+uz*s+ux*d))
  }
  for(let level=1;level<=storeys-2;level++){
   if(a[1]-level*3.2<grade+2.5)break;
   const first=positions.length/3;
   const variant=(id+column*7+level*5+Math.floor(level/3))%bays.length,bay=bays[variant];
   const tone=(.85+((id+column*7+level*3)%11)*.028)/255;
   for(const [x,y,z,r,g,blue] of bay.v){
    const s=(column+x*.00192)*width,h=a[1]-level*3.2+y*.0032,d=z*.001-.018;
    vertex([a[0]+ux*s-uz*d,h,a[2]+uz*s+ux*d],[r*tone,g*tone,blue*tone],0,0,0,-2)
   }
   for(const v of bay.index)indices.push(first+v)
  }
 }
}

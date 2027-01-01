// The Baths base cuts into a steep botanical hillside. Keep the historic
// lane intact south to z165, then cut just below its rising road, apron and
// pad. Feather the outside of the shelf into the mapped rock. No frame work.
const fade=t=>t*t*(3-2*t);
export function baseGrade(s,x,z,y){
 if(!s||z<=165||Math.abs(x-s.x)>140)return y;
 const [m,n]=s.local(x,z),d=Math.max(Math.abs(m),Math.abs(n));
 // Preserve the original church promontory just outside the eastern
 // corner. The 5 m grid falls sharply into the excavated yard here.
 const ledge=Math.max(0,175-x,270-z,z-285);
 const shoulder=ledge<36&&m< -61.4?fade(ledge/36):1;
 const edge=Math.min(d-62,Math.max(-48-m,m-16,n-72,50-n));
 if(edge<38){
  // Coarse five-metre cells touching the west drain or the front shaft.
  const trench=(Math.abs(m+47)<10&&n>=-35&&n<=42)||
   (m>=-57&&m<=-23&&n>=22&&n<=42)||(Math.abs(m+33)<10&&n>=22&&n<=65);
  const top=s.y-(trench?4.7:.5);
  if(y>top)y-=(y-top)*(1-fade(Math.max(0,edge/38)))*shoulder;
 }
 if(n>60&&Math.abs(m)<17){
  const front=s.z+66*Math.cos(s.yaw);
  const h=39.5+(s.y-40)*Math.min(1,(z-166)/(front-166));
  const width=z>=175?12:4+(z-165)*.8;
  if(Math.abs(m)<width+5)y=Math.min(y,h+(y-h)*fade(Math.max(0,(Math.abs(m)-width)/5)));
 }
 return y;
}

// The ridge triangle grid is coarser than the yards. Keep a cell of
// margin beyond the upper edge before blending back into natural slopes.
export function seatBases(pos,bases){
 for(const s of bases||[]){
  const end=s.local(s.approach.x,s.approach.z)[1];
  for(let i=0;i<pos.length;i+=3){
   const x=pos[i],z=pos[i+2];
   if(Math.abs(x-s.x)>190||Math.abs(z-s.z)>190)continue;
   const [m,n]=s.local(x,z);
   const gap=Math.min(Math.max(Math.abs(m)-56,Math.abs(n)-56),
    Math.max(-42-m,m-10,n-66,56-n),Math.max(Math.abs(m)-6,n-end,66-n));
   if(gap>=90)continue;
   const cap=s.y-2-Math.max(0,s.y-s.approach.y)*Math.min(1,Math.max(0,(n-60)/(end-60)));
   if(pos[i+1]>cap)pos[i+1]=cap+(pos[i+1]-cap)*fade(Math.max(0,(gap-32)/58));
  }
 }
}

// Local +Z faces the pavement. Keep the doorway, roof and walls identical
// between the merged mesh and the static collision/nav bake.
export function roomShell(put){
 put(0,1.32,-1.34,4.86,3.68,.16,'#49332a');
 put(0,3.18,.69,5.04,.2,4.55,'#382f2b');
 put(0,2.78,2.64,4.86,.68,.18,'#3f3229');
 for(const side of [-1,1]){
  put(side*2.33,1.32,.65,.2,3.68,3.98,'#cfad80');
  put(side*1.62,.17,2.59,1.62,1.36,.25,'#51392a');
  for(const x of [.85,2.34])put(side*x,1.65,2.59,.14,1.72,.19,'#412d22');
 }
}
export function shopRoom(box,s){
 roomShell(box);
 const timber='#714526',brass='#e9bc76',dark='#302924',trim=s.color;
 // Pitched battens, wainscot and a brass clock above the clerk.
 for(let k=-10;k<=10;k++)box(.209*k,1.32,-1.255,.015,3.42,.021,'#35231c');
 for(const h of [1.25,2.58])box(0,h,-1.195,4.45,.074,.09,timber);
 box(0,2.17,-1.175,.56,.56,.095,brass);
 box(0,2.17,-1.12,.49,.49,.025,'#fff0cb');
 for(let t=0;t<12;t++)box(.203*Math.sin(t*Math.PI/6),2.17+.203*Math.cos(t*Math.PI/6),-1.096,.018,.035,.012,dark,0,-t*Math.PI/6);

 // Cornice, sign frame and recessed display windows.
 box(0,3.34,.69,5.24,.12,4.75,trim);
 box(0,3.24,2.98,5.1,.055,.08,brass);
 box(0,2.85,2.76,4.64,.79,.1,timber);
 for(const side of [-1,1]){
  box(side*1.62,.86,2.59,1.69,.09,.45,brass);
  box(side*1.62,.42,2.73,1.33,.58,.06,trim);
  for(const j of [-1,0,1])box(side*1.62+j*.37,1.63,2.65,.039,1.56,.05,timber);
  for(const h of [1.85,2.19])box(side*1.62,h,2.65,1.53,.055,.07,timber);
  for(const x of [.83,2.34]){
   box(side*x,1.65,2.7,.1,1.63,.08,trim);
   box(side*x,2.29,2.71,.2,.14,.1,brass)
  }
  // Wall shelves, stock and a pair of hanging pendant shades.
  box(side*2.21,1.1,.7,.06,2.52,3.54,timber);
  for(let j=0;j<3;j++){
   const h=.64+j*.52;
   box(side*2.05,h,.87,.39,.055,2.93,brass);
   for(let k=0;k<8;k++){
    const t=k+3*j+(side+1),height=.14+.055*(t%5);
    const shade=[trim,'#b38551','#e6c997','#984c32','#637057'][t%5];
    box(side*2.04,h+.03+height/2,-.33+k*.346,.24,height,.27,shade);
    box(side*1.91,h+.03+height*.55,-.33+k*.346,.025,.055,.17,'#f8e2bb')
   }
  }
  box(side*1.27,2.83,1.16,.03,.52,.03,dark);
  box(side*1.27,2.57,1.16,.41,.13,.41,trim);
  box(side*1.27,2.48,1.16,.32,.055,.32,'#fff0ad');
  // Each window advertises the goods actually sold inside.
  const x=side*1.62;
  if(s.id==='med'){
   box(x,1.39,2.72,.55,.15,.08,trim);box(x,1.39,2.72,.15,.55,.08,trim)
  }else if(s.id==='bread'){
   for(let i=-2;i<=2;i++)box(x+i*.175,1.17,2.5,.14,.58-.045*Math.abs(i),.13,i%2?brass:'#c67836',.22,-.12*i)
  }else if(s.id==='house'){
   box(x,1.23,2.49,.1,.56,.11,brass,.08,.32);
   box(x+.04,1.05,2.49,.32,.09,.11,brass,.08,.32);
   box(x-.095,1.52,2.49,.28,.19,.13,brass)
  }else{
   box(x,1.06,2.5,.98,.31,.26,trim);
   box(x,1.23,2.5,1.03,.05,.29,brass);
   for(const q of [-1,1])box(x+q*.28,1.08,2.66,.07,.25,.04,dark)
  }
 }
}

// The hands are the last two boxes in the room mesh. Update only these
// vertices, once per city minute while nearby. No additional scene objects.
export function clockHands(box){
 box(0,2.23,-1.083,.022,.12,.016,'#35211c');
 box(0,2.26,-1.065,.015,.18,.013,'#35211c')
}
export function roomClock(geometry){
 const {position,normal}=geometry.attributes,first=position.count-48;
 const xy=position.array.slice(first*3),norm=normal.array.slice(first*3);
 let last=-1;
 return hour=>{
  const minute=Math.floor(hour*60);
  if(last===minute)return;
  last=minute;
  for(let k=0;k<2;k++){
   const a=2*Math.PI*minute/(k?60:720),sn=Math.sin(a),cs=Math.cos(a);
   for(let i=k*24;i<(k+1)*24;i++){
    const x=xy[i*3],y=xy[i*3+1]-2.17,u=norm[i*3],v=norm[i*3+1];
    position.setXY(first+i,x*cs+y*sn,2.17+y*cs-x*sn);
    normal.setXY(first+i,u*cs+v*sn,v*cs-u*sn)
   }
  }
  for(const attr of [position,normal]){
   attr.clearUpdateRanges();attr.addUpdateRange(first*3,144);attr.needsUpdate=true
  }
 }
}

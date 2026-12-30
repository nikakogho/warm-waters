// Keys for driving straight up a base's entrance lane and backing out again, from the car's place alone.
// Shared by the live probe (sent into the page as text) and its CPU check, so keep it self-contained.
export function laneKeys(s,B,{back=false,goal=6.5}={}){
 const [,n]=s.local(B.pos.x,B.pos.z),t=s.at(0,n+(back?7:-7));
 const aside=(t.x-B.pos.x)*B.R.x+(t.z-B.pos.z)*B.R.z,on=[];
 if(aside>.3)on.push('right');else if(aside<-.3)on.push('left');
 const v=back?-B.fwd:B.fwd;
 if(v<goal)on.push(back?'back':'forward');else if(v>goal+1)on.push(back?'forward':'back');
 return on
}

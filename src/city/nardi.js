// Short Nardi race. Each player has already borne off nine stones.
// Indices are pips from home. Opponents occupy separate home boards.
export const startRace=()=>[0,1,1,0,2,0,2];
export const count=a=>a.reduce((n,v)=>n+v,0);
export const roll=(random=Math.random)=>{
 const die=()=>1+Math.floor(random()*6),a=die(),b=die();
 return a===b?[a,a,a,a]:[a,b]
};
export function plays(board,dice){
 const options=[];
 for(const die of new Set(dice)){
  for(let from=1;from<=6;from++){
   if(!board[from]||(die>from&&board.slice(from+1).some(Boolean)))continue;
   const next=board.slice(),to=Math.max(0,from-die);
   next[from]--;if(to)next[to]++;
   const left=dice.slice();left.splice(left.indexOf(die),1);
   const rest=plays(next,left);
   options.push({die,from,to,next,left,used:1+(rest[0]?.used||0)})
  }
 }
 const max=Math.max(0,...options.map(m=>m.used));
 const high=Math.max(0,...options.map(m=>m.die));
 return options.filter(m=>m.used===max&&(max>1||m.die===high))
}
export function opponent(board,dice){
 // Prefer bearing off, then leave fewer gaps and fewer high stacks.
 const cost=b=>count(b)*10+b.reduce((n,v,i)=>n+v*i+Math.max(0,v-2),0);
 let best=null;
 for(const move of plays(board,dice)){
  const end=opponent(move.next,move.left);
  if(!best||cost(end)<cost(best))best=end
 }
 return best||board
}

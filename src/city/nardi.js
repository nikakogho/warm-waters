// Each side counts its own pips down toward zero. Point 25 is the bar.
// The six-stone race uses these same rules without any contact.
export const count=a=>a.reduce((n,v)=>n+v,0);
export const startRace=()=>[0,1,1,0,2,0,2];
export function startBoard(full){
 const board=Array(26).fill(0);
 if(full){board[6]=board[13]=5;board[8]=3;board[24]=2}
 else board.splice(0,7,...startRace());
 return board
}
export const roll=(random=Math.random)=>{
 const die=()=>1+Math.floor(random()*6),a=die(),b=die();
 return a===b?[a,a,a,a]:[a,b]
};
export function plays(board,dice,other=[]){
 if(!dice.length)return [];
 const options=[];
 const last=board.findLastIndex(Boolean);
 for(const die of new Set(dice)){
  for(let from=board[25]?25:1;from<=last;from++){
   if(!board[from])continue;
   const to=Math.max(0,from-die);
   if(!to&&(last>6||die>from&&last>from))continue;
   if(to&&other[25-to]>=2)continue;
   const next=board.slice();next[from]--;if(to)next[to]++;
   const hit=to>0&&other[25-to]===1,rival=hit?other.slice():other;
   if(hit){rival[25-to]=0;rival[25]++}
   const left=dice.slice();left.splice(left.indexOf(die),1);
   const rest=plays(next,left,rival);
   options.push({die,from,to,next,left,hit,rival,used:1+(rest[0]?.used||0)})
  }
 }
 const max=Math.max(0,...options.map(m=>m.used));
 const high=Math.max(0,...options.map(m=>m.die));
 return options.filter(m=>m.used===max&&(max>1||m.die===high))
}
export function choose(options){
 const score=m=>8*+m.hit+10*+!m.to+3*(m.next[m.to]===2)-2*(m.next[m.from]===1)-2*(m.next[m.to]>3)+m.from/10;
 return options.reduce((best,m)=>score(m)>score(best)?m:best)
}
export function opponent(board,dice){
 const options=plays(board,dice);
 if(!options.length)return board;
 const m=choose(options);
 return opponent(m.next,m.left)
}
export function start(full=false){
 return {full,you:startBoard(full),vano:startBoard(full),dice:roll(),turn:'you'}
}
export function resume(s){
 if(!s||typeof s.full!=='boolean'||!['you','vano'].includes(s.turn))return;
 for(const a of [s.you,s.vano]){
  if(!Array.isArray(a)||a.length!==26||a[0]||!a.every(v=>Number.isInteger(v)&&v>=0)||!count(a)||count(a)>(s.full?15:6))return;
  if(!s.full&&a.slice(7).some(Boolean))return
 }
 if(s.you.some((n,i)=>i>0&&i<25&&n&&s.vano[25-i]))return;
 const d=s.dice;
 if(!Array.isArray(d)||!d.length||d.length>4||!d.every(v=>Number.isInteger(v)&&v>=1&&v<=6&&(d.length<3||v===d[0])))return;
 return {full:s.full,you:s.you.slice(),vano:s.vano.slice(),dice:d.slice(),turn:s.turn}
}

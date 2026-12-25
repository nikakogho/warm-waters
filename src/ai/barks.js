// Internal bark ids -> names that may exist in story data.barks, in order of preference. First match wins.
const MAP={suspicious:['suspicious'],heard:['heard','suspicious'],investigate:['investigate','suspicious'],nothing:['allClear'],chat:['chat','idle'],
 spotted:['spotted','combat'],shot:['underFire','combat'],body:['bodyFound','manDown'],search:['search'],lost:['lost','allClear'],alarm:['alarm','combat'],alarmDead:['alarmDead','search'],reload:['reload'],suppress:['suppress','combat'],
 flank:['flank','combat'],hunt:['advance','search'],advance:['advance','combat'],hurt:['hurt','manDown'],hit:['hit'],grenade:['grenade','combat'],sniper:['sniper'],radio:['radio','reinforcements'],reinf:['reinforcements'],mandown:['manDown']};
const GAP={chat:9,hit:2.5,suppress:6,search:5,reload:4,sniper:3};
export function barker(A){let next=0;const kinds=new Map();return{reset(){next=0;kinds.clear()},say(e,k,urgent=false){if(!e.alive)return;const t=A.t;if(!urgent&&(t<next||t<e.barkT||t<(kinds.get(k)??0)))return;
 next=t+1.1;e.barkT=t+3.5;kinds.set(k,t+(GAP[k]??2.2));const have=A.ctx.story?.data?.barks||{},names=MAP[k]||[k];A.ctx.bus.emit('enemy:bark',{enemy:e,kind:names.find(n=>have[n])||names[0]})}}}

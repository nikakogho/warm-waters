// One spoken line {who,en,say,dir}: through the voice player when there is one (it shows the subtitle too), otherwise as a subtitle alone. Returns {seconds,stop()}.
// opts: {pos | follow, radio, phone, pa, muffled, volume, quiet}
import {lineSeconds} from '../dialogue.js';
const NAME={nanuli:'Nanuli',tako:'Tako',gia:'Gia',vetrov:'Captain Vetrov',lomov:'Lomov',officer:'Officer',sergeant:'Sergeant'};
export function speak(ctx,L,o={}){const s=ctx.voice?.say?.(L,o);if(s)return{seconds:s.seconds||lineSeconds(L.en),stop:()=>s.stop?.()};
 const seconds=lineSeconds(L.en),channel=o.radio||o.phone?'radio':L.who==='tako'?'self':'talk',pos=o.pos||o.follow?.pos,speaker=NAME[L.who]||'Soldier';ctx.ui.subtitle?.(speaker,L.en,seconds,{channel,pos});ctx.bus.emit('dialogue',{speaker,text:L.en,seconds,channel,pos});return{seconds,stop(){}}}

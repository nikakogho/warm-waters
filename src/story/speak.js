// One spoken line. l: an entry of story/voices/* ({who,en,say,dir}). o: how it reaches the ear (pos, follow, radio, phone, pa, muffled, volume). Returns {seconds,stop}.
// ctx.voice shows its own subtitle; without it, or if it cannot play this one, the subtitle alone carries the line.
import {lineSeconds} from './dialogue.js';
export function speak(ctx,l,speaker,o={}){const r=ctx.voice?.say?.(l,o);if(r?.seconds>0)return r;const s=lineSeconds(l.en);ctx.ui.subtitle?.(speaker,l.en,s,o);return{seconds:s,stop(){}}}

// All sounds: name -> {make(r,i), variants, db (loudness at reference distance), ref, max, cap, prio, bus, loop, ...}
export const SOUNDS=new Map();
const BASE={variants:1,db:-24,ref:3,max:60,roll:1,cap:4,prio:1,bus:'sfx',loop:false,jitter:.03,send:.25,win:.1,early:false};
export function def(name,o,make){SOUNDS.set(name,{...BASE,...o,name,make})}

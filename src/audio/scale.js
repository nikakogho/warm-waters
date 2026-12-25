// Tuning: seven unequal steps between equal-heptatonic and just intonation (pure fifth), as in village three-part singing.
export const ROOT=146.83,CENTS=[0,192,338,500,702,884,1024];
export const BRIGHT=[0,198,372,500,702,890,1022];
export function hz(deg,scale=CENTS){const o=Math.floor(deg/7);return ROOT*2**((o*1200+scale[deg-o*7])/1200)}

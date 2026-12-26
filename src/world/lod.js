// Distance and quality switching for chunked detail. Fine cells (22 m) swap with their stand-ins; mid cells just drop out.
import {QL} from './material.js';
export const RANGE={low:{mid:62,near:0,shadow:0},medium:{mid:80,near:20,shadow:0},high:{mid:120,near:34,shadow:60},ultra:{mid:190,near:52,shadow:90}};
export class Lod{constructor(ctx,mats){this.ctx=ctx;this.mats=mats;this.m=[];this.q=null}
 add(list){for(const m of list)if(m.userData.lod)this.m.push(m);return this}
 update(){const c=this.ctx.camera,q=this.ctx.settings.quality||'high',R=RANGE[q]||RANGE.high;if(q!==this.q){this.q=q;this.mats.setQuality(q);this.mats.shared.uGrass.value=[0,34,52,78][QL[q]??2];this.onQuality?.(q)}
  const e=c.matrixWorld.elements,x=e[12],z=e[14],k=Math.min(4,.767/Math.tan(c.fov*Math.PI/360));for(const m of this.m){const u=m.userData,d=Math.hypot(u.cx-x,u.cz-z)-(u.lod===1?31:15.5);
   if(u.range)m.visible=d>=u.range[0]*R.near/52*k&&d<u.range[1]*R.near/52*k;else m.visible=u.lod===1?d<R.mid*k:u.lod===2?d<R.near*k:d>=R.near*k;if(u.lod===1)m.castShadow=d<R.shadow}}}

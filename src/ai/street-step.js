// A survey patrol can be nearly 3 km away. Keep its actual nav position and
// shift changes running without skinning or stepping it every rendered frame.
// The longest authored firearm range is 420 m. Rejoin well before that,
// and immediately if tagged, threatened or involved in scripted action.
export function streetStep(e,playerPos,dt){
 const distant=!e.tagged&&!e.held&&!e.script&&!e.egress&&e.awareness<.05&&
  (e.state==='post'||e.state==='patrol'||e.state==='return')&&
  e.pos.distanceToSquared(playerPos)>(e.farWatch?480:520)**2;
 if(distant!==!!e.farWatch){
  e.farWatch=distant;
  e.actor.root.visible=!distant;
  // Offset the first update by guard, so path requests don't fire together.
  e.watchDelay=distant?(1+e.n%7)/56:0
 }
 if(!distant){e.watchAccum=0;return dt}
 e.watchAccum=(e.watchAccum||0)+dt;
 if(e.watchAccum<e.watchDelay)return 0;
 const step=e.watchAccum;e.watchAccum=0;e.watchDelay=.125;
 return Math.min(step,.2)
}

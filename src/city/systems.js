// Ordered campaign extensions. Install before first reset. Returning chapters
// apply rewards last, after restoring progression and other persistent state.
const factories=[
];
export function installSystems(g){
 const live=[];
 for(const [key,create] of factories){
  const api=create(g);
  live.push([key,api]);
  g.city[key]=api
 }
 return {
  update(dt){
   for(const [,api] of live){
    if(g.state!=='playing')break;
    api.update?.(dt)
   }
  },
  snapshot(){
   const out={};
   for(const [key,api] of live)if(api.snapshot)out[key]=api.snapshot();
   return out
  },
  restore(state){
   for(const [key,api] of live)api.restore?.(state[key])
  }
 }
}

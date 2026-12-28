// Offline art library variants with no world, actor, prop or vehicle consumer.
// This list is shared by the desktop packager and scan loader. Keep new slots
// by default. Remove a name here before adopting that variant in a scene.
const unused=new Set([
 'cobble_moss','cobble_square','brick_wall','plaster_red','church_stone',
 'cliff_strata','roof_tile_old','tin_red','wood_walnut','dirt_grass',
 'concrete_dirty','metal_rust'
]);
export const includeMaterialSlot=slot=>!unused.has(slot);
export function includeMaterialPath(rel){
 const [root,slot]=rel.split(/[\\/]/,2);
 return root!=='materials'||includeMaterialSlot(slot)
}

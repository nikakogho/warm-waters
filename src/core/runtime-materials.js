// Offline art library variants with no world, actor, prop or vehicle consumer.
// This list is shared by the desktop packager and scan loader. Keep new slots
// by default. Remove a name here before adopting that variant in a scene.
const unused=new Set([
 'cobble_moss','cobble_square','brick_wall','plaster_red','church_stone',
 'cliff_strata','roof_tile_old','tin_red','wood_walnut','dirt_grass',
 'concrete_dirty','metal_rust'
]);
export const includeMaterialSlot=slot=>!unused.has(slot);
// Cloth packs normal, albedo and ORM only. Clay jars explicitly disable
// the albedo map and borrow just the plaster normal for surface detail.
const unusedImages=new Set([
 'fabric_denim/height.jpg','leather/height.jpg',
 'plaster_rough/albedo.jpg','plaster_rough/height.jpg','plaster_rough/orm.jpg'
]);
export function includeMaterialPath(rel){
 const [root,slot,file]=rel.split(/[\\/]/);
 return root!=='materials'||includeMaterialSlot(slot)&&!unusedImages.has(slot+'/'+file)
}

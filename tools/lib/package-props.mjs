// Reviewed, unplaced library items. Scope is deliberately narrow. Keep unknown
// files, including any new scans, and automatically retain a model as soon as
// the archived game references its name. Never remove an artist's source.
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

export const candidates=[
 'boulder_01','dandelion_01','dry_branches_medium_01','fern_02','grass_bermuda_01',
 'grass_medium_01','modular_electric_cables','modular_electricity_poles',
 'modular_metal_gutter','namaqualand_boulders_01','nettle_plant','old_military_crate',
 'portable_generator','portable_searchlight','power_box_01','rock_07','rock_09',
 'rock_moss_set_01','security_light','shrub_01','shrub_02','shrub_03','shrub_04',
 'stone_01','tree_stump_01','water_manhole_cover','weed_plant_02','wooden_ladder'
];

// Prepared scans are tracked. Both archive extraction and local copying
// must agree on which pilots are actually referenced by this game revision.
export const pilots=['vehicles/uaz.glb','vehicles/btr.glb','vehicles/ural.glb','nature/linden.glb'];
export function propFilter(src){
 const unused=new Set([...candidates,...pilots]);
 for(const name of readdirSync(src,{recursive:true})){
  if(!/\.(?:js|mjs|json)$/i.test(name))continue;
  const data=readFileSync(join(src,name),'utf8').toLowerCase();
  for(const id of unused)if(data.includes(id))unused.delete(id)
 }
 return rel=>{
  if(unused.has(rel.replaceAll('\\','/')))return false;
  const match=/^props[\\/]([^./\\]+)\.(?:json|(?:lod[12]\.)?glb)$/.exec(rel);
  return !match||!unused.has(match[1])
 }
}

# Downloads the CC0 scans used by the game from Poly Haven (https://polyhaven.com/license). Re-runnable; skips existing files.
import json,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'))
SLOTS=dict(cobble='cobblestone_floor_08',cobble_moss='cobblestone_floor_04',cobble_square='cobblestone_square',paving='rock_tile_floor',brick_old='castle_brick_02_red',brick_dome='medieval_red_brick',brick_wall='brick_wall_006',
 plaster_worn='damaged_plaster',plaster_clean='painted_plaster_wall',plaster_rough='rough_plasterbrick_05',plaster_red='red_plaster_weathered',stone_wall='castle_wall_slates',fortress_stone='stone_wall',church_stone='sandstone_blocks_05',cliff_rock='rock_face_03',cliff_strata='cliff_side',
 roof_tile='clay_roof_tiles_03',roof_tile_old='roof_09',tin_rust='worn_corrugated_iron',tin_red='box_profile_metal_sheet',wood_planks='old_planks_02',wood_painted='worn_planks',wood_beam='rough_wood',wood_walnut='dark_wood',
 dirt_path='brown_mud_dry',dirt_grass='grass_path_2',grass_ground='leafy_grass',gravel='rocky_trail',concrete='concrete_wall_007',concrete_dirty='dirty_concrete',burlap='hessian_230',bark='bark_platanus',metal_painted='green_metal_rust',metal_worn='metal_plate',metal_rust='rusty_metal_02',
 fabric_camo='cotton_jersey',fabric_wool='poly_wool_herringbone',fabric_denim='denim_fabric',leather='brown_leather',carpet='dirty_carpet')
MODELS="""exterior_aircon_unit barrel_03 Barrel_01 old_military_crate wooden_military_crate ammo_box metal_jerrycan_green concrete_road_barrier covered_car modular_electricity_poles modular_electric_cables modular_metal_gutter power_box_01 utility_box_01 street_lamp_01 street_lamp_02 planter_pot_clay potted_plant_01 potted_plant_02 potted_plant_04 planter_box_01 painted_wooden_bench painted_wooden_chair_01 painted_wooden_table plastic_monobloc_chair_01 wooden_crate_01 wooden_crate_02 wooden_barrels_01 wine_barrel_01 wicker_basket_01 metal_trash_can trashbag old_tyre portable_generator portable_searchlight cement_bag wooden_ladder wooden_bucket_01 watering_can_metal_01 security_light water_manhole_cover vintage_radio_transceiver binoculars
 boulder_01 rock_07 rock_09 rock_moss_set_01 rock_moss_set_02 namaqualand_boulders_01 namaqualand_stones_01 stone_01 grass_medium_01 grass_medium_02 grass_bermuda_01 weed_plant_02 nettle_plant dandelion_01 periwinkle_plant fern_02 shrub_01 shrub_02 shrub_03 shrub_04 tree_small_02 island_tree_01 island_tree_02 jacaranda_tree searsia_lucida dead_tree_trunk tree_stump_01 dry_branches_medium_01""".split()
HDRI='kloppenheim_06_puresky'
H={'User-Agent':'game-asset-fetch'}
def get(u):
    for t in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=120).read()
        except Exception as e:
            if t==3: raise
def save(u,p):
    if os.path.exists(p) and os.path.getsize(p)>0: return
    os.makedirs(os.path.dirname(p),exist_ok=True);b=get(u);open(p,'wb').write(b)
api=lambda p:json.loads(get('https://api.polyhaven.com/'+p))
T=api('assets?t=textures');M=api('assets?t=models');A=api('assets?t=hdris');auth=set();man=dict(materials={},models={},hdri={})
def slot(kv):
    s,k=kv;f=api('files/'+k);d=T[k].get('dimensions') or [2000];m=dict(size=round(d[0]/1000,3),source=k)
    for key,name in(('albedo','Diffuse'),('normal','nor_gl'),('orm','arm'),('height','Displacement')):
        q=f.get(name,{}).get('2k',{}).get('jpg')
        if q: m[key]=f'materials/{s}/{key}.jpg';save(q['url'],m[key])
    return s,k,m
def model(k):
    if k not in M: return k,None
    f=api('files/'+k)['gltf']['1k']['gltf'];b=f'models/{k}/';save(f['url'],b+k+'.gltf')
    for p,q in f['include'].items(): save(q['url'],b+p)
    return k,dict(file=b+k+'.gltf',tris=M[k].get('polycount'),dims=M[k].get('dimensions'))
with ThreadPoolExecutor(10) as x:
    for s,k,m in x.map(slot,SLOTS.items()):
        man['materials'][s]=m;auth|=set(T[k]['authors'])
        if not {'albedo','normal','orm'}<=set(m): print('INCOMPLETE',s,k,list(m))
    for k,m in x.map(model,MODELS):
        if not m: print('NO MODEL',k);continue
        man['models'][k]=m;auth|=set(M[k]['authors'])
save(api('files/'+HDRI)['hdri']['2k']['hdr']['url'],'hdri/dawn.hdr');man['hdri']=dict(dawn='hdri/dawn.hdr',source=HDRI);auth|=set(A[HDRI]['authors'])
man['credits']=['Scanned materials and objects: Poly Haven (polyhaven.com), CC0','Artists: '+', '.join(sorted(auth))]
json.dump(man,open('manifest.json','w'),indent=1)
print(len(man['materials']),'materials',len(man['models']),'models');print(' '.join(f"{k}:{v['tris']}" for k,v in man['models'].items()))

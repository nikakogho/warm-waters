# Load only geometry from the owner-provided Sketchfab USDZ. See docs/changes/metro-fittings.md.
import bpy, hashlib, sys, pathlib, json, zipfile
src=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve(strict=True)
if hashlib.sha256(src.read_bytes()).hexdigest()!='258b5680d8c772c7c40d7d485eac2249666fae6cefcfec18ca1e2d29dc4a98ac':
    raise ValueError('Expected Sketchfab converted USDZ')
out=pathlib.Path('shots/asset-trials/metro')
out.mkdir(exist_ok=True,parents=True)
with zipfile.ZipFile(src) as z:
    for name in z.namelist():
        if '_baseColor.' in name and name.split('/')[1].split('_')[0] in ('CabezaTren','LateralTren','PuertasLaterales','TechoTren','AsientosInteriores','TechoInterior','LateralesInteriores','SueloInterior','DriverCabin','PuertaDelantera','BajosExterioresTren'):
            (out/name[2:]).write_bytes(z.read(name))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.usd_import(filepath=str(src), import_cameras=False, import_lights=False,
    import_skeletons=False, import_materials=False,support_scene_instancing=False,create_world_material=False)
meshes={}
for key,o in enumerate(o for o in bpy.context.scene.objects if o.type=='MESH'):
    bounds=[o.matrix_world@v.co for v in o.data.vertices]
    material=o.name.split('_')[-2]
    if material not in ('CabezaTren','LateralTren','PuertasLaterales','TechoTren','AsientosInteriores','TechoInterior','LateralesInteriores','SueloInterior','DriverCabin','PuertaDelantera','BajosExterioresTren'):
        continue
    if any(abs(v.x)>2.82 or abs(v.y)>.5 or v.z<-.25 or v.z>.77 for v in bounds):
        continue
    m=o.data
    m.calc_loop_triangles()
    w=o.matrix_world
    n=w.inverted_safe().transposed().to_3x3()
    uv=m.uv_layers.active
    rows=[]
    for p in m.loop_triangles:
        for k in p.loops:
            v=w@m.vertices[m.loops[k].vertex_index].co
            normal=(n@m.corner_normals[k].vector).normalized()
            u,t=uv.data[k].uv
            rows.append([*v,*normal,u,1-t])
    meshes[key]=[o.name,material,rows]
(out/'coach.json').write_text(json.dumps(meshes,separators=(',',':')),encoding='utf8')

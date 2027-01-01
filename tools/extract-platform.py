# Load only geometry from the owner-provided Sketchfab USDZ. See docs/changes/metro-fittings.md.
import bpy, hashlib, sys, pathlib, json, zipfile
src=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve(strict=True)
if hashlib.sha256(src.read_bytes()).hexdigest()!='258b5680d8c772c7c40d7d485eac2249666fae6cefcfec18ca1e2d29dc4a98ac':
    raise ValueError('Expected Sketchfab converted USDZ')
out=pathlib.Path('shots/asset-trials/metro')
out.mkdir(exist_ok=True,parents=True)
with zipfile.ZipFile(src) as z:
    for name in ['Banco_baseColor.jpg','Extintor_baseColor.jpg','CajaExtintor_baseColor.png','Papelera_baseColor.jpg']:
        (out/name).write_bytes(z.read('0/'+name))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.usd_import(filepath=str(src), import_cameras=False, import_lights=False,
    import_skeletons=False, import_materials=False,support_scene_instancing=False,create_world_material=False)
meshes={}
for o in bpy.context.scene.objects:
    if o.type!='MESH' or not o.name.startswith(('BancoMadera_', 'CajaExtintor', 'Extintor', 'Papelera_')):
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
    meshes[o.name]=rows
    print(o.name,len(rows)//3)
(out/'r46.json').write_text(json.dumps(meshes,separators=(',',':')),encoding='utf8')

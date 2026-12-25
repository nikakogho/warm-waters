# Real map data for Old Tbilisi: Overture Maps (includes OpenStreetMap, ODbL)
import os,sys,json,time
import pyarrow as pa, pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
from shapely import wkb
from shapely.geometry import mapping
CA=os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt'
fs.initialize_s3(fs.S3LogLevel.Error)
kw={}
if os.environ.get('HTTPS_PROXY'): kw['proxy_options']=os.environ['HTTPS_PROXY']
try: s3=fs.S3FileSystem(anonymous=True,region='us-west-2',tls_ca_file_path=CA,**kw)
except TypeError: s3=fs.S3FileSystem(anonymous=True,region='us-west-2',**kw)
R="overturemaps-us-west-2/release/2026-12-16.0"
W,S,E,N=44.8040,41.6840,44.8180,41.6945
def one(path):
    f=pq.ParquetFile(s3.open_input_file(path)); md=f.metadata
    idx={md.schema.column(i).path:i for i in range(md.num_columns)}
    keep=[]
    for g in range(md.num_row_groups):
        rg=md.row_group(g); s=lambda n:rg.column(idx['bbox.'+n]).statistics
        if s('xmin').min<=E and s('xmax').max>=W and s('ymin').min<=N and s('ymax').max>=S: keep.append(g)
    if not keep: return []
    want=[c for c in ('id','names','height','num_floors','class','subtype','roof_shape','categories','geometry','bbox','elevation') if c in f.schema_arrow.names]
    t=f.read_row_groups(keep,columns=want); b=t['bbox'].combine_chunks()
    m=pc.and_(pc.and_(pc.less(b.field('xmin'),E),pc.greater(b.field('xmax'),W)),pc.and_(pc.less(b.field('ymin'),N),pc.greater(b.field('ymax'),S)))
    return t.filter(m).to_pylist()
for th,ty in [x.split('/') for x in (sys.argv[1:] or ['base/water','base/land_use','base/land','base/infrastructure','transportation/segment','places/place','buildings/building','buildings/building_part'])]:
    t=time.time()
    try:
        files=[i.path for i in s3.get_file_info(fs.FileSelector(f"{R}/theme={th}/type={ty}"))]
        with ThreadPoolExecutor(24) as ex: rows=[r for rs in ex.map(one,files) for r in rs]
        out=[]
        for r in rows:
            p={k:v for k,v in r.items() if k not in('geometry','bbox','names','categories') and v is not None}
            if r.get('names'): p['name']=r['names'].get('primary'); p['name_en']=dict(r['names'].get('common') or []).get('en')
            if r.get('categories'): p['class']=r['categories'].get('primary')
            out.append(dict(type='Feature',properties=p,geometry=mapping(wkb.loads(r['geometry']))))
        json.dump(dict(type='FeatureCollection',features=out),open(ty+'.geojson','w'),ensure_ascii=False)
        print(ty,len(files),'files',len(out),'features',round(time.time()-t),'s',flush=True)
    except Exception as e: print(ty,'ERR',repr(e)[:400],flush=True)

"""Generate the visual-only second row from the atlas.py OSM cache.

Coordinates in Royal Bath metres. Export decimetres relative to the first
corner, original way id, storeys and the applicable coarse proxy centres.
Run with --check to compare against the checked-in render data.
"""
import argparse
import json
import re
from shapely import LineString, Polygon, Point, box, STRtree
from shapely.affinity import rotate
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from frontage import ROOT, SITES, side_streets

def floors(t, seed, z):
    # The map often has a storey count but no measured height.
    for key, divisor in [('building:levels',1), ('height',3.2)]:
        n = re.match(r'^(\d+(\.\d+)?)', t.get(key,''))
        if n and float(n[0]) > 0:
            return max(1,min(24,round(float(n[0])/divisor)))
    if t['building'] in ('shed','hut','kiosk','warehouse'):
        return 1
    if t['building'] in ('apartments','office','hotel') and z < -900:
        return 4 + seed%4
    return 2 + seed % (2 if z > -900 else 3)

def candidates():
    route = json.loads((ROOT/'src/world/tbilisi-route.json').read_text('utf8'))
    lat, lon = route['origin']
    sx, sz = route['metresPerDegree']
    paths = [[tuple(p[1:3]) for p in r['steps']] for r in route['routes']]
    main = unary_union([LineString([(-405,-180)] + paths[0] + paths[1][1:] + paths[2][1:]), LineString(paths[9])])
    side = unary_union([LineString(l['points']) for l in side_streets()])
    keep = SITES + [(-2152,-851,120),(-276,-354,22),(-762,-949,16),
                    (-594,-315,32),(-817,-711,32),(-1079,-1226,32),
                    (-1850,-1952,32),(-1138,-727,32)]
    exclude = unary_union([Point(x,z).buffer(r+3) for x,z,r in keep] +
                          [box(-336,-336,336,336),LineString([(-1615,-798),(-2040,-745)]).buffer(31)])
    records = json.loads((ROOT/'shots/atlas/osm.json').read_text('utf8'))
    for w in sorted(records['elements'],key=lambda w:w['id']):
        tags = w.get('tags',{})
        if tags.get('building','no') in ('no','roof','carport','construction','ruins','garage','garages','bridge'):
            continue
        ring = [((v['lon']-lon)*sx,(lat-v['lat'])*sz) for v in w.get('geometry',[])]
        if len(ring)<4 or ring[0]!=ring[-1]:
            continue
        shape = Polygon(ring)
        if not shape.is_valid or shape.bounds[3]>=-181 or shape.area<24:
            continue
        a,b = shape.distance(main),shape.distance(side)
        if a<=64 or b<=38 or min(a,b)>400:
            continue
        corners = [(round(x*10),round(z*10)) for x,z in shape.simplify(1 if min(a,b)<155 else 1.75).exterior.coords[:-1]]
        poly = Polygon([(x*.1,z*.1) for x,z in corners])
        if not poly.is_valid or poly.area<22 or poly.distance(main)<62 or poly.distance(side)<37 or poly.intersects(exclude):
            continue
        x,z = corners[0]
        ring = orient(Polygon(corners),-1).exterior.coords
        row = [w['id'],floors(tags,w['id'],poly.centroid.y),x,z]
        for u,v in ring[1:-1]:
            row += [int(u)-x,int(v)-z]
        yield row,poly

def proxies(items):
    # Replace coarse skyline boxes that genuinely intersect the new shells.
    # Match their integer centres, never suppress whole background tiles.
    polygons = [p for _,p in items]
    tree = STRtree(polygons)
    city = (ROOT/'src/cine/far-data.js').read_text('utf8').split('export const CITY=')[1].split(';')[0]
    values = json.loads(city)
    for i in range(0,len(values),7):
        x,z,w,d,angle,_,_ = values[i:i+7]
        r = rotate(box(x-w/2,z-d/2,x+w/2,z+d/2),angle)
        if len(tree.query(r,predicate='intersects')):
            yield x,z

def bake():
    items = list(candidates())
    first = box(-1080,-883,-480,-283)
    pilot = [(s,p) for s,p in items if first.covers(p.centroid)]
    outside = [(s,p) for s,p in items if not first.covers(p.centroid)]
    fmt = lambda row:json.dumps(row,separators=(',',':'))
    out = '// tools/geo/skyblocks.py · © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright\n'
    out += '// Proxy centres refer to the Overture Maps skyline in src/cine/far-data.js.\n'
    out += 'export const pilotCount='+str(len(pilot))+';\n'
    out += 'export const pilotBoxes='+fmt(list(proxies(pilot)))+';\n'
    out += 'export const otherBoxes='+fmt(list(proxies(outside)))+';\n'
    out += 'export const shells=[\n'+''.join(fmt(row)+',\n' for row,_ in pilot+outside)+'];\n'
    print(len(pilot),'pilot,',len(items),'full,',len(out.encode('utf8')),'bytes')
    return out

if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    out = ROOT/'src/world/skyblocks-data.js'
    source = bake()
    if parser.parse_args().check:
        if out.read_text('utf8')!=source:
            raise SystemExit('Regenerate skyblocks-data.js')
    else:
        out.write_text(source,encoding='utf8')


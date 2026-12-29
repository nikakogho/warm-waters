"""Read-only estimate of unrepresented background building candidates.

Run from tools/geo or the repository root with Shapely 2. Uses the ignored
atlas cache described in atlas.py. Road and building geometry © OpenStreetMap
contributors, ODbL 1.0. Counts are upper bounds before landmark/art exclusions.
"""
import json
from collections import Counter
from shapely import Polygon, Point, LineString, box
from shapely.ops import unary_union
from frontage import ROOT, side_streets, clipped

route = json.loads((ROOT / 'src/world/tbilisi-route.json').read_text('utf8'))
lat, lon = route['origin']
sx, sz = route['metresPerDegree']
paths = [[tuple(p[1:3]) for p in r['steps']] for r in route['routes']]
main = unary_union([LineString([(-405,-180)] + paths[0] + paths[1][1:] + paths[2][1:]), LineString(paths[9])])
side = unary_union([LineString(l['points']) for l in side_streets()])
square = Point(-780,-583)
pilot = box(-1080,-883,-480,-283)
cache = json.loads((ROOT / 'shots/atlas/osm.json').read_text('utf8'))
groups = {key: Counter() for key in ['pilot600', 'square400', 'corridor250', 'corridor500']}
print('Existing frontage parts', sum(1 for row in clipped()))
for w in cache['elements']:
    tags = w.get('tags', {})
    if tags.get('building','no') in ('no','roof','carport','construction','ruins','garage'):
        continue
    ring = [((v['lon']-lon)*sx,(lat-v['lat'])*sz) for v in w.get('geometry',[])]
    if len(ring)<4 or ring[0]!=ring[-1]:
        continue
    poly = Polygon(ring)
    if not poly.is_valid or poly.area<24 or poly.bounds[3]>=-181:
        continue
    a, b = poly.distance(main), poly.distance(side)
    if a<=64 or b<=38:
        continue
    points = len(poly.simplify(1.5).exterior.coords)-1
    for group, include in [('pilot600',pilot.covers(poly.centroid)),
                           ('square400',poly.distance(square)<=400),
                           ('corridor250', min(a,b)<=250), ('corridor500', min(a,b)<=500)]:
        if include:
            groups[group].update(ways=1, height_tags=int(bool(tags.get('height') or tags.get('building:levels'))),
                                 shell_triangles=3*points-2)
for label, group in groups.items():
    print(label,dict(group))

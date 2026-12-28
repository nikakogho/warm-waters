"""Extract a road spine from the reference atlas Overpass cache. Python 3.10+."""
import argparse
import hashlib
import heapq
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / "src/world/tbilisi-route.json"
ORIGIN = [41.68815, 44.81085]
MX = 111320 * math.cos(math.radians(ORIGIN[0]))
MZ = 110950
ROAD = set("residential primary primary_link secondary secondary_link tertiary tertiary_link service unclassified living_street".split())
# Access nodes, not landmark centroids. The reference positions check the snap
# against WEST_APPROACH, Liberty monument, chapter origins and station entrance.
SNAPS = {
    "betlemi": (798399057, (-405, -180), 6),
    "liberty": (3691440485, (-781, -583), 24),
    "rustaveli": (14468996708, (-1604, -1664), 16),
    "vera": (13556396556, (-1912.8, -2287.7), 95),
    "funicular": (12578272760, (-1596, -802), 40),
}
LEGS = [("betlemi", "liberty"), ("liberty", "rustaveli"), ("rustaveli", "vera")]
# Independent coarse tolerances for the three initial undirected street surveys.
SURVEY = [743, 1410, 771]


def project(point):
    return (round((point["lon"] - ORIGIN[1]) * MX, 2),
            round((ORIGIN[0] - point["lat"]) * MZ, 2))


def network(data):
    roads, points, adj = {}, {}, defaultdict(list)
    for el in data["elements"]:
        t = el.get("tags", {})
        if el["type"] != "way" or t.get("highway") not in ROAD or t.get("area") == "yes":
            continue
        if any(t.get(k) in ("no", "private") for k in ("access", "motor_vehicle", "motorcar", "vehicle")):
            continue
        way, nodes = el["id"], el["nodes"]
        for node, p in zip(nodes, el["geometry"], strict=True):
            points[node] = project(p)
        roads[way] = {key:t[key] for key in ("name:en", "name", "highway", "oneway", "lanes", "width",
                       "junction", "bridge", "tunnel", "layer", "surface", "service", "access") if key in t}
        one = t.get("oneway", "yes" if t.get("junction") == "roundabout" else "no")
        for a, b in zip(nodes, nodes[1:]):
            distance = math.dist(points[a], points[b])
            adj[a].append((b, distance, way, one == "-1"))
            adj[b].append((a, distance, way, one in ("yes", "true", "1")))
    return roads, points, adj


def path(adj, points, start, end, directed):
    # Route by incoming edge. At divided junctions a cheapest-node search
    # can demand a literal reversal between the two carriageways.
    queue = [(0, 0, start, 0, 0, False)]
    trace = {}
    while queue:
        cost, prev, node, earlier, way, wrong = heapq.heappop(queue)
        if (prev, node) in trace:
            continue
        trace[prev, node] = (earlier, way, wrong)
        if node == end:
            break
        for nxt, step, road, backwards in adj[node]:
            if (node, nxt) in trace or directed and backwards:
                continue
            if directed and prev:
                x, z = points[node]
                a = math.atan2(x-points[prev][0], z-points[prev][1])
                b = math.atan2(points[nxt][0]-x, points[nxt][1]-z)
                if math.cos(a-b) < math.cos(math.radians(130)):
                    continue
            heapq.heappush(queue, (cost + step, node, nxt, prev, road, backwards))
    else:
        raise ValueError(f"Missing connection {start} to {end}")
    segments = []
    while prev:
        earlier, way, wrong = trace[prev, node]
        segments.append((prev, node, way, wrong))
        prev, node = earlier, prev
    return segments[::-1]


def build(raw):
    data = json.loads(raw)
    if data.get("remark"):
        raise ValueError(data["remark"])
    roads, points, adj = network(data)
    anchors, routes, used = {}, [], set()
    for name, (node, reference, tolerance) in SNAPS.items():
        at = points[node]
        gap = math.dist(at, reference)
        if gap > tolerance:
            raise ValueError(f"{name} road anchor missed by {gap:.2f} m")
        anchors[name] = dict(node=node, xz=at, reference=reference, offset=round(gap, 2))

    def leg(a, b, directed):
        start, end = SNAPS[a][0], SNAPS[b][0]
        steps, distance, reverse = [], 0, 0
        for u, v, way, wrong in path(adj, points, start, end, directed):
            x, z = points[u]
            dx, dz = points[v][0] - x, points[v][1] - z
            length = math.hypot(dx, dz)
            if length < .01:
                raise ValueError(f"Degenerate edge {u} to {v}")
            yaw = math.atan2(-dx, -dz)
            bearing = round(math.degrees(-yaw) % 360, 3) % 360
            assert math.dist((-math.sin(yaw), -math.cos(yaw)), (dx/length, dz/length)) < 1e-8
            steps.append([u, x, z, round(distance, 2), bearing, round(yaw, 6), way, int(wrong)])
            used.add(way)
            distance += length
            if wrong:
                reverse += length
        steps.append([end, *points[end], round(distance, 2), None, None, None, None])
        if distance < math.dist(points[start], points[end]) - .01 or directed and reverse:
            raise ValueError(f"Invalid route {a} to {b}")
        print(f"{a:10} -> {b:10} {'drive' if directed else 'survey'} {distance:8.2f} m, {reverse:.1f} m against one-way")
        routes.append(dict(start=a, end=b, mode="drive" if directed else "survey",
                           metres=round(distance, 2), againstFlowMetres=round(reverse, 2), steps=steps))
        return distance

    for (a, b), expected in zip(LEGS, SURVEY, strict=True):
        if abs(leg(a, b, False) - expected) > 10:
            raise ValueError("Changed survey distance, review geometry")
    for a, b in LEGS + [("liberty", "funicular")]:
        leg(a, b, True)
        leg(b, a, True)
    return dict(source=dict(attribution="© OpenStreetMap contributors", licence="ODbL 1.0",
                            url="https://www.openstreetmap.org/copyright",
                            timestamp=data["osm3s"]["timestamp_osm_base"], sha256=hashlib.sha256(raw).hexdigest()),
                origin=ORIGIN, metresPerDegree=[MX, MZ], axes=["east", "south"], anchors=anchors,
                columns=["node", "x", "z", "metresFromStart", "bearingDeg", "yawRad", "way", "againstFlow"],
                ways={i:roads[i] for i in sorted(used)}, routes=routes)


def encode(x, level=0):
    """One line per OSM way and per centerline point for readable diffs."""
    if isinstance(x, dict) and any(isinstance(v, (list, dict)) for v in x.values()):
        bracket, end = "{", "}"
        entries = [json.dumps(str(k)) + ": " + encode(v, level + 1) for k, v in x.items()]
    elif isinstance(x, list) and x and isinstance(x[0], (list, dict)):
        bracket, end = "[", "]"
        entries = [encode(v, level + 1) for v in x]
    else:
        return json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    indent = "  " * level
    line = "\n" + indent + "  "
    return bracket + line + ("," + line).join(entries) + "\n" + indent + end


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source", type=Path, nargs="?", default=ROOT/"shots/atlas/osm.json")
    ap.add_argument("--check", action="store_true")
    opts = ap.parse_args()
    result = build(opts.source.read_bytes())
    packed = encode(result) + "\n"
    assert json.loads(packed) == json.loads(json.dumps(result))
    if opts.check:
        if TARGET.read_text(encoding="utf-8") != packed:
            raise SystemExit("Route differs from the committed dataset")
    else:
        TARGET.write_text(packed, encoding="utf-8", newline="\n")

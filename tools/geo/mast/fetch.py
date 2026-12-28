from pathlib import Path
import requests
root=Path(__file__).parent
q='[out:json][timeout:40];(way[highway](41.6910,44.7780,41.6985,44.7880);way[building](41.6910,44.7780,41.6985,44.7880);nwr[attraction](41.6910,44.7780,41.6985,44.7880);nwr[man_made=tower](41.6910,44.7780,41.6985,44.7880););out geom;'
r=requests.post("https://overpass-api.de/api/interpreter",data={'data':q},headers={'User-Agent':'game-map-fetch/1.0'},timeout=55)
r.raise_for_status();(root/'osm.json').write_bytes(r.content)

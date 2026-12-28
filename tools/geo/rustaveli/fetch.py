import requests
q='[out:json][timeout:80];(way[building](41.7010,44.7880,41.7055,44.7950);way[highway](41.7010,44.7880,41.7055,44.7950);node[railway=subway_entrance](41.7010,44.7880,41.7055,44.7950);node[natural=tree](41.7010,44.7880,41.7055,44.7950););out geom;'
r=requests.post("https://overpass-api.de/api/interpreter",data={'data':q},headers={'User-Agent':'game-map-fetch/1.0'},timeout=55);print(r.status_code,len(r.content),r.text[:80]);r.raise_for_status();open('osm.json','wb').write(r.content)

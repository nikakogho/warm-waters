# Real heights for the winter mission: Copernicus GLO-30 -> src/winter/heights.bin
#   python -I tools/geo/winter.py <Copernicus_DSM_COG_10_N42_00_E044_00_DEM.tif>      (needs numpy; the tile, 42 MB, is on https://copernicus-dem-30m.s3.amazonaws.com/ and does not go into git)
# Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
# Frame: metres east (x) and south (z) of ORIGIN, heights above BASE. The origin was found by fitting the written slope (docs/missions/second-winter-slope.json) to the
# whole ski area, north kept up: here piste, lift, yards and road lie 7 m (rms) from the real ground. It lies in the middle of the ski area, about 400 m west of the Shino chairlift.
import os,sys,site
HERE=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[HERE,site.getusersitepackages()]
import numpy as np,dem
LAT,LON,BASE=42.4804,44.48216,2267.3
GRIDS=[(25,5000),(100,33000)]                                   # spacing, half width: near, far
H,g=dem.read(sys.argv[1]);at=dem.sampler(H,g);A,E2=6378137.,.00669438;s=np.sin(np.radians(LAT));q=1-E2*s*s
N=np.pi/180*A*(1-E2)/q**1.5;E=np.pi/180*A/np.sqrt(q)           # metres in a degree of latitude and of longitude here
def height(x,z):
    lat=LAT-z/N;lon=LON+x/(E*np.cos(np.radians((lat+LAT)/2)));return at(lon,lat)-BASE-(x*x+z*z)/2/7.43e6   # far land sinks behind the curve of the earth, refraction included
out=[]
for st,R in GRIDS:
    a=np.arange(-R,R+1,st);h=height(*np.meshgrid(a,a));assert not np.isnan(h).any(),'the tile ends inside the grid';d=np.round(h*(10 if st<50 else 5)).astype('<i2');out.append(d.tobytes());print(st,'m,',len(a),'x',len(a),', heights',round(h.min()),'to',round(h.max()))
f=os.path.join(HERE,'../../src/winter/heights.bin');open(f,'wb').write(b''.join(out));print(os.path.getsize(f)//1024,'KB')
for n,la,lo in[('Kazbek',42.6968,44.5182),('Sadzele Main',42.51247,44.51255),('Sadzele West',42.50965,44.5034),('Didi Bidara',42.51322,44.48694),('Kudebi',42.49753,44.5092),('Patara Bidara',42.50282,44.48134),('Meketi',42.46404,44.42042),('Deda Ena',42.51983,44.42701),('Chrdili',42.47697,44.50799)]:
    z=(LAT-la)*N;x=(lo-LON)*E*np.cos(np.radians((la+LAT)/2));print(f'{n}: x {x:.0f}, z {z:.0f}, {np.hypot(x,z)/1000:.1f} km, bearing {np.degrees(np.arctan2(x,-z))%360:.0f}, height here {height(x,z):.0f}')

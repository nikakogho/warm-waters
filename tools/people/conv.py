# python -I tools/people/conv.py <dir with the downloaded avatar folders> <out dir>. Shrinks the Rocketbox .tga textures to 1024 px .png (hair cards keep their alpha)
# and puts them next to the *_facial.fbx files, as mesh.mjs and civil.py want them.
import sys,os,shutil,site;sys.path.append(site.getusersitepackages())
from PIL import Image
src,out=sys.argv[1:];os.makedirs(out,exist_ok=True)
for d,_,fs in os.walk(src):
  for f in fs:
    if f.endswith('_facial.fbx'):shutil.copy(os.path.join(d,f),out)
    elif f.endswith('.tga') and any(k in f for k in('_color','_normal')):Image.open(os.path.join(d,f)).convert('RGBA' if 'opacity' in f else 'RGB').resize((1024,1024),Image.LANCZOS).save(os.path.join(out,f[:-3]+'png'))

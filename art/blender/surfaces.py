"""Bake a continuous surface aligned to the grid using Blender's bundled NumPy.
blender -b --factory-startup -P art/blender/surfaces.py
ffmpeg -i build/joinery/surfaces.png -quality 90 game/surfaces.webp
"""
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[2]
rng=np.random.default_rng(5129)
h,w=864,1536
y,x=np.indices((h,w),dtype='float32')
def mix(a,b,k):return a+(b-a)*k
def clip(v):return np.clip(v,0,1)
def noise(u,v,f):
 u=u/f+20;v=v/f+20
 z=rng.random((int(v.max())+2,int(u.max())+2),dtype='float32')
 i=u.astype(int);j=v.astype(int)
 a=u-i;b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
 return mix(mix(z[j,i],z[j,i+1],a),mix(z[j+1,i],z[j+1,i+1],a),b)
def voronoi(u,v,f):
 u=u/f+10;v=v/f+10
 i=u.astype(int);j=v.astype(int)
 pts=rng.random((2,int(v.max())+4,int(u.max())+4),dtype='float32')
 n1=n2=9
 for a in (-1,0,1):
  for b in (-1,0,1):
   p,q=pts[:,j+b,i+a]
   d=(u-i-a-p)**2+(v-j-b-q)**2
   n2=np.minimum(n2,np.maximum(n1,d));n1=np.minimum(n1,d)
 return np.sqrt(n2)-np.sqrt(n1)
def colour(base,diff,k):return np.array(base)+np.array(diff)*k[:,:,None]
def reflection(height,sharpness):
 a,b=np.gradient(height)
 return np.exp(-((a+.13)**2+(b-.06)**2)*sharpness)
n1=noise(x,y,52)-.5;n2=noise(x,y,17)-.5;n3=noise(x,y,5)-.5
z=voronoi(x+n3*2+n2*3,y*1.25+n1*8,62)
cracks=clip(1-z*39)*(.7+n2)
mirror=clip(.47+.3*np.sin((x+y)*.057+n1)+.22*np.cos((x+y)*.124)+n1*.4)
ice=colour([85,158,197],[103,67,44],mirror+n3*.065+cracks)+colour([0,0,0],[38,28,28],clip(1-z*12))
u=x+n1*26+n2*11+n3*4;v=y*1.24+noise(y,x,24)*21+n3*5
a=voronoi(u,v,34)
heat=clip(.92+n1*.65+n2*.38+n3*.26-a*2)
lava=colour([83,28,28],[161,62,0],heat)+colour([0,0,0],[54,101,36],heat**4)
mudLevel=5*n1+3*n2+1.6*n3
mud=colour([91,55,41],[54,40,20],mudLevel*.16)+colour([0,0,0],[105,81,56],reflection(mudLevel,150)*clip(.6-mudLevel*.35))
# PNG output for ffmpeg with exact display-referred colours.
import zlib,struct
def chunk(tag,data):
 return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
pixels=np.clip(np.concatenate([ice,lava,mud]),0,255).astype('uint8')
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',w,h*3,8,2,0,0,0))
png+=chunk(b'IDAT',zlib.compress(b''.join(b'\0'+line.tobytes() for line in pixels),3))+chunk(b'IEND',b'')
out=root/'build/joinery';out.mkdir(exist_ok=True,parents=True)
(out/'surfaces.png').write_bytes(png)

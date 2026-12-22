"""Pack build/trifle into game/trifle.webp and spoon custard over the bog.
python art/blender/trifle_pack.py        the sheet
python art/blender/trifle_pack.py bog    custard over the clean plate in build/trifle/plate.webp
The clean plate is the tour-bog bake from tourney.py. Never spoon over the shipped one twice.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageEnhance,ImageFilter
root=Path(__file__).resolve().parents[2];bake=root/'build/trifle'
def layer(rgb,cover,shade=0):
 """Colour, a cover mask, and the soft shadow the thing drops towards us."""
 im=rgb.convert('RGBA');im.putalpha(Image.fromarray((cover*255).round().astype('uint8')))
 if not shade:return im
 a=im.getchannel('A').filter(ImageFilter.GaussianBlur(5));under=Image.new('RGBA',im.size,(30,12,24,0))
 drop=Image.new('L',im.size);drop.paste(a.point(lambda v:round(v*shade)),(3,6));under.putalpha(drop);under.alpha_composite(im);return under
def pack():
 sheet=Image.new('RGBA',(1024,2192))
 rgb=Image.open(bake/'custard.png').convert('RGB');cover=np.load(bake/'custard-cover.npy')
 sheet.paste(layer(rgb,cover,.42).crop((0,0,1024,624)),(0,0))
 flat=layer(rgb,cover)
 # Eight spare pixels all round the flood, so stretching it never shows an edge.
 sheet.paste(Image.open(bake/'tile.png').convert('RGB').crop((32,32,816,560)),(0,624))
 sheet.paste(flat.crop((768,624,1008,1024)),(784,624));sheet.paste(flat.crop((0,1136,320,1456)),(0,1152))
 pools=layer(Image.open(bake/'pools.png').convert('RGB'),np.load(bake/'pools-cover.npy'),.5);sheet.paste(pools,(0,1616))
 top=ImageEnhance.Color(Image.open(bake/'toppings.png').convert('RGBA')).enhance(1.14)
 def move(src,dst,w,h):
  part=top.crop((src[0],src[1],src[0]+w,src[1]+h));edge=np.asarray(part)[:,:,3]
  assert max(edge[0].max(),edge[-1].max(),edge[:,0].max(),edge[:,-1].max())<40,('touches its frame',dst)
  sheet.paste(part,dst)
 for i in range(6):
  for j,y in enumerate((216,358)):k=i+6*j;move((86+i*170-86,y),(320+k%4*172,1152+k//4*56),172,56)
 move((32,42),(320,1320),160,144)
 for i in range(4):move((300+i*150-68,36),(480+i*136,1320),136,96)
 for i in range(4):move((14+i*142,544),(i*116,1472),116,132)
 for i in range(2):move((896,2+i*104),(464+i*88,1472),88,96)
 for i in range(4):move((20+i*104,440),(640+i*72+12*(i>0),1472),72+12*(i==0),56)
 for i in range(3):move((438+i*112,426),(640+i*84,1528),84,88)
 for i in range(3):move((780+i*80,436),(784+i*64,1024),64,72)
 sheet.save(bake/'trifle.png');sheet.save(root/'game/trifle.webp',quality=86,alpha_quality=88,method=6)
 print('trifle.webp',(root/'game/trifle.webp').stat().st_size)
def bog():
 plate=Image.open(bake/'plate.webp').convert('RGB');cover=np.load(bake/'slicks-cover.npy')
 base=np.asarray(plate).astype(float)
 # Let the lamps in the plate fall on the custard as well.
 lit=np.asarray(plate.convert('L').filter(ImageFilter.GaussianBlur(46))).astype(float);lit=np.clip(.42+lit/lit.mean()*.4,.5,1.02)[:,:,None]
 y,x=np.indices(cover.shape);wet=((y>420)&(y<900)&((y<560)|(y>748)))[:,:,None]
 custard=np.asarray(Image.open(bake/'slicks.png').convert('RGB')).astype(float)*lit
 shade=np.asarray(Image.fromarray((cover*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)/255
 shade=np.roll(shade,(4,2),(0,1))[:,:,None]*.42;a=cover[:,:,None]*np.where(wet,.86,1)
 done=(base*(1-shade)+np.array([20,10,22])*shade)*(1-a)+custard*a
 Image.fromarray(done.clip(0,255).round().astype('uint8')).save(root/'game/tour-bog.webp',quality=95,method=6)
 print('tour-bog.webp',(root/'game/tour-bog.webp').stat().st_size)
if __name__=='__main__':
 bog() if 'bog' in sys.argv else pack()

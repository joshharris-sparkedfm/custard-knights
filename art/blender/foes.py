"""The new hens of the Oven Watch: what they wear, or the whole bird where she is no hen at all.
Run: blender -b --factory-startup -P art/blender/foes.py [-- --blend]
Every helper, joint and colour comes from hens.py, so they walk, peck and squash like the flock.
Only these eight parts are written, so it and hens.py can each be run again on their own.
"""
from pathlib import Path
import sys
HENS=str(Path(__file__).resolve().parent/'hens.py')
src=Path(HENS).read_text('utf8')
# The flock's own script, up to where it starts to build.
exec(compile(src[:src.index('for LITE in (True,False):')].replace('__file__','HENS'),'hens.py','exec'),globals())
LITE=False # Drawn at one size only, so the shapes below say exactly how many sides they get.
parts.clear()
def B(part,loc,s,mat,link,rot=(0,0,0),seg=8,ring=6,shape=None):ball(part,loc,s if isinstance(s,tuple) else (s,s,s),mat,link,rot,seg,ring,shape)
def slab(part,c,x,y,h,mat,link,edge=0):
 """A flat plate with a thickness. x and y are half sides as vectors, h is half the thickness."""
 c,x,y=Vector(c),Vector(x),Vector(y);n=x.cross(y).normalized()*h
 ring=[(-1,-.72),(-.72,-1),(.72,-1),(1,-.72),(1,.72),(.72,1),(-.72,1),(-1,.72)] if edge else [(-1,-1),(1,-1),(1,1),(-1,1)]
 v=[c+x*a+y*b-n for a,b in ring]+[c+x*a+y*b+n for a,b in ring];k=len(ring)
 f=[tuple(range(k)),tuple(reversed(range(k,2*k)))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)]
 add(part,v,f,mat,link,smooth=False)
def on(a,b,out=1.0):
 """A place on her coat: a round her, b up her."""
 c=cos(b);d=Vector((sin(a)*c,-cos(a)*c,sin(b)));lo,hi=0,2
 for _ in range(18):
  m=(lo+hi)/2
  if depth(MID+d*m)<1:lo=m
  else:hi=m
 return MID+d*lo*out

# BALLOON HEN. Flying hat, goggles pushed up and a scarf blowing behind her. The page draws the balloon.
def balloon():
 p='lite_goggles'
 tube(p,[(0,-.33,1.52),(0,-.36,1.63)],[.385,.33],'leather',HEAD,seg=10)
 B(p,(0,-.36,1.60),(.36,.37,.20),'leather',HEAD,seg=9,ring=6)
 for s in (-1,1):
  tube(p,[(s*.19,-.66,1.66),(s*.21,-.78,1.68)],[.15,.15],'gold',HEAD,seg=8)
  tube(p,[(s*.21,-.775,1.68),(s*.212,-.79,1.682)],[.11,.10],'fish',HEAD,seg=8)
 for x,l,c in ((-.06,.72,.10),(.10,.60,.16)):plume(p,(x,.04,1.30),(x*3,1,.05),.13,l,c,'candyred','candyred',BODY,face=(1,-x*3,0),thick=.04,n=3,seg=4)
# PIE THIEF. A mask and a flat cap. The sack is only there when she has something in it.
def thief():
 p='lite_thief';v=[];f=[];n=12
 for i in range(n):
  a=2*pi*i/n
  for z,r in ((1.21,.372),(1.46,.385)):v.append(Vector((sin(a)*r,-.40-cos(a)*r,z)))
 for i in range(n):j=(i+1)%n;f.append((i*2,j*2,j*2+1,i*2+1))
 add(p,v,f,'dark',HEAD)
 for s,l in ((-1,.42),(1,.50)):plume(p,(s*.05,-.02,1.34),(s*.5,1,.10),.10,l,-.06,'dark','dark',HEAD,face=(0,0,1),thick=.04,n=3,seg=4)
 B(p,(0,-.34,1.60),(.44,.46,.15),'denim',HEAD,rot=(.10,0,0),seg=10,ring=5)
 slab(p,(0,-.84,1.53),(.30,0,0),(0,.16,.03),.03,'denim',HEAD,edge=1)
def sack():
 p='lite_sack'
 B(p,(0,.52,1.42),(.62,.50,.50),'twine',BODY,seg=10,ring=7)
 slab(p,(0,.985,1.55),(.20,0,0),(0,.06,.19),.03,'leather',BODY,edge=1)
 tube(p,[(0,.46,1.78),(0,.44,2.0)],[.36,.46],'twine',BODY,seg=9)
 # What is in it. She has not even closed the bag.
 # Bread takes the colour of the bird, so the crust is a roast one.
 B(p,(0,.42,2.05),(.47,.44,.13),'roast',BODY,rot=(.22,.10,0),seg=12,ring=5)
 B(p,(0,.42,2.13),(.36,.33,.11),'candy',BODY,rot=(.22,.10,0),seg=10,ring=5)
 B(p,(0,.42,2.27),(.12,.12,.11),'candyred',BODY,seg=7,ring=5)
# PIPER. A tartan bag under one wing, three drones over the shoulder and a bobble.
def piper():
 p='lite_piper'
 B(p,(-.66,-.02,1.02),(.34,.48,.34),'candyred',BODY,rot=(.2,0,0),seg=9,ring=6)
 for y in (-.22,.12):tube(p,[(-.66,y,.68),(-.93,y,1.02),(-.66,y,1.37)],[.05,.05,.05],'herb',BODY,seg=4)
 for x,y,l in ((-.66,.10,.86),(-.38,.30,.98),(-.08,.42,.80)):
  a=Vector((x,y,1.18));d=Vector((-.10+x*.30,.12,1)).normalized();b=a+d*l
  tube(p,[a,b],[.062,.062],'dark',BODY,seg=5);tube(p,[a+d*l*.42,a+d*l*.55],[.10,.10],'gold',BODY,seg=6);tube(p,[b-d*.04,b+d*.16],[.10,.155],'eyew',BODY,seg=6)
 tube(p,[(-.48,-.42,1.0),(-.10,-.98,.88)],[.045,.055],'dark',BODY,seg=5)
 B(p,(.04,-.36,1.62),(.44,.44,.13),'denim',HEAD,rot=(0,.16,0),seg=10,ring=5);B(p,(.06,-.36,1.80),.13,'candyred',HEAD,seg=7,ring=5)
# OVERBAKED HEN. Burnt feathers in every direction, and an orange glow where the sides have split.
def overbaked():
 p='lite_overbaked'
 for i in range(9):
  a=2*pi*i/9+.2;e=.55 if i%2 else .95
  d=Vector((sin(a)*cos(e),-cos(a)*cos(e)*.9+.25,sin(e)))
  plume(p,MID+Vector((d.x*.50,d.y*.56,.12+d.z*.44)),d,.15,.52+.12*(i%3),.05,'dark','lantern',BODY,face=(-d.y,d.x,.1),thick=.06,tipAt=.55,n=3,seg=4)
 for a,b in ((-.7,.05),(.75,-.15),(2.5,.1),(-2.4,-.05),(0,-.35)):
  q=on(a,b);n=(q-MID).normalized();B(p,q,(.17,.17,.07),'lantern',BODY,rot=n.to_track_quat('Z','Y').to_euler()[:],seg=6,ring=4)
 for i in range(5):
  a=-1.1+i*.55;plume(p,(sin(a)*.18,-.34,1.52),(sin(a)*1.0,.15,1),.10,.42+.10*(i%2),0,'dark','lantern',HEAD,face=(1,0,0),thick=.05,tipAt=.58,n=3,seg=4)
# BIG EGG. All shell, two feet and no idea where she is going. The freckles are a part
# of their own, so that nobody shades the shell round them as if they were dents.
def egg():
 p='lite_egg';mid=Vector((0,.02,1.08))
 def pointed(q,u):
  if u.z>0:q.x*=1-.20*u.z*u.z;q.y*=1-.20*u.z*u.z;q.z*=1.16
  return q
 B(p,mid,(.82,.82,.92),'linen',BODY,seg=14,ring=10,shape=pointed)
 for a,b,r in ((-1.0,.62,.13),(.95,-.35,.12),(.45,.95,.12),(1.8,.2,.16),(2.7,.55,.12),(-2.1,-.1,.15),(-1.5,.6,.11),(3.0,-.3,.14)):
  c=cos(b);k=1-.20*max(0,sin(b))**2;q=mid+Vector((sin(a)*c*.82*k,-cos(a)*c*.82*k,sin(b)*.92*(1.16 if b>0 else 1)));n=(q-Vector((0,.02,1.0))).normalized()
  B('lite_egg_freckles',q,(r,r*1.2,.022),'bread',BODY,rot=n.to_track_quat('Z','Y').to_euler()[:],seg=6,ring=4)
 for i,s in enumerate((-1,1)):
  tube(p,[(s*.24,.05,.34),(s*.24,.04,.06)],[.085,.075],'gold',LEGS[i],seg=6)
  for a in (-.50,0,.50):tube(p,[(s*.24,.03,.055),(s*.24+sin(a)*.32,.03-cos(a)*.32,.035)],[.075,.035],'gold',LEGS[i],seg=5)
# GOOSE. Mostly neck. She has found a brass horn.
def goose():
 p='lite_goose'
 def boat(q,u):
  back=max(0,u.y);q.z+=.30*back*back;q.x*=1-.30*back*back
  if q.z<0:q.z*=.85
  return q
 B(p,(0,.12,.76),(.62,.92,.52),'cream',BODY,seg=12,ring=8,shape=boat)
 for x,l in ((0,.42),(-.14,.36),(.14,.36)):plume(p,(x,.86,1.02),(x,.9,.55),.14,l,-.05,'cream','bread',TAIL,face=(1,0,0),thick=.06,n=3,seg=4)
 for i,s in enumerate((-1,1)):
  B(p,(s*.58,.16,.86),(.13,.60,.32),'cream',WINGS[i],rot=(.22,0,0),seg=8,ring=6)
  for z,l in ((.86,.46),(.70,.38)):plume(p,(s*.60,.52,z),(-s*.10,1,.12),.13,l,0,'bread','bread',WINGS[i],face=(0,0,1),thick=.05,n=3,seg=4)
  tube(p,[(s*.22,.05,.40),(s*.22,.04,.05)],[.075,.065],'custard',LEGS[i],seg=5)
  slab(p,(s*.22,-.12,.045),(.20,0,0),(0,.22,0),.03,'custard',LEGS[i],edge=1)
 tube(p,[(0,-.48,.86),(0,-.62,1.30),(0,-.50,1.78),(0,-.44,2.16)],[.30,.20,.165,.17],'cream',HEAD,seg=8)
 B(p,(0,-.52,2.26),(.26,.32,.25),'cream',HEAD,seg=9,ring=7)
 tube(p,[(0,-.76,2.24),(0,-1.02,2.16)],[.13,.07],'custard',HEAD,seg=6,squash=.6)
 tube(p,[(0,-.96,2.17),(0,-1.20,2.11),(0,-1.42,2.06)],[.05,.10,.30],'gold',HEAD,seg=9)
 tube(p,[(0,-1.415,2.062),(0,-1.40,2.065)],[.25,.10],'dark',HEAD,seg=9)
def gooseface():
 p='lite_goose_face'
 for s in (-1,1):
  B(p,(s*.215,-.66,2.33),(.055,.095,.105),'eyew',HEAD,seg=7,ring=5);B(p,(s*.250,-.690,2.325),(.035,.050,.060),'pupil',HEAD,seg=6,ring=4)
  # Heavy lids, sunk into the feathers. She has had quite enough of you.
  slab(p,(s*.195,-.675,2.425),(.075,s*.012,-s*0-.022),(-s*.028,-.13,-.040),.034,'leather',HEAD)
for fn in (balloon,thief,sack,piper,overbaked,egg,goose,gooseface):fn()
# The packing is hens.py's own, word for word.
exec(compile(src[src.index('out={}\ndef encode'):src.index("# The mother hen's own finery")],'hens.py pack','exec'),globals())
stored['parts'].update(out)
eol='\r\n' if '\r\n' in raw else '\n'
dest.write_bytes((raw.split('window.CKArmourKit=')[0]+'window.CKArmourKit='+json.dumps(stored,separators=(',',':'))+';'+eol).encode('utf8'))
print('new hens',{k:len(v[0])+len(v[1]) for k,v in out.items()})
if '--blend' in sys.argv:
 (repo/'build/chapel').mkdir(exist_ok=True,parents=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(repo/'build/chapel/Foes.blend'))

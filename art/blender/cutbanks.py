"""Lips of the six interrupted floors. Run field.py -- tour-cutbanks.
Six districts, four edges per district. A tile is 160 units, centred on a 320px cell at 1.5x.
"""
def banks():
 random.seed(601)
 for col,(top,side,trim) in enumerate([
  ('moon','stoneblue','icecap'),('slate','violet','slab'),('bronze','oak','brass'),
  ('mire','patina','sage'),('charcoal','bronze','ember'),('icecap','moon','iceblue')]):
  x=(col+.5)*640/3
  hot=col==4; frost=col==5
  for row in range(4):
   y=80+row*640/3
   if row==0:
    # Far bank, with a recessed face, projecting coping and a drip edge.
    depth=15 if frost else 24 if hot else 64 if col!=2 else 45
    slab('deep',x,y-80+depth/2,0,162,depth,3)
    for j in range(4):
     u=x+(j-1.5)*40
     h=depth-random.randrange(0,6)
     slab(side,u,y-80+h/2,2,39,h,8,2)
     slab(top,u,y-75,9,39,18,12,2.7)
     if col==0:
      geom('icecap','cap',u-9,y-57,-9,11,9,random.choice([28,40,54]),1,rx=pi)
     if col==2:
      drum(trim,u,y-72,16,5,5)
      slab('iron',u,y-59,7,7,28,5,2)
     if col==3:ball('moss',u+7,y-76,15,26,19,17)
    slab(trim,x,y-69,11,161,4,6,1)
   else:
    for j in range(5):
     step=(j-2)*32;thick=random.choice([13,17,19])
     xx=x+step if row==1 else x+(-76 if row==2 else 76)
     yy=y+77 if row==1 else y+step
     w,d=(31,thick) if row==1 else (thick,31)
     if hot or frost or col==3:
      geom(top,'ring',xx,yy,3,w*1.23,d*1.23/T,random.choice([7,11,15]),1.7,rz=random.uniform(-.31,.31))
     else:
      slab(top,xx,yy,2,w,d,9,2)
     if col==2 or hot:
      drum(trim,xx,yy,11,4 if col==2 else 3,4)
    if not (hot or frost or col==3):
     slab(trim,x if row==1 else xx,y+82 if row==1 else y,7,162 if row==1 else 4,4 if row==1 else 162,4)
   if hot:light(x,y,44,29,(1,.18,.028),63)
   if col in [0,5]:light(x,y,65,23,(.34,.79,1),68)

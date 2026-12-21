"""The Siege Coop. Model at rest on its four axles, facing local -Y.
Rigid joints are shared by the software and WebGL renderers."""
def siege_coop():
 def mount(o,j):
  o['socket']=j
  return o
 def block(pos,half,m,j=0,rot=(0,0,0)):
  o=center_mesh(cube('Coop timber',pos,half,M[m],bevel=min(.036,min(half)*.4),smooth=False))
  o.rotation_euler=rot
  return mount(o,j)
 def drum(pos,r,length,m,j=0,axis='x',end=None):
  angle={'x':(0,pi/2,0),'y':(pi/2,0,0),'z':(0,0,0)}[axis]
  return mount(cyl('Boss',pos,r,length,M[m],rot=angle,r2=end,verts=16),j)
 def gem(pos,size,m,j=0,rot=(0,0,0)):
  o=center_mesh(sphere('Carving',pos,size,M[m]))
  o.rotation_euler=rot
  return mount(o,j)
 # Four iron tyres with independent wooden spokes. The front pair
 # carries the weight of the ram. Keep .39 as the rolling radius.
 for i,y in enumerate((-.546,.546)):
  drum((0,y,.39),.104,2.12,'mail')
  for n,s in enumerate((-1,1)):
   j=i*2+n+1
   drum((s*.925,y,.39),.39,.259,'mail',j)
   drum((s*1.055,y,.39),.327,.046,'gold',j)
   drum((s*1.084,y,.39),.276,.038,'leather',j)
   for k in range(3):
    block((s*1.109,y,.39),(.029,.042,.288),'bread',j,(k*pi/3,0,0))
   drum((s*1.145,y,.39),.118,.125,'gold',j)
   drum((s*1.213,y,.39),.065,.032,'candyred',j)
 block((0,0,.698),(.865,.997,.163),'leather')
 block((0,0,.847),(.941,1.055,.081),'gold')
 block((0,.038,1.243),(.787,.842,.374),'void')
 for i in range(-3,4):
  block((i*.211,.907,1.234),(.097,.066,.388),'wood' if i%2 else 'leather')
 for side in [-1,1]:
  for y in [-.839,.827]:
   block((side*.784,y,1.254),(.088,.086,.431),'wood')
   block((side*.784,y,1.538),(.105,.106,.07),'gold')
  # Brass safety grille and two little eyes of the driver.
  for y in [-.657,0,.657]:
   block((side*.778,y,1.25),(.066,.038,.391),'gold')
  for y in [-.42,-.219]:
   gem((side*.788,y,1.257),(.048,.042,.081),'lantern')
  # Slate wing panels rise as the bell calls the side doors.
  j=10 if side<0 else 11
  tilt=(0,side*.388,0)
  block((side*.505,0,1.808),(.565,1.054,.089),'denim',j,tilt)
  for y in (-.969,-.51,0,.51,.969):
   block((side*.52,y,1.884),(.558,.2,.057),'candyred',j,tilt)
  for y in (-1.123,1.123):
   block((side*.524,y,1.86),(.58,.057,.093),'gold',j,tilt)
  block((side*1.029,0,1.61),(.048,1.164,.081),'gold',j)
  # Lifted and folded feather vanes, three colours like the crest.
  for k in range(3):
   gem((side*.99,.504-.268*k,1.438-.074*k),(.106,.471,.108),'gold' if k==1 else 'cream',j,(.41,0,0))
 block((0,0,2.068),(.086,1.153,.081),'gold')
 # Bronze ram slides in a bearing below the gable. Jaws part before impact.
 drum((0,-.833,1.208),.427,.348,'mail',0,'y')
 drum((0,-1.121,1.206),.29,.887,'wood',5,'y')
 drum((0,-1.203,1.206),.373,.124,'gold',5,'y')
 gem((0,-1.363,1.39),(.459,.389,.44),'cream',5)
 gem((0,-1.343,1.083),(.332,.382,.128),'candyred',5)
 for i in range(3):
  gem((0,-1.577+.167*i,1.793+.093*(i%2)),(.103,.157,.208),'candyred',5)
 for s in (-1,1):
  gem((s*.339,-1.552,1.444),(.139,.102,.159),'mail',5)
  gem((s*.392,-1.619,1.446),(.069,.056,.074),'lantern',5)
  block((s*.315,-1.563,1.583),(.167,.098,.044),'gold',5,(0,-s*.29,s*.42))
  gem((s*.105,-1.605,1.035),(.098,.123,.184),'candyred',7)
 drum((0,-1.767,1.305),.242,.5,'gold',5,'y',.034)
 gem((0,-1.75,1.164),(.181,.22,.084),'bread',7)
 # The moving bell and signal pennant share the ridge.
 for s in (-1,1):
  block((s*.237,.166,2.236),(.035,.05,.264),'leather')
 block((0,.166,2.48),(.302,.051,.042),'gold')
 drum((0,.166,2.293),.195,.296,'gold',13,'z',.071)
 drum((0,.166,2.122),.218,.054,'bread',13,'z')
 gem((0,.166,2.058),(.077,.078,.081),'lantern',13)
 drum((0,.819,2.328),.039,.785,'wood',0,'z')
 gem((0,.819,2.749),(.089,.086,.096),'gold')
 block((0,1.113,2.538),(.035,.307,.161),'candyred',12)
 block((0,1.389,2.538),(.038,.036,.162),'gold',12)
 for s in (-1,1):
  gem((s*.046,1.085,2.537),(.027,.087,.089),'cream',12)
group('siegeCoop',siege_coop)

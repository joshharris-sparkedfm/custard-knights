"""The last place setting. Front linen is separate for the reveal."""
def trestle():
    for sign in (-1,1):
        for d in (-1,1):
            x=sign*1.864
            panel('Carved oak',(x,d*.5,-.14),(.112,.109,.954),'wood')
            for z in (-1.04,-.872,.42):
                panel('Mortise',(x,d*.5,z),(.149,.142,.055),'leather')
                panel('Band',(x,d*.5,z+.057),(.151,.147,.012),'gold')
    panel('Supper board',(0,0,.746),(2.365,.729,.092),'leather')
    panel('Table linen',(0,0,.844),(2.401,.753,.036),'team')
    panel('Runner',(0,0,.886),(.41,.761,.014),'linen')
    for sign in (-1,1):
        panel('Border',(sign*.36,0,.902),(.017,.76,.006),'gold')
def linen():
    # Fluted wine-dyed linen. A short raised hem near the right trestle
    # leaves room for the seventh guest to look out.
    n=142
    vertices=[];faces=[];slots=[]
    for i in range(n+1):
        u=i/n
        x=(2*u-1)*2.397
        lift=max(0,1-((x-1.24)/.86)**2)**2
        for k,v in enumerate((0,.035,.37,.75,.86,.885,.94,.977,1)):
            sag=.057*cos(15*x)+.045*sin(8*x)
            z=.856-v*(1.873+sag-.918*lift)
            y=-.761-v**.55*(.16+.074*cos(x*15)+.032*sin(x*29)+.13*lift)
            vertices.append((x+.042*v*sin(x*11),y,z))
            if i and k:
                j=len(vertices)-1
                faces.append((j-10,j-1,j,j-9))
                slots.append(1 if k in (5,7) else 2 if k==8 else 3 if abs(x)<.367 and k<5 else 0)
    me=bpy.data.meshes.new('Scalloped damask')
    me.from_pydata(vertices,[],faces)
    for m in ('team','gold','umber','linen'):me.materials.append(M[m])
    for p,k in zip(me.polygons,slots):
        p.material_index=k
        p.use_smooth=True
    ob=bpy.data.objects.new('Damask',me)
    sc.collection.objects.link(ob)
    for i in range(15):
        x=(i-7)*.315
        if abs(x-1.24)>.8:
            boss((x,-.976-.059*cos(15*x),-.965-.057*cos(15*x)),(.025,.033,.091),'gold')
group('trestle',trestle)
group('damask',linen)

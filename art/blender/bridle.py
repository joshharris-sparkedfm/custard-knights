"""Bramble's field tack and a lighter poultry saddle, in mount bind space."""
def tack_rod(a,b,r,material,r2=None):
    d=Vector(b)-Vector(a)
    o=cyl('tack',(0,0,0),r,d.length,M[material],r2=r2,verts=8,smooth=False)
    o.location=(Vector(a)+Vector(b))*.5
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return o
def tack_bead(xyz,r,m,rot=0):
    o=sphere('harness',(0,0,0),r,M[m])
    o.location=xyz
    o.rotation_euler.y=rot
    return o
def tack_box(at,size,m,tilt=0):
    o=cube('fitting',(0,0,0),size,M[m],bevel=.025,smooth=False)
    o.location=at
    o.rotation_euler.y=tilt
    return o
def braid(points,r,m):
    for a,b in zip(points,points[1:]):tack_rod(a,b,r,m)
def bridle():
    # Graduated locks, with a longer central sweep and a tied dock.
    tack_bead((-.978,0,-.035),(.195,.166,.146),'leather')
    tack_bead((-1.091,0,-.114),(.109,.158,.14),'gold',.7)
    for s in [-1,0,1]:
        y=.115*s
        a=(-1.06,0,-.077)
        for j,b in enumerate([(-1.26,y,-.21),(-1.317,y,-.496),(-1.475,y*1.18,-.694+.1*abs(s)),(-1.67+.105*abs(s),y*1.34,-.73+.092*abs(s))]):
            radii=[.072,.113,.138,.103,.016]
            tack_rod(a,b,radii[j],'leather' if not s else 'wood',radii[j+1])
            a=b
    tack_bead((-.67,0,-.235),(.418,.504,.504),'wood')
    # Quilted pad, raised cantle and matching pommel.
    tack_box((-.452,0,.313),(.093,.434,.14),'leather',-.32)
    tack_box((-.466,0,.441),(.06,.447,.036),'gold',-.32)
    tack_box((.393,0,.351),(.056,.396,.099),'leather',.27)
    for s in [-1,1]:
        # Reins sag from each bit to the saddle horn, clear of the forelegs.
        braid([(1.38,.331*s,.498),(1.196,.429*s,.527),(.978,.46*s,.399),(.65,.466*s,.291),(.36,.375*s,.386)],.029,'leather')
        tack_bead((1.348,.354*s,.495),(.063,.04,.061),'gold')
        braid([(1.374,.35*s,.485),(1.471,.279*s,.782),(1.46,0,.879)],.031,'leather')
        braid([(1.346,.366*s,.496),(1.081,.441*s,.745),(.927,.39*s,1.031)],.036,'leather')
        tack_bead((1.062,.446*s,.752),(.059,.03,.061),'gold')
        braid([(.346,.484*s,.097),(.585,.504*s,-.255),(.858,.407*s,-.37),(1.045,.218*s,-.423),(1.04,0,-.433)],.061,'leather')
        tack_bead((.712,.493*s,-.308),(.073,.047,.072),'gold')
        # Hang two pointed wool skirts behind the stirrup leathers.
        for i in range(2):
            x=-.665+i*.257
            tack_box((x,.503*s,-.145),(.135,.048,.307),'team',-.10)
            tack_box((x+.024,.52*s,-.421),(.135,.051,.026),'gold',-.10)
            tack_box((x+.023,.51*s,-.461),(.09,.04,.09),'team',.785)
            tack_bead((x+.012,.555*s,-.256),(.042,.022,.042),'gold')
        tack_box((-.531,.523*s,.108),(.268,.042,.039),'leather')
        # Raised strap and an actual footboard rather than a painted diamond.
        tack_box((-.159,.649*s,.072),(.068,.035,.294),'leather',-.13)
        tack_box((.06,.739*s,-.226),(.179,.201,.033),'gold')
        tack_box((.06,.739*s,-.185),(.169,.19,.018),'leather')
        braid([(-.136,.613*s,.21),(-.079,.832*s,.105),(.006,.925*s,-.04),(.02,.913*s,-.211)],.029,'gold')
        tack_bead((-.082,.843*s,.11),(.044,.025,.047),'steel')
        for i in range(4):
            tack_bead((.39+.086*i,s*.19,.423+.175*i),(.163,.106,.23),'leather',.59)
def rooster_saddle():
    tack_bead((0,.062,1.147),(.607,.374,.112),'team')
    tack_bead((0,.057,1.198),(.543,.325,.094),'leather')
    for s in [-1,1]:
        braid([(.371*s,.153,1.236),(.586*s,.15,1.133),(.656*s,.179,.946)],.052,'leather')
        tack_box((.619*s,.047,.941),(.156,.112,.027),'gold')
        tack_bead((.737*s,.096,1.042),(.035,.061,.063),'gold')

"""Moveable property in the pantry and the seventh seat in the bakery."""
def panel(name,at,half,m,a=0):
    o=cube(name,(0,0,0),half,M[m],bevel=.021,smooth=False)
    o.location=at
    o.rotation_euler.y=a
def boss(at,scale,metal='gold'):
    o=sphere('brass',(0,0,0),scale,M[metal])
    o.location=at
def pantry_door():
    # Right-hand hinge at the origin. Leave a slot at Pip's eye level.
    for i in range(7):
        h=1.67+.17*sin(pi*(i+.5)/7)
        x=-.164-.313*i
        for y,m,w in [(0,'wood' if i%3 else 'leather',.104),(-.099,'wood',.025)]:
            if i in [2,3,4]:
                panel('top',(x,y,(h+.8)/2),(.154,w,(h-.8)/2),m)
                panel('base',(x,y,-.744),(.154,w,.912),m)
            else:panel('plank',(x,y,(h-1.656)/2),(.154,w,(h+1.656)/2),m)
    for x in [-.6,-1.593]:
        panel('carved jamb',(x,-.15,.49),(.05,.063,.39),'gold')
    for z in [.16,.83]:
        panel('bolt',( -1.1,-.15,z),(.53,.067,.047),'gold')
    for i in range(4):
        panel('bar',(-.78-.21*i,-.109,.5),(.024,.032,.29),'mail')
    for z in [-1.31,1.18]:
        panel('band',(-1.09,-.153,z),(1.11,.047,.091),'mail')
        panel('strap',(-.20,-.17,z),(.23,.054,.142),'visor')
        for x in [-.15,-.45,-.79,-1.15,-1.52,-1.95]:
            boss((x,-.214,z),(.044,.032,.044))
        cyl('pin',(-.01,0,z),.104,.41,M['gold'],verts=8)
    panel('lock',(-1.899,-.16,-.37),(.167,.074,.238),'visor',.04)
    boss((-1.899,-.263,-.33),(.098,.088,.098))
    panel('latch',(-1.97,-.311,-.37),(.175,.052,.048),'gold',.14)
    panel('brace',(-1.03,-.157,-.62),(.84,.049,.092),'leather',.53)
def pantry_frame():
    # Deep reveal, warm light behind the bars and three receding steps.
    # Its pivot is shared with the swinging right-hand hinge.
    panel('beyond',(-1.09,.34,.005),(1.16,.06,1.81),'void')
    for j in range(6):
        panel('rear plank',(-2+.36*j,.258,.08),(.175,.04,1.628),'leather')
    panel('window',(-1.1,.179,.47),(.57,.069,.523),'lantern')
    for x in [-1.48,-1.10,-.72]:panel('mullion',(x,.085,.49),(.021,.042,.539),'wood')
    for z in [.22,.71]:panel('rail',(-1.1,.082,z),(.611,.042,.027),'wood')
    for i in range(3):
        panel('step',(-1.1,.25-.12*i,-1.363-.178*i),(1.134,.22,.081),'leather' if i%2 else 'wood')
    for x in [-2.275,.094]:
        panel('reveal',(x,.103,.004),(.083,.214,1.825),'leather')
        panel('moulding',(x,-.116,.025),(.067,.044,1.752),'wood')
        for z in [-1.6,1.63]:
            panel('capital',(x,-.014,z),(.138,.173,.114),'leather')
            panel('bead',(x,-.034,z+.082),(.14,.181,.029),'gold')
    panel('lintel',(-1.09,.044,1.882),(1.392,.171,.124),'wood')
    panel('inset',(-1.09,-.121,1.9),(1.279,.042,.029),'gold')
    panel('keystone',(-1.09,-.154,1.887),(.154,.087,.157),'leather',.7854)
    boss((-1.09,-.241,1.89),(.095,.038,.095))
def seventh_chair():
    for d in [-1,1]:
        panel('front foot',(.61*d,-.5,-.95),(.079,.079,.57),'wood')
        panel('back post',(.61*d,.5,.04),(.087,.087,1.54),'wood')
        boss((.61*d,.5,1.61),(.129,.129,.115))
        for y in [-.5,.5]:panel('shoe',(.61*d,y,-1.483),(.094,.094,.055),'gold')
    for j in [-1,0,1]:panel('spindle',(j*.269,.5,.386),(.058,.054,.79),'wood')
    panel('crest',(0,.5,1.275),(.641,.125,.211),'leather')
    panel('rail',(0,.4,1.35),(.617,.042,.035),'gold')
    panel('seat',(0,0,-.382),(.73,.639,.108),'wood')
    panel('cushion',(0,0,-.23),(.706,.611,.077),'team')
group('pantryDoor',pantry_door)
group('pantryFrame',pantry_frame)
group('seventhChair',seventh_chair)

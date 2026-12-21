"""The improvised flour-store pen, separated for live actor occlusion."""
def store_back():
    for k in range(11):
        panel('Back slat',((k-5)*.303,.67,-.06),(.146,.051,1.21),'leather' if k%3 else 'wood')
        panel('Floor',((k-5)*.303,0,-1.14),(.146,.73,.066),'wood')
    for sign in [-1,1]:
        for yy in [-.57,.53]:
            panel('Corner',(sign*1.64,yy,0),(.085,.088,1.28),'wood')
        for yy in [-.29,0,.29]:
            panel('Side bars',(sign*1.61,yy,.04),(.026,.026,1.23),'mail')
        for zz in [-1.14,1.14]:
            panel('Side rail',(sign*1.61,0,zz),(.099,.72,.1),'wood')
        panel('Roof',(sign*.93,0,1.43),(.997,.836,.094),'leather',sign*.234)
        for yy in [-.79,.76]:
            panel('Gable',(sign*.93,yy,1.44),(.987,.078,.086),'wood',sign*.234)
        panel('Skirting',(sign*1.64,-.66,-1.2),(.132,.126,.134),'leather')
    panel('Ridge',(0,0,1.68),(.119,.866,.098),'gold')
    for i in range(3):
        panel('Vent',((i-1)*.39,.56,.61),(.109,.025,.41),'lantern')
def store_front():
    for k in [-4,-3,-2,-1,0,1,2,3,4]:
        x=k*.39
        panel('Iron stave',(x,-.706,0),(.03 if abs(k)!=4 else .066,.039,1.14),'mail' if abs(k)!=4 else 'leather')
        for d in [-1,1]:
            panel('Forged tenon',(x,-.706,.97*d),(.052,.05,.071),'gold')
            boss((x,-.825,1.12*d),(.038,.022,.038))
    for z in [1.12,-1.12]:
        panel('Bolted rail',(0,-.711,z),(1.737,.08,.108),'wood')
        panel('Lip',(0,-.79,z+.084),(1.734,.038,.025),'gold')
    for x in [-1.55,1.55]:
        for z in [-.74,.71]:
            panel('Strap',(x,-.77,z),(.144,.065,.084),'visor')
            boss((x,-.835,z),(.056,.024,.056))
    panel('Lock',(.39,-.798,-.71),(.199,.084,.23),'visor')
    boss((.39,-.898,-.69),(.131,.049,.126))
    panel('Keyhole',(.39,-.95,-.723),(.024,.017,.055),'leather')
def yolk_key():
    boss((0,0,-.067),(.435,.435,.503))
    boss((0,0,.11),(.38,.38,.519))
    for z,s in [(-.151,.437),(-.075,.444),(.01,.429)]:
        cyl('Gilded rim',(0,0,z),s,.035,M['cream' if z==-.075 else 'gold'],verts=20)
    for i in range(10):
        a=pi*i/5
        boss((.409*cos(a),.409*sin(a),-.081),(.065,.065,.067),'lantern')
group('coopBack',store_back)
group('coopFront',store_front)
group('yolkKey',yolk_key)
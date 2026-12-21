"""A curled dispatch in relief and a matching split wax seal."""
def emboss(label,x,z,size,m='umber',slant=0):
    glyph=bpy.data.curves.new('Tally lettering','FONT')
    glyph.body=label
    glyph.align_x='CENTER'
    glyph.align_y='CENTER'
    glyph.size=size
    glyph.space_character=1.115
    glyph.resolution_u=3
    glyph.extrude=.002
    glyph.shear=slant
    glyph.materials.append(M[m])
    o=bpy.data.objects.new('Lettering',glyph)
    sc.collection.objects.link(o)
    o.location=(x,-.073,z)
    o.rotation_euler.x=pi/2
    bpy.context.view_layer.update()
    mesh=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    relief=bpy.data.objects.new('Impression',mesh)
    sc.collection.objects.link(relief)
    relief.matrix_world=o.matrix_world.copy()
    bpy.data.objects.remove(o,do_unlink=True)
def seal():
    for sign in (-1,1):
        panel('Tail',(1.07+sign*.106,-.103,-1.234),(.087,.034,.344),'candyred',-sign*.132)
        panel('Weft',(1.07+sign*.144,-.144,-1.459),(.084,.009,.017),'gold',-sign*.132)
    boss((1.07,-.142,-.796),(.429,.116,.423),'candyred')
    boss((1.07,-.204,-.796),(.339,.077,.332),'rouge')
    for j in range(12):
        a=j*pi/6
        boss((1.07+.373*cos(a),-.153,-.796+.373*sin(a)),(.079,.071,.078),'candyred')
    # The marshal's rice sheaf, struck into the wax.
    for sign in (-1,1):
        for j in range(2):
            grain=sphere('Rice',(0,0,0),(.058,.025,.107),M['gold'])
            grain.location=(1.07+sign*.096,-.284,-.916+.16*j)
            grain.rotation_euler.y=sign*.73
    boss((1.07,-.27,-.603),(.05,.032,.098),'gold')
def evidence(order=False):
    panel('Parchment',(0,0,0),(1.84,.045,1.17),'cream')
    for s in (-1,1):
        panel('Gilt edge',(s*1.732,-.051,0),(.023,.006,1.15),'glaze')
        for j in range(3):
            w=1.927-j*.018
            r=.143-j*.037
            o=cyl('Curl',(0,-.042,s*1.187),r,2*w,M[('cream','glaze','linen')[j]],verts=24)
            o.rotation_euler.y=pi/2
        panel('Rule',(0,-.052,s*.973),(1.703,.005,.012),'glaze')
    for z in (.451,-.342):
        panel('Rule',(0,-.053,z),(1.566,.005,.011),'glaze')
    if order:
        emboss('BY ROYAL ORDER',0,.713,.227)
        emboss('BURN',-.756,.049,.49)
        emboss('THE MILL',.754,.045,.269)
        emboss('At sundown',-.519,-.658,.27,'umber',.21)
        seal()
        return
    emboss('MILL   /   RECEIVED',0,.713,.229)
    emboss('30',-.983,.072,.747,'umber')
    emboss('SACKS',.594,.213,.295)
    emboss('OF FLOUR',.594,-.117,.243)
    emboss('Marshal Rind',-.519,-.658,.284,'umber',.24)
    seal()
group('dispatch',evidence)
group('decree',lambda:evidence(True))

def supply_base():
    for side in (-1,1):
        for rear in (-1,1):
            x=1.244*side
            panel('Oak leg',(x,.496*rear,-.276),(.098,.109,.579),'wood')
            panel('Iron foot',(x,.496*rear,-.8),(.124,.131,.096),'mail')
        panel('Side rail',(0,side*.489,-.461),(1.24,.057,.081),'leather')
    for k in range(5):
        panel('Plank',(0,(k-2)*.309,.284),(1.49,.148,.113),'wood' if k%2 else 'glaze')
    panel('Apron',(0,-.618,-.16),(1.278,.05,.327),'team')
    for x in (-1.19,1.19):
        panel('Ribbon',(x,-.682,-.159),(.073,.024,.333),'cream')
        boss((x,-.74,.057),(.049,.041,.049),'gold')
    panel('Piping',(0,-.71,-.418),(1.268,.023,.043),'gold')
    for k in range(6):
        boss(((k-2.5)*.41,-.706,-.498),(.211,.038,.134),'team')
    panel('Lip',(0,-.78,.249),(1.471,.051,.037),'gold')
def cover():
    for side in (-1,1):
        for k in range(3):
            panel('Crate slat',(side*1.42,(k-1)*.432,.127),(.071,.202,.846),'leather')
        for z in (-.54,.59):
            panel('Brace',(side*1.452,0,z),(.095,.671,.093),'gold')
        panel('Clasp',(side*1.402,-.712,.116),(.116,.061,.799),'steel')
    panel('Reinforcement',(0,-.81,-.221),(1.37,.066,.16),'leather')
    for x in (-1.2,-.74,.74,1.2):boss((x,-.902,-.222),(.071,.052,.071))
    boss((0,-.923,-.223),(.442,.088,.431),'gold')
    boss((0,-1.011,-.223),(.347,.054,.348),'denim')
    for x in (-.09,.09):
        panel('Shield',(x,-1.075,-.189),(.058,.03,.184),'cream',-.56)
def fallen():
    for i in range(4):
        panel('Splinter',((i-1.5)*.37,.368*(i-1.5),-.639+i*.066),(1.156,.12,.079),'leather' if i%2 else 'wood',.13*(-1)**i)
    boss((.71,-.297,-.52),(.634,.493,.218),'cream')
    boss((.36,-.311,-.507),(.346,.342,.307),'team')
    panel('Broken leg',(-.56,-.365,-.347),(.08,.086,.418),'wood',-.572)
group('stall',supply_base)
group('slats',cover)
group('fallen',fallen)

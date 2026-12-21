"""Bow in wrist space. X follows the limbs and +Z is the line of flight."""
def stave(a,b,r1,r2,metal):
    v=Vector(b)-Vector(a)
    o=cyl('tiller',(0,0,0),r1,v.length+.006,M[metal],r2=r2,verts=8,parent=sw)
    o.location=(Vector(a)+Vector(b))*.5
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def yew():
    for s in [-1,1]:
        # The riser, laminated limbs and recurved horn tips.
        p=(0,0,0)
        for x,z,r,t,m in [(.154,0,.064,.056,'leather'),(.20,.01,.077,.066,'gold'),(.37,.054,.056,.051,'wood'),(.53,.026,.051,.044,'wood'),(.66,-.063,.044,.036,'wood'),(.76,-.156,.036,.028,'gold'),(.823,-.186,.031,.025,'wood'),(.887,-.149,.025,.011,'gold')]:
            end=(s*x,0,z)
            stave(p,end,r,t,m)
            p=end
        for j in range(3):
            x=.224+.039*j
            stave((s*x,0,.018+j*.01),(s*(x+.014),0,.022+j*.01),.060,.060,'team')
        sphere('tip',(s*.823,0,-.186),(.037,.031,.035),M['gold'],parent=sw)
def linen():
    for s in [-1,1]:
        stave((s*.823,0,-.186),(0,0,-.215),.009,.011,'cream')
def shaft():
    # The tail sits at the string centre. Fletching and head pull as one.
    for lo,hi,r,m,r2 in [(-.215,-.155,.029,'gold',.029),(-.155,.691,.022,'wood',.019),(.691,.745,.038,'gold',.038),(.745,.931,.077,'steel',.002)]:
        cyl('shaft',(0,0,(lo+hi)*.5),r,hi-lo,M[m],r2=r2,verts=8,parent=sw)
    for s in [-1,1]:
        stave((s*.053,0,-.146),(s*.018,0,-.023),.035,.014,'cream')
group('held_bow',yew)
group('bow_string',linen)
group('bow_shaft',shaft)

# The crossbow follows the same wrist axis and string joints. The spanning
# string sits above the stock, clear of the steel rail and the player's hand.
def tiller():
    for z,w,h,length,m in [(-.19,.163,.179,.43,'wood'),(.18,.155,.156,.46,'wood'),(.51,.12,.134,.32,'wood')]:
        cube('walnut',(0,0,z),(w/2,h/2,length/2),M[m],bevel=.014,parent=sw)
    stave((0,0,-.39),(0,0,-.344),.125,.119,'gold')
    for z in [-.12,.106,.387,.542,.64]:
        stave((0,0,z-.024),(0,0,z+.024),.106,.106,'gold')
    for s in (-1,1):
        stave((s*.052,.09,-.27),(s*.052,.09,.712),.023,.018,'steel')
        # Dark laminated yew with brass horn bindings and house pennants.
        p=(0,.047,.55)
        for x,z,r,t,m in [(.15,.562,.09,.079,'gold'),(.245,.574,.073,.058,'wood'),(.29,.566,.067,.068,'team'),(.47,.52,.063,.046,'wood'),(.56,.469,.048,.043,'gold'),(.735,.312,.046,.029,'wood'),(.823,.238,.035,.023,'gold'),(.87,.26,.026,.014,'gold')]:
            end=(s*x,.05+.081*x,z)
            stave(p,end,r,t,m)
            p=end
        sphere('horn',(s*.823,.12,.238),(.042,.044,.04),M['gold'],parent=sw)
        stave((s*.105,-.018,.42),(s*.323,.032,.55),.036,.024,'steel')
        stave((s*.065,0,.632),(s*.114,0,.785),.022,.018,'gold')
    stave((-.114,0,.785),(.114,0,.785),.018,.018,'gold')
def bridle():
    for s in (-1,1):
        stave((s*.823,.12,.238),(0,.12,.175),.012,.015,'cream')
def quarrel():
    for lo,hi,r,t,m in [(.175,.26,.031,.031,'gold'),(.26,1.146,.029,.023,'wood'),(1.146,1.21,.043,.042,'gold'),(1.21,1.438,.091,.003,'steel')]:
        stave((0,.12,lo),(0,.12,hi),r,t,m)
    for s in (-1,1):
        stave((s*.077,.12,.23),(s*.023,.12,.423),.038,.014,'team')
group('held_crossbow',tiller)
group('bow_bridle',bridle)
group('bow_quarrel',quarrel)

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

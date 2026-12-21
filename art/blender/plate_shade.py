"""Bake local visibility with Blender. Byte 11 stores occlusion (zero is clear).
Work on individual rigid parts so separate sockets never darken an alternate kit.
Run after armour.py with Blender in background mode.
"""
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import base64, struct, json, math
def bake(parts):
    rays=[]
    for i in range(32):
        r=math.sqrt((i+.5)/32)
        a=i*2.39996323
        rays.append((math.cos(a)*r,math.sin(a)*r,math.sqrt(1-r*r)))
    for key, item in parts.items():
        data=bytearray(base64.b64decode(item[0]))
        rows=list(struct.iter_unpack('<hhhBBbbbB',data))
        coords=[Vector(row[:3])/4096 for row in rows]
        triangles=list(struct.iter_unpack('<HHH',base64.b64decode(item[1])))
        tree=BVHTree.FromPolygons(coords,triangles,all_triangles=True)
        total=0
        for i,row in enumerate(rows):
            n=Vector(row[5:8]).normalized()
            if n.length_squared<.5:continue
            u=n.orthogonal().normalized()
            v=n.cross(u)
            origin=coords[i]+n*.004
            amount=0
            for a,b,h in rays:
                d=tree.ray_cast(origin,u*a+v*b+n*h,.35)[3]
                if d is not None:amount+=1-d/.35
            value=round(255*amount/len(rays))
            data[i*12+11]=value
            total+=value
        item[0]=base64.b64encode(data).decode('ascii')
        print(key,len(coords),round(total/len(coords),2),flush=True)
if __name__=='__main__':
    path=Path(__file__).resolve().parents[2]/'game/armour-kit.js'
    prefix,encoded=path.read_text('utf8').split('window.CKArmourKit=',1)
    kit=json.loads(encoded.strip().rstrip(';'))
    bake(kit['parts'])
    path.write_text(prefix+'window.CKArmourKit='+json.dumps(kit,separators=(',',':'))+';\n','utf8')

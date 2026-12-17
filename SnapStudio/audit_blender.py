"""Independent triangle tests in Blender on the current JS-generated cage."""
import json,math,bpy
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
out=Path(__file__).resolve().parents[1]/'work'/'refine'
def tree(p,t):
 return BVHTree.FromPolygons(p,t,all_triangles=True)
results=[]
for item in json.loads((out/'checks.json').read_text()):
 name=item['name'];m=json.loads((out/(name+'.skin')).read_text())
 p=m['points'];t=[q[:3] for q in m['faces']];tags=[q[3] for q in m['faces']]
 obj=tree(p,t)
 pairs=[(a,b) for a,b in obj.overlap(obj) if a<b and not set(t[a]).intersection(t[b])]
 categories={}
 for a,b in pairs:
  k=tags[a]+'-'+tags[b];categories[k]=categories.get(k,0)+1
 leg=m['ht']
 wt=m['wt'];wp=m['wp'];contacts=0;distance=None
 if wt and leg:
  a=tree(m['hp'],leg);b=tree(wp,wt);contacts=len(a.overlap(b))
  distance=round(min(a.find_nearest(Vector(pt))[-1] for pt in wp),4)
 pp=[Vector(v) for v in p]
 normals=[(pp[b]-pp[a]).cross(pp[c]-pp[a]) for a,b,c in t]
 degenerate=sum(n.length<1.e-10 for n in normals)
 if pairs:
  j,k=pairs[0];q=p[t[j][0]];print(name,categories,'first',tags[j],tags[k],[round(c,3) for c in q],flush=True)
 item.update(coreIntersections=len(pairs),regions=categories,degenerate=degenerate,wingToLegIntersections=contacts,wingSampleClearance=distance)
 results.append(item)
print(len(results),'fitted bodies. Max intersections',max(i['coreIntersections'] for i in results),'Wing vs leg',sum(i['wingToLegIntersections'] for i in results),'Degenerate',sum(i['degenerate'] for i in results),flush=True)
(out/'audit.json').write_text(json.dumps(results,indent=1))
failed=[q['name'] for q in results if q['coreIntersections'] or q['degenerate'] or q['wingToLegIntersections'] or q['rootGrowth']>0]
assert not failed,failed

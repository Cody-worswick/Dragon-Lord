"""Check Blender's actual imported bind pose and independent deformations.
No clips, keyframes or user scenes are written. --fbx exports the rest pose only."""
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from collections import defaultdict
here=Path(__file__).resolve().parent
root=here.parent/'work'/'snap';out=here.parent/'work'/'refine'
model=json.loads((here/'rig-order.json').read_text())
report={}
ctx=bpy.context

def positions(meshes):
 ctx.view_layer.update()
 deps=ctx.evaluated_depsgraph_get();result={}
 for ob in meshes:
  q=ob.evaluated_get(deps);world=q.matrix_world
  result[ob.name]=[world@v.co for v in q.data.vertices]
 return result

def collision(meshes,pos):
 def tree(o):
  return BVHTree.FromPolygons(pos[o.name],[tuple(f.vertices) for f in o.data.polygons],all_triangles=True)
 by={o.name:o for o in meshes}
 if not all(n in by for n in ['Wings','Hind legs']):return 0
 return len(tree(by['Wings']).overlap(tree(by['Hind legs'])))

def test(path,count):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(path),disable_bone_shape=True)
 objects=[ob for ob in ctx.scene.objects if ob.type=='MESH']
 rig,=[ob for ob in ctx.scene.objects if ob.type=='ARMATURE']
 assert len(objects)==count,(path,[o.name for o in objects])
 assert {b.name:b.parent.name if b.parent else None for b in rig.data.bones}==model
 assert all(ob.data.color_attributes and ob.data.materials and len(ob.data.polygons)>0 for ob in objects)
 assert all(math.isfinite(x) for ob in objects for v in ob.data.vertices for x in v.co)
 assert all(any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers) for o in objects)
 assert all(abs(sum(g.weight for g in v.groups)-1)<1e-5 and len(v.groups)<=4 for o in objects for v in o.data.vertices)
 start=positions(objects);lookup=defaultdict(list)
 for name,pts in start.items():
  for i,p in enumerate(pts):lookup[tuple(round(c,5) for c in p)].append((name,i))
 pairs=[]
 for hits in lookup.values():
  for i,(a,j) in enumerate(hits):
   for b,k in hits[i+1:]:
    if a!=b:pairs.append((a,j,b,k))
 tests={}
 def clear():
  for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
  ctx.view_layer.update()
 def rotate(name,axis,degrees):
  b=rig.pose.bones[name];origin=b.head.copy()
  b.matrix=Matrix.Translation(origin)@Matrix.Rotation(math.radians(degrees),4,axis)@Matrix.Translation(-origin)@b.matrix
  ctx.view_layer.update()
 for kind in ['tail','wingIn','wingOut','leg','foreleg','knee','elbow']:
  clear()
  if kind=='tail':
   for i in range(1,8):rotate('tail0'+str(i),'Z',5)
  if kind in ('wingIn','wingOut'):
   for side,d in [('L',1),('R',-1)]:
    rotate('wing_upper.'+side,'X',d*(24 if kind=='wingIn' else -22))
    rotate('wing_fore.'+side,'Z',d*(-12 if kind=='wingIn' else 7))
  if kind=='leg':rotate('thigh.L','Y',16)
  if kind=='foreleg':rotate('fore_thigh.R','Y',-14)
  if kind=='knee':rotate('shin.R','Y',-18)
  if kind=='elbow':rotate('fore_shin.L','Y',16)
  pos=positions(objects)
  gap=max(((pos[a][i]-pos[b][j]).length for a,i,b,j in pairs),default=0)
  assert gap<.00003,(path,kind,gap)
  static='Wings' if kind in ('leg','knee') else 'Hind legs'
  motion=max(((p-q).length for p,q in zip(start.get(static,[]),pos.get(static,[]))),default=0)
  if kind in ('foreleg','elbow'):
   # A pectoral bend should not drag the independently mounted wing.
   drift=max(((p-q).length for p,q in zip(start.get('Wings',[]),pos.get('Wings',[]))),default=0)
   motion=max(motion,drift)
  assert motion<.00002,(path,kind,motion)
  moved={'tail':'Tail','leg':'Hind legs','knee':'Hind legs','foreleg':'Forelegs','elbow':'Forelegs','wingIn':'Wings','wingOut':'Wings'}[kind]
  distance=max(((p-q).length for p,q in zip(start.get(moved,[]),pos.get(moved,[]))),default=0)
  if moved in pos:assert distance>.01,(moved,distance)
  contacts=collision(objects,pos)
  assert not contacts,(path,kind,contacts)
  tests[kind]=dict(seamGapM=gap,independentDriftM=motion,maxMovementM=round(distance,4),wingLegContacts=contacts)
  if '-fin-' in path.stem and kind=='tail':
   # The fin shares the subdivided dorsal edge with both body and tail.
   for region in ('Torso','Tail'):
    bound=[(a,i,b,j) for a,i,b,j in pairs if {a,b}=={'Spines',region}]
    assert len(bound)>3,(path,region,len(bound))
    tests[kind][region+'FinAnchors']=len(bound)
    if region=='Tail':
     travel=max((pos[a][i]-start[a][i]).length for a,i,b,j in bound)
     assert travel>.02,(path,travel)
     tests[kind]['finTravelM']=round(travel,5)
 clear()
 report[path.stem]=dict(bones=len(rig.data.bones),parts=len(objects),triangles=sum(len(o.data.polygons) for o in objects),boundaryPairs=len(pairs),poses=tests)
 print(path.stem,count,'meshes',len(pairs),'seam pairs, max posed gap',max(t['seamGapM'] for t in tests.values()),'contacts',[t['wingLegContacts'] for t in tests.values()],flush=True)
 return objects,rig

def export(objects,rig):
 bpy.ops.object.select_all(action='DESELECT')
 for ob in objects:ob.select_set(True)
 ctx.view_layer.objects.active=next(o for o in objects if o.name=='Torso')
 bpy.ops.object.join()
 mesh=ctx.view_layer.objects.active;mesh.name='DL_Anatomy_Studio'
 # FBX needs per-corner texture coordinates to export tangents.
 me=mesh.data;layer=me.uv_layers.new(name='DetailUV')
 for f in me.polygons:
  axis=max(range(3),key=lambda i:abs(f.normal[i]))
  for i in f.loop_indices:
   p=me.vertices[me.loops[i].vertex_index].co
   layer.data[i].uv=(p[(axis+1)%3],p[(axis+2)%3])
 me.update()
 rig.name='Armature';rig.select_set(True);ctx.view_layer.update()
 bpy.ops.export_scene.fbx(filepath=str(out/(mesh.name+'.fbx')),use_selection=True,object_types={'MESH','ARMATURE'},apply_unit_scale=True,apply_scale_options='FBX_SCALE_NONE',use_mesh_modifiers=False,colors_type='LINEAR',prioritize_active_color=True,mesh_smooth_type='FACE',use_tspace=True,use_triangles=True,add_leaf_bones=False,bake_anim=False,use_armature_deform_only=True,axis_forward='-Y',axis_up='Z',path_mode='STRIP')

out.mkdir(parents=True,exist_ok=True)
for name,count in [('Torso',1),('Cirrus',8),('Emberwing',9)]:
 objects,rig=test(root/(name+'.glb'),count)
if '--fbx' in sys.argv:export(objects,rig)
if '--matrix' in sys.argv:
 for pat in ('[01][01][01].glb','wide-[01][01][01].glb','limbs-[01][01][01].glb','glacier-[01][01][01].glb','review-[01][01][01].glb','reattach-[01][01][01].glb','spade-fin-*.glb','whip-fin-*.glb'):
  for path in sorted(out.glob(pat)):test(path,8 if pat.startswith('review-') else 9)
(out/'poses.json').write_text(json.dumps(report,indent=1))

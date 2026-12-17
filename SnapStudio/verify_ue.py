import unreal as u,json
from pathlib import Path
base=Path(__file__).resolve().parents[1]
expected=json.loads((base/'SnapStudio'/'UE_check.json').read_text())
original=json.loads((base/'QA'/'UE_check.json').read_text())['DL_AAAAAAA']
assert len(expected)==1
out={}
for code,v in expected.items():
 mesh=u.EditorAssetLibrary.load_asset(v['skeletalMesh'])
 assert isinstance(mesh,u.SkeletalMesh)
 skeleton=mesh.get_editor_property('skeleton')
 bones=[str(b) for b in skeleton.get_reference_pose().get_bone_names()]
 assert bones==v['bones'] and len(bones)==104
 assert mesh.has_vertex_colors()
 materials=mesh.get_editor_property('materials')
 def applied():
  return all(s.get_editor_property('material_interface') and s.get_editor_property('material_interface').get_name()=='M_DragonColor' for s in mesh.get_editor_property('materials'))
 if not applied():
  m=u.EditorAssetLibrary.load_asset('/Game/AnatomyStudio/M_DragonColor')
  assert m is not None
  indices=[]
  for item in materials:
   item.set_editor_property('material_interface',m)
   indices.append(item)
  mesh.set_editor_property('materials',indices)
  assert u.EditorAssetLibrary.save_loaded_asset(mesh,False)
 assert applied(),code
 out[code]=dict(asset=mesh.get_path_name(),slots=len(materials),vertexColors=mesh.has_vertex_colors(),skeleton=skeleton.get_name(),boneCount=len(bones),sharedOrderMatch=bones==original['bones'])
(base/'SnapStudio'/'UE_reopen.json').write_text(json.dumps(out,indent=2))

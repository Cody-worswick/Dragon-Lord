"""Unreal 5.9 editor commandlet. Keep each proportional bind pose, match by names."""
import unreal as u,os,traceback,json
from pathlib import Path
root=Path(__file__).resolve().parents[1];lib=u.EditorAssetLibrary;tools=u.AssetToolsHelpers.get_asset_tools()
me=u.MaterialEditingLibrary;folder='/Game/AnatomyStudio';result={}
def props(o,**kw):
 for k,v in kw.items():o.set_editor_property(k,v)
 return o
def shader():
 path=folder+'/M_DragonColor'
 if lib.does_asset_exist(path):return lib.load_asset(path)
 m=tools.create_asset('M_DragonColor',folder,u.Material,u.MaterialFactoryNew())
 props(m,two_sided=True)
 me.set_material_usage(m,u.MaterialUsage.MATUSAGE_SKELETAL_MESH)
 vc=me.create_material_expression(m,u.MaterialExpressionVertexColor,-440,0)
 me.connect_material_property(vc,'',u.MaterialProperty.MP_BASE_COLOR)
 v=props(me.create_material_expression(m,u.MaterialExpressionConstant,-330,230),r=.62)
 me.connect_material_property(v,'',u.MaterialProperty.MP_ROUGHNESS)
 lib.save_loaded_asset(m,False);return m
m=shader()
select=[]
for f in sorted((root/'work'/'refine').glob('DL_Anatomy_Studio.fbx')):
 name=f.stem
 if select and name not in select:continue
 try:
  ui=props(u.FbxImportUI(),automated_import_should_detect_type=False,import_mesh=True,import_as_skeletal=True,mesh_type_to_import=u.FBXImportType.FBXIT_SKELETAL_MESH,import_materials=False,import_textures=False,import_animations=False,create_physics_asset=False)
  props(ui.get_editor_property('skeletal_mesh_import_data'),convert_scene=True,convert_scene_unit=True,normal_import_method=u.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS_AND_TANGENTS,vertex_color_import_option=u.VertexColorImportOption.REPLACE)
  t=props(u.AssetImportTask(),filename=str(f),destination_path=folder,destination_name=name,automated=True,replace_existing=True,save=True,options=ui,factory=u.FbxFactory())
  tools.import_asset_tasks([t])
  objs=[lib.load_asset(k) for k in t.get_editor_property('imported_object_paths')]
  sk=next(z for z in objs if isinstance(z,u.SkeletalMesh))
  skeleton=sk.get_editor_property('skeleton');slots=sk.get_editor_property('materials')
  resolved=[props(s,material_interface=m) for s in slots]
  props(sk,materials=resolved)
  lib.save_loaded_asset(sk,False);lib.save_loaded_asset(skeleton,False)
  sub=u.get_editor_subsystem(u.SkeletalMeshEditorSubsystem)
  result[name]=dict(skeletalMesh=sk.get_path_name(),skeleton=skeleton.get_path_name(),colors=sk.has_vertex_colors(),slots=len(slots),lods=sub.get_lod_count(sk),bounds=str(sk.get_imported_bounds()).split('{')[-1])
  try:result[name]['bones']=[str(b) for b in skeleton.get_reference_pose().get_bone_names()]
  except Exception:pass
 except Exception:result[name]={'error':traceback.format_exc()}
 (root/'SnapStudio'/'UE_check.json').write_text(json.dumps(result,indent=2))
 if 'error' in result[name]:u.log_error(result[name]['error'])

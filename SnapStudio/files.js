function glbData(s,geom,packed){
 const json={asset:{generator:'Dragon Lord Anatomy Studio',version:'2.0'},scene:0,scenes:[{name:s.name,nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],materials:[{name:'Dragon pigment',doubleSided:true,pbrMetallicRoughness:{roughnessFactor:.74,metallicFactor:0}}],extras:{dragonLord:s}};
 let chunks=[],offset=0;
 function stream(arr,target,type,componentType,count,extra={}){
  const view=json.bufferViews.length;
  json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:arr.byteLength,target});offset+=arr.byteLength;chunks.push(new Uint8Array(arr.buffer));
  return json.accessors.push({bufferView:view,componentType,count,type,...extra})-1
 }
 // Match the existing 104-slot hierarchy. Bind pivots use this dragon's
 // proportions. Skinning data is attached to named meshes, never baked into a pose.
 const parents={"root":null,"pelvis":"root","spine":"pelvis","chest":"spine","neck01":"chest","neck02":"neck01","neck03":"neck02","neck04":"neck03","neck05":"neck04","head":"neck05","jaw":"head","eye.L":"head","eye.R":"head","wing_upper.L":"chest","wing_fore.L":"wing_upper.L","wing_thumb.L":"wing_fore.L","wing_finger01_01.L":"wing_fore.L","wing_finger01_02.L":"wing_finger01_01.L","wing_finger01_03.L":"wing_finger01_02.L","wing_finger02_01.L":"wing_fore.L","wing_finger02_02.L":"wing_finger02_01.L","wing_finger02_03.L":"wing_finger02_02.L","wing_finger03_01.L":"wing_fore.L","wing_finger03_02.L":"wing_finger03_01.L","wing_finger03_03.L":"wing_finger03_02.L","wing_finger04_01.L":"wing_fore.L","wing_finger04_02.L":"wing_finger04_01.L","wing_finger04_03.L":"wing_finger04_02.L","wing_upper.R":"chest","wing_fore.R":"wing_upper.R","wing_thumb.R":"wing_fore.R","wing_finger01_01.R":"wing_fore.R","wing_finger01_02.R":"wing_finger01_01.R","wing_finger01_03.R":"wing_finger01_02.R","wing_finger02_01.R":"wing_fore.R","wing_finger02_02.R":"wing_finger02_01.R","wing_finger02_03.R":"wing_finger02_02.R","wing_finger03_01.R":"wing_fore.R","wing_finger03_02.R":"wing_finger03_01.R","wing_finger03_03.R":"wing_finger03_02.R","wing_finger04_01.R":"wing_fore.R","wing_finger04_02.R":"wing_finger04_01.R","wing_finger04_03.R":"wing_finger04_02.R","tail01":"pelvis","tail02":"tail01","tail03":"tail02","tail04":"tail03","tail05":"tail04","tail06":"tail05","tail07":"tail06","thigh.L":"pelvis","shin.L":"thigh.L","hock.L":"shin.L","foot.L":"hock.L","toe01.L":"foot.L","talon01.L":"toe01.L","toe02.L":"foot.L","talon02.L":"toe02.L","toe03.L":"foot.L","talon03.L":"toe03.L","toe04.L":"foot.L","talon04.L":"toe04.L","thigh.R":"pelvis","shin.R":"thigh.R","hock.R":"shin.R","foot.R":"hock.R","toe01.R":"foot.R","talon01.R":"toe01.R","toe02.R":"foot.R","talon02.R":"toe02.R","toe03.R":"foot.R","talon03.R":"toe03.R","toe04.R":"foot.R","talon04.R":"toe04.R","fore_thigh.L":"chest","fore_shin.L":"fore_thigh.L","fore_hock.L":"fore_shin.L","fore_foot.L":"fore_hock.L","fore_toe01.L":"fore_foot.L","fore_talon01.L":"fore_toe01.L","fore_toe02.L":"fore_foot.L","fore_talon02.L":"fore_toe02.L","fore_toe03.L":"fore_foot.L","fore_talon03.L":"fore_toe03.L","fore_toe04.L":"fore_foot.L","fore_talon04.L":"fore_toe04.L","wing_finger05_01.L":"wing_fore.L","wing_finger05_02.L":"wing_finger05_01.L","wing_finger05_03.L":"wing_finger05_02.L","fore_thigh.R":"chest","fore_shin.R":"fore_thigh.R","fore_hock.R":"fore_shin.R","fore_foot.R":"fore_hock.R","fore_toe01.R":"fore_foot.R","fore_talon01.R":"fore_toe01.R","fore_toe02.R":"fore_foot.R","fore_talon02.R":"fore_toe02.R","fore_toe03.R":"fore_foot.R","fore_talon03.R":"fore_toe03.R","fore_toe04.R":"fore_foot.R","fore_talon04.R":"fore_toe04.R","wing_finger05_01.R":"wing_fore.R","wing_finger05_02.R":"wing_finger05_01.R","wing_finger05_03.R":"wing_finger05_02.R"};
 const names=Object.keys(parents),node=Object.fromEntries(names.map((k,i)=>[k,i])),bind=[];
 for(let name of names){
  const pos=geom.joints[name],parent=parents[name],translation=parent?sub(pos,geom.joints[parent]):pos;
  if(!translation.every(Number.isFinite))throw Error('Invalid bind position for '+name);
  const item={name,translation};json.nodes.push(item);
  if(parent)(json.nodes[node[parent]].children??=[]).push(node[name]);
  else json.scenes[0].nodes.push(node[name]);
  bind.push(1,0,0,0,0,1,0,0,0,0,1,0,...mul(pos,-1),1)
 }
 const inverseBindMatrices=stream(new Float32Array(bind),undefined,'MAT4',5126,names.length);
 json.skins=[{name:'DragonLord',joints:names.map(k=>node[k]),inverseBindMatrices,skeleton:node.root}];
 let color=palettes[s.palette].slice(1).map(h=>rgb(h).map(x=>x<.04045?x/12.92:((x+.055)/1.055)**2.4));
 for(let k of K){
  let {xyz,rgb:values,tri}=geom.groups[k];if(!tri.length)continue;
  let n=values.length,lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  xyz.forEach((x,j)=>{lo[j%3]=min(lo[j%3],x);hi[j%3]=max(hi[j%3],x)});
  let pos=stream(new Float32Array(xyz),34962,'VEC3',5126,n,{min:lo.map(Math.fround),max:hi.map(Math.fround)}),
   normal=stream(new Float32Array(packed.localNormals[k].flatMap(v=>norm(v)>.99?v:[0,1,0])),34962,'VEC3',5126,n),
   col=stream(new Float32Array(values.flatMap((c,i)=>mul(color[c],(geom.groups[k].shade[i]??1)**2.2))),34962,'VEC3',5126,n),
   index=stream(new Uint32Array(tri),34963,'SCALAR',5125,tri.length);
  const bones=new Uint16Array(n*4),influence=new Float32Array(n*4);
  geom.groups[k].weights.forEach((weights,i)=>{
   for(const [j,[name,value]] of Object.entries(bind4(weights)).entries()){
    if(node[name]===undefined)throw Error('Unknown joint '+name);
    bones[4*i+j]=node[name];influence[4*i+j]=value
   }
  });
  const js=stream(bones,34962,'VEC4',5123,n),ws=stream(influence,34962,'VEC4',5126,n);
  let name=info[k][0];json.scenes[0].nodes.push(json.nodes.length);json.nodes.push({name,mesh:json.meshes.length,skin:0});
  json.meshes.push({name,primitives:[{attributes:{POSITION:pos,NORMAL:normal,COLOR_0:col,JOINTS_0:js,WEIGHTS_0:ws},material:0,indices:index}]})
 }
 json.buffers[0].byteLength=offset;
 let encoded=new TextEncoder().encode(JSON.stringify(json)),sz=(encoded.length+3)&~3;
 let data=new Uint8Array(28+sz+offset),dv=new DataView(data.buffer);
 [0x46546c67,2,data.length,sz,0x4e4f534a].forEach((v,i)=>dv.setUint32(4*i,v,true));
 data.fill(32,20,20+sz);data.set(encoded,20);dv.setUint32(20+sz,offset,true);dv.setUint32(24+sz,0x004e4942,true);
 let k=28+sz;for(const chunk of chunks){data.set(chunk,k);k+=chunk.length}return data
}
function download(blob,ext){
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(state.name.replace(/[^a-z0-9_-]+/gi,'-')||'Dragon')+ext;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#save').onclick=()=>download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'.dragon.json');
$('#load').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return;
 try{if(f.size>64000)throw Error('size');let value=valid(await f.text());
 action(()=>{state=value;selected='body'},true);changeCam('free');message('Design opened')}
 catch{message('Choose a .dragon.json design from this editor')}
};
$('#export').onclick=()=>{let t=$('#popup');t.hidden=!t.hidden;$('#export').setAttribute('aria-expanded',!t.hidden)};
document.addEventListener('click',e=>{if(!e.target.closest('#export')){$('#popup').hidden=true;$('#export').setAttribute('aria-expanded','false')}});
$('#glb').onclick=()=>download(new Blob([glbData(state,mesh,packed)],{type:'model/gltf-binary'}),'.glb');
$('#photo').onclick=()=>{
 render();canvas.toBlob(b=>{if(b)download(b,'.png')})
};
try{let previous=localStorage.getItem(storage);if(previous)state=valid(previous)}catch{}
sync(true);storeDesign();new ResizeObserver(()=>{dirty=true;render()}).observe($('#scene'));

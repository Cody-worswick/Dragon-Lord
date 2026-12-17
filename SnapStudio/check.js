'use strict';
// Reuse the exact offline geometry and export functions without a DOM or GPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','work','snap');
fs.mkdirSync(root,{recursive:true});
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8').replace(/^\uFEFF/,'');
const a=read('anatomy.js'),r=read('render.js'),f=read('files.js'),u=read('ui.js');
const html=read('Dragon-Lord-Anatomy-Studio.html').replace(/\r/g,'');
for(const source of [a,r,u,f])assert.ok(html.includes(source.replace(/\r/g,'')));
const ctx={TextEncoder};vm.createContext(ctx);
vm.runInContext([a,r.slice(r.indexOf('const rgb='),r.indexOf('function program(')),f.slice(0,f.indexOf('function download(')),u.slice(u.indexOf('function valid('),u.indexOf('function storeDesign(')),u.slice(u.indexOf('function attach('),u.indexOf('function choose(')),
 "const spec=['size','x','y','z'];let state=initial();this.api={K,initial,valid,attach,assemble,glbData,bake,state}"].join('\n'),ctx);
const {K,initial,valid,attach,assemble,glbData,bake,state}=ctx.api;
let cases=0;
function test(s,save){
 const mesh=assemble(s);cases++;
 for(const k of K){
  const {xyz,tri,rgb}=mesh.groups[k];
  assert.equal(!!xyz.length,s.parts[k].on);
  assert.equal(xyz.length,rgb.length*3);assert.equal(tri.length%3,0);
  assert.ok(xyz.every(Number.isFinite)&&tri.every(i=>Number.isInteger(i)&&i>=0&&i<rgb.length));
  assert.ok(rgb.every(i=>i>=0&&i<11));
  assert.ok(mesh.anchors[k].every(Number.isFinite));
 }
 if(save){
  const data=glbData(s,mesh,bake(mesh,s.palette));
  const b=Buffer.from(data);assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);
  const n=b.readUInt32LE(12),meta=JSON.parse(b.subarray(20,n+20).toString());
  assert.equal(meta.nodes.filter(v=>v.mesh!==undefined).length,K.filter(k=>s.parts[k].on).length);
  assert.equal(meta.skins[0].joints.length,104);
  const rig=JSON.parse(read('rig-order.json'));
  for(let [i,bone] of Object.keys(rig).entries()){
   assert.equal(meta.nodes[i].name,bone);
   if(rig[bone])assert(meta.nodes.find(q=>q.name===rig[bone]).children.includes(i))
  }
  for(let mesh of meta.meshes){let attrs=mesh.primitives[0].attributes;assert(attrs.JOINTS_0&&attrs.WEIGHTS_0)}
  assert.equal(meta.buffers[0].byteLength,b.length-n-28);
  assert.equal(JSON.stringify(valid(JSON.stringify(meta.extras.dragonLord))),JSON.stringify(s));
  fs.writeFileSync(path.join(root,save+'.glb'),b);
  fs.writeFileSync(path.join(root,save+'.dragon.json'),JSON.stringify(s,null,2));
 }
 return mesh
}
const start=test(state,'Emberwing');
for(const k of K){attach(k,false);test(state);attach(k);if(k==='head')attach('horns');test(state)}
for(const k of K)attach(k,false);test(state,'Torso');
attach('horns');assert(state.parts.head.on);const short=test(state);
attach('neck');assert(test(state).anchors.head[0]<short.anchors.head[0]);
for(const k of K)attach(k);
for(const k of K){
 for(const axis of ['size','x','y','z']){
  for(const value of [50,135,200]){state.parts[k][axis]=value;test(state)}
  state.parts[k][axis]=100
 }
 state.parts[k].style=1;test(state);state.parts[k].style=0
}
state.parts.wings.z=152;let stretched=test(state);const width=m=>Math.max(...m.groups.wings.xyz.filter((_,i)=>i%3===2));
assert(width(stretched)>1.3*width(start));
attach('arms',false);state.parts.tail.style=1;state.parts.head.style=1;state.parts.neck.x=125;state.parts.horns.style=1;state.palette=1;state.name='Cirrus';test(state,'Cirrus');
let bad=initial();bad.parts.head.x=-1;assert.throws(()=>valid(JSON.stringify(bad)));
console.log(cases+' mesh states passed. Three GLB files and JSON round trips passed.');

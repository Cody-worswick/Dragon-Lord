/* Repeatable surface/weight checks. Mesh data for the independent Blender BVH
   test stays in the ignored work folder. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8').replace(/^\uFEFF/,'');
const out=path.resolve(__dirname,'../work/refine');
fs.mkdirSync(out,{recursive:true});
const {initial,assemble,K}=require('./anatomy.js'),order=JSON.parse(read('rig-order.json'));
const r=read('render.js'),f=read('files.js'),ctx={TextEncoder};
vm.createContext(ctx);
vm.runInContext([read('anatomy.js'),r.slice(r.indexOf('const rgb='),r.indexOf('function program(')),f.slice(0,f.indexOf('function download(')),'this.api={bake,glbData}'].join('\n'),ctx);
const {bake,glbData}=ctx.api,all=[];
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function inspect(s,name,render=false){
 const m=assemble(s),g=m.groups,skin=m.skinMesh,indices=m.cage.stations,rows=m.cage.frames;
 const faces=skin.triangles,points=skin.outP.map(p=>p.p),edges=new Map(),owners=new Map();
 const n=points.length;
 assert(points.every(p=>p.every(Number.isFinite)),name+' skin coordinates');
 let duplicates=0,normDelta=0,weightDelta=0,positionDelta=0,maxWingHip=0;
 assert.equal(Object.keys(m.joints).length,104);
 for(let bone of Object.keys(order)){assert(m.joints[bone]?.every(Number.isFinite),bone)}
 for(let [a,b,c] of faces){
  for(let [i,j] of [[a,b],[b,c],[c,a]]){
   const id=Math.min(i,j)*n+Math.max(i,j);
   if(!edges.has(id))edges.set(id,[0,0]);
   const e=edges.get(id);e[0]++;e[1]+=i>j?1:-1
  }
 }
 for(const [count,dir] of edges.values())assert.equal(count===2&&dir===0,true,name+' manifold');
 for(let k of K){
  const piece=g[k];
  assert.equal(piece.weights.length,piece.rgb.length);
  for(let j=0;j<piece.weights.length;j++){
   const w=piece.weights[j];let sum=0;
   for(let b in w){assert(b in order&&Number.isFinite(w[b])&&w[b]>=0);sum+=w[b];if(k==='wings'&&/pelvis|thigh|hock|shin|tail|toe|talon|foot/.test(b))maxWingHip=Math.max(maxWingHip,w[b])}
   assert(Math.abs(sum-1)<1e-5,k+' weight sum');
   const id=piece.shared[j];if(id===undefined)continue;
   const n=piece.smooth[j],p=piece.xyz.slice(3*j,3*j+3);
   if(owners.has(id)){
    const prev=owners.get(id);duplicates++;
    normDelta=Math.max(normDelta,dist(prev.n,n));
    positionDelta=Math.max(positionDelta,dist(prev.p,p));
    for(const b of Object.keys({...w,...prev.w}))weightDelta=Math.max(weightDelta,Math.abs((w[b]||0)-(prev.w[b]||0)))
   }else owners.set(id,{k,p,w,n})
  }
 }
 assert.equal(owners.size-edges.size+faces.length,2);
 assert.equal(maxWingHip+normDelta+weightDelta+positionDelta,0);
 // The joint is medial to the thigh or shoulder. The torso supplies
 // two adaptive bands before the selectable limb begins.
 for(const rim of m.cage.windows.filter(t=>t.k==='arms'||t.k==='legs')){
  const prefix=rim.k==='arms'?'fore_':'',suffix=rim.d<0?'.L':'.R';
  const [hip,knee,ankle,foot]=['thigh','shin','hock','foot'].map(b=>m.joints[prefix+b+suffix]);
  if(rim.k==='legs'){
   // The inner face must reach the underside of the rump. A seam test
   // alone cannot detect an upper thigh hanging off the outer flank.
   const inner=rim.uv.findIndex(([u,b])=>Math.abs(u)<1e-6&&b>.999);
   const at=points[rim.indices[inner]];
   const row=rows[indices.b11],dorsal=points[row.ring[0]],ventral=points[row.ring[12]];
   const depth=(dorsal[1]-at[1])/(dorsal[1]-ventral[1]);
   assert(depth>.73,name+' thigh ends too far up flank');
  }
  if(rim.k==='arms'){
   // The chest wall continues down around the inner arm. The upper
   // boundary stays a full sector below the wing's last corner.
   const inner=rim.uv.map(([u,b],j)=>({j,u,b})).filter(q=>q.b>.98);
   assert.equal(inner.length,2);
   for(const {j} of inner){
    const row=rows.find(r=>r.ring.includes(rim.indices[j]));
    const top=points[row.ring[0]][1],low=points[row.ring[12]][1];
    const depth=(top-points[rim.indices[j]][1])/(top-low);
    assert(depth>.74,name+' foreleg ends too high on chest');
   }
   const wing=m.cage.windows.find(t=>t.k==='wings'&&t.d===rim.d);
   if(wing)assert(wing.j1<rim.j0&&!rim.indices.some(id=>wing.indices.includes(id)),name+' shoulder overlaps wing')
  }
  const outer=Math.max(...rim.loops.slice(0,5).flat().map(i=>rim.d*points[i][2]));
  assert(hip[1]>knee[1]&&knee[1]>ankle[1]&&ankle[1]>foot[1],name+' vertical order');
  assert(outer>Math.abs(hip[2])*1.8,name+' internal pivot');
  assert(prefix?knee[0]>ankle[0]:knee[0]<ankle[0]&&foot[0]<ankle[0],name+' leg bend');
  assert(rim.loops[1].every(id=>['body',rim.k].every(k=>g[k].shared.includes(id))),name+' leg cut')
 }
 const belly=[];let growth=0;
 if(s.parts.tail.on){
  for(let row of rows.slice(indices.b13)){
   const top=points[row.ring[0]],bot=points[row.ring[12]],side=points[row.ring[6]];
   belly.push([row.tag,top[1]-bot[1],(side[2]-points[row.ring[18]][2])*.5]);
  }
  for(let i=2;i<belly.length;i++)growth=Math.max(growth,belly[i][1]-belly[i-1][1],belly[i][2]-belly[i-1][2]);
 }
 const hems=m.hems.map(q=>Math.max(...q.hem.map(v=>v.p[0])));
 const {xyz,tri}=g.wings;
 const hind=g.legs;
 const hp=Array.from({length:hind.xyz.length/3},(_,j)=>hind.xyz.slice(3*j,3*j+3)),ht=Array.from({length:hind.tri.length/3},(_,j)=>hind.tri.slice(3*j,3*j+3));
 const wp=Array.from({length:xyz.length/3},(_,j)=>xyz.slice(3*j,3*j+3)),wt=Array.from({length:tri.length/3},(_,j)=>tri.slice(3*j,3*j+3));
 fs.writeFileSync(path.join(out,name+'.skin'),JSON.stringify({points,faces,wp,wt,hp,ht}));
 const q={name,faces:faces.length,vertices:owners.size,shared:duplicates,positionDelta,normDelta,weightDelta,maxWingHip,maxHemX:hems.length?Math.max(...hems):null,rootGrowth:+growth.toFixed(5)};
 all.push(q);
 if(render)fs.writeFileSync(path.join(out,name+'.glb'),glbData(s,m,bake(m,s.palette)));
 if(name==='000')fs.writeFileSync(path.join(out,'taper.json'),JSON.stringify(belly));
}
for(let b=0;b<2;b++)for(let t=0;t<2;t++)for(let w=0;w<2;w++){
 const s=initial();s.parts.body.style=b;s.parts.tail.style=t;s.parts.wings.style=w;
 s.palette=(b+t+w)%3;const n=''+b+t+w;inspect(s,n,true);
 for(let j=0;j<2;j++){
  let a=initial();a.parts.body.style=b;a.parts.tail.style=t;a.parts.wings.style=w;
  a.parts.head.style=j;a.parts.horns.style=j;a.parts.neck.style=j;a.parts.legs.style=j;a.parts.arms.style=j;a.parts.crest.style=j;
  a.parts.tail.x=j?160:60;a.parts.tail.y=j?145:67;a.parts.tail.z=j?175:64;
  a.parts.wings.y=j?70:155;a.parts.wings.z=j?135:70;
  inspect(a,n+(j?'-long':'-short'))
 }
}
for(let k of ['tail','wings','neck','head','legs','arms','body','horns']){
 for(let size of [50,200]){
  const s=initial();s.parts[k].size=size;inspect(s,k+'-'+size)
 }
}
// Isolate length, height and width at both ends of each limb and body slider.
for(const k of ['body','arms','legs'])for(const axis of ['x','y','z'])for(const size of [50,200]){
 const s=initial();s.parts[k][axis]=size;inspect(s,k+'-'+axis+size)
}
// Wide, shallow wing case observed in the editor. Repeat with both
// torso, tail and wing styles to check for hidden coupling at larger spans.
for(let b=0;b<2;b++)for(let t=0;t<2;t++)for(let w=0;w<2;w++){
 const s=initial();s.palette=1;
 const values={body:[b,100,101,74,92],neck:[1,100,153,108,50],head:[1,100,100,100,100],
 horns:[0,126,117,65,100],wings:[w,124,200,64,200],crest:[1,85,93,94,70],tail:[t,100,124,96,105]};
 for(let [k,[style,size,x,y,z]] of Object.entries(values))Object.assign(s.parts[k],{style,size,x,y,z});
 inspect(s,'wide-'+b+t+w,true)
}
// Rebuild the full Cartesian product independently of the wing/tail cases.
// glacier uses the proportions from the low, wide-wing blue review model.
for(let b of [0,1])for(let fore of [0,1])for(let hind of [0,1]){
 for(let preset of ['limbs-','glacier-','review-','reattach-']){
  const long=preset==='review-'||preset==='reattach-';
  const s=long?JSON.parse(read('Examples/Long.dragon.json')):preset==='glacier-'?JSON.parse(read('Examples/Glacier.dragon.json')):initial();
  if(preset==='reattach-')s.parts.wings.on=true;
  s.palette=1;
  s.parts.body.style=b;s.parts.arms.style=fore;s.parts.legs.style=hind;
  inspect(s,preset+b+fore+hind,true)
 }
}
// Thin torsos and bulky hamstrings leave little knee clearance.
for(const b of [0,1])for(const l of [0,1]){
 const s=initial();
 s.parts.body.style=b;s.parts.legs.style=l;s.parts.body.z=50;
 inspect(s,'narrow-'+b+l)
}
// Recheck the inside of both shoulders when a long or short arm
// changes the height of the chest, with the wing present and removed.
for(let b of [0,1])for(let f of [0,1])for(let w of [0,1])for(let size of [50,200]){
 const s=initial();s.parts.body.style=b;s.parts.arms.style=f;s.parts.wings.on=!!w;s.parts.arms.size=size;
 inspect(s,'shoulder-'+b+f+w+'-'+size)
}
// Exact blue Fin profile from the studio and the matching Whip variation.
for(const style of [0,1])for(const size of [50,100,150,200]){
 const s=JSON.parse(read('Examples/Fin.dragon.json'));
 Object.assign(s.parts.tail,{size,style});
 inspect(s,(style?'whip-fin-':'spade-fin-')+size,true)
}
for(let k of K.slice(1)){
 const s=initial();s.parts[k].on=false;if(k==='head')s.parts.horns.on=false;
 inspect(s,'off-'+k)
}
fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(all,null,1));
console.log(all.length,'models passed structural checks. Largest change in radius or height during taper:',Math.max(...all.map(s=>s.rootGrowth)));

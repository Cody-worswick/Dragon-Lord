// Geometry regression for the saved blue fin. Compare emitted meshes in
// local coordinates so bending and extra length do not count as resizing.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {assemble}=require('./anatomy.js');
const example=()=>JSON.parse(fs.readFileSync(path.join(__dirname,'Examples','Fin.dragon.json'),'utf8'));
const point=(g,i)=>g.xyz.slice(i*3,i*3+3);
const dist=(p,q)=>Math.hypot(...p.map((a,i)=>a-q[i]));
function same(a,b){
 assert.equal(a.length,b.length);
 assert(a.every((v,i)=>Math.abs(v-b[i])<1e-8),'shape changed')
}
const profile=(g,i,n)=>Array.from({length:n-1},(_,k)=>dist(point(g,i+k),point(g,i+n-1)));
function checkWeb(m){
 const {skin,rim}=m.web,g=m.groups.crest;
 assert.equal(rim.length,m.rays.length);
 const start=skin[0].index,edges=new Map(),index=(a,b)=>Math.min(a,b)*g.rgb.length+Math.max(a,b);
 const surface=g.tri.slice(g.tri.findIndex(i=>i>=start));
 assert.equal(surface.length,3*(skin.length+rim.length-2));
 for(let i=0;i<surface.length;i+=3){
  const [a,b,c]=surface.slice(i,i+3);
  for(const [x,y] of [[a,b],[b,c],[c,a]]){
   assert(x>=start&&x!==y);
   const k=index(x,y);
   edges.set(k,(edges.get(k)||0)+1)
  }
 }
 const outline=[...skin,...rim.slice().reverse()];
 for(let i=0;i<outline.length;i++){
  const k=index(outline[i].index,outline[(i+1)%outline.length].index);
  assert.equal(edges.get(k),1,'membrane border');edges.delete(k)
 }
 for(const n of edges.values())assert.equal(n,2,'hole inside membrane');
 for(let i=0;i<rim.length;i++){
  const r=m.rays[i];
  same(point(g,rim[i].index),r.rim);
  assert.deepEqual(g.weights[rim[i].index],r.w);
 }
}
let spike,spade,spacing,tests=0;
const counts={};
for(const style of [0,1])for(const axis of ['size','x','y','z'])for(const fin of [0,1]){
 const samples=[];
 for(const value of [50,100,150,200]){
  const s=example();s.parts.tail.style=style;s.parts.tail[axis]=value;s.parts.crest.style=fin;
  const m=assemble(s),g=m.groups.crest;tests++;
  for(let i=0;i<m.rays.length;i++){
   const r=m.rays[i],size=profile(g,r.first,42);
   same(size,spike??=size);
   same(point(g,r.first+41),r.high);
   if(i){
    const dt=r.t-m.rays[i-1].t;
    same([dt],[spacing??=dt])
   }
  }
  if(style===0){
   const t=m.groups.tail,sig=profile(t,t.rgb.length-92,92);
   same(sig,spade??=sig)
  }
  if(fin)checkWeb(m);
  else assert.equal(g.rgb.length,m.rays.length*42);
  const row=m.cage.frames[m.cage.stations.b15],boundary=m.skinMesh.outP[row.ring[0]].p[0];
  assert(m.roots[0][0]<boundary&&m.roots.at(-1)[0]>boundary);
  samples.push(m.rays.length)
 }
 if(axis==='size'||axis==='x')assert(samples.slice(1).every((n,i)=>n>samples[i]));
 if(fin)counts[(style?'Whip':'Spade')+'-'+axis]=samples
}
const s=example();s.parts.crest.on=false;
assert(!assemble(s).groups.crest.tri.length);
s.parts.crest.on=true;s.parts.tail.on=false;
const trunk=assemble(s);assert.equal(trunk.groups.tail.tri.length,0);checkWeb(trunk);
console.log(tests+2,'crest variations. Counts at 50, 100, 150 and 200 percent',counts);

// Compact WebGL 2 renderer. A single context draws the model, thumbnails and ID pass.
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const canvas=$('#model'),floor=$('#ground'),gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});
if(!gl){$('#error').hidden=false;throw Error('WebGL 2 is unavailable')}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function bake(mesh,palette){
 let buffer=[],ranges={},coords=[],localNormals={};
 const colors=palettes[palette].slice(1).map(rgb);
 for(const k of K){
  let {xyz,tri,rgb:paint}=mesh.groups[k],start=buffer.length/10,pts=Array.from({length:xyz.length/3},(_,i)=>xyz.slice(i*3,i*3+3));
  let normals=pts.map(()=>[0,0,0]),id=K.indexOf(k)+1;
  for(let i=0;i<tri.length;i+=3){
   let a=tri[i],b=tri[i+1],c=tri[i+2],n=cross(sub(pts[b],pts[a]),sub(pts[c],pts[a]));
   for(let j of [a,b,c])normals[j]=add(normals[j],n);
  }
  const group=mesh.groups[k];
  normals=normals.map((vec,i)=>group.smooth[i]||unit(vec));localNormals[k]=normals;
  for(let i of tri)buffer.push(...pts[i],...normals[i],...mul(colors[paint[i]],group.shade[i]??1),id);
  for(const p of pts)coords.push(p);
  ranges[k]={start,n:buffer.length/10-start,pts}
 }
 return {verts:new Float32Array(buffer),ranges,coords,localNormals}
}
function program(vertex,fragment){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src);
  gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
const vs=`
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 base;layout(location=3)in float part;
uniform vec3 right,up,eye,center;
uniform vec2 scale;
uniform mat3 sun;
uniform float reach;
uniform bool depth;
out vec3 pos,N,C,sc;
flat out float id;
void main(){
 vec3 q=p-center;
 vec3 s=sun*q/reach;
 sc=s*.5+.5;
 pos=p;N=n;C=base;id=part;
 gl_Position=depth?vec4(s,1.):vec4(dot(q,right)*scale.x,dot(q,up)*scale.y,-dot(q,eye)/64.,1.);
}`;
const fs=`
in vec3 pos,N,C,sc;flat in float id;
uniform vec3 eye,light;uniform bool pick,shadows;uniform bool clay;
uniform sampler2D shadowTex;out vec4 frag;
void main(){
 if(pick){frag=vec4(id/255.,0,0,1);return;}
 vec3 face=normalize(cross(dFdx(pos),dFdy(pos)));
 vec3 n=normalize(N);
 if(dot(n,face)<0.)n=-n;
 n=normalize(mix(n,face,.045));
 float sh=0.;
 if(shadows&&min(sc.x,sc.y)>0.&&max(sc.x,sc.y)<1.){
  float bias=.00084+.00148*(1.-max(0.,dot(n,light)));
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
   sh+=float(sc.z-bias>texture(shadowTex,sc.xy+vec2(x,y)/1536.).r)/9.;
 }
 float key=max(0.,dot(n,light))*(1.-.72*sh);
 float bounce=max(0.,dot(n,normalize(vec3(.78,.22,-.61))));
 float rim=pow(clamp(1.-abs(dot(n,eye)),0.,1.),3.);
 vec3 fill=vec3(.48,.46,.49)+vec3(.16,.17,.20)*n.y+.11*max(0.,dot(n,eye));
 float gloss=pow(max(0.,dot(n,normalize(light+eye))),28.)*(1.-.84*sh);
 vec3 c=(clay?vec3(.755,.746,.713):C)*(fill+vec3(.66,.63,.58)*key+.30*bounce)+vec3(.86,.7,.55)*gloss*.155;
 c+=vec3(.41,.60,.70)*bounce*.165+rim*vec3(.10,.104,.13);

 frag=vec4(c,1.);
}`;
const main=program(vs,fs),depthProgram=program(vs,'void main(){}');
const vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12)}
gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);
const tex=gl.createTexture(),fb=gl.createFramebuffer(),res=1536;
gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,res,res);
for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
let clay=false;
let state=initial(),selected='wings',mesh,packed,zoom=1,yaw=-.404,pitch=.19,pan=[0,0],camera,mode='orbit',dirty=true,showPins=false;
const Yaxis=[0,1,0],light=unit([-.61,1,.56]),sx=unit(cross(Yaxis,light)),sy=cross(light,sx),sun=[0,1,2].flatMap(i=>[sx[i],sy[i],-light[i]]);
function axes(y,p){
 let eye=[sin(y)*cos(p),sin(p),cos(y)*cos(p)],right=[cos(y),0,-sin(y)];
 return {eye,right,up:cross(eye,right)}
}
function view(points,w,h,angle,elevation,thumb=false){
 let {eye,right,up}=axes(angle,elevation),x=Infinity,y=x,z=x,X=-x,Y=-x,Z=-x;
 for(let v of points){let a=dot(v,right),b=dot(v,up),c=dot(v,eye);x=min(x,a);X=max(X,a);y=min(y,b);Y=max(Y,b);z=min(z,c);Z=max(Z,c)}
 const span=max(.1,X-x),height=max(.1,Y-y),reach=Math.hypot(span,height,Z-z)*.6;
 let rate=min(w*(thumb?.92:.88)/span,h*(thumb?.85:.72)/height);
 if(!thumb)rate=min(rate,w*.91/9.15,h*.76/5.15)*zoom;
 let center=add(add(mul(right,(x+X)*.5),mul(up,(y+Y)*.5)),mul(eye,(z+Z)*.5));
 if(!thumb)center=sub(center,add(mul(right,pan[0]/rate),mul(up,pan[1]/rate)));
 const project=p=>[w*.5+dot(sub(p,center),right)*rate,h*.5-dot(sub(p,center),up)*rate];
 return {eye,right,up,center,reach,scale:[2*rate/w,2*rate/h],project,rate}
}
function draw(cam,geometry,pass){
 const depth=pass==='depth',pk=pass==='pick',p=depth?depthProgram:main,u=k=>gl.getUniformLocation(p,k);
 gl.bindFramebuffer(gl.FRAMEBUFFER,depth?fb:null);gl.viewport(0,0,depth?res:canvas.width,depth?res:canvas.height);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);
 for(let k of ['eye','right','up','center'])gl.uniform3fv(u(k),cam[k]);
 gl.uniform3fv(u('light'),light);gl.uniform2fv(u('scale'),cam.scale);gl.uniformMatrix3fv(u('sun'),false,sun);
 gl.uniform1f(u('reach'),cam.reach);
 gl.uniform1i(u('depth'),depth?1:0);gl.uniform1i(u('pick'),pk?1:0);gl.uniform1i(u('shadows'),pass==='full'?1:0);
 gl.uniform1i(u('clay'),pass==='full'&&clay?1:0);
 gl.bindTexture(gl.TEXTURE_2D,depth?null:tex);
 gl.drawArrays(gl.TRIANGLES,geometry.start,geometry.n);
}
function ground(cam,w,h,dpr){
 const ctx=floor.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 let at=cam.project([0,0,0]),R=cam.rate;
 ctx.save();ctx.translate(...at);ctx.scale(R,R*max(.061,abs(sin(pitch))));
 let grd=ctx.createRadialGradient(0,0,.2,0,0,6.9);
 grd.addColorStop(0,'#84745a39');grd.addColorStop(1,'#84745a00');ctx.strokeStyle=grd;ctx.lineWidth=.009;
 ctx.beginPath();for(let i=-14;i<=14;i++){
  let r=i*.5;ctx.moveTo(-7,r);ctx.lineTo(7,r);ctx.moveTo(r,-7);ctx.lineTo(r,7)
 }ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,4.01,0,TAU);ctx.strokeStyle='#8672564d';ctx.lineWidth=.012;ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,4.16,0,TAU);ctx.setLineDash([.025,.15]);ctx.stroke();ctx.setLineDash([]);
 ctx.restore();
 if(pitch<-.01)return;
 function spot(x,z,dx,dy,opacity){
  ctx.save();ctx.translate(...cam.project([x,0,z]));ctx.scale(dx*R,dy*R*max(.15,sin(pitch)));
  let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(52,31,18,'+opacity+')');g.addColorStop(1,'rgba(70,53,30,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 spot(0,0,3.3*dims(state,'body')[0],2.05,.22);
 for(let k of ['arms','legs'])if(state.parts[k].on){
  let p=packed.ranges[k].pts.filter(v=>v[1]<.06);
  for(let d of [-1,1]){let pts=p.filter(v=>v[2]*d>0);
   if(pts.length){let q=mul(pts.reduce(add),1/pts.length);spot(q[0],q[2],.65*dims(state,k)[0],.39,.38)}
  }
 }
}
function upload(data){gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data.verts,gl.DYNAMIC_DRAW)}
function thumbnails(){
 const def=initial();def.palette=state.palette;
 for(let k of K)def.parts[k].style=state.parts[k].style;
 let a=bake(assemble(def),def.palette);
 // The library card represents the unloaded base. Assembled torso boundaries
 // are open to their neighboring components and must not be displayed alone.
 for(const k of K)def.parts[k].on=k==='body';
 const bare=bake(assemble(def),def.palette);
 canvas.width=256;canvas.height=142;
 for(let k of K){
  if(k==='body')upload(bare);else if(k==='neck')upload(a);
  let t=$('#img-'+k),g=(k==='body'?bare:a).ranges[k],v=view(g.pts,256,142,k==='wings'?-.80:k==='horns'?.63:-.44,k==='wings'?.52:.24,true);
  draw(v,g,'thumbnail');let ctx=t.getContext('2d');ctx.clearRect(0,0,256,142);ctx.drawImage(canvas,0,0);
 }
 upload(packed)
}
function refreshGeometry(){
 mesh=assemble(state);packed=bake(mesh,state.palette);upload(packed);dirty=true
}
function render(){
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=min(2,window.devicePixelRatio||1);
 if(w<1||h<1)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  floor.width=canvas.width=Math.round(w*dpr);floor.height=canvas.height=Math.round(h*dpr);dirty=true
 }
 camera=view(packed.coords,w,h,yaw,pitch);
 const full={start:0,n:packed.verts.length/10};
 if(dirty)draw(camera,full,'depth');
 draw(camera,full,'full');dirty=false;ground(camera,w,h,dpr);indicators();
}
function pick(x,y){
 let px=new Uint8Array(4),rect=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height;
 draw(camera,{start:0,n:packed.verts.length/10},'pick');
 gl.readPixels(clamp(Math.floor((x-rect.x)*w/rect.width),0,w-1),clamp(h-1-Math.floor((y-rect.y)*h/rect.height),0,h-1),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 draw(camera,{start:0,n:packed.verts.length/10},'full');
 return K[px[0]-1]
}

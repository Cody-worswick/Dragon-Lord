const icons={
 undo:'M8 4 3 9l5 5M3 9h10c9 0 9 11 1 11h-3',redo:'M16 4l5 5-5 5m5-5H11c-9 0-9 11-1 11h3',
 folder:'M3 19V5h7l2 3h8v3M3 19l3-8h16l-3 8Z',save:'M4 3h12l4 4v14H4ZM8 3v6h7V3m-7 18v-7h8v7',
 box:'M12 2 3 7v10l9 5 9-5V7Zm0 10L3 7m9 5 9-5m-9 5v10',down:'m6 9 6 6 6-6',photo:'M2 4h20v16H2Zm0 13 6-6 5 5 3-3 6 6M17 8h.1',
 bare:'M3 6l9-4 9 4-9 4Zm0 6 9 4 9-4M3 18l9 4 9-4',
 orbit:'M12 3a9 9 0 1 0 0.01 0M3 8c-5 3 1 8 9 8s14-5 9-8m-3 5 3 1-1 3',
 expand:'M4 10V4h6M4 4l16 16m-6 0h6v-6M14 4h6v6M4 14v6h6',
 pin:'M7 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm16 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm-8 11a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM7 7h10M6 10l4 5m4 0 4-5',
 out:'M18 10a8 8 0 1 0 0 .01M16 16l5 5M6 10h8',in:'M18 10a8 8 0 1 0 0 .01M16 16l5 5M6 10h8m-4-4v8',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 reset:'M3 4v6h6m-6 0a9 9 0 1 1 1 7',help:'M22 12a10 10 0 1 1 0-.01M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01',
 plus:'M5 12h14m-7-7v14',x:'M6 6l12 12M6 18 18 6',ok:'M4 12l5 5 11-11',
 cut:'M4 5h16M9 5V3h6v2m-9 0 1 16h10l1-16m-8 5v6m4-6v6',
 xaxis:'M3 12h18M8 7l-5 5 5 5M16 7l5 5-5 5', yaxis:'M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5', zaxis:'M5 19 19 5M5 12v7h7m0-14h7v7',
 saved:'M21 12a9 9 0 1 1 0-.01M8 12l3 3 5-6'
};
function icon(n){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'}
for(let b of all('[data-i]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.i));
const storage='dragon-lord.snap.v1',undo=[],redo=[],spec=['size','x','y','z'],label=['Overall size','Length','Height','Width'];
let timer,saveTimer,raf=0,drag=null,changeStart=null;
const current=()=>state.parts[selected],snapshot=()=>JSON.stringify(state),pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
function message(t){let el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,2300)}
function valid(raw){
 let a=JSON.parse(raw),b=initial();
 if(a.version!==1||!Number.isInteger(a.palette)||!palettes[a.palette]||typeof a.name!=='string')throw Error('Invalid design');
 b.name=a.name.slice(0,26);b.palette=a.palette;
 for(let k of K){
  let p=a.parts[k],q=b.parts[k];
  if(typeof p.on!=='boolean'||![0,1].includes(p.style))throw Error('Missing part');
  q.on=p.on;q.style=p.style;
  for(let d of spec){if(!Number.isInteger(p[d])||p[d]<50||p[d]>200)throw Error('Size outside range');q[d]=p[d]}
 }
 b.parts.body.on=true;if(!b.parts.head.on)b.parts.horns.on=false;
 return b
}
function storeDesign(){
 try{localStorage.setItem(storage,snapshot());$('#saveState').innerHTML=icon('saved')+'Saved in this browser'}
 catch{$('#saveState').textContent='Use Save design to keep this model'}
 $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length
}
function commit(old){
 if(old&&old!==snapshot()){undo.push(old);if(undo.length>75)undo.shift();redo.length=0}
 changeStart=null;storeDesign()
}
function step(back){
 const stack=back?undo:redo,other=back?redo:undo;
 if(!stack.length)return;
 other.push(snapshot());state=valid(stack.pop());changeStart=null;sync(true);storeDesign()
}
function action(fn,thumb=false){
 let prev=snapshot();fn();commit(prev);sync(thumb)
}
function attach(k,on=true){
 if(k==='body')return;
 if(k==='horns'&&on)sHead(true);
 if(k==='head')sHead(on);
 state.parts[k].on=on;
 function sHead(value){state.parts.head.on=value;if(!value)state.parts.horns.on=false}
}
function choose(k,willAttach=false){
 if(!K.includes(k))return;selected=k;
 if(!current().on&&willAttach){action(()=>attach(k));message(info[k][0]+' snapped on')}
 else sync();
}
function remove(){
 if(selected==='body')return;
 let add=!current().on;action(()=>attach(selected,add));
 message(info[selected][0]+(add?' snapped on':' removed'))
}
for(let k of K){
 let b=document.createElement('button');b.className='tile';b.dataset.key=k;b.setAttribute('aria-label',info[k][0]);
 b.innerHTML='<canvas width="256" height="142" id="img-'+k+'"></canvas>'+info[k][0]+'<span class="tag"></span>';
 b.onclick=()=>{if(!b.suppress)choose(k,true);b.suppress=false};
 b.onpointerdown=e=>{
  if(e.button!==0)return;b.suppress=false;b.setPointerCapture(e.pointerId);
  drag={kind:'card',k,b,x:e.clientX,y:e.clientY}
 };
 b.onpointermove=e=>{
  if(drag?.kind!=='card'||drag.k!==k||(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7))return;
  if(!drag.moved){b.suppress=true;drag.moved=true;$('#drag').innerHTML='<img alt="" src="'+$('#img-'+k).toDataURL()+'">';indicators()}
  let t=$('#drag');t.style.cssText='display:block;left:'+e.clientX+'px;top:'+e.clientY+'px';
 };
 b.onpointerup=e=>{
  if(drag?.kind!=='card')return;
  let d=drag;drag=null;$('#drag').style.display='none';
  if(!d.moved)return;
  const rect=canvas.getBoundingClientRect();
  if(e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom){
   const already=state.parts[k].on;choose(k,true);if(already)message(info[k][0]+' selected')
  }else indicators()
 };
 b.onpointercancel=()=>{drag=null;$('#drag').style.display='none';indicators()};
 $('#cards').append(b)
}
const metrics={};
for(let i=0;i<spec.length;i++){
 let d=spec[i],el=document.createElement('div');el.className='metric';
 el.innerHTML='<div class="control"><label for="slide-'+d+'">'+icon(i?d+'axis':'expand')+label[i]+'</label><div class="amount"><input type="number" aria-label="'+label[i]+' percentage" min="50" max="200" step="1">%</div></div><input type="range" id="slide-'+d+'" min="50" max="200" value="100">';
 $(i?'#axes':'#size').append(el);
 let [num,slider]=el.querySelectorAll('input');metrics[d]={num,slider};
 slider.oninput=()=>{
  changeStart??=snapshot();current()[d]=+slider.value;num.value=slider.value;bar(d);updateMesh()
 };
 slider.onchange=()=>commit(changeStart);
 slider.ondblclick=()=>action(()=>current()[d]=100);
 num.onfocus=()=>num.select();
 num.onchange=()=>{let v=num.value===''?current()[d]:clamp(Math.round(+num.value),50,200);action(()=>current()[d]=v)};
 num.onkeydown=e=>{if(e.key==='Enter')num.blur();if(e.key==='Escape'){num.value=current()[d];num.blur()}}
}
function bar(d){metrics[d].slider.style.setProperty('--pos',(current()[d]-50)/1.5+'%')}
function readouts(){
 for(let d of spec){let {num,slider}=metrics[d];num.value=slider.value=current()[d];bar(d)}
}
function updateMesh(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;refreshGeometry();render()})}
function sync(thumb=false){
 $('#dragonName').value=state.name;$('#counter').textContent=K.filter(k=>state.parts[k].on).length+' / '+K.length;
 $('#partname').textContent=info[selected][0];let p=current(),root=selected==='body';
 $('#status').textContent=root?'Base':p.on?'Attached':'Detached';$('#status').classList.toggle('off',!p.on);
 for(let b of all('.tile')){
  let k=b.dataset.key,on=state.parts[k].on;
  pressed(b,k===selected);b.classList.toggle('out',!on);b.querySelector('.tag').innerHTML=icon(on?'ok':'plus');
  b.title=(on?'Select ':'Snap on ')+info[k][0].toLowerCase()
 }
 $('#styles').replaceChildren();
 for(let i=0;i<2;i++){
  let b=document.createElement('button');b.textContent=info[selected][i+1];pressed(b,i===p.style);
  b.onclick=()=>action(()=>{current().style=i;attach(selected)},true);$('#styles').append(b)
 }
 let toggle=$('#toggle');toggle.className=p.on?'outline':'primary';toggle.style.display=root?'none':'flex';
 toggle.innerHTML=icon(p.on?'cut':'plus')+(p.on?'Remove ':'Snap on ')+info[selected][0].toLowerCase();
 $('#coat').textContent=palettes[state.palette][0];$('#paints').replaceChildren();
 palettes.forEach((pal,i)=>{
  let b=document.createElement('button');b.setAttribute('aria-label',pal[0]);b.title=pal[0];b.style.background='linear-gradient(135deg,'+pal[2]+','+pal[1]+' 55%,'+pal[3]+')';pressed(b,state.palette===i);if(i===state.palette)b.innerHTML=icon('ok');
  b.onclick=()=>{clay=false;pressed($('#clay'),clay);action(()=>state.palette=i,true)};$('#paints').append(b)
 });
 readouts();refreshGeometry();if(thumb)thumbnails();render();modeText()
}
function modeText(){
 pressed($('#orbit'),mode==='orbit');pressed($('#stretch'),mode==='stretch');pressed($('#pins'),showPins);
 $('#instruction').innerHTML=mode==='stretch'?'Drag a handle to stretch the selected part.':'Drag to orbit<span>·</span>Scroll to zoom<span>·</span>Shift-drag to pan'
}
function indicators(){
 const overlay=$('#overlay'),proj=camera.project;
 overlay.replaceChildren();
 function pin(x,y,cls,title,cb,symbol=''){
  let b=document.createElement('button');b.title=title;b.setAttribute('aria-label',title);b.innerHTML=symbol;
  b.className=cls;b.style.left=x+'px';b.style.top=y+'px';b.onclick=cb;overlay.append(b);return b
 }
 if(drag?.kind==='card'&&drag.moved){
  pin(...proj(mesh.anchors[drag.k]),'target',info[drag.k][0],null,icon('plus'));return
 }
 for(let k of K){
  let on=state.parts[k].on;
  if(!showPins&&on)continue;
  if(!on&&!state.parts.head.on&&k==='horns')continue;
  if(!on&&!state.parts.neck.on&&k==='head'&&selected!=='head'&&showPins===false)continue;
  let p=on?mesh.marks[k]:mesh.anchors[k],q=proj(p);
  if(!on&&k==='head'&&!state.parts.neck.on)q[0]-=32;
  pin(...q,(!on?'empty ':'')+(k===selected?'active':''),(on?'Select ':'Attach ')+info[k][0],()=>choose(k,true),on?'':icon('plus'))
 }
 if(mode!=='stretch'||!current().on)return;
 let center=proj(mesh.marks[selected]),cx=clamp(center[0],102,canvas.clientWidth-115),cy=clamp(center[1],118,canvas.clientHeight-119);
 const dirs=[[-1,0],[0,-1],[.68,.733]];
 let html='<svg aria-hidden="true">';
 dirs.forEach(([a,b],i)=>{
  let d=spec[i+1],n=93+(current()[d]-100)*.33,px=cx+a*n,py=cy+b*n;
  html+='<line x1="'+cx+'" y1="'+cy+'" x2="'+px+'" y2="'+py+'"/>';
  let grip=pin(px,py,'grip','Stretch '+label[i+1],null);grip.dataset.axis=label[i+1]+' '+current()[d]+'%';
  grip.onpointerdown=e=>{e.preventDefault();e.stopPropagation();drag={kind:'stretch',d,before:snapshot(),a,b,x:e.clientX,y:e.clientY,initial:current()[d]}}
  grip.onkeydown=e=>{if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key)){e.preventDefault();action(()=>current()[d]=clamp(current()[d]+(['ArrowDown','ArrowLeft'].includes(e.key)?-5:5),50,200))}}
 });
 overlay.insertAdjacentHTML('afterbegin',html+'</svg>')
}
window.addEventListener('pointermove',e=>{
 let g=drag;if(g?.kind!=='stretch')return;
 current()[g.d]=clamp(Math.round(g.initial+((e.clientX-g.x)*g.a+(e.clientY-g.y)*g.b)*.84),50,200);readouts();updateMesh()
});
for(let name of ['pointerup','pointercancel','blur'])window.addEventListener(name,()=>{
 if(drag?.kind==='stretch'){commit(drag.before);drag=null;render()}
});
function changeCam(kind){
 [yaw,pitch]=({free:[-.404,.19],front:[-PI/2,.07],side:[0,.025],top:[0,PI/2-.001]})[kind];
 zoom=1;pan=[0,0];all('[data-cam]').forEach(b=>pressed(b,b.dataset.cam===kind));dirty=true;render()
}
all('[data-cam]').forEach(b=>b.onclick=()=>changeCam(b.dataset.cam));
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={kind:'scene',pan:e.shiftKey||e.button!==0,x:e.clientX,y:e.clientY}};
canvas.onpointermove=e=>{
 if(drag?.kind!=='scene')return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<4)return;
 drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
 if(drag.pan){pan[0]+=dx;pan[1]-=dy}
 else{yaw-=dx*.008;pitch=clamp(pitch+dy*.008,-1.56,1.56);all('[data-cam]').forEach(b=>pressed(b,b.dataset.cam==='free'))}
 dirty=true;render()
};
canvas.onpointerup=e=>{if(drag?.kind==='scene'&&!drag.moved&&!drag.pan)choose(pick(e.clientX,e.clientY));drag=null};
canvas.onpointercancel=()=>drag=null;canvas.oncontextmenu=e=>e.preventDefault();
function magnify(m){zoom=clamp(zoom*m,.36,5);render()}
canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0012))},{passive:false});
$('#more').onclick=()=>magnify(1.2);$('#less').onclick=()=>magnify(1/1.2);
$('#fit').onclick=canvas.ondblclick=()=>{zoom=1;pan=[0,0];dirty=true;render()};
$('#orbit').onclick=()=>{mode='orbit';modeText();indicators()};
$('#stretch').onclick=()=>{mode='stretch';if(!current().on)action(()=>attach(selected));modeText();indicators()};
$('#pins').onclick=()=>{showPins=!showPins;modeText();indicators()};
$('#undo').onclick=()=>step(true);$('#redo').onclick=()=>step(false);
$('#reset').onclick=()=>action(()=>{for(let d of spec)current()[d]=100});
$('#toggle').onclick=remove;
$('#empty').onclick=()=>{action(()=>{for(let k of K)attach(k,false);selected='body'});changeCam('free');message('Choose a part to snap it onto the torso')};
$('#restore').onclick=()=>{action(()=>{state=initial();selected='wings';mode='orbit';showPins=false},true);changeCam('free');message('Starter dragon restored · Undo to go back')};
$('#dragonName').onchange=e=>action(()=>state.name=e.target.value.trim()||'Untitled');
$('#dragonName').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('#help').onclick=()=>$('#guide').showModal();$('#close').onclick=()=>$('#guide').close();
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||$('#guide').open)return;
 if(e.key==='Escape'){$('#popup').hidden=true;$('#export').setAttribute('aria-expanded','false');mode='orbit';modeText();indicators()}
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();if(current().on)remove()}
 if(e.ctrlKey||e.metaKey){
  const n=e.key.toLowerCase();
  if(n==='z'||n==='y'){e.preventDefault();step(n==='z'&&!e.shiftKey)}
  if(n==='s'){e.preventDefault();$('#save').click()}
 }
});

$('#clay').onclick=()=>{clay=!clay;pressed($('#clay'),clay);render()};

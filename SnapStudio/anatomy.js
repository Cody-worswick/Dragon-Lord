/* Dragon Lord | Part geometry, in metres. +Y up, -X nose, Z across the wings.
   All geometry is generated here from dimensioned stations. No web dependencies. */
'use strict';
const K=['body','neck','head','horns','wings','arms','legs','tail','crest'];
const info={
 body:['Torso','Barrel','Lean'],neck:['Neck','Arched','Low'],head:['Head','Drake','Viper'],
 horns:['Horns','Swept','Ram'],wings:['Wings','Sail','Blade'],arms:['Forelegs','Clawed','Heavy'],
 legs:['Hind legs','Hock','Heavy'],tail:['Tail','Spade','Whip'],crest:['Spines','Ridge','Fin']
};
const palettes=[
 ['Ember','#bc4930','#e4763b','#843229','#f4b768','#6a2930','#efcd94','#39252a','#ffc555','#241821','#fff4d6','#9b3c33'],
 ['Glacier','#4182a3','#80c9df','#245674','#c4e6e9','#2d4966','#eee7d6','#173951','#8dffff','#152439','#ffffff','#4b7e9c'],
 ['Juniper','#347664','#70a878','#22514a','#e2bd76','#1c4045','#f2d69d','#17383b','#ffd456','#122326','#fff7e3','#397569'],
 ['Obsidian','#494959','#777480','#313141','#b49c87','#342a44','#cfb299','#292335','#ff7945','#181620','#fff4e2','#625071'],
 ['Ivory','#e1c8ab','#f8ead5','#b29985','#f4dec2','#90504a','#d5954b','#644441','#5be1ef','#211a24','#ffffff','#bc7461']
];
const PI=Math.PI, TAU=PI*2, {sin,cos,min,max,abs,sqrt}=Math;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,b)=>[a[0]*b,a[1]*b,a[2]*b],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm=a=>sqrt(dot(a,a)),unit=a=>mul(a,1/(norm(a)||1)),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),clamp=(v,a,b)=>max(a,min(v,b));
function initial(){return {version:1,palette:0,name:'Emberwing',parts:Object.fromEntries(K.map(k=>[k,{on:true,style:0,size:100,x:100,y:100,z:100}]))}}
function dims(s,k){let a=s.parts[k];return [a.x,a.y,a.z].map(x=>x*a.size*.0001)}
function sample(c,t){
 const f=clamp(t,0,1)*(c.length-1),i=min(c.length-2,Math.floor(f)),a=c[max(i-1,0)],b=c[i],d=c[i+1],e=c[min(i+2,c.length-1)],u=f-i;
 return b.map((v,j)=>v+.5*u*(d[j]-a[j]+u*(2*a[j]-5*v+4*d[j]-e[j]+u*(3*(v-d[j])+e[j]-a[j]))))
}
function assemble(state){
 const groups={},s=state.parts,anchors={},marks={},pair=[-1,1];
 let key='body',g,activeWeight={head:1};
 function part(k,anchor,mark=anchor){key=k;anchors[k]=anchor;marks[k]=mark;g=groups[k]={xyz:[],rgb:[],tri:[],weights:[],shared:[],smooth:[],shade:[]};return s[k].on}
 function v(p,c,w=activeWeight,t=0){
  g.xyz.push(...p);g.rgb.push(c);g.weights.push(typeof w==='function'?w(t):w);return g.rgb.length-1
 }
 function tri(a,b,c){g.tri.push(a,b,c)}
 function quad(a,b,c,d){tri(a,b,c);tri(c,d,a)}
 // Rotate a profile around the moving tangent, preserving the direction of the belly.
 function tube(path,color,sides=10,steps=2,bands=false,planeNormal=null){
  let prior,n=(path.length-1)*steps,first,prev;
  for(let i=0;i<=n;i++){
   let t=i/n,p=sample(path,t),dir=unit(sub(sample(path,t+.001),sample(path,t-.001))),
   up=prior?unit(sub(prior,mul(dir,dot(prior,dir)))):unit(cross(planeNormal||(abs(dir[2])>.95?[1,0,0]:[0,0,1]),dir));
   let side=unit(cross(dir,up));prior=up;
   let ring=[];
   for(let j=0;j<sides;j++){
    let a=TAU*j/sides,u=cos(a),w=sin(a),rad=bands&&u<-.53?1+.035*(i%2):1;
    let q=add(p,add(mul(up,u*max(.001,p[3])*rad),mul(side,w*max(.001,p[4]??p[3])*rad)));
    ring.push(v(q,typeof color==='function'?color(t,u,w,i):color,activeWeight,t))
   }
   if(!i)first=ring;
   else for(let j=0;j<sides;j++){let l=(j+1)%sides;quad(prev[j],prev[l],ring[l],ring[j])}
   prev=ring
  }
  let a=v(path[0].slice(0,3),g.rgb[first[0]]),b=v(path.at(-1).slice(0,3),g.rgb[prev[0]],activeWeight,1);
  for(let j=0;j<sides;j++){let l=(j+1)%sides;tri(a,first[l],first[j]);tri(b,prev[j],prev[l])}
 }
 function oval(center,r,c,tilt=0,m=12){
  let path=[];
  for(let j=0;j<=8;j++){
   let a=(j/8-.5)*PI,u=sin(a)*r[0],v=max(.024,cos(a));
   path.push([center[0]+u*cos(tilt),center[1]+u*sin(tilt),center[2],v*r[1],v*r[2]])
  }
  tube(path,c,m,1)
 }

 function spur(a,b,c,r,color=5){tube([[...a,r],[...b,r*.61],[...c,.004]],color,8,3)}
 const [X,Y,Z]=dims(state,'body'),slender=s.body.style?.8:1, H=Y*slender,W=Z*slender;
 const [AX,AY,AZ]=dims(state,'arms'),[LX,LY,LZ]=dims(state,'legs');
 const front=s.arms.on?1.72*AY:s.legs.on?1.83*LY:1.12*H,rear=s.legs.on?1.83*LY:front;
 // Keep the shoulder girdle level. Concentrate any compensating change
 // of stance in the flexible lumbar section, behind the membrane hem.
 const f=max(1.32*H,front,rear-1.14*X),r=max(1.22*H,rear,front-1.14*X),A=-1.12*X,B=1.02*X;
 const height=x=>f+(r-f)*herm((x/X+.423)/1.045);
 const [N,M,Q]=dims(state,'neck'),[T,U,V]=dims(state,'tail'),tip=s.tail.style;
 let [D,E,F]=dims(state,'head'),thin=s.head.style;D*=thin?1.18:1;E*=thin?.84:1;F*=thin?.81:1;
 const [wx,wy,wz]=dims(state,'wings'),blade=s.wings.style;
 const low=s.neck.style,nh=low?.52:1,nl=low?1.37:1,hasNeck=s.neck.on;
 // A short adapter keeps the occupied throat, shoulder and hip openings distinct.
 const base=[-1.52*X,f+.24*H,0],end=[1.57*X,r+.072*H,0];
 const reach=hasNeck?1.54*N*nl:.475*X;
 const lift=hasNeck?1.73*M*nh:.19*H;
 const skull=add(base,[-reach,lift,0]),head=(x,y,z)=>add(skull,[x*D,y*E,z*F]);
 const wing=[-1.01*X,f+.77*H,.485*W];
 function tail(x,y,z){return add(end,[x*T*(tip?1.13:1),y*U,z*V])}
 part('body',[0,height(0),0],[0,height(0)-.13*H,.65*W]);
 part('neck',base,hasNeck?mix(skull,base,.55):base);
 part('tail',end,tail(1.51,-.30,.34));part('wings',wing,add(wing,[.42*wx,1.535*wy,1.39*wz]));
 part('horns',head(-.16,.32,.26),head(.30,.72,.41));part('head',skull,head(-.78,.05,.24));
 const cage=surfaceCage(),{frames,stations:I,station,socket,branch,seal,joints}=cage;
 function ring(name,k,x,y,h,w,z,weight,b=1,flare=0){
  station(name,k,[x,y+h,z],[x,y-h,z],w,z,weight,b,flare)
 }
 const neckChain=[[0,'head'],[.16,'neck05'],[.33,'neck04'],[.49,'neck03'],[.65,'neck02'],[.8,'neck01'],[1,'chest']];
 const trunkChain=[[-.68,'chest'],[.03,'spine'],[.96,'pelvis'],[1.57,'pelvis'],[1.84,'tail01']];
 function axial(x){return along(trunkChain,s.tail.on?x:min(x,.96))}
 const tailChain=[[0,'pelvis'],[.185,'tail01'],[.77,'tail02'],[1.37,'tail03'],[1.96,'tail04'],[2.53,'tail05'],[3.09,'tail06'],[3.69,'tail07']];
 const cranium={head:1},chest={chest:1};
 joints.root=[0,0,0];joints.pelvis=[B,r,0];joints.spine=[.10*X,height(.10*X),0];joints.chest=[-.65*X,height(-.65*X),0];
 joints.head=skull;joints.jaw=head(-.22,-.155,0);
 for(let d of pair)joints['eye'+LR(d)]=head(-.70,.098,d*.39);
 for(let j=1;j<=5;j++)joints['neck0'+j]=mix(base,skull,(j-.65)/5);
 for(let j=1;j<=7;j++)joints['tail0'+j]=tail((j-1)*.58-.15,-.38*sin(.7*(j-1)*.74),.53*sin(.35*(j-1)));
 if(s.head.on){
  const skullRows=[[-1.47,-.19,.108,.198],[-1.425,-.174,.154,.26],[-1.34,-.158,.18,.303],[-1.13,-.137,.19,.32],[-.924,-.051,.227,.334],[-.78,.018,.29,.38],[-.569,.048,.389,.46],[-.393,.069,.46,.5],[-.248,.083,.478,.511],[-.101,.071,.465,.505]];
  skullRows.forEach(([x,y,h,w],i)=>ring('h'+i,'head',skull[0]+x*D,skull[1]+y*E,h*E,w*F,0,cranium,0))
 }
 // Rails describe both sides of each cross-section. At a neck bend the
 // underside travels farther than the dorsal rail, with no folded inner rings.
 const socketH=hasNeck?sqrt(M*Q):H,socketW=hasNeck?Q:W;
 const endH=s.head.on?.385*E:.34*socketH,endW=s.head.on?.429*F:.34*socketW;
 const nk=hasNeck?'neck':'body';
 if(!s.head.on)ring('closed',nk,skull[0]-.079*reach,skull[1],endH*.32,endW*.32,0,{neck05:1},0);
 const start=skull[0],sy=skull[1];
 const forward=[-1.485*X,f+1.055*H,0],under=[-1.812*X,f-.707*H,0];
 // Long necks must not carry the throat forward past the skull's last
 // section at -0.101 D. Only the short attachment offset is skull-limited.
 const inset=s.head.on?min(reach,1.75*D):reach;
 const originU=[start-.017*inset,sy+1.10*endH,0],originD=[start-.046*inset,sy-.92*endH,0];
 const endTop=forward,endLow=under;
 let arc=hasNeck?[[.00,.00,.00,.00,.00],[.12,.06,.075,.05,.13],[.22,.18,.14,.124,.21],[.33,.36,.205,.227,.29],[.435,.57,.30,.384,.41],[.54,.78,.412,.55,.57],[.66,.911,.55,.732,.73],[.776,.974,.71,.871,.84],[.90,.991,.855,.958,.94]]:
 [[0,0,0,0,0],[.28,.27,.32,.21,.27],[.59,.57,.56,.51,.56],[.82,.87,.78,.8,.8]];
 arc.forEach(([a,b,c,d,t],i)=>{
  let top=[lerp(originU[0],endTop[0],a),lerp(originU[1],endTop[1],b),0],bot=[lerp(originD[0],endLow[0],c),lerp(originD[1],endLow[1],d),0];
  const round=sin(PI*t)*.074*min(H,socketH);
  top[1]+=round;bot[1]-=round;
  let radius=lerp(endW,.403*socketW,herm(t/.36));
  let w=lerp(radius,.705*W,herm((t-.24)/.83));
  const bind=hasNeck?along(neckChain,s.head.on?t:max(t,.16)):blendWeights(s.head.on?cranium:chest,chest,herm(t));
  station('n'+i,nk,top,bot,w,0,bind,herm((t+.08)/.32))
 });
 // The forequarter gains depth above the wing socket. The lumbar waist and
 // paired hip muscles react to the proximal dimensions before the tail starts.
 const shoulder=s.wings.on?clamp(sqrt(wx*wy)/H,.56,1.6):0;
 function girdle(k,back,y){
  const [xScale,,zScale]=dims(state,k),stout=s[k].style?(back?1.18:1.195):1;
  const spread=clamp(xScale/X,.52,1.64),lateral=clamp(zScale/W,.45,2.10)*W;
  const padding=herm((1.72-y/H)/.61);
  const load=s[k].on?clamp(Math.pow(spread*lateral/W,.29)*stout,.67,1.43):0;
  const outer=W*((back?.712:.93)+(back?.481:.39)*load+.10*padding);
  const track=W*((back?.722:.808)+padding*(back?.20:.253))+(back?.117:.124)*lateral;
  const pivotZ=W*(back?.346:.399);
  return {stout,spread,lateral,padding,load,outer,track,pivotZ}
 }
 const hipFit=girdle('legs',true,r),armFit=girdle('arms',false,f);
 const thigh=hipFit.load;
 // Build the paired upper pelvis and shoulder blade into the torso before
 // extending the leg. Hold the dorsal strip and the flight socket fixed.
 function sculptBase(i,x){
  const row=frames[I['b'+i]],rear=i>=7;
  const fit=rear?hipFit:armFit;
  if(!fit.load)return;
  const taper=rear?1-herm((x-1.13)/.44):1-herm((x+.73)/.54);
  for(let j=1;j<12;j++){
   let u=cos(TAU*j/24),v=sin(TAU*j/24);
   const location=rear?.99+.092*u:-1.16+.24*u;
   const belly=herm((-u-.24)/.58);
   const amp=Math.exp(-(((x-location)/(rear?.556:.42))**2))*taper*fit.load;
   if(!rear&&j<=4&&(s.wings.on||j<=1))continue;
   for(let d of pair){
    const p=cage.points[row.ring[d>0?j:24-j]];
    // Open out the back of the pelvis before it turns into the tail.
    // Only move the sides. The top of the spine stays on its original rail.
    if(rear){
     const rearSweep=i===14?.072:i===15?.009:0;
     const forward=i===8?1:i===7?.34:0;
     p.p[2]+=d*W*fit.load*v*v*(rearSweep+.066*forward);
     p.p[0]-=.102*X*v*v*forward;
    }
    if(!rear){
     // Ease the chest wall out over the shoulder blade. The wing socket
     // and dorsal surface stay fixed when the flight limbs are present.
     const scapula=Math.exp(-(((x+1.02)/.51)**2))*fit.load;
     const roll=[0,0,.061,.124,.161,.138,.109,.070,.022,0,0,0][j];
     p.p[2]+=d*W*scapula*roll;
     p.p[1]+=H*scapula*roll*.31;
     if(j<5)continue;
     if(i===5||i===6)p.p[2]+=d*W*fit.load*herm((j-4)/3)*herm((10-j)/3)*(i===5?.082:.031)
    }
    const lateral=rear?.156*herm((u+.65)/1.25):.107*(1-.38*belly);
    p.p[2]+=d*amp*W*v*lateral;
    if(rear)p.p[1]+=.102*amp*H*v*u;
    else{
     p.p[1]+=amp*H*(.16*max(u,0)-.065*belly);
     p.p[0]-=.106*X*amp*v*(.5+belly)
    }
   }
  }
 }
 const toTail=s.tail.on,dy=toTail?clamp(Math.pow(U/H,.57),.48,1.67)-1:0,dz=toTail?clamp(Math.pow(V/W,.57),.45,1.73)-1:0;
 let torsoRows=[
  [-1.485,1.055,-.707,.70,-1.812],[-1.296,1.018,-.858,.773,-1.47],[-1.091,.97,-.943,.809,-1.13],[-.88,.956,-.96,.824],[-.661,.946,-.927,.816],[-.452,.911,-.869,.772],[-.232,.883,-.797,.729],[.002,.851,-.73,.68],[.228,.814,-.682,.637],[.434,.797,-.661,.627],[.64,.795,-.647,.628],[.855,.799,-.633,.639],[1.063,.79,-.61,.647],[1.277,.765,-.576,.633],[1.464,.723,-.541,.592],[1.57,.694,-.516,.566]];
 torsoRows.forEach(([x,up,down,width,bx=x],i)=>{
  let z=herm((x-.43)/1.48),h=height(x*X),lobe=Math.exp(-((x-.968)**2)/.263)*thigh,pec=Math.exp(-((x+1.037)**2)/.16)*shoulder;
  station('b'+i,'body',[x*X,h+H*(up+.04*pec+.103*lobe+.51*z*dy),0],[bx*X,h+H*(down-.48*z*dy),0],W*(width+.04*pec+.102*lobe+.529*z*dz),0,axial(x),1,.016*lobe);
  sculptBase(i,x)
 });
 if(s.tail.on){
  const tail0=frames.at(-1),fullHeight=(tail0.top[1]-tail0.low[1])*.5;
  const radiusH=.598*H*(1+dy),radiusW=.542*W*(1+dz);
  const tailPath=[[.16,-.026,.004,.544],[.355,-.066,.026,.476],[.59,-.122,.075,.406],[.86,-.18,.147,.352],[1.19,-.246,.246,.301],[1.52,-.321,.34,.263],[1.85,-.388,.417,.232],[2.17,-.424,.505,.194],[2.48,-.427,.57,.158],[2.79,-.397,.607,.129],[3.06,-.34,.619,.103],[3.29,-.243,.593,.085],[3.55,-.055,.50,.062],[3.76,.153,.328,.039],[3.92,.306,.17,.009]];
  // A monotone approach to the core radii prevents an oversized tail
  // from flaring behind the pelvis, or a thin tail leaving an insertion ring.
  let tailH=lerp(H,U,.9),tailW=lerp(W,V,.9);
  // A very deep tail on a shallow pelvis needs enough taper to clear
  // the existing relief on the belly when the chest changes length.
  const drop=.993-.019*herm((U/H-1.45)/1.1);
  let hp=fullHeight,wp=tail0.width;
  tailPath.forEach(([x,y,z,h],i)=>{
   let a=herm((x+.08)/1.52),b=herm(x/1.31);
   let [xx,yy,zz]=tail(x,y,z);
   yy=end[1]+y*lerp(H,U,b)+.016*H*(1-b);
   let hh=min(hp*drop,lerp(h*radiusH/.598,h*tailH,a));
   let ww=min(wp*.993,lerp(h*radiusW/.598,h*tailW,a));
   const narrow=tip?1-.168*herm((x-.39)/1.71):1;
   ring('t'+i,'tail',xx,yy,hh*narrow,ww*narrow,zz,along(tailChain,x+.118),1-herm((x-3.11)/.63));
   hp=hh;wp=ww
  })
  const centers=[I.b14,I.t1,I.t3,I.t5,I.t7,I.t9,I.t11];
  centers.forEach((idx,i)=>{
   const row=frames[idx];joints['tail0'+(i+1)]=mix(row.top,row.low,.5)
  })
 }else{
  for(let [i,x,y,h,w] of [[0,1.78,.069,.454,.396],[1,1.9,.082,.282,.225],[2,1.938,.096,.114,.103]])ring('cap'+i,'body',x*X,r+y*H,h*H,w*W,0,{pelvis:1})
 }
 if(s.head.on){
  g=groups.head;key='head';
  const jaw=(rows,c,n=14)=>tube(rows.map(([x,y,h,w])=>[...head(x,y,0),h*E,w*F]),c,n,3);
  jaw([[-1.43,-.305,.036,.19],[-1.27,-.295,.067,.283],[-.87,-.249,.088,.34],[-.36,-.185,.119,.41],[-.15,-.12,.08,.37]],8,12);
  activeWeight={jaw:1};
  jaw([[-1.43,-.35,.055,.183],[-1.26,-.38,.101,.26],[-.87,-.37,.135,.312],[-.43,-.26,.19,.38],[-.13,-.16,.115,.29]],2);
  for(const d of pair){
   activeWeight={head:1};
   oval(head(-.32,-.037,d*.34),[.399*D,.275*E,.165*F],0,.16);
   oval(head(-.673,.092,d*.361),[.177*D,.126*E,.068*F],8,.20);
   activeWeight={['eye'+LR(d)]:1};
   oval(head(-.704,.102,d*.395),[.122*D,.085*E,.054*F],7,.20);
   oval(head(-.725,.101,d*.443),[.025*D,.071*E,.013*F],8,-.12,8);
   oval(head(-.751,.132,d*.453),[.016*D,.014*E,.012*F],9);
   activeWeight={head:1};
   oval(head(-1.32,-.085,d*.237),[.085*D,.042*E,.038*F],8,.3,8);
   tube([[-.912,.125,.274,.056],[-.689,.232,.34,.115],[-.408,.33,.351,.144],[-.068,.431,.471,.041]].map(([x,y,z,h])=>[...head(x,y,z*d),h*E,h*F]),1,9,3);
   for(let i=0;i<3;i++){
    let y=.1-i*.145;
    spur(head(-.38,y,.397*d),head(-.025,y+.064,.5*d),head(.37-.063*i,y+.17-.048*i,.588*d),.12*min(E,F),i===1?1:2)
   }
   for(let i=0;i<6;i++){
    let x=-1.31+i*.118,y=-.283+i*.013,z=d*(.226+.02*i);
    spur(head(x,y,z),head(x+.011,y-.055,z),head(x+.038,y-(i===1?.15:.095),z),.037*min(D,E),5)
   }
  }
 }
 // Shoulder, thigh and horn openings use the very same boundary operation.
 if(s.horns.on&&s.head.on){
  const [x,y,z]=dims(state,'horns');
  for(const d of pair){
   const rim=socket('horns',I.h7,I.h9,1,4,d),P=head(-.24,.443,.268*d),span=sqrt(y*z);
   const pad=max(0,sqrt(E*F)-span);
   P[1]+=.194*pad;P[2]+=d*.097*pad;
   const path=s.horns.style?[[.049,.077,.064,.155],[.209,.208,.195,.147],[.461,.27,.301,.124],[.662,.15,.388,.118],[.696,-.042,.427,.104],[.588,-.255,.482,.084],[.411,-.362,.499,.059],[.247,-.351,.493,.032],[.166,-.223,.469,.005]]:
    [[.045,.065,.041,.158],[.183,.17,.087,.141],[.335,.271,.124,.136],[.558,.36,.195,.11],[.795,.489,.276,.082],[.989,.645,.351,.039],[1.05,.741,.379,.005]];
   const route=path.map(([a,b,c])=>add(P,[a*x,b*y,d*c*z]));
   let B=[0,-.55,d*.835];
   route.forEach((q,i)=>{
    let dir=unit(sub(route[min(i+1,route.length-1)],i?route[i-1]:P));
    B=unit(sub(B,mul(dir,dot(dir,B))));
    let A=mul(cross(dir,B),d);
    const h=path[i][3]*lerp(sqrt(E*F),span,herm((i+.55)/2.5));
    branch(rim,q,mul(A,h),mul(B,h),cranium,i===0?0:i<3?6:5)
   });seal(rim)
  }
 }
 // Torso foundations use the same socket dimensions as the branches. The
 // pivot lies inside the girdle. Surface ownership changes farther down.
 function limb(k,a,y,w,xScale,yScale,zScale,back){
  const girdle=back?hipFit:armFit;
  const pivot=[a+(back?.015:-.092)*X,y+(back?.168:.048)*H,girdle.pivotZ];
  const enabled=part(k,pivot,[a+(back?-.265:.05)*X,y*.69,girdle.outer*.92]);
  const {stout,lateral,spread,padding}=girdle;
  const hh=min(yScale,y/1.82);
  for(let sign of pair){
   const suffix=LR(sign),prefix=back?'':'fore_',bone=name=>prefix+name+suffix;
   const offset=sign*(back?.155:-.155)*min(xScale,1.23*X);
   const axis=girdle.track;
   const at=(x,v,z)=>[a+x*X*spread+offset*herm(1-v),y*v,sign*(axis+z*lateral)];
   const hip=[pivot[0],pivot[1],sign*pivot[2]];
   const foot=at(back?-.114:-.244,.076,.01);
   const foundation=back?'pelvis':'chest';
   // Separate skeletal landmarks from the centers of muscle cross-sections.
   const kneePos=back?at(-.428,.57,.015):at(.245,.585,.016);
   const anklePos=back?at(.286,.348,.033):at(-.106,.221,.006);
   const wrist=at(back?-.004:-.147,.13,.014);
   joints[bone('thigh')]=hip;joints[bone('shin')]=kneePos;joints[bone('hock')]=anklePos;joints[bone('foot')]=wrist;
   const digits=[];
   for(let j=0;j<4;j++){
    const toe=add(foot,[(-.152+abs(j-1)*.032)*xScale,-.04*hh,(j-1)*.144*zScale*sign]);
    const claw=add(toe,[-.10*xScale,.028*hh,0]);
    joints[bone('toe0'+(j+1))]=toe;joints[bone('talon0'+(j+1))]=claw;digits.push([toe,claw])
   }
   if(!enabled)continue;
   const rim=back?socket(k,I.b8,I.b14,2,9,sign):socket(k,I.b0,I.b5,5,9,sign);
   const socketWidth=max(...frames.slice(rim.i0,rim.i1+1).map(q=>q.width),...rim.indices.map(id=>abs(cage.points[id].p[2])));
   // Proximal sections. Dimensions are guided independently on the exposed
   // and medial rails. The rear section sweeps forward to the stifle and
   // the pectoral section sweeps backward towards the elbow.
   // x, fore/aft radius, upper rail, inner blend, lateral span, medial width,
   // longitudinal shear across the limb, radius bias.
   const fan=back?[
    [-.066,.557,  .752,.126,.354,.991,.14,-.028],
    [-.09,.575,  .60, .264,.665,.957,.194,-.043],
    [-.15,.591,   .33, .410,.946,.886,.197,-.07],
    [-.227,.558,  .057,.553,1.00,.802,.194,-.112],
    [-.331,.491, -.32, .703,.86,.715,.144,-.10],
    [-.399,.393, -.57, .824,.67,.64,.088,-.061],
    [-.436,.329, -.817,.930,.522,.568,.041,-.048],
    [-.428,.259, -1,   1,.46,.5,0,-.022]
   ]:[
    [-.067,.52, .297,.096,.236,1.024,.032,-.016],
    [-.106,.49,.212,.20,.519,1.015,.031,.053],
    [-.117,.453, .075,.315,.814,.964,.023,.081],
    [-.071,.404,-.095,.445,1,.904,.007,.105],
    [.018,.353,-.35,.602,.877,.823,-.012,.097],
    [.136,.281,-.64,.767,.637,.736,-.023,.071],
    [.221,.228,-.85,.905,.51,.665,-.015,.016],
    [.245,.189,-1,1,.447,.546,0,0]
   ];
   const radiusX=clamp(.64*spread+.36*sqrt(spread),.55,1.44);
   const jointZ=(back?.222:.163)*lateral*stout;
   const inside0=y-(back?.513:.532+.183*herm((y/H-1.82)/.48)-.131*padding)*H;
   const midKnee=abs(kneePos[2]);
   const rootWidth=(back?socketWidth:min(socketWidth,W*(.915+.031*girdle.load)))*(1+padding*.097);
   const limbHeight=kneePos[1];
   // Carry the adductors into the underside. A shallow, raised torso
   // leaves room to bring the inner thighs farther toward the midline.
   const legRoom=herm((y/H-1.42)/.78);
   const groinZ=rootWidth*(.79-.148*legRoom);
   const shortArm=back?0:padding*herm((1.07-spread)/.5);
   const pecZ=rootWidth*lerp(.805,.708,legRoom);
   // A denser arc across the wide side rounds the gluteal and triceps
   // masses even when the limb itself has a narrow width setting.
   for(let i=0;i<fan.length;i++){
    const [xc,rad,topT,groin,fullness,narrow,shear,bias]=fan[i];
    let t=i/(fan.length-1),blend=herm(t);
    const innerY=lerp(inside0,limbHeight,groin-.152*shortArm*sin(PI*t));
    const outerY=(topT>=0?y+topT*H:y+(y-limbHeight)*topT)-.156*shortArm*H*sin(PI*t);
    // A short forearm leaves less space below the ribs. Delay the
    // inward sweep until the arm has cleared the chest wall.
    const innerZ=back?lerp(groinZ,midKnee-jointZ,herm(t)):
      lerp(pecZ,midKnee-jointZ,herm(t))+.046*W*sin(PI*t);
    const baseZ=rootWidth*(back?.71:1.057);
    const outerZ=lerp(baseZ+fullness*(max(girdle.outer,baseZ+.283*W)-baseZ),midKnee+jointZ,herm((t-.50)/.50));
    const centerX=a+xc*X*lerp(1,spread,blend)+offset*herm(1-(innerY+outerY)*.5/y);
    const frameX=rad*X*lerp(1+.20*(stout-1)+.10*(spread-1),stout*radiusX,herm((t-.215)/.785));
    const radiusZ=max(.052*W,(outerZ-innerZ)*.5);
    const centerZ=innerZ+radiusZ;
    const center=[centerX,(innerY+outerY)*.5,centerZ*sign];
    const weight=blendWeights({[foundation]:1},{[bone('thigh')]:1},herm((i+.31)/4.47));
    const skin=blendWeights(weight,{[bone('shin')]:1},herm((i-5.2)/3.6));
    const slope=back?[0,0,0,0,.014,.047,.085,.118][i]*min(y/1.83,X*radiusX):[0,.006,.013,.023,.026,.025,.021,.009][i]*min(y/1.72,X*radiusX);
    const ring=branch(rim,center,[frameX,slope,0],[-shear*X,(innerY-outerY)*.5,-sign*radiusZ],skin,0,i<2?'body':k);
    ring.forEach((id,j)=>{
     const [u,b]=rim.uv[j],q=cage.points[id],bulk=1-b*b;
     // Bias the leading quadriceps and trailing triceps without extra objects.
     q.p[0]+=bias*(b*b-.5)*frameX;
     const arc=sin(PI*min(i/6,1));
     // Round the ends of the hip and shoulder as they turn onto the
     // flank. Leave the medial path and the knee section unchanged.
     q.p[2]-=sign*W*arc*u*u*herm((.88-b)/.91)*(back?.063:.031);
     if(!back)q.p[1]-=H*arc*u*u*herm((.95-b)/.938)*.04;
     q.p[2]+=sign*radiusZ*bulk*(.078+.075*u*(back?-1:1))*sin(PI*t);
     if(back){
      // Sweep the rear face into the hamstrings over six bands.
      // The offset falls to zero just before the knee.
      const rear=herm((u+.10)/.95),inside=herm((b+.59)/1.38);
      const strength=[.55,.92,1,.97,.86,.57,.21,0][i];
      q.p[0]+=X*rear*strength*(.152*inside-.164);
      q.p[2]+=sign*W*rear*strength*(.052-.04*inside);
      q.p[1]-=H*rear*strength*inside*.014;
      q.p[0]+=X*herm((-u-.29)/.64)*[.015,.041,.051,.046,.023,0,0,0][i];
     }else{
      // Broad pectoral at the front, with a curved armpit running
      // back onto the ribs. Fade out before the independent elbow.
      const rear=herm((u+.16)/1.01),inside=herm((b+.56)/1.29);
      const flex=[.695,.98,1,.89,.64,.39,.16,0][i];
      const sweep=[.185,.168,.121,.079,.052,.025,.008,0][i];
      q.p[0]+=X*(sweep*rear+flex*(.041*u*inside+.058*herm(-u)));
      q.p[2]+=sign*W*flex*(.018*rear-.055*u*u*herm(.4-b));
      q.p[1]+=H*flex*herm(-b)*u*.092;
      q.p[1]+=H*flex*(.027*herm(-b)-.056*rear);
     }
     if(i<5){
      const m=herm((i+.22-.4*b)/4.5);
      q.w=blendWeights({[foundation]:1},{[bone('thigh')]:1},m)
     }
    })
   }
   // Separate the convex calf from the hock and the slimmer weight-bearing
   // metatarsals. At the front, keep an extensor belly below the elbow.
   const lower=back?[
    [-.363,.532,.022,.223,.211],[-.224,.505,.04,.202,.204],
    [-.042,.471,.069,.193,.192],[.128,.416,.058,.175,.164],
    [.277,.368,.04,.146,.119],[.305,.338,.028,.137,.119],
    [.281,.30,.016,.106,.094],[.211,.256,.009,.092,.085],
    [.125,.197,.009,.087,.081],[.041,.142,.01,.099,.093],
    [-.017,.099,.009,.144,.126],[-.063,.069,.009,.126,.115]
   ]:[
    [.22,.552,.025,.183,.162],[.144,.498,.036,.209,.175],
    [.055,.435,.04,.215,.172],[-.027,.362,.033,.168,.14],
    [-.083,.288,.012,.118,.111],[-.114,.222,.006,.102,.099],
    [-.125,.17,.007,.108,.103],[-.151,.126,.01,.132,.12],
    [-.168,.088,.012,.145,.131],[-.194,.065,.01,.118,.104]
   ];
   const chain=[[-2,bone('thigh')],[1.5,bone('shin')],[6.5,bone('hock')],[lower.length-1,bone('foot')]];
   lower.forEach(([x,v,z,dx,dz],i)=>{
    let cp=at(x,v,z),wt=along(chain,i);
    const rw=dz*lateral*stout;
    const rise=back?[.144,.169,.165,.119,.046,.007,-.041,-.05,-.044,-.028,-.012,0][i]:[-.032,-.065,-.063,-.039,-.017,0,0,0,0,0][i];
    branch(rim,cp,[dx*radiusX*X*stout,rise*min(y/(back?1.83:1.72),radiusX*X),0],[0,0,-sign*rw],wt,i>=lower.length-2?2:0);
   });
   seal(rim);
   activeWeight={[bone('foot')]:1};
   oval(foot,[.271*xScale,.139*hh,.198*zScale],2,-.06);
   for(let j=0;j<3;j++){
    const [p,claw]=digits[j];
    activeWeight={[bone('toe0'+(j+1))]:1};
    oval(p,[.188*xScale,.095*hh,.09*zScale],0,.09,9);
    activeWeight={[bone('talon0'+(j+1))]:1};
    spur(claw,add(p,[-.207*xScale,.023*hh,(j-1)*sign*.018*zScale]),[p[0]-.311*xScale,.008,p[2]+(j-1)*sign*.039*zScale],.064*min(hh,zScale),5)
   }
   let elbow=back?anklePos:kneePos;activeWeight=back?along(chain,5):blendWeights({[bone('thigh')]:1},{[bone('shin')]:1},.5);
   spur(elbow,add(elbow,[.21*xScale,.07*hh,0]),add(elbow,[.34*xScale,.16*hh,0]),.094*min(xScale,zScale),6)
  }
 }
 limb('arms',A,f,.77*W,AX,AY,AZ,false);limb('legs',B,r,.67*W,LX,LY,LZ,true);
 const wingProfiles=[];
 for(let d of pair){
  const suffix=LR(d),upper='wing_upper'+suffix,fore='wing_fore'+suffix;
  // Carry very long, shallow sails slightly above the back. The correction
  // rotates up the outboard span without moving the scapular attachment.
  const dihedral=.279*max(0,wz-1.16*wy);
  const joint=(x,y,z)=>[wing[0]+x*wx,wing[1]+y*wy+dihedral*min(z,2.45),d*(wing[2]+z*wz)];
  const route=[joint(.012,.111,.176),joint(.087,.222,.355),joint(.288,.402,.688),joint(.407,.62,.965),joint(.432,.792,1.085),joint(.345,1.086,1.295),joint(.078,1.65,1.729),joint(-.096,2.025,1.98),joint(-.113,2.124,2.034)];
  const wrist=route.at(-1),rad=sqrt(wx*wy);
  joints[upper]=joint(0,0,0);joints[fore]=route[4];joints['wing_thumb'+suffix]=wrist;
  if(s.wings.on){
   let rim=socket('wings',I.b1,I.b4,1,4,d);
   for(let i=0;i<route.length;i++){
    const dir=unit(sub(route[min(i+1,route.length-1)],i?route[i-1]:joint(0,0,0)));
    const right=unit(sub([1,0,0],mul(dir,dir[0]))),down=mul(unit(cross(right,dir)),d);
    let size=[.314,.266,.204,.187,.174,.162,.132,.113,.086][i]*lerp(sqrt(X*H),rad,herm((i+.28)/3));
    branch(rim,route[i],mul(right,size),mul(down,size*.853),along([[-1,'chest'],[2,upper],[5.5,fore]],i),i===7?1:0)
   }
   seal(rim)
  }
  wingProfiles.push({d,suffix,joint,upper,fore,wrist,route,rad})
 }
 cage.finish();
 const skinMesh=refineCage(cage,groups);
 // Pin the short inner hem along the upper ribs, ahead of the waist.
 // Skin coordinates and weights are sampled from the same subdivided edge.
 const hems=[];
 for(let {d,suffix,joint,upper,fore,wrist,route,rad} of wingProfiles){
  g=groups.wings;key='wings';
  const hem=[];
  for(let i=I.b4;i<=I.b6;i++){
   const j=d>0?3:21,id=frames[i].ring[j];hem.push(skinMesh.outP[id]);
   if(i!==I.b6){
    let b=frames[i+1].ring[j],idx=skinMesh.edgeMap.get(min(id,b)*cage.points.length+max(id,b));
    hem.push(skinMesh.outP[cage.points.length+idx])
   }
  }
  const point=u=>{
   const index=clamp(u,0,1)*(hem.length-1),i=min(hem.length-2,Math.floor(index)),t=index-i;
   return {p:mix(hem[i].p,hem[i+1].p,t),w:blendWeights(hem[i].w,hem[i+1].w,t)}
  };
  const fingers=[joint(2.72,blade?3.24:2.69,3.12),joint(3.19,blade?1.95:1.795,3.15),joint(2.81,blade?1.16:.988,2.71),joint(2.07,blade?.797:.537,2.04),hem.at(-1).p];
  // Outer sails keep their tips high and outboard, even for short wing spans.
  for(let i=0;i<4;i++){
   const q=fingers[i];
   q[1]=max(q[1],hem.at(-1).p[1]+(.41-i*.08)*wy);
   q[2]=d*max(abs(q[2]),abs(hem.at(-1).p[2])+.37*W+.09*wz)
  }
  function ray(i,t){
   let m=sin(t*PI);
   return add(mix(wrist,fingers[i],t),mul([(.114-.03*i)*wx,(.293-.04*i)*wy,d*.071*wz],m))
  }
  const finger=(i,t)=>{
   const key='wing_finger0'+(i+1)+'_0';
   const w=along([[0,fore],[.18,key+'1'+suffix],[.54,key+'2'+suffix],[.9,key+'3'+suffix]],t);
   return i===4?blendWeights(w,hem.at(-1).w,herm((t-.525)/.475)):w
  };
  for(let i=0;i<5;i++)for(let j=1;j<=3;j++)joints['wing_finger0'+(i+1)+'_0'+j+suffix]=ray(i,(j-1)/3);
  if(!s.wings.on)continue;
  activeWeight={['wing_thumb'+suffix]:1};
  spur(wrist,add(wrist,[-.08*wx,.176*wy,d*.095*wz]),add(wrist,[-.245*wx,.316*wy,d*.098*wz]),.089*rad,5);
  for(let k=0;k<5;k++){
   const bone=[];
   for(let i=0;i<=12;i++){let t=i/12;bone.push([...ray(k,t),(.085-.079*t)*rad*(k===0?1:k===4?.42:.624)])}
   activeWeight=t=>finger(k,t);tube(bone,k===0?0:2,8,2)
  }
  const arm=[hem[0].p,...route].reverse(),endW=hem[0].w;
  const innerW=t=>blendWeights(blendWeights({[fore]:1},{[upper]:1},herm((t-.255)/.381)),endW,herm((t-.71)/.29));
  const membrane=[];
  for(let k=0;k<=4;k++){
   let prev;const hub=v(wrist,2,{[fore]:1});
   for(let i=1;i<=24;i++){
    let t=i/24,row=[];
    for(let j=0;j<=12;j++){
     let u=j/12,arc=sin(u*PI),a=k===4?t:t*(1-(blade?.204:.112)*arc*t*t);
     let p=mix(ray(k,a),k===4?sample(arm,a):ray(k+1,a),u);
     let w=blendWeights(finger(k,a),k===4?innerW(a):finger(k+1,a),u);
     let bend=arc*(.118*sin(t*PI)+(k===4?0:.027*t));
     p=add(p,[-bend*wx*.46,-bend*wy,.73*d*bend*wz]);
     if(k===4){
      const edge=point(1-u);
      p=add(p,mul(sub(edge.p,mix(hem.at(-1).p,hem[0].p,u)),t*t));
      w=blendWeights(w,edge.w,herm((t-.87)/.13));
      if(i===24){p=edge.p;w=edge.w}
     }
     const id=v(p,(i===24||!j||j===12)?2:(k===0||k===3?10:4),w);
     row.push(id);membrane.push(id);
     if(j){
      if(i===1)tri(hub,row[j-1],row[j]);
      else quad(prev[j-1],row[j-1],row[j],prev[j])
     }
    }
    prev=row
   }
  }
  hems.push({d,hem,membrane})
 }
 // Dorsal ornaments share one physical scale. Tail dimensions change the
 // path they follow, never the dimensions or spacing of the individual rays.
 const [cx,cy,cz]=dims(state,'crest'),fin=s.crest.style;
 const roots=[],rays=[],web={skin:[],rim:[]};
 part('crest',[.44*X,height(.44*X)+.73*H,0],[.46*X,height(.46*X)+.973*H,.02]);
 const ridgeStart=hasNeck?I.n1:I.b0,stop=s.tail.on?I.t14:I.b15;
 const rail=[],knots=[];
 // Include the subdivided midpoints so the web follows the actual dorsal
 // edge. Its lower vertices inherit the skin's exact bone assignments.
 function dorsal(id){
  const p=skinMesh.outP[id];
  knots.push(rail.length?knots.at(-1)+norm(sub(p.p,rail.at(-1).p)):0);
  rail.push(p)
 }
 for(let i=ridgeStart;i<=stop;i++){
  const b=frames[i].ring[0];
  if(i>ridgeStart){
   const a=frames[i-1].ring[0],n=cage.points.length;
   dorsal(n+skinMesh.edgeMap.get(min(a,b)*n+max(a,b)))
  }
  dorsal(b)
 }
 const distance=knots.at(-1);
 function onBack(t){
  if(t<=0)return rail[0];
  if(t>=distance)return rail.at(-1);
  const j=knots.findIndex(h=>h>=t);
  const a=rail[j-1],b=rail[j],f=(t-knots[j-1])/(knots[j]-knots[j-1]);
  return {p:mix(a.p,b.p,f),w:bind4(blendWeights(a.w,b.w,f))}
 }
 const spade=s.tail.on&&!tip;
 if(s.crest.on){
  const pitch=max(.184+.080*cx,.239*cx);
  const last=distance-(spade?.436+.090*cx:s.tail.on?.10:.02);
  const inset=min(pitch*.36,distance*.17);
  const span=max(.38,.92*cy,.48*cx);
  const count=max(1,Math.floor((last-inset)/pitch)+1);
  for(let i=0;i<count;i++){
   const t=inset+i*pitch,{p:foot,w}=onBack(t);
   const dir=unit(sub(onBack(t+span).p,onBack(t-span).p));
   const up=unit(cross([0,0,1],dir));
   const at=(x,y)=>add(foot,add(mul(dir,x*cx),mul(up,y*cy)));
   const mid=at(.086,.174),high=at(.230,.337);
   const path=[[...at(0,-.029),.103*cx,.073*cz],[...mid,.064*cx,.050*cz],[...high,.003,.003]];
   activeWeight=w;
   roots.push(foot);
   rays.push({t,foot,high,w,rim:sample(path,.75).slice(0,3),first:g.rgb.length});
   // Orient the oval section in the same local plane on every bend.
   tube(path,t=>t>.81?5:6,8,2,false,unit(cross(dir,up)))
  }
  if(fin&&rays.length>1){
   // The first edge of the membrane tracks the exact subdivided skin.
   // The other goes through each spike at 75% of its tube parameter.
   // Join those two polylines in distance order. No web breaks at part
   // boundaries, and no free-floating interpolated roots on the bends.
   const a=rays[0],b=rays.at(-1),bed=web.skin,lip=web.rim;
   const inner=(t,p,w)=>bed.push({t,index:v(p,4,w)});
   inner(a.t,a.foot,a.w);
   for(let j=1;j<knots.length-1;j++){
    if(knots[j]>a.t+.00001&&knots[j]<b.t-.00001)
     inner(knots[j],rail[j].p,rail[j].w)
   }
   inner(b.t,b.foot,b.w);
   for(const ray of rays)lip.push({t:ray.t,index:v(ray.rim,10,ray.w)});
   let j=0,k=0;
   while(j+1<bed.length||k+1<lip.length){
    const lower=j+1<bed.length&&(k+1===lip.length||bed[j].t+bed[j+1].t<lip[k].t+lip[k+1].t);
    const root=bed[j].index,edge=lip[k].index;
    if(lower)tri(root,edge,bed[++j].index);
    else tri(root,edge,lip[++k].index)
   }
   if(s.tail.on){
    const endOfWeb=distance-(spade?.35:0);
    for(let i=1;i<knots.length;i++){
     if(knots[i]<=b.t+.00001)continue;
     const t=min(endOfWeb,knots[i]),e=onBack(t);
     inner(t,e.p,e.w);
     tri(bed[j].index,lip[k].index,bed[j+1].index);j++;
     if(t>=endOfWeb-.00001)break
    }
   }
  }
 }
 // The Spade is a rigid tail ornament. Slide it along the centreline
 // and orient it to the final bend without stretching its local mesh.
 if(spade){
  g=groups.tail;key='tail';activeWeight={tail07:1};
  const centre=i=>mix(skinMesh.outP[frames[i].ring[0]].p,skinMesh.outP[frames[i].ring[12]].p,.5);
  const endP=centre(I.t14);
  let baseP=endP;
  for(let i=I.t13;i>=I.t0;i--){
   const q=centre(i);
   if(norm(sub(q,endP))>=.53){
    const d=sub(q,baseP),delta=sub(baseP,endP),a=dot(d,d),b=dot(delta,d);
    baseP=add(baseP,mul(d,(sqrt(max(0,b*b+a*(.53*.53-dot(delta,delta))))-b)/a));break
   }
   baseP=q
  }
  const forward=unit(sub(endP,baseP));
  tube([[-.53,.048,.044],[-.235,.193,.080],[.078,.107,.059],[.422,.005,.005]]
    .map(([d,h,w])=>[...add(endP,mul(forward,d)),h,w]),2,9,3)
 }
 return {groups,anchors,marks,cage,skinMesh,joints,hems,roots,rays,web}
}
// Topology is transient. A socket replaces a rectangle of the body grid with a
// branch of the same surface. There are no closing disks inside a connection.
function herm(t){t=clamp(t,0,1);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t;
const LR=d=>d<0?'.L':'.R';
function blendWeights(a,b,t){
 if(t<=0)return a;if(t>=1)return b;
 const out={};for(const k in a)out[k]=a[k]*(1-t);
 for(const k in b)out[k]=(out[k]||0)+b[k]*t;return out
}
function along(chain,x){
 let i=0;while(i<chain.length-2&&x>chain[i+1][0])i++;
 let [a,k]=chain[i],[b,l]=chain[i+1];return blendWeights({[k]:1},{[l]:1},herm((x-a)/(b-a)))
}
function bind4(w){
 const list=Object.entries(w).filter(e=>e[1]>1e-7).sort((a,b)=>b[1]-a[1]).slice(0,4);
 let total=0;for(let e of list)total+=e[1];return Object.fromEntries(list.map(([k,v])=>[k,v/total]))
}
function surfaceCage(){
 const points=[],faces=[],windows=[],joints={},frames=[],stations={};
 function vertex(p,w,c=0,b=0,phase=0,amp=0){
  return points.push({p,w,c,b,phase,amp})-1
 }
 function face(k,...v){faces.push({k,v})}
 function connect(k,a,b,flip=false){
  for(let j=0;j<a.length;j++){
   let m=(j+1)%a.length;
   if(flip)face(k,a[m],a[j],b[j],b[m]);else face(k,a[j],a[m],b[m],b[j])
  }
 }
 const count=24;
 function station(tag,owner,top,low,width,z,weights,belly=1,muscle=0){
  const last=frames.at(-1),len=last?norm(sub(low,last.low)):0;
  const phase=last?last.phase+len/(.138+.29*(width+last.width)*.5):0;
  const ring=[];
  for(let j=0;j<count;j++){
   let u=cos(TAU*j/count),v=sin(TAU*j/count),q=mix(low,top,(1+u)*.5);
   q[2]=z+width*v*(1+muscle*(1-u*u));
   let b=herm((-u-.49)/.27)*belly;
   let c=b>.52?3:b>.05?2:0;
   ring.push(vertex(q,weights,c,b,phase+.31*(1+u),min(.026,width*.04)))
  }
  const idx=frames.length;
  stations[tag]=idx;frames.push({tag,owner,top,low,width,weights,z,phase,ring});
  return idx
 }
 // +s goes along the spine, +j follows the surface towards the belly.
 function socket(k,i0,i1,j0,j1,d){
  const indices=[],uv=[],dx=i1-i0,dy=j1-j0;
  const point=(i,j)=>{
   indices.push(frames[i].ring[(count+d*j)%count]);
   const a=2*(i-i0)/dx-1,b=2*(j-j0)/dy-1;
   uv.push([a*sqrt(1-b*b*.5),b*sqrt(1-a*a*.5)])
  };
  for(let j=j0;j<j1;j++)point(i0,j);
  for(let i=i0;i<i1;i++)point(i,j1);
  for(let j=j1;j>j0;j--)point(i1,j);
  for(let i=i1;i>i0;i--)point(i,j0);
  const rim={k,i0,i1,j0,j1,d,indices,uv,loops:[]};windows.push(rim);return rim
 }
 function branch(rim,center,xdir,ydir,w,c=0,owner=rim.k){
  const prev=rim.loops.at(-1)||rim.indices;
  const ring=rim.uv.map(([a,b],j)=>{
   let q=add(center,add(mul(xdir,a),mul(ydir,b)));
   return vertex(q,w,c)
  });
  connect(owner,prev,ring,rim.d<0);rim.loops.push(ring);return ring
 }
 function seal(rim){
  const v=rim.loops.at(-1).slice();face(rim.k,...(rim.d<0?v.reverse():v))
 }
 function finish(){
  for(let i=0;i<frames.length-1;i++){
   let a=frames[i].ring,b=frames[i+1].ring;
   for(let j=0;j<count;j++){
    if(windows.some(t=>i>=t.i0&&i<t.i1&&(t.d>0?j:count-j-1)>=t.j0&&(t.d>0?j:count-j-1)<t.j1))continue;
    let m=(j+1)%count;face(frames[i+1].owner,a[j],a[m],b[m],b[j])
   }
  }
  face(frames[0].owner,...frames[0].ring.slice().reverse());
  face(frames.at(-1).owner,...frames.at(-1).ring)
 }
 return {points,faces,windows,joints,frames,stations,station,socket,branch,seal,finish}
}
// A subdivision pass shares edge points and vertex stencils across every
// material/selection boundary. Attributes use the same stencil on both sides.
function refineCage(cage,groups){
 const {points:P,faces:F}=cage,N=P.length,edgeMap=new Map(),edges=[],out=[],neigh=P.map(()=>[]),incident=P.map(()=>[]);
 function combine(set,weight){
  let p=[0,0,0],w={},b=0,phase=0,amp=0,c=0;
  for(let j=0;j<set.length;j++){
   let t=typeof weight==='number'?weight:weight[j],v=set[j];
   for(let i=0;i<3;i++)p[i]+=v.p[i]*t;
   for(let k in v.w)w[k]=(w[k]||0)+t*v.w[k];
   b+=t*v.b;phase+=t*v.phase;amp+=t*v.amp;c+=t*v.c
  }
  return {p,w,b,phase,amp,c}
 }
 const center=F.map(({v})=>combine(v.map(i=>P[i]),1/v.length));
 const ef=F.map(({v},i)=>v.map((a,j)=>{
  const b=v[(j+1)%v.length],id=min(a,b)*N+max(a,b);
  let e=edgeMap.get(id);
  if(e===undefined){
   e=edges.length;edges.push({a,b,f:i,g:-1});edgeMap.set(id,e);
   neigh[a].push(b);neigh[b].push(a)
  }else{
   if(edges[e].g!==-1||edges[e].a!==b)throw Error('Mismatched skin edge');
   edges[e].g=i
  }
  incident[a].push(i);return e
 }));
 const outP=P.map((p,i)=>{
  const n=neigh[i].length;if(!n)return p;
  const avg=combine(incident[i].map(f=>center[f]),1/n),mean=combine(neigh[i].map(a=>P[a]),1/n);
  return combine([p,mean,avg],[(n-2)/n,1/n,1/n])
 });
 for(let {a,b,f,g} of edges){
  if(g===-1)throw Error('Open skin edge');
  outP.push(combine([P[a],P[b],center[f],center[g]],.25))
 }
 const C=outP.length;
 for(let p of center)outP.push(p);
 F.forEach(({v,k},i)=>v.forEach((a,j)=>{
  let b=N+ef[i][j],c=C+i,d=N+ef[i][(j+v.length-1)%v.length];
  out.push([k,a,b,c,d])
 }));
 const links=outP.map(()=>new Set());
 for(let [,a,b,c,d] of out){
  links[a].add(b).add(d);links[b].add(a).add(c);links[c].add(b).add(d);links[d].add(c).add(a)
 }
 // Relax the broad muscle fans without shrinking the core silhouettes.
 const strength=new Float32Array(outP.length);
 for(let t of cage.windows)for(let i of t.indices.concat(...t.loops.slice(0,2)))strength[i]=1;
 for(let pass=0;pass<4;pass++){
  const next=strength.slice();
  for(let i=0;i<links.length;i++)if(strength[i])for(let j of links[i])next[j]=max(next[j],strength[i]*.75);
  strength.set(next)
 }
 for(let it=0;it<4;it++){
  const pos=outP.map((p,i)=>{
   if(!strength[i])return p.p;
   const mid=[0,0,0];for(let j of links[i])for(let a=0;a<3;a++)mid[a]+=outP[j].p[a];
   return mix(p.p,mul(mid,1/links[i].size),.43*strength[i])
  });
  outP.forEach((p,i)=>p.p=pos[i])
 }
 // Relax the lateral muscle surface across the ownership cut. Constrain
 // the inner fold, rib cage, wing openings and the start of the knee.
 const muscle=new Float32Array(outP.length);
 for(const rim of cage.windows)if(rim.k==='arms'||rim.k==='legs'){
  const rows=[rim.indices,...rim.loops.slice(0,6)];
  rows.forEach((ring,i)=>ring.forEach((id,j)=>{
   const b=rim.uv[j][1];
   const sweep=rim.k==='legs'?herm((rim.uv[j][0]-.34)/.54):herm((abs(rim.uv[j][0])-.28)/.57);
   muscle[id]=max([.22,.68,1,1,1,.56,.18][i]*(1-herm((b-.05)/.85)),sweep*[1,1,.95,.81,.57,.29,.09][i]);
  }))
 }
 // Carry the same curvature across the rear edge onto the pelvic wall.
 if(cage.windows.some(rim=>rim.k==='legs')){
  const pelvis=cage.frames[cage.stations.b15];
  for(let d of [-1,1])for(let j=2;j<=9;j++){
   muscle[pelvis.ring[d>0?j:24-j]]=.52*sin(PI*(j-1)/10)
  }
 }
 if(cage.windows.some(rim=>rim.k==='arms')){
  const hasWing=cage.windows.some(rim=>rim.k==='wings');
  for(let i=0;i<=6;i++)for(let d of [-1,1])for(let j=hasWing?5:3;j<=9;j++){
   const v=cage.frames[cage.stations['b'+i]].ring[d>0?j:24-j];
   if(links[v].size)muscle[v]=max(muscle[v],(i===6?.55:.87)*herm((11-j)/4))
  }
 }
 // Interpolate from original cage vertices to edge and face midpoints.
 edges.forEach(({a,b},i)=>muscle[N+i]=(muscle[a]+muscle[b])*.5);
 F.forEach(({v},i)=>muscle[C+i]=v.reduce((sum,a)=>sum+muscle[a],0)/v.length);
 const active=[];
 muscle.forEach((w,i)=>{if(w>0)active.push(i)});
 for(let it=0;it<7;it++){
  const updated=active.map(i=>{
   const avg=[0,0,0];
   for(const j of links[i])for(let a=0;a<3;a++)avg[a]+=outP[j].p[a];
   return mix(outP[i].p,mul(avg,1/links[i].size),.49*muscle[i])
  });
  active.forEach((id,i)=>outP[id].p=updated[i])
 }
 function normals(){
  const ns=outP.map(()=>[0,0,0]);
  for(let [,a,b,c,d] of out){
   const q=cross(sub(outP[c].p,outP[a].p),sub(outP[d].p,outP[b].p));
   for(let j of [a,b,c,d])for(let l=0;l<3;l++)ns[j][l]+=q[l]
  }
  return ns.map(unit)
 }
 let ns=normals();
 for(let i=0;i<outP.length;i++){
  let p=outP[i];
  if(p.b>.01){
   const wave=.5-.5*cos(TAU*p.phase);
   p.p=add(p.p,mul(ns[i],(wave-.37)*p.b*p.amp*(1-strength[i]*.88)));
   p.shade=1-.14*(1-wave)*p.b*(1-strength[i])
  }
  p.w=bind4(p.w)
 }
 ns=normals();
 const ids=Object.fromEntries(K.map(k=>[k,new Map()])),triangles=[];
 for(const [k,a,b,c,d] of out){
  const g=groups[k],map=ids[k];
  function emit(i){
   if(!map.has(i)){
    let p=outP[i],j=g.rgb.length;
    map.set(i,j);g.xyz.push(...p.p);g.rgb.push(p.b>.58?3:p.b>.13?2:clamp(Math.round(p.c),0,10));
    g.shared[j]=i;g.smooth[j]=ns[i];g.weights[j]=p.w;g.shade[j]=p.shade??1
   }
   return map.get(i)
  }
  let i=emit(a),j=emit(b),l=emit(c),m=emit(d);
  g.tri.push(i,j,l,l,m,i);triangles.push([a,b,c,k],[c,d,a,k])
 }
 return {outP,triangles,ids,ns,links,edges,edgeMap}
}

if(typeof module!='undefined')module.exports={K,initial,assemble,dims,palettes,info};

'use strict'
window.createTraveler=function(scene, onPath=false){
const T=window.THREE,{PI,cos,sin,abs,exp,sqrt,pow}=Math,tau=PI*2
const V=(...v)=>new T.Vector3(...v),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(x,y,t)=>x+(y-x)*t
let seed=7429
const rnd=()=> (seed=seed*16807%2147483647)/2147483647

function joint(parent,name,x=0,y=0,z=0){
 const b=new T.Bone();parent.add(b);b.name=name;b.position.set(x,y,z);return b
}
const root=joint(scene,'Traveler'),spine=joint(root,'Torso',0,1.43),head=joint(spine,'Hood',0,.795)
const flame=V(1,.6,.6),lit={value:1}
const palette=new Map(),scale={value:1}
const wool='#245362',trim='#dba85b',honey='#ffe4a0',dark='#142639',leather='#824130',wine='#ac2520',scarlet='#d64227',brass='#a46b39'
function fabric(hex,kind=0){
 const id=hex+kind
 if(palette.has(id))return palette.get(id)
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{modelScale:scale,pigment:{value:new T.Color(hex).convertLinearToSRGB()},lightPos:{value:flame},intensity:lit,kind:{value:kind}},
 vertexShader:`
 varying vec3 P,N,L; varying vec2 st;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=normalize(normalMatrix*normal);
  L=position;st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:`
 varying vec3 P,N,L;varying vec2 st;
 uniform vec3 pigment,lightPos;uniform float intensity;uniform int kind;uniform float modelScale;
 float h(vec2 u){vec3 p=fract(u.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec2 u){vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){
  vec3 n=normalize(N);if(n.z<0.)n=-n;
  vec3 w=n*mat3(viewMatrix);
  vec2 tex=L.xy+L.z*vec2(.53,.34);
  float wash=noise(tex*9.)-.5;
  float fiber=noise(tex*vec2(183.,58.))-.5;
  vec3 col=pigment;
  vec3 ray=lightPos-P;
  float d=length(ray)/max(.01,modelScale);
  float bounce=(.21+.79*max(0.,dot(w,normalize(ray))))*intensity/(.24+4.3*d*d);
  float lv=dot(w,normalize(vec3(-.52,.79,.28)))+.102*wash+.049*fiber;
  float bands=.29*smoothstep(-.53,-.28,lv)+.41*smoothstep(-.17,.18,lv)+.30*smoothstep(.47,.83,lv);
  float edge=pow(clamp(1.-abs(n.z),0.,1.),3.);
  float rim=pow(max(0.,dot(w,normalize(vec3(-.46,.43,-.82)))),3.);
  if(kind==1||kind==2){
   float y=st.y, a=st.x*6.283185;
   col*=.81+.22*y+.075*sin(a*8.+y);
   if(kind==1){
    float motif=abs(fract(st.x*34.)-.5);
    float diamond=abs(y-.127)*8.+motif;
    float stripe=max(1.-smoothstep(.003,.006,abs(y-.036)),1.-smoothstep(.001,.004,abs(y-.061)));
    float dots=(1.-smoothstep(.073,.095,motif))*(1.-smoothstep(.005,.009,abs(y-.084)));
    float weave=max(stripe,max(dots,1.-smoothstep(.02,.048,abs(diamond-.244))));
    col=mix(col,vec3(.97,.735,.356),weave*.94);
    col=mix(col,vec3(.056,.10,.16),1.-smoothstep(.011,.024,y));
   }else{
    float hem=1.-smoothstep(.006,.01,abs(y-.105));
    float stitch=step(.35,fract(st.x*93.))*(1.-smoothstep(.003,.009,abs(y-.172)));
    col=mix(col,vec3(1.,.805,.47),max(hem,.72*stitch));
   }
  }
  if(kind==3){
   float amber=smoothstep(.18,.54,abs(st.y-.53));
   gl_FragColor=vec4(mix(vec3(1.,1.,.81),vec3(1.,.49,.085),amber)*(.94+.055*intensity),1.);return;
  }
  vec3 c=col*mix(vec3(.44,.45,.61),vec3(1.08,1.10,1.13),bands);
  c+=vec3(.038,.029,.07)*(1.-bands);
  c+=vec3(.41,.69,.82)*(rim*.57+edge*.16)*smoothstep(-.28,.35,w.y-.44*w.x);
  c+=vec3(1.,.47,.115)*bounce*(.72+col*.62);
  c+=(wash*.046+fiber*.044)*(.5+col);
  if(kind==4)c+=vec3(1.,.87,.58)*pow(max(0.,dot(n,normalize(vec3(-.46,.43,.81)))),16.)*.51;
  if(kind==5)c=vec3(.044,.047,.092)+vec3(.115,.053,.045)*(1.-smoothstep(-.49,.12,L.y))+bounce*vec3(.18,.05,.02);
  gl_FragColor=vec4(c,1.);
 }`})
 palette.set(id,m);return m
}
const metal=fabric(trim,4),bronze=fabric(brass,4),starLight=new T.MeshBasicMaterial({color:0xfff3bb})
function mesh(p,g,c,x=0,y=0,z=0){
 const m=new T.Mesh(g,typeof c==='string'?fabric(c):c)
 p.add(m);m.position.set(x,y,z);return m
}
// At walking distance the small trims are only a few pixels across.
const sphere=new T.SphereGeometry(1,onPath?16:32,onPath?12:24)
function oval(p,c,x,y,z,a,b,d){
 const m=mesh(p,sphere,c,x,y,z);m.scale.set(a,b,d);return m
}
function cord(p,c,pts,r=.008,loop=false){
 const path=new T.CatmullRomCurve3(pts.map(q=>q.isVector3?q:V(...q)),loop,'catmullrom',.45)
 return mesh(p,new T.TubeGeometry(path,Math.max(16,pts.length*2),r,7,loop),c)
}
function around(n,fn){return Array.from({length:n},(_,i)=>fn(i*tau/n,i))}
function ring(p,c,x,y,z,r,w){
 return mesh(p,new T.TorusGeometry(r,w,onPath?6:10,onPath?28:48),c,x,y,z)
}
function grid(p,mat,A,B,fn){
 if(onPath){A=Math.ceil(A*.56);B=Math.max(2,Math.ceil(B*.6))}
 const g=new T.PlaneGeometry(1,1,A,B),v=g.attributes.position,uv=g.attributes.uv
 const obj=mesh(p,g,mat)
 obj.frustumCulled=false
 obj.reshape=()=>{
  for(let i=0;i<v.count;i++){
   const pt=fn(uv.getX(i),uv.getY(i))
   v.setXYZ(i,pt[0],pt[1],pt[2])
  }
  v.needsUpdate=true;g.computeVertexNormals()
 }
 obj.reshape();return obj
}
function profile(rows){
 const path=new T.CatmullRomCurve3(rows.map(([a,b,c])=>V(a,b,c)),false,'catmullrom',.44)
 return t=>path.getPoint(t)
}
function lathe(p,c,rows,x=0,y=0,z=0,n=48){
 return mesh(p,new T.LatheGeometry(rows.map(([a,b])=>new T.Vector2(a,b)),n),c,x,y,z)
}
function panel(p,c,w,h,depth,r,x,y,z){
 const s=new T.Shape(),a=w/2,b=h/2
 s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r)
 s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
 const g=new T.ExtrudeGeometry(s,{depth,bevelSize:.009,bevelThickness:.008,bevelSegments:3,curveSegments:7})
 return mesh(p,g,c,x,y,z-depth/2)
}
function flower(p,x,y,z,s){
 const f=joint(p,'Plum blossom',x,y,z);f.scale.setScalar(s)
 for(let j=0;j<5;j++){
  const a=tau*j/5
  oval(f,'#fff2cd',sin(a)*.056,cos(a)*.056,0,.039,.059,.021).rotation.z=-a
 }
 oval(f,metal,0,0,.021,.035,.035,.021)
 return f
}
// Fabric is built from nested, asymmetric rings around the opening of the hood.
const shell=profile([[.004,.004,-.89],[.245,.23,-.735],[.494,.433,-.538],[.654,.601,-.285],[.722,.68,.022],[.696,.653,.316],[.628,.586,.518],[.547,.497,.589],[.488,.451,.553],[.472,.43,.413]])
const center=profile([[.07,.794,0],[.04,.563,0],[.015,.272,0],[0,.097,0],[0,.016,0],[0,-.011,0],[0,-.05,0],[0,-.078,0],[0,-.083,0],[0,-.08,0]])
function hood(a,t){
 const q=shell(t),o=center(t),b=cos(a),r=sin(a)
 const k=sin(t*PI)*.013*cos(7*a+t*5)
 const ridge=pow(Math.max(0,b),12)*.109*clamp(1-abs(t-.78)*4)
 return [o.x+r*q.x*(1-.128*b+k),o.y+q.y*b+ridge+k,q.z+(.058*b+.018*cos(3*a))*sin(PI*t)]
}
grid(head,'#21495a',112,72,(u,t)=>hood(u*tau,t))
for(const [t,r,c] of [[.744,.026,'#112638'],[.754,.012,metal],[.816,.008,'#bf8948'],[.884,.016,'#142334']])
 cord(head,c,around(100,a=>hood(a,t)),r,true)
for(let i=0;i<60;i++){
 const a=tau*i/60
 cord(head,'#d39c60',[hood(a,.788),hood(a+.047,.788)],.004)
}
for(const a of [-1.96,-.94,0,.94,1.96,PI]){
 const seam=Array.from({length:45},(_,i)=>hood(a,.055+.667*i/44))
 cord(head,'#1b3947',seam,.007)
}
oval(head,fabric('#100f22',5),0,-.076,.383,.535,.514,.141)
const eyes=[]
for(const s of [-1,1])eyes.push(oval(head,starLight,s*.174,-.105,.524,.032,.079,.016))
const sprig=joint(head,'Wildflowers',-.432,.33,.506)
sprig.rotation.y=-.56
cord(sprig,trim,[[0,-.04,0],[-.057,.164,.013],[-.153,.38,.008]],.009)
for(let i=0;i<5;i++){
 const s=i%2?1:-1
 oval(sprig,i%2?'#f9bf4f':'#db8734',-.021-i*.023+s*.042,.113+i*.056,.014,.028,.084,.012).rotation.z=-s*.78+.23
}
flower(sprig,0,.02,.048,.92)
flower(sprig,-.104,.088,.023,.52)
flower(sprig,.06,.12,.015,.49)
ring(head,bronze,.07,.793,-.899,.05,.009)
oval(head,metal,.07,.718,-.927,.039,.057,.039)
let t=0,walk=0,lift=0,sit=0,turn=0,step=0
const dress=profile([[.816,.674,-.098],[.797,.674,-.083],[.7,.59,-.068],[.626,.504,-.036],[.56,.45,0],[.412,.354,0],[.253,.237,0]])
function cloak(a,v,layer){
 const q=dress(v),front=cos(a),side=sin(a),weight=(1-v)**2
 const fold=.048*sin(9*a+.7*v)+.023*cos(14*a-2*v)+.017*sin(5*a+t*1.63)
 const wind=weight*(.067*sin(3*a+t*1.54)+walk*.112*sin(a+t*6.4))
 const radius=fold*(1-v*.75)+wind
 const x=(q.x+radius+layer)*side-weight*.065
 const y=-.907+1.15*v+weight*(.119*front+.041*cos(7*a+t)+.066*step*side+.222*sit*(1+.91*front))
 const z=q.z+(q.y+radius+layer)*front+sit*.24*front*weight
 return [x,Math.max(y,-1.425+.616*sit+layer),z]
}
const cloakFabric=grid(spine,fabric('#1c4452',1),120,28,(u,v)=>cloak(u*tau,v,0))
const lining=grid(spine,'#122238',96,12,(u,v)=>{const q=cloak(u*tau,v,-.029);q[1]-=.031;return q})
function mantle(a,v){
 const b=cos(a),x=sin(a),k=.055*cos(7*a+.7)+.018*cos(13*a)
 const width=.732-.393*v*v+k*(1-v)
 return [width*x,.218-.536*(1-v)+.087*(1-v)*abs(x)+.018*sin(6*a),width*.845*b]
}
grid(spine,fabric('#347078',2),120,22,(u,v)=>mantle(u*tau,v))
cord(spine,'#142536',around(96,a=>mantle(a,.003)),.014,true)
for(let i=0;i<22;i++){
 const a=tau*i/22
 oval(spine,metal,...mantle(a,.016),.014,.023,.014)
}
for(let j=0;j<3;j++){
 const k=j/2
 grid(spine,[wine,scarlet,'#db492b'][j],96,12,(u,v)=>{
  const a=u*tau,r=.529+.071*sin(v*PI)+.022*sin(3*a+k)-.069*k
  return [sin(a)*r,.018+.156*k+v*.145+.049*cos(a*2+k*3)-.072*cos(a),cos(a)*r*.96]
 })
}
const knot=joint(spine,'Knot',-.495,.15,-.18)
oval(knot,scarlet,0,0,0,.151,.144,.162)
const ribbons=[0,1].map(j=>grid(knot,fabric(j?wine:scarlet,2),54,10,(u,v)=>{
 const length=j?.99:1.43
 const d=u*length-clamp(u*10-9)*.084*(1-abs(2*v-1))
 const flow=sin(u*6.6-t*2.47+j)
 return [-d*(j?.89:.96),-.29*d-.127*j*u+d*(.147*flow+.153*walk)+(.5-v)*(.18+j*.028),-.35*d-.24*d*sin(u*3+t*1.1)+.061*v*cos(d*5)]
}))
const clasp=joint(spine,'Sun brooch',0,-.051,.599)
oval(clasp,bronze,0,0,0,.113,.113,.028)
ring(clasp,metal,0,0,.024,.091,.011)
flower(clasp,0,0,.034,.684)
cord(clasp,metal,[[0,-.1,0],[0,-.166,.012]],.005)
oval(clasp,metal,0,-.18,.012,.022,.034,.018)
const bag=joint(spine,'Post bag',0,-.213,-.631)
bag.rotation.y=PI
bag.rotation.x=.127
panel(bag,'#43232a',.79,.689,.249,.124,0,0,0)
panel(bag,'#955132',.734,.62,.224,.088,0,0,.054)
panel(bag,'#60312a',.731,.331,.084,.083,0,.157,.171)
panel(bag,'#b96b3b',.726,.32,.084,.079,0,.187,.186)
for(const s of [-1,1]){
 const x=s*.244
 panel(bag,'#623024',.085,.506,.035,.022,x,.082,.246)
 panel(bag,metal,.114,.117,.022,.017,x,.014,.275)
 panel(bag,'#442526',.073,.078,.021,.006,x,.014,.29)
 oval(bag,metal,x,-.106,.276,.013,.013,.009)
 cord(spine,'#4d2a26',[[s*.23,.017,-.67],[s*.384,.194,-.307],[s*.446,.189,.006],[s*.473,.066,.325],[s*.414,-.153,.455],[s*.42,-.21,.411]],.037)
 const tab=joint(spine,'Strap stud',s*.417,-.141,.479)
 tab.rotation.y=s*.52;tab.rotation.z=s*.26
 panel(tab,bronze,.089,.09,.019,.012,0,0,0)
 oval(tab,metal,0,0,.021,.018,.018,.012)
}
const mail=joint(bag,'Letter',0,-.104,.195);mail.rotation.z=-.09
panel(mail,'#ffe6b0',.282,.175,.015,.004,0,0,0)
cord(mail,'#be8747',[[-.14,.083,.016],[0,-.014,.018],[.14,.083,.016]],.005)
oval(mail,wine,0,0,.028,.028,.028,.008)
panel(bag,'#743729',.411,.128,.035,.027,0,-.224,.221)
const roll=joint(bag,'Bedroll',0,.405,.061);roll.rotation.z=PI/2
lathe(roll,'#bc7440',[[0,-.48],[.101,-.48],[.134,-.441],[.129,.44],[.11,.48],[0,.48]])
for(const s of [-1,1]){
 lathe(roll,'#51272a',[[.134,-.034],[.141,-.03],[.141,.03],[.134,.034]],0,s*.248)
 for(const r of [.043,.078,.11])ring(roll,'#77412c',0,.481*s,0,r,.006).rotation.x=PI/2
}
const boots=[]
for(const s of [-1,1]){
 const leg=joint(root,'Boot'+s)
 boots.push(leg)
 lathe(leg,'#37252b',[[.123,.094],[.13,.233],[.147,.29],[.133,.382],[.147,.73],[0,.76]])
 lathe(leg,leather,[[.13,.123],[.149,.212],[.148,.324],[.17,.348],[.174,.422],[.125,.427]])
 lathe(leg,bronze,[[.175,.382],[.176,.404]])
 oval(leg,'#51282a',0,.141,.084,.166,.131,.249)
 oval(leg,'#211a25',0,.056,.072,.176,.06,.267)
 oval(leg,'#a25731',0,.099,.077,.172,.041,.261)
 oval(leg,metal,s*.163,.329,.047,.023,.03,.029)
}
const hands=[]
for(const side of [-1,1]){
 const arm=joint(spine,'Arm'+side),glove=joint(spine,'Mitten'+side)
 const a=V(),b=V(),c=V(),radial=V(),cross=V(),axis=V()
 function point(u,v,bump){
  const q=1-v
  axis.copy(b).sub(a).multiplyScalar(q).addScaledVector(c.clone().sub(b),v).normalize()
  radial.crossVectors(axis,V(0,0,1)).normalize()
  cross.crossVectors(radial,axis)
  const r=.147+.036*v+.009*sin(13*v)+bump
  return a.clone().multiplyScalar(q*q).addScaledVector(b,2*v*q).addScaledVector(c,v*v)
    .addScaledVector(radial,r*cos(tau*u)).addScaledVector(cross,r*sin(tau*u)).toArray()
 }
 a.set(side*.36,0,0);b.set(side*.67,-.34,.13);c.set(side*.9,-.12,.36)
 const sleeve=grid(arm,wool,32,18,(u,v)=>point(u,v,0))
 const cuff=grid(arm,'#56322b',32,4,(u,v)=>point(u,.85+.15*v,.009))
 const stripe=grid(arm,metal,32,2,(u,v)=>point(u,.80+.034*v,.005))
 oval(glove,'#713729',0,0,0,.135,.132,.136)
 oval(glove,'#ad6138',-side*.076,.052,.064,.068,.076,.086)
 hands.push({arm,glove,side,a,b,c,sleeve,cuff,stripe})
}
const lamp=joint(root,'Lantern'),lampCore=joint(lamp,'Fire',0,-.60)
cord(lamp,bronze,[[-.115,-.342,0],[-.167,-.209,0],[-.135,-.069,0],[0,0,0],[.135,-.069,0],[.167,-.209,0],[.115,-.342,0]],.015)
ring(lamp,metal,0,-.255,0,.068,.015)
const lanternBronze=fabric('#693419',4)
lathe(lamp,lanternBronze,[[0,-.455],[.262,-.455],[.278,-.429],[.18,-.393],[.092,-.307],[.051,-.259],[0,-.259]],0,0,0,8)
lathe(lamp,metal,[[.273,-.451],[.28,-.434],[.27,-.419]],0,0,0,8)
lathe(lamp,fabric(honey,3),[[.164,-.853],[.212,-.725],[.212,-.474],[.19,-.451]],0,0,0,8)
lathe(lamp,lanternBronze,[[0,-.963],[.11,-.918],[.232,-.852],[.237,-.821],[.151,-.816]],0,0,0,8)
lathe(lamp,metal,[[.235,-.842],[.24,-.818],[.221,-.808]],0,0,0,8)
for(let i=0;i<8;i++){
 const a=tau*i/8,s=sin(a),c=cos(a)
 cord(lamp,lanternBronze,[[s*.217,-.444,c*.217],[s*.219,-.674,c*.219],[s*.198,-.822,c*.198]],.013)
 oval(lamp,metal,.185*s,-.401,.185*c,.02,.02,.02)
}
oval(lamp,bronze,0,-.961,0,.039,.055,.039)
const lightCanvas=document.createElement('canvas');lightCanvas.width=lightCanvas.height=128
const gc=lightCanvas.getContext('2d'),rad=gc.createRadialGradient(64,64,0,64,64,64)
for(const [s,c] of [[0,'#fff'],[.18,'#ffffffa1'],[.41,'#ffffff47'],[.72,'#ffffff0e'],[1,'#ffffff00']])rad.addColorStop(s,c)
gc.fillStyle=rad;gc.fillRect(0,0,128,128)
const map=new T.CanvasTexture(lightCanvas)
function glow(parent,color,size,opacity,x,y,z){
 const o=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,opacity}))
 o.position.set(x,y,z);parent.add(o);o.scale.setScalar(size);o.renderOrder=5;return o
}
const halo=glow(lampCore,0xff8a16,2.33,.54,0,-.042,0)
glow(lampCore,0xffc442,.91,.45,0,-.046,0)
const pool=mesh(root,new T.PlaneGeometry(3.55,3.33),new T.MeshBasicMaterial({map,color:0xffb32b,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.65}))
pool.rotation.x=-PI/2
const shade=mesh(root,new T.PlaneGeometry(3.75,2.74),new T.MeshBasicMaterial({map,color:0x030410,transparent:true,depthWrite:false,opacity:.93}))
shade.rotation.x=-PI/2
const sparks=Array.from({length:22},(_,i)=>glow(root,i%3?0xffcd53:0xffe89a,.038+rnd()*.071,.92,0,0,0))
let stridePhase=0
const localLight=V()
if(onPath)pool.visible=shade.visible=false
function pose(dt,state=0,pace=1){
 scale.value=root.scale.x
 t+=dt;stridePhase+=dt*6.7*pace
 const k=1-exp(-5.7*dt)
 walk=mix(walk,+(state===1),k);lift=mix(lift,+(state===2),k)
 turn=mix(turn,+(state===3),k);sit=mix(sit,+(state===4),k)
 const gait=stridePhase,breathe=sin(t*2.16),sway=sin(t*1.48),stride=sin(gait)
 step=walk*stride
 spine.position.set(.038*step,1.43-.615*sit+.016*breathe+.067*walk*abs(cos(gait)),0)
 spine.rotation.set(.083*walk+.097*sit,-.52*turn-.071*step,-.026*step-.043*lift)
 head.rotation.set((onPath?-.19:0)+.031+.028*breathe-.33*lift+.102*sit+.06*walk*cos(2*gait),.087*sway+.31*lift-1.08*turn+.13*sit,-.047+.048*sway+.136*turn)
 const blink=clamp((abs(sin(t*.897-.45))-.997)*395)
 eyes.forEach(e=>e.scale.y=.079*Math.max(.055,1-blink-.76*sit))
 bag.rotation.z=.033*step
 cloakFabric.reshape();lining.reshape();ribbons.forEach(m=>m.reshape())
 boots.forEach((b,i)=>{
  const s=i?1:-1
  b.position.set(s*(.218+.083*sit),.157*walk*Math.max(0,s*cos(gait))**2+.136*sit,.064*s+.329*s*step+.858*sit)
  b.rotation.set(-.185*step*s-1.17*sit,s*(.145+.129*sit),0)
 })
 spine.updateWorldMatrix(true,false)
 for(const {glove,side:s,a,b,c,sleeve,cuff,stripe} of hands){
  const holding=s>0
  const start=V(s*.384,-.036,.054)
  const end=holding?V(1.01-.066*lift+.09*sit,-.147+.71*lift+.021*sway+.39*sit,.541+.122*step+.183*lift):V(-.701+.199*sit,-.48+.134*step+.098*sit,.242-.27*step+.524*sit)
  a.copy(start);c.copy(end)
  b.set(s*(holding?.869:.61),holding?-.428+.54*lift+.111*sit:-.301,holding?.019:-.072)
  sleeve.reshape();cuff.reshape();stripe.reshape()
  glove.position.copy(end)
  if(holding)lamp.position.copy(root.worldToLocal(spine.localToWorld(end)))
 }
 lamp.rotation.set(.071*sway+.223*walk*sin(gait-.93),.13+.25*sway,.056*sin(t*2.36)+.122*walk*cos(gait))
 lamp.position.y=mix(lamp.position.y,1.019,sit)
 lampCore.getWorldPosition(flame)
 root.worldToLocal(localLight.copy(flame))
 lit.value=.993+.052*sin(8*t)+.038*cos(13*t)+lift*.24
 halo.material.opacity=.48*lit.value
 pool.position.set(localLight.x,.006,localLight.z)
 pool.material.opacity=clamp(1.05-.52*localLight.y,.16,.84)
 sparks.forEach((o,i)=>{
  const u=(t*.24+i*.618)%1
  o.position.copy(localLight).add(V(sin(i*23+u*5)*(.29+u*.28),1.25*u-.32,cos(i*13+u*3)*.312))
  o.material.opacity=sin(u*PI)*(.56+.41*sin(i+t*3))
 })
}

return {root,pose,flame,get sitting(){return sit}}
}

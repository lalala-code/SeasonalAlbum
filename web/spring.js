(()=>{
if(window.journey)return
const T=THREE,$=q=>document.querySelector(q),sky=$('#sky'),stage=$('#stage'),air=$('#air')
let seed=7429
const R=()=> (seed=seed*16807%2147483647)/2147483647
const rnd=(a,b)=>a+R()*(b-a),pick=a=>a[Math.floor(R()*a.length)]
const {sin,cos,pow,PI}=Math
function ellipse(c,x,y,a,b,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,2*PI);c.fill()
}
function glow(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function plate(width,height,factor){
 const a=document.createElement('canvas');a.width=width*factor;a.height=height*factor
 const c=a.getContext('2d');c.scale(factor,factor);return c
}
const noiseTable=Float32Array.from({length:65536},R)
function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 const at=(i,j)=>noiseTable[(i&255)+((j&255)<<8)]
 return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v
}
function fb(x,y,n=6){
 let f=0,k=.54
 for(let i=0;i<n;i++){f+=k*noise(x,y);x=x*2.07+17;y=y*2.03+2;k*=.48}
 return f
}
function scenery(){
 const c=plate(2200,1360,1.25);c.translate(300,300)
 const grad=c.createLinearGradient(0,-90,0,600)
 for(const [at,col] of [[0,'#438db7'],[.34,'#92c8d8'],[.64,'#ffdbbb'],[.91,'#ffb393'],[1,'#ff9c84']])grad.addColorStop(at,col)
 c.fillStyle=grad;c.fillRect(-300,-300,2200,1360)
 const fog=plate(1700,670,1),im=fog.createImageData(1700,670)
 for(let j=0,i=0;j<670;j++)for(let k=0;k<1700;k++,i+=4){
  const x=k/236,y=j/97
  const a=fb(x,y),b=fb(x+1,y*.46,4)
  const f=(a+b*.55-.78)*4.8
  im.data[i]=255;im.data[i+1]=222+30*a;im.data[i+2]=208+26*b;im.data[i+3]=Math.min(1,Math.max(0,f))*168
 }
 fog.putImageData(im,0,0);c.drawImage(fog.canvas,-300,-238,2200,840)
 glow(c,591,482,565,'#fff6bbd9');glow(c,592,494,234,'#fffcbdf7')
 ellipse(c,592,498,37,37,'#ffffed')
 for(let k=0;k<6;k++){
  c.fillStyle=['#ab86974d','#956f8755','#89677d77','#684d6e88','#53425fb0','#453650'][k]
  c.beginPath();c.moveTo(-300,592)
  for(let x=-300;x<=1900;x+=1){
   const v=Math.min(1,Math.abs(x-590)/630)
   let y=568+7*k-(fb(x/230+15,51+3*k,8)*205+26)*(1-k*.09)*(v+.11)
   if(k===5)y-=R()**5*13
   c.lineTo(x,y)
  }
  c.lineTo(1900,592);c.fill()
 }
 const lake=c.createLinearGradient(0,590,0,835)
 lake.addColorStop(0,'#ffc9a2');lake.addColorStop(.38,'#c1a4b2');lake.addColorStop(1,'#536883')
 c.fillStyle=lake;c.fillRect(-300,590,2200,480)
 for(let i=0;i<12500;i++){
  let x=rnd(-200,1700),y=590+R()**1.55*235
  ellipse(c,x,y,rnd(.3,13),rnd(.16,.87),pick(['#ffedcf69','#91668138','#fde1c265']))
 }
 glow(c,592,548,290,'#ffdf8dac')
 glow(c,592,498,115,'#ffffd8e3')
 ellipse(c,592,498,31,31,'#fffde6')
 for(let i=0;i<2300;i++){
  const d=R()**1.6*180,x=592+(R()+R()-1)*(55+d*1.4)
  ellipse(c,x,590+d,R()*11,.2+R(),'#fffbd595')
 }
 for(let i=0;i<8;i++){
  const x=380+R()*215,y=180+R()*78,k=2+R()*6
  c.strokeStyle='#67414a9c';c.lineWidth=1.4;c.beginPath();c.moveTo(x-k,y-k*.45);c.quadraticCurveTo(x-1,y-2,x,y+1);c.quadraticCurveTo(x+1,y-3,x+k,y-2);c.stroke()
 }
 return c.canvas
}
const vista=scenery()
const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1600,0,-900,1,4500)
cam.position.z=2000
let gl,flat
try{gl=new T.WebGLRenderer({canvas:stage,alpha:true,antialias:true})}
catch{flat=new Image();flat.onload=()=>{dirty=true};window.albumImage(flat,'/assets/blossom.png')}
const clock={value:0},density={value:1},leaves={value:new T.Vector4(1,0,0,0)}
let season=0,yearScale=1,growth=1,litCount=0,ending=false
const lanterns=[]
const V=(x,y,z=0)=>new T.Vector3(x,-y,z)
const verts=[],rgb=[],sz=[],phase=[]
const pink=['#933557','#bd4368','#e06181','#fa8495','#ffaaa9','#ffd1bd','#fff3d4']
function bloom(x,y,z,rad){
 lanterns.push([x,y])
 for(let j=0;j<7;j++){
  const t=rnd(0,PI*2),r=R()*rad,xx=x+cos(t)*r,yy=y+sin(t)*r*.63,zz=z+rnd(-24,24),a=rad*rnd(.25,.63)
  const tint=rnd(1.7,4.5)+(960-xx)*.002
  for(let i=0;i<96;i++){
   const ang=R()*PI*2,v=Math.sqrt(R()),dx=v*cos(ang),dy=v*sin(ang)
   const lit=tint-dy*2.25-dx*1.25+rnd(-1.3,1.15)
   const col=pink[Math.min(6,Math.max(0,Math.floor(lit)))]
   const n=parseInt(col.slice(1),16)
   rgb.push((n>>16)/255,((n>>8)&255)/255,(n&255)/255)
   verts.push(xx+dx*a,-yy-dy*a*.73,zz+a*Math.sqrt(1-v*v))
   sz.push(rnd(3,10)*(rad/42)**.52);phase.push(ang)
  }
 }
}
// Each limb tapers in its own moving frame. Longitudinal ridges follow the bend.
const bark=new T.ShaderMaterial({
 vertexShader:`varying vec2 st; varying vec3 N;varying vec3 wp;
 void main(){st=uv;N=normal;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;varying vec3 N;varying vec3 wp;
 void main(){
 float a=st.y*6.283185+st.x*.8+.08*sin(17.*st.x+st.y*13.);
 float ridges=.45*sin(a*12.)+.25*sin(a*31.+st.x*9.)+.15*sin(a*67.);
 float light=dot(normalize(N),normalize(vec3(-1.,.18,.15)));
 vec3 color=mix(vec3(.13,.074,.15),vec3(.46,.21,.22),clamp(.38+.56*light+ridges*.26,0.,1.));
 color+=vec3(.68,.39,.15)*pow(max(0.,light),6.)*(.7+ridges*.4);
 gl_FragColor=vec4(color,1.);}`
})
function limb(points,r1,r2){
 const curve=new T.CatmullRomCurve3(points),n=points.length*5
 const tube=new T.TubeGeometry(curve,n,1,r1>12?20:7,false),p=tube.attributes.position
 const samples=curve.getSpacedPoints(n)
 for(let i=0;i<p.count;i++){
  const u=tube.attributes.uv.getX(i),a=tube.attributes.uv.getY(i)*2*PI
  const radius=(r1*(1-u)+r2*u)*(1+.073*sin(a*5+u*3)+.055*cos(a*3+u))
  const center=samples[Math.round(u*n)]
  const pos=new T.Vector3().fromBufferAttribute(p,i).sub(center).multiplyScalar(radius).add(center)
  p.setXYZ(i,pos.x,pos.y,pos.z)
 }
 tube.computeVertexNormals();scene.add(new T.Mesh(tube,bark))
}
function twig(x,y,z,a,l,r,n){
 const b=a+rnd(-.47,.47),xx=x+l*cos(b),yy=y+l*sin(b),zz=z+rnd(-26,26)
 limb([V(x,y,z),V(x+l*.48*cos(a),y+l*.48*sin(a),z),V(xx,yy,zz)],r,r*.49)
 if(n){
  twig(xx,yy,zz,b*.78-.57,l*rnd(.52,.83),r*.57,n-1)
  twig(xx,yy,zz,b*.8+.21,l*rnd(.55,.8),r*.55,n-1)
 }else bloom(xx,yy,zz,rnd(24,57))
}
function sakura(){
 seed=1809
 limb([V(1080,718),V(1084,656),V(1060,603),V(1068,536),V(1112,465),V(1100,373),V(1140,302)],57,10)
 for(let i=0;i<12;i++){
  const x=rnd(-190,190)
  limb([V(1070,588,22),V(1073+x*.18,655,36),V(1070+x*.64,684,50),V(1070+x,703,78)],rnd(11,23),2)
 }
 const limbs=[
 [[1062,555],[1005,487],[909,461],[838,406],[678,388],[656,340]],
 [[1065,570],[1029,498],[966,427],[935,351],[858,291],[780,251]],
 [[1065,519],[1142,493],[1230,408],[1366,390],[1463,330]],
 [[1108,476],[1174,389],[1200,310],[1310,249],[1360,201]],
 [[1104,448],[1067,365],[1074,269],[1016,222],[977,176]],
 [[1112,412],[1140,306],[1136,224],[1209,172]],
 [[1061,580],[1159,540],[1230,484],[1336,467],[1404,451]],
 [[987,480],[940,471],[841,485],[768,455]],
 [[929,343],[876,347],[755,319],[683,282]],
 [[1230,408],[1265,337],[1353,309],[1417,278]]
 ]
 for(const [j,pts] of limbs.entries()){
  const z=j%2?6:-16
  limb(pts.map(([x,y])=>V(x,y,z)),j<7?rnd(14,25):9,2)
  for(let k=2;k<pts.length;k++){
   const [x,y]=pts[k],a=x<1050?-2.22:-.87
   twig(x,y,z,a+rnd(-.65,.65),rnd(38,74),rnd(4,8),2)
   bloom(x,y,z-65,rnd(34,59))
  }
 }
 for(const [x,y,a] of [[1070,322,-2.8],[1134,296,-1.28],[1140,299,-.63],[1130,230,-2.35],[1086,389,-2.74],[1210,421,-.32],[988,472,-2.88]])twig(x,y,28,a,74,8,3)
 const g=new T.BufferGeometry()
 for(const [k,data,n] of [['position',verts,3],['tint',rgb,3],['diameter',sz,1],['phase',phase,1]])g.setAttribute(k,new T.Float32BufferAttribute(data,n))
 scene.add(new T.Points(g,new T.ShaderMaterial({
  uniforms:{time:clock,density,leaves},
  vertexShader:`attribute float phase,diameter;attribute vec3 tint;uniform float density,time;uniform vec4 leaves;varying vec3 c;varying float angle;
  void main(){vec3 p=position;float sway=sin(time*1.4+p.x*.018+p.y*.012);
  p.x+=sway*3.+sin(phase+time)*1.4;p.y+=sin(p.x*.021+time)*2.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  float l=clamp((tint.g-.08)*1.22,0.,1.);
  vec3 summer=mix(vec3(.024,.18,.2),vec3(.75,.93,.43),l);
  vec3 autumn=mix(vec3(.45,.046,.035),vec3(1.,.82,.29),l);
  vec3 ice=mix(vec3(.31,.45,.69),vec3(.98,.99,1.),l);
  angle=phase+sway*.35;
  c=(leaves.x*tint+leaves.y*summer+leaves.z*autumn+leaves.w*ice)*(1.+.035*sway);
  gl_PointSize=max(1.,diameter*density*(1.+leaves.y*.35-leaves.w*.52));
  if(leaves.w>.4 && phase<4.8*(leaves.w-.4))gl_Position.x=4.;}`,
  fragmentShader:`varying vec3 c;varying float angle;
  void main(){vec2 q=gl_PointCoord-.5;float a=atan(q.y,q.x)+angle;
  if(length(q)>.4+.09*cos(a*5.))discard;
  gl_FragColor=vec4(c*(.94+.12*length(q)*2.),1.);}`
 })))
}
if(gl)sakura()
else{
 for(let i=0;i<150;i++){
  const angle=2.39996*i,dist=Math.sqrt((i+.5)/150)
  lanterns.push([1050+410*dist*cos(angle),286+182*dist*sin(angle)])
 }
}
let shuffleSeed=7429
for(let i=lanterns.length-1;i>0;i--){
 shuffleSeed=shuffleSeed*16807%2147483647
 const j=shuffleSeed%(i+1)
 ;[lanterns[i],lanterns[j]]=[lanterns[j],lanterns[i]]
}
function meadow(){
 const c=plate(2200,610,1.5);c.translate(300,-570)
 const hill=x=>694-60*cos((x-1070)*.0045)+16*sin(x*.008)+12*noise(x*.013,1)
 const g=c.createLinearGradient(0,634,0,944)
 g.addColorStop(0,'#f8bc58');g.addColorStop(.3,'#9a8839');g.addColorStop(.7,'#425638');g.addColorStop(1,'#22253c')
 c.fillStyle=g;c.beginPath();c.moveTo(-300,1180)
 for(let x=-300;x<1900;x++)c.lineTo(x,hill(x))
 c.lineTo(1900,1180);c.fill()
 const grass=['#ffe58a','#f9c35b','#d08e4b','#a1a044','#738044','#455838','#283939','#221e36']
 for(let j=0;j<46000;j++){
  let x=rnd(-300,1900),y=hill(x)+rnd(-5,390)
  const q=(y-630)/315,shadow=x>1020+(y-635)*.46&&x<1460+(y-635)*2
  let k=Math.floor(4*q+noise(x*.016,y*.044)*3+rnd(-1.4,1.6)+(shadow?2:0))
  const color=grass[Math.min(7,Math.max(0,k))]
  let a=rnd(4,22)*(q+1),lean=a*rnd(-.1,.7)
  c.fillStyle=color;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+lean*.15,y-a*.56,x+lean,y-a);c.lineTo(x+2+q*2,y);c.fill()
 }
 for(let i=0;i<4800;i++){
  let x=rnd(-260,1840),y=hill(x)+R()**1.7*330
  if(noise(x*.012,y*.03)<.36)continue
  const r=rnd(.65,3.1)*(.76+(y-630)*.004),a=R()*6.28,col=pick(['#fff0b6','#ffb598','#fff7cd','#ed7684','#f7a74f'])
  if(i%3){
   ellipse(c,x,y,r*1.5,r*.46,col,a*.16);continue
  }
  c.strokeStyle='#656832';c.lineWidth=r*.35;c.beginPath();c.moveTo(x-r*2,y+r*6);c.lineTo(x,y);c.stroke()
  for(let k=0;k<5;k++)ellipse(c,x+r*cos(a+k*1.257),y+r*sin(a+k*1.257),r,r*.62,col,a+k*1.257)
  ellipse(c,x,y,r*.55,r*.53,'#f79439')
 }
 return c.canvas
}
function kitty(c,x,y){
 c.save();c.translate(x,y)
 c.lineCap='round';c.strokeStyle='#b85832';c.lineWidth=12;c.beginPath();c.moveTo(9,-3);c.bezierCurveTo(29,-2,60,-1,59,-16+4*sin(t*1.8));c.stroke()
 c.strokeStyle='#fff1cc';c.beginPath();c.moveTo(55,-10+3*sin(t*1.8));c.lineTo(59,-16+4*sin(t*1.8));c.stroke()
 const fur=c.createLinearGradient(-24,0,20,0);fur.addColorStop(0,'#fffad6');fur.addColorStop(.3,'#ffd999');fur.addColorStop(.6,'#d57839');fur.addColorStop(1,'#874036')
 ellipse(c,0,-23,19,29,fur,-.23)
 c.fillStyle=fur;c.beginPath();c.moveTo(-24,-50);c.lineTo(-26,-74);c.lineTo(-13,-65);c.lineTo(0,-65);c.lineTo(13,-76);c.lineTo(12,-52);c.fill()
 ellipse(c,-7,-53,20,17,fur)
 ellipse(c,-21,-51,9,6,'#fff4d1');ellipse(c,-21,-56,1.6,2,'#472e31')
 c.strokeStyle='#fff1b9';c.lineWidth=1.4;c.beginPath();c.moveTo(-26,-74);c.lineTo(-24,-53);c.stroke()
 for(let i=0;i<3;i++)ellipse(c,9,-19-i*6,8,1.9,'#8c413b9c',-.32)
 c.restore()
}
const field=meadow(),bg=sky.getContext('2d'),fx=air.getContext('2d')
const album=$('main'),traveler=$('#traveler'),cat=traveler||$('#cat')
const walker=new Image()
if(traveler){walker.onload=()=>{dirty=true};window.albumImage(walker,'/assets/traveler-flat.png')}
const snow=plate(2200,610,1)
snow.drawImage(field,0,0,2200,610)
const snowPixels=snow.getImageData(0,0,2200,610)
for(let i=0;i<snowPixels.data.length;i+=4){
 const px=snowPixels.data,x=(i/4)%2200,y=Math.floor(i/8800)
 if(!px[i+3])continue
 const lum=(px[i]+px[i+1])*.26
 px[i]=96+lum;px[i+1]=126+lum*.9;px[i+2]=168+lum*.72
}
snow.putImageData(snowPixels,0,0)
const summer=plate(2200,610,1)
summer.filter='hue-rotate(35deg) saturate(1.1)'
summer.drawImage(field,0,0,2200,610)
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
let w,h,d,s,top,left,near=0,target=0,paused=reduced,seasonPaused=reduced&&!window.seasonFrame,t=0,last=0,dirty=true
function resize(){
 w=innerWidth;h=innerHeight;d=Math.min(1.7,devicePixelRatio,2400/w)
 for(const a of [sky,air]){a.width=w*d;a.height=h*d}
 if(gl)gl.setSize(w*d,h*d,false)
 else{stage.width=w*d;stage.height=h*d}
 dirty=true
}
const petals=Array.from({length:204},()=>[R(),R(),R(),R()])
function render(){
 const mobile=w<=h
 const base=mobile?Math.max(h/1120,w/1180):Math.max(h/1180,w/1880,Math.min(w/1560,h/1010))
 s=base*(1+near*(album?(mobile?.07:.17):.41))
 left=w*.5-s*((mobile?1030:800)+near*(mobile?-22:album?133:170))
 top=h*(mobile?.58:.5)-s*((mobile?410:447)+near*(album?5:36))
 const shift=near*18+Math.sin(t*.19)*3
 bg.setTransform(s*d,0,0,s*d,left*d,top*d)
 bg.drawImage(vista,-300-shift*2,-300,2200,1360)
 if(leaves.value.w>0){
  bg.globalAlpha=leaves.value.w
  const night=bg.createLinearGradient(0,-80,0,660)
  night.addColorStop(0,'#090f30fa');night.addColorStop(.56,'#283d70e8');night.addColorStop(1,'#6e567f66')
  bg.fillStyle=night;bg.fillRect(-300,-300,2200,1360)
  for(const [a,b,c,e] of petals){
   const x=1900*a,y=510*b-70
   bg.globalAlpha=leaves.value.w*(.55+.42*sin(t*c+30*e))
   ellipse(bg,x,y,1.7*c,1.7*c,'#fff7ec')
  }
  bg.globalAlpha=leaves.value.w
  glow(bg,489,162,146,'#fff0cfa1');ellipse(bg,489,162,32,32,'#fff1cb')
  bg.globalAlpha=1
 }
 cam.left=-left/s;cam.right=(w-left)/s;cam.top=top/s;cam.bottom=(top-h)/s
 cam.position.x=shift;cam.updateProjectionMatrix()
 scene.scale.setScalar(growth);scene.position.set(1070*(1-growth),-670*(1-growth),0)
 density.value=s*d*growth;clock.value=t
 if(gl)gl.render(scene,cam)
 else if(flat.naturalWidth){
  const c=stage.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w*d,h*d)
  c.setTransform(s*d,0,0,s*d,left*d,top*d);c.drawImage(flat,1070*(1-growth)-shift,670*(1-growth),1600*growth,900*growth)
 }
 fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,w*d,h*d)
 fx.setTransform(s*d,0,0,s*d,left*d,top*d)
 fx.drawImage(field,-300-shift*.45,570,2200,610)
 if(leaves.value.y>0){fx.globalAlpha=leaves.value.y;fx.drawImage(summer.canvas,-300-shift*.45,570,2200,610);fx.globalAlpha=1}
 if(leaves.value.w>0){fx.globalAlpha=leaves.value.w;fx.drawImage(snow.canvas,-300-shift*.45,570,2200,610);fx.globalAlpha=1}
 if(!traveler)kitty(fx,903-shift*.45,700)
 else if(walker.naturalWidth){
  glow(fx,940-shift*.45,688,64,'#ffbb5266')
  fx.drawImage(walker,828-shift*.45,570,150,150)
 }
 if(cat){
  cat.style.left=left+s*(903-shift*.45)+'px';cat.style.top=top+662*s+'px'
 }
 fx.globalCompositeOperation='screen'
 fx.globalAlpha=leaves.value.x+leaves.value.z
 glow(fx,626,481,416,'#ffad5e83');glow(fx,762,421,187,'#ff805d6b')
 for(let i=0;i<Math.min(litCount,lanterns.length);i++){
  const [u,v]=lanterns[i]
  const x=1070+(u-1070)*growth-shift,y=670-(670-v)*growth+14
  fx.globalAlpha=.78+sin(t*1.5+i)*.2;glow(fx,x,y,26,'#ff9235');glow(fx,x,y,10,'#ffe56e');ellipse(fx,x,y,2.7,2.7,'#fff8c7')
 }
 for(let i=0;i<45;i++){
  const x=592+sin(i*38+t*.3)*70,y=592+((i*11)%55)
  fx.globalAlpha=.42+.4*cos(t*1.5+i);ellipse(fx,x,y,6,1,'#fff6c9')
 }
 fx.globalCompositeOperation='source-over'
 for(const [a,b,c,e] of petals){
  const x=((a*2150+t*(14+e*37)+34*sin(t*.8+10*b))%2150)-270
  const y=(b*1340+t*(12+23*e)+12*cos(t+x))%1340-210
  const weather=c<leaves.value.x?0:c<leaves.value.x+leaves.value.y?1:c<1-leaves.value.w?2:3
  if(weather===3){
   fx.globalAlpha=.45+e*.55;ellipse(fx,x,y,1+3*e,1+3*e,'#fffaff')
  }else if(a<.53||weather===1){
   fx.globalAlpha=.54+.35*sin(t+a*42);glow(fx,x,y,11*e,'#ffe379');ellipse(fx,x,y,1.9*e,1.9*e,'#fff9bc')
  }else{
   const r=2+8*e**4
   fx.globalAlpha=.89;ellipse(fx,x,y,r,r*(.15+.45*Math.abs(sin(t+e*40))),weather===2?'#ff9327':c>.82?'#fff3de':'#ffabb5',t*.87+a*15)
  }
 }
 fx.globalAlpha=1
}
function loop(now){
 if(!dirty&&$('dialog[open]')){last=now;requestAnimationFrame(loop);return}
 const dt=Math.min(.065,(now-last)/1000)
 if(dirty||((!seasonPaused||near!==target)&&dt>.029)){
  const blend=paused?1:1-Math.exp(-dt*3)
  growth+=(yearScale-growth)*blend
  if(window.seasonFrame){
   const weights=leaves.value
   window.seasonFrame(weights,seasonPaused)
   const {y,z,w}=weights
   sky.style.filter='sepia('+(.43*z)+') saturate('+(1+.23*y+.7*z+.18*w)+') hue-rotate('+(-12*y-19*z)+'deg) brightness('+(1-.11*w)+')'
   air.style.filter='sepia('+(.33*z)+') hue-rotate('+(-22*z)+'deg) saturate('+(1+.4*z)+')'
   if(flat)stage.style.filter='hue-rotate('+(120*y+43*z)+'deg) grayscale('+w+') brightness('+(1+.65*w)+')'
  }else for(let i=0;i<4;i++)leaves.value.setComponent(i,leaves.value.getComponent(i)*(1-blend)+(season===i?blend:0))
  if(!paused)t+=dt
  near+=(target-near)*(1-Math.exp(-2.3*dt));if(Math.abs(target-near)<.002)near=target
  last=now;render();dirty=false
 }
 requestAnimationFrame(loop)
}
window.setChapter=(inside,which=0,age=1,read=0)=>{
 ending=inside&&document.querySelector('#finale:not([hidden])')
 target=ending?.16:Number(inside);season=which;yearScale=inside?.8+age*.18:1;litCount=read
 document.body.classList.toggle('near',inside)
 document.body.dataset.season=season
 if(flat&&!window.seasonFrame)stage.style.filter=['none','hue-rotate(120deg)','hue-rotate(43deg)','grayscale(1) brightness(1.65)'][season]
 if(paused)near=target
 dirty=true
}
if(!album)$('#enter').onclick=()=>{
 target=1-target;document.body.classList.toggle('near',!!target)
 $('#enter').textContent=target?'←　回到远处':'走近一点　→'
 if(paused)near=target
 dirty=true
}
function sync(){
 document.body.classList.toggle('still',paused)
 $('#pause').textContent=seasonPaused?'▷':'Ⅱ';$('#pause').setAttribute('aria-label',seasonPaused?'播放动画':'暂停动画')
}
$('#pause').onclick=()=>{seasonPaused=!seasonPaused;paused=seasonPaused||(reduced&&!!window.seasonFrame);if(paused)near=target;dirty=true;sync()}
window.addEventListener('resize',resize);resize();sync()
if(album&&!album.hidden)window.setChapter(true,Number(document.body.dataset.season)||0,0,0)
requestAnimationFrame(loop)
})()

(()=>{
const T=window.THREE,$=s=>document.querySelector(s)
if(!T)return
const surface=document.createElement('canvas')
let renderer
try{renderer=new T.WebGLRenderer({canvas:surface,antialias:true})}catch{return}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.08,155)
let seed=7429
const R=()=> (seed=seed*16807%2147483647)/2147483647,r=(a,b)=>a+(b-a)*R()
const V=(...p)=>new T.Vector3(...p),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const {sin,cos,PI,abs,exp,sqrt}=Math
const U={time:{value:0},res:{value:600},season:{value:new T.Vector4(1,0,0,0)},lamp:{value:V(0,-100,0)},foot:{value:V(0,-100,0)},night:{value:0}}
const lib=`
uniform vec4 season;uniform float time,night,res;uniform vec3 foot,lamp;
vec3 adapt(vec3 a,vec3 b,vec3 c,vec3 d){return a*season.x+b*season.y+c*season.z+d*season.w;}
vec3 mist(){return adapt(vec3(1.,.826,.68),vec3(.21,.38,.57),vec3(1.,.606,.32),vec3(.21,.31,.49));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 air(vec3 c,float z){return mix(c,mist(),1.-exp(-.00044*pow(max(z-8.,0.),2.)));}
vec3 grass(float t){
 vec3 a=adapt(vec3(.035,.20,.245),vec3(.03,.22,.25),vec3(.4,.18,.19),vec3(.45,.55,.74));
 vec3 b=adapt(vec3(.84,.89,.45),vec3(.77,.9,.32),vec3(1.,.69,.22),vec3(.99,.96,.89));
 return mix(a,b,clamp(t,0.,1.))*(1.-night*.72);}
float sunlit(vec2 p){
 float n=noise(p*.35)+.35*noise(p*1.4);
 float shade=1.-smoothstep(3.,6.,length((p-vec2(2.,2.))*vec2(.9,.72))+n*2.);
 float sun=sin(.85*p.y-.64*p.x+.65*noise(p*.77));
 vec2 contact=p*vec2(.73,.91);
 float shadow=exp(-dot(contact,contact)*.45)+.38*exp(-dot(p-vec2(1.,1.),p-vec2(1.,1.))*.08);
 return .18+.45*n+.095*sun-shade*.24-shadow*.42+.15*smoothstep(.36,.71,noise(p*1.9+time*.16))-.22*smoothstep(4.,10.,abs(p.x));}
`
function shader(v,f,opts={}){return new T.ShaderMaterial({uniforms:U,vertexShader:lib+v,fragmentShader:lib+f,...opts})}
function add(g,m,parent=scene,points=false){
 const obj=points?new T.Points(g,m):new T.Mesh(g,m)
 parent.add(obj);return obj
}
function geom(obj){
 const g=new T.BufferGeometry()
 for(const [k,data] of Object.entries(obj))g.setAttribute(k,new T.Float32BufferAttribute(data,3))
 return g
}
const dome=add(new T.SphereGeometry(105,40,24),shader(`
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec3 dir;
 void main(){
  vec3 d=normalize(dir);
  vec3 zenith=adapt(vec3(.24,.64,.77),vec3(.12,.51,.83),vec3(.57,.36,.57),vec3(.17,.27,.51));
  vec3 sky=mix(mist(),zenith,smoothstep(-.05,.45,d.y));
  vec2 uv=d.xz/(.28+max(.0,d.y))*2.3+time*.006;
  float n=noise(uv)+.5*noise(uv*2.)+.25*noise(uv*4.)+.13*noise(uv*9.)+.06*noise(uv*17.);
  sky=mix(sky,vec3(1.,.96,.87),smoothstep(.97,1.41,n)*.88);
  sky=mix(sky,mix(vec3(.26,.22,.39),vec3(.025,.05,.15),smoothstep(-.08,.48,d.y)),night);
  float l=distance(d,normalize(vec3(-.235,.086,-1.)));
  sky+=vec3(1.,.67,.31)*(.58*exp(-l*5.)+.38*exp(-l*12.))*(1.-night*.77);
  sky+=night*step(.988,hash(floor(d.xy*380.)))*.72*(1.-smoothstep(.02,.46,length(fract(d.xy*380.)-.5)));
  gl_FragColor=vec4(sky,1.);
 }`,{side:T.BackSide,depthWrite:false}))
dome.renderOrder=-10
const stream=x=>6.53+.94*sin((x-1)*.53)+.46*sin((x-1)*.97)
const banks=x=>1.84+.34*sin(x*.8)+.26*cos(x*1.87)
const waterY=-.67
const edge=(x,z)=>abs(z-stream(x))-banks(x)
const deckX=z=>1.06-.19*(z-6.53)
const deckY=z=>.42-.058*(z-6.53)**2
function height(x,z){
 const land=(.48*cos(x*.29+z*.21)+.32*sin(z*.62+x*.18)+.26*cos(x*.74-z*.17))*(1-.68*exp(-.012*(x*x+(z-10)**2)))+.75*exp(-.04*(x*x+z*z))-.5
 const v=edge(x,z),k=T.MathUtils.smoothstep(v,.05,2.05)
 const shore=waterY+.43+.12*sin(3*x+z)
 const bank=shore+(Math.max(land,waterY+.17)-shore)*k
 const ground=waterY+.9*Math.min(0,v)+T.MathUtils.smoothstep(v,-.08,.55)*(bank-waterY)
 const ramp=(1-T.MathUtils.smoothstep(abs(x-deckX(z)),.85,1.58))*(1-T.MathUtils.smoothstep(abs(z-6.53),2.95,3.95))*T.MathUtils.smoothstep(abs(z-6.53),2.4,2.91)
 const path=ground+(deckY(clamp(z,3.48,9.58))-.075-ground)*ramp
 return path+(land-path)*T.MathUtils.smoothstep(v,2.2,4.1)
}
const onDeck=(x,z)=>abs(z-6.53)<3.12&&abs(x-deckX(z))<1.01
const footing=(x,z)=>onDeck(x,z)?Math.max(height(x,z),deckY(z)):height(x,z)
const road=z=>1.6*sin(z*.43)-.55*sin(z*.82)
const floor=new T.PlaneGeometry(78,78,260,260).rotateX(-PI/2)
const attr=floor.attributes.position
for(let i=0;i<attr.count;i++)attr.setY(i,height(attr.getX(i),attr.getZ(i)))
add(floor,shader(`varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`
 varying vec3 p;
 void main(){
 float w=abs(p.x-1.6*sin(p.z*.43)+.55*sin(p.z*.82));
 vec2 brush=vec2(p.x+.33*p.z,p.z+.06*sin(p.x*2.1)+.14*noise(p.xz*1.2));
 float wash=noise(brush*vec2(1.3,12.))*.55+noise(brush*vec2(3.,52.))*.3+noise(brush*vec2(11.,108.))*.15;
 float n=noise(p.xz*6.)*.26+noise(p.xz*21.)*.12+.62*wash;
 float k=sunlit(p.xz);
 vec3 trail=mix(vec3(.78,.52,.34),vec3(1.,.91,.65),n)*(.6+.54*k);
 trail=mix(trail,vec3(.77,.79,.86),season.w)*(1.-night*.65);
 float pathMask=(1.-smoothstep(.13,1.57,w+n*.49))*smoothstep(-1.,3.,p.z);
 vec3 color=mix(grass(k-.09+.19*(wash-.5)),trail,pathMask*.71);
 color*=.89+.22*wash;
 float roots=length(p.xz*vec2(.84,1.)+vec2(wash*.33));
 color*=.43+.57*smoothstep(.7,3.15,roots);
 color=mix(color,vec3(.24,.31,.17)*(1.-night*.68),.34*(1.-smoothstep(1.,3.6,roots)));
 vec2 lightUV=p.xz+vec2(.16*sin(p.z+time*.51),.13*sin(p.x+time*.35));
 float canopy=noise(lightUV*.37)+.45*noise(lightUV*1.26)+.22*noise(lightUV*3.);
 float light=smoothstep(.69,1.12,canopy);
 color=mix(color*vec3(.7,.84,.91),color*vec3(1.13,1.08,.98),light);
 float border=smoothstep(3.6,10.,abs(p.x)+noise(p.xz*.6)*1.5);
 color=mix(color,vec3(.036,.17,.21)*(1.-night*.5),.48*border);
 color+=vec3(.14,.085,.013)*smoothstep(.76,.94,noise(lightUV*2.3))*(1.-night);
 vec2 dp=p.xz-foot.xz;
 float occlusion=exp(-dot(dp,dp)*4.3);
 vec2 footShadow=vec2(dp.x-dp.y*.72,dp.y-.48)*vec2(2.75,1.12);
 color=mix(color,vec3(.07,.125,.17),min(.82,.63*occlusion+.47*exp(-dot(footShadow,footShadow))));
 vec3 dl=p-lamp;
 color+=vec3(1.,.53,.115)*(.34+.35*night)*exp(-dot(dl.xz,dl.xz)*2.94-abs(dl.y)*.85);
 gl_FragColor=vec4(air(color,distance(cameraPosition,p)),1.);
 }`))
function petals(pos,info,kind,parent=scene){
 const mat=shader(`
 attribute vec3 info;varying vec3 tint;varying float ang;
 void main(){
 vec3 p=position;float k=info.y;
 p.x+=.073*sin(p.z*1.1+time*1.8+p.x*.9);
 vec3 lo=adapt(vec3(.59,.15,.29),vec3(.03,.26,.23),vec3(.61,.13,.08),vec3(.22,.33,.51));
 vec3 hi=adapt(vec3(1.,.89,.79),vec3(.85,.99,.42),vec3(1.,.8,.21),vec3(.99,.99,1.));
 tint=mix(lo,hi,clamp(k,0.,1.));
 #ifdef FIELD
 tint=mix(vec3(1.,.56,.48),vec3(1.,.98,.79),step(.25,k));tint=mix(tint,vec3(.94,.91,1.),season.w);
 #else
 tint+=vec3(.13,.045,.07)*sin(k*3.);
 #endif
 vec4 eye=modelViewMatrix*vec4(p,1.);
 tint=air(tint*(1.-night*.64),-eye.z);
 ang=info.z;
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(info.x*res/max(.25,-eye.z),1.,55.)*(1.-season.w*.44);
 #ifndef FIELD
 gl_PointSize*=smoothstep(2.2,5.,-eye.z);
 if(-eye.z<2.25)gl_Position.x=5.;
 #endif
 if(-eye.z<.42)gl_Position.x=5.;
 }`,`
 varying vec3 tint;varying float ang;
 void main(){
 vec2 q=gl_PointCoord-.5;
 float a=atan(q.y,q.x)+ang;
 float rad=length(q);
 if(rad>.389+.105*cos(a*5.))discard;
 gl_FragColor=vec4(tint*(.9+.19*rad+.095*cos(a*5.)-.14*q.y),1.);
 #ifdef FIELD
 if(length(q)<.12)gl_FragColor=vec4(1.,.69,.13,1.);
 #endif
 }`,{defines:kind?{}:{FIELD:1}})
 if(!kind)add(geom({position:pos,info}),mat,parent,true)
 else{
  // Keep nearby blossoms dense, cull crown sections outside the following camera.
  const blocks=new Map()
  for(let i=0;i<pos.length;i+=3){
   const key=Math.floor(pos[i]/4)*100+Math.floor(pos[i+1]/3)*10+Math.floor(pos[i+2]/4)
   if(!blocks.has(key))blocks.set(key,{position:[],info:[]})
   const block=blocks.get(key)
   block.position.push(pos[i],pos[i+1],pos[i+2])
   block.info.push(info[i],info[i+1],info[i+2])
  }
  for(const block of blocks.values()){
   const g=geom(block);g.computeBoundingSphere();g.boundingSphere.radius+=.3
   add(g,mat,parent,true)
  }
 }
}
function plant(){
 const tiles=new Map(),flowers=[],details=[]
 for(let i=0;i<64000;i++){
  const x=r(-18,18),z=r(-14,22),y=height(x,z)
  if(edge(x,z)<.1||onDeck(x,z))continue
  if(z>0&&abs(x-road(z))<r(.5,1.16)&&R()>.026)continue
  const h=r(.05,.31)*(.85+.24*sin(x*2+z)),a=R()*PI,w=r(.011,.038)
  const cell=Math.floor((x+18)/6)*6+Math.floor((z+14)/6)
  if(!tiles.has(cell))tiles.set(cell,{position:[],tips:[]})
  const {position:blades,tips}=tiles.get(cell)
  blades.push(x-w*cos(a),y-.055,z-w*sin(a),x+w*cos(a),y-.055,z+w*sin(a),x+.08,y+h,z)
  const k=R()
  tips.push(0,k,0,0,k,0,1,k,0)
  if(R()<.035&&sin(x*1.6+z)+sin(z*3.7)>-.25){
   flowers.push(x+.08,y+h,z);details.push(r(.045,.165),R(),0)
  }
 }
 const grassMaterial=shader(`
 attribute vec3 tips;varying vec3 col;
 void main(){
 vec3 p=position;
 vec2 dist=p.xz-foot.xz;
 float wind=sin(p.z*1.1+time*1.8+p.x*.9)*.075+sin(p.x*3.+time*2.)*.03;
 p.x+=tips.x*wind;p.xz+=dist*tips.x*.76*exp(-dot(dist,dist)*2.);
 col=air(grass(sunlit(p.xz)+tips.y*.29+tips.x*.21-.31),distance(cameraPosition,p));
 col+=vec3(.58,.287,.05)*exp(-dot(p-lamp,p-lamp)*2.3);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`varying vec3 col;
 void main(){gl_FragColor=vec4(col,1.);}`,{side:T.DoubleSide})
 for(const data of tiles.values()){
  const g=geom(data);g.computeBoundingSphere();g.boundingSphere.radius+=.4
  add(g,grassMaterial)
 }
 petals(flowers,details,0)
}
plant()
function valley(){
 const pos=[],cols=[]
 for(let k=0;k<4;k++){
  const ridge=(i,j)=>{
   const a=i*PI/410,f=j/4,dist=19+5*k+10*f
   const y=6+2.3*k+1.8*sin(a*7+4*k)+1.17*cos(15*a+k)+.39*sin(39*a+k)+.19*cos(83*a)+.07*sin(234*a)
   return [cos(a)*dist,-1.6+f*y,sin(a)*dist]
  }
  for(let i=0;i<820;i++){
   if(sin(i*PI/410)>.3)continue
   for(let j=0;j<4;j++){
    const a=ridge(i,j),b=ridge(i+1,j),c=ridge(i+1,j+1),d=ridge(i,j+1)
    pos.push(...a,...b,...c,...a,...c,...d)
    const level=sin(i*.055+k)*.028+j*.012
    for(let m=0;m<6;m++)cols.push(.32+level,.34+level,.52+level)
   }
  }
 }
 add(geom({position:pos,shade:cols}),shader(`
 attribute vec3 shade;varying vec3 c;
 void main(){
 vec3 col=shade;
 if(col.g>col.r*1.2&&col.g>col.b){
 col=mix(col,vec3(.8,.32,.11),season.z*.86);col=mix(col,vec3(.45,.5,.67),season.w*.89);}
 float z=distance(cameraPosition,position);
 float m=clamp((z-31.)/46.,0.,1.);
 vec3 rock=adapt(vec3(.45,.46,.56),vec3(.056,.125,.23),vec3(.44,.19,.27),vec3(.09,.13,.24));
 c=mix(rock,mist(),.29+.56*m+.11*cos(position.y*.58)+.024*sin(position.x*1.86));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`))
}
valley()
function meadow(){
 const map=new T.Texture(),image=new Image()
 image.onload=()=>{map.image=image;map.needsUpdate=true}
 window.albumImage(image,'/assets/meadow.png')
 const batch=()=>({position:[],tile:[],anchor:[]})
 const field=batch(),nearby=batch()
 function plant(x,z,size,type,mirror=R()<.5){
  if(edge(x,z)<0||onDeck(x,z))return
  const {position:positions,tile,anchor}=size>1&&z>2&&abs(x)<9?nearby:field
  const y=height(x,z)-size*.048
  for(const i of [0,1,2,0,2,3]){
   const u=+(i===1||i===2),v=+(i>1)
   positions.push(x+(u-.5)*size,y+v*size,z)
   tile.push(mirror?1-u:u,v,type)
   anchor.push(x,z,size)
  }
 }
 for(let i=0;i<86;i++){
  const z=r(-20,16),x=(i%2?1:-1)*r(z< -6?2:10,25)
  plant(x,z,r(3.3,x<0?5.6:8),i%3===0?0:1)
 }
 for(const sign of [-1,1]){
  plant(sign*10,7,sign<0?4.6:8,0,sign===1)
  plant(sign*8.7,10,sign<0?4:6.5,1,sign===1)
  plant(sign*6,16,4.3,0,sign===1)
  plant(sign*3.7,18.6,2.55,2,sign===1)
  plant(sign*2.5,18,1.43,3)
 }
 for(let i=0;i<215;i++){
  const z=r(-8,21),x=r(-14,14),distance=abs(x-road(z))
  if(distance<1.4||abs(x)<1.25&&z>14||abs(x)<3&&z>6&&z<13)continue
  const size=r(.23,.91)*Math.min(1.47,distance*.42)
  plant(x,z,size,R()<.6?2:3)
 }
 function paintPlants(data,foreground){
 const mat=shader(`
 attribute vec3 tile,anchor;
 varying vec2 st;varying float depth,lit,hue;
 #ifdef FOREGROUND
 varying vec3 sight;
 #endif
 void main(){
  vec3 p=position;
  float lean=sin(time*1.48+anchor.x+anchor.y*.72)*.022;
  p.x+=tile.y*tile.y*anchor.z*lean;
  st=(vec2(mod(tile.z,2.),1.-floor(tile.z*.5))+tile.xy*.99+.005)*.5;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  #ifdef FOREGROUND
  // Offset from the ray through the traveler's chest, in camera space.
  vec3 center=(viewMatrix*vec4(foot+vec3(0.,.95,0.),1.)).xyz;
  sight=vec3(eye.xy+center.xy*eye.z/max(.1,-center.z),eye.z-center.z);
  #endif
  depth=-eye.z;
  hue=hash(anchor.xy);
  lit=.44+.47*sunlit(anchor.xy)+.17*tile.y+.1*hue;
  gl_Position=projectionMatrix*eye;
 }`,`
 uniform sampler2D meadowMap;
 varying vec2 st;varying float depth,lit,hue;
 #ifdef FOREGROUND
 varying vec3 sight;
 #endif
 void main(){
  vec4 tex=texture2D(meadowMap,st);
  float sat=max(tex.r,max(tex.g,tex.b))-min(tex.r,min(tex.g,tex.b));
  if(tex.a<.63||tex.r>.67&&sat<.2||depth<2.)discard;
  vec3 c=tex.rgb;
  if(c.r>c.g*1.25&&hue>.36)c=mix(vec3(1.,.69,.75),vec3(1.,.96,.74),hue)*c.r;
  c=mix(c,c*vec3(.52,.91,1.15),hue*.66);
  float value=dot(c,vec3(.25,.65,.1));
  c=mix(c,vec3(value*1.45,value*.72,value*.29),season.z);
  c=mix(c,vec3(.18,.28,.45)+value*.68,season.w);
  c*=lit*(1.-.68*night);
  float opacity=1.;
  #ifdef FOREGROUND
  float radius=length(sight.xy*vec2(1.18,.9))*(1.+sight.z/depth);
  opacity-=.87*smoothstep(0.,.38,sight.z)*(1.-smoothstep(.82,1.72,radius));
  #endif
  gl_FragColor=vec4(air(c,depth*1.32),opacity);
 }`,{side:T.DoubleSide,transparent:foreground,defines:foreground?{FOREGROUND:1}:{}})
 mat.forceSinglePass=true
 mat.uniforms={...U,meadowMap:{value:map}}
 const layer=add(geom(data),mat)
 if(foreground)layer.renderOrder=-1
 }
 paintPlants(field,false)
 paintPlants(nearby,true)
}
meadow()
function undergrowth(){
 const pos=[],ink=[],stalk=[],tips=[]
 function tri(a,b,c,tint){
  pos.push(...a,...b,...c)
  for(let i=0;i<3;i++)ink.push(...tint)
 }
 function cap(x,z,s,lean){
  if(edge(x,z)<0||onDeck(x,z))return
  const base=height(x,z)-.025
  const profile=[[0,.09],[.29,.057],[.52,.092],[.48,.21],[.54,.22],[.63,.18],[.73,.105],[.76,0]]
  const rings=profile.map(([h,radius])=>Array.from({length:13},(_,i)=>{
   const a=i*PI/6
   return [x+s*(radius*cos(a)+lean*h),base+s*(h+lean*radius*cos(a)),z+s*radius*sin(a)]
  }))
  for(let j=1;j<rings.length;j++)for(let i=0;i<12;i++){
   const k=.78-.19*cos((i+.5)*PI/6)+.07*j
   const col=(j<=2?[.81,.68,.44]:j===3?[.45,.23,.17]:[.84,.18+.042*(j-4),.08]).map(v=>k*v)
   const a=rings[j-1],b=rings[j]
   tri(a[i],a[i+1],b[i],col);tri(a[i+1],b[i+1],b[i],col)
  }
 }
 for(const [x,z] of [[-3.6,14.4],[3.7,12.6],[-4.8,9.3],[1.85,6.2],[-1.6,17.2],[5,16],[-5.5,6],[3.5,3]]){
  const scale=r(.38,.78),sign=x>0?-1:1
  cap(x,z,scale,r(-.2,.2))
  if(z>7)cap(x-.27*sign,z+.13,scale*r(.52,.84),-.27*sign)
  if(z>12&&x<0)cap(x+.22,z+.16,.34,.32)
 }
 for(let i=0;i<41;i++){
  const x=r(-9,9),z=r(1,19)
  if(abs(x-road(z))<1.6||edge(x,z)<0||onDeck(x,z))continue
  for(let j=0;j<5;j++){
   const a=x+r(-.34,.34),b=z+r(-.38,.38),y=height(a,b)
   const top=[a+r(-.14,.14),y+r(.24,.69),b]
   tri([a-.014,y-.04,b],[a+.014,y-.04,b],top,[.21,.35,.17])
   stalk.push(...top);tips.push(r(.068,.17),R(),R()*6.28)
  }
 }
 add(geom({position:pos,ink}),shader(`
 attribute vec3 ink;varying vec3 pigment;
 void main(){
  pigment=air(mix(ink,vec3(.63,.74,.91),season.w*.54)*(.58+.67*sunlit(position.xz))*(1.-night*.7),distance(cameraPosition,position));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,`varying vec3 pigment;void main(){gl_FragColor=vec4(pigment,1.);}`,{side:T.DoubleSide}))
 add(geom({position:stalk,tips}),shader(`
 attribute vec3 tips;varying float tint;
 void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  tint=tips.y;
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(res*tips.x/max(.5,-eye.z),1.,34.);
 }`,`
 varying float tint;
 void main(){
  vec2 d=gl_PointCoord-.5;
  float r=length(d),a=atan(d.y,d.x);
  if(r>.45+.045*sin(13.*a)||r>.13&&r<.35&&sin(17.*a)<.48)discard;
  gl_FragColor=vec4(mix(vec3(1.,.76,.32),vec3(1.,.99,.85),tint),.85);
 }`,{transparent:true,depthWrite:false}),scene,true)
}
const savedSeed=seed
undergrowth()
seed=savedSeed
const tree=new T.Group(),lights=[]
tree.position.y=height(0,0)-.22;scene.add(tree)
function grow(){
 const pos=[],sizes=[],wood=[],norms=[],tex=[]
 function limb(list,w,end){
  const path=new T.CatmullRomCurve3(list),steps=list.length*(w>.12?4:2)
  const tube=new T.TubeGeometry(path,steps,1,w>.25?18:w>.09?7:5,false)
  const {position:p,normal:n,uv}=tube.attributes,mid=path.getSpacedPoints(steps)
  for(const i of tube.index.array){
   const k=uv.getX(i),angle=uv.getY(i)*6.283
   const radius=(w+(end-w)*k)*(1+.117*sin(5*angle+2*k)+.055*cos(3*angle)+.045*sin(angle*9+6*k))
   const v=V().fromBufferAttribute(p,i),o=mid[Math.round(k*steps)]
   v.sub(o).multiplyScalar(radius).add(o)
   wood.push(v.x,v.y,v.z);norms.push(n.getX(i),n.getY(i),n.getZ(i));tex.push(angle,k,w)
  }
 }
 function cluster(center,size){
  lights.push(center.clone())
  for(let j=0;j<18;j++){
   const a=r(0,6.28),d=sqrt(R())*size
   const base=center.clone().add(V(cos(a)*d,r(-.34,.44)*size,sin(a)*d)),s=size*r(.26,.63)
   const tint=r(.21,.78)+.13*(base.y-center.y)-cos(a)*.09
   for(let k=0;k<117;k++){
    const angle=r(0,6.28),v=r(-1,1),rad=sqrt(1-v*v)*s*r(.55,1),x=cos(angle)*rad
    pos.push(base.x+x,base.y+v*s*.65,base.z+sin(angle)*rad)
    sizes.push(r(.075,.25),tint+.29*v-.17*x/s+r(-.18,.17),angle)
   }
  }
 }
 limb([V(0,-.55,0),V(.18,.9,.05),V(-.24,2.4,0),V(.12,3.8,.2),V(-.63,5.8,0),V(.3,8,0)],1.05,.16)
 for(let i=0;i<13;i++){
  const dir=V(sin(i*2.4),0,cos(i*2.4))
  const rootAt=(d,lift)=>V(dir.x*d,(height(dir.x*d*1.14,dir.z*d)-tree.position.y)+lift,dir.z*d)
  limb([V(.06,1.3,0),rootAt(.65,.26),rootAt(1.33,.028),rootAt(2.3,-.31)],.39,.022)
 }
 function spray(base,dir,len,width,level){
  const mid=base.clone().addScaledVector(dir,len*.51).add(V(r(-.21,.21),r(-.16,.21),.08))
  const tip=base.clone().addScaledVector(dir,len)
  limb([base,mid,tip],width,width*.38)
  if(level){
   for(const sign of [-1,1]){
    const out=dir.clone().add(V(sign*r(.25,.94),r(-.56,.44),r(-.57,.57))).normalize()
    spray(tip,out,len*r(.46,.84),width*.52,level-1)
   }
  }else{
   const count=Math.floor(r(12,46))
   for(let j=0;j<count;j++){
    const f=j/count
    pos.push(tip.x+.13*sin(f*4+tip.y)+r(-.105,.105),tip.y-.044*j,tip.z+r(-.14,.14))
    sizes.push(r(.095,.2)*(1-.5*f),r(.38,.94),r(0,6.28))
   }
  }
 }
 for(let i=0;i<19;i++){
  const a=i*2.399,D=V(cos(a),0,sin(a)),length=6.7-i*.228
  const start=V(-.1,1.85+i*.195,0)
  if(start.y>3.8)start.x=.12-(start.y-3.8)*.375
  const end=D.clone().multiplyScalar(length).setY(5.1+i*.214+r(-.6,.72))
  const middle=end.clone().lerp(start,.5).add(V(r(-.6,.6),.39,r(-.45,.45)))
  limb([start,start.clone().lerp(middle,.58).add(V(.23,.35,-.12)),middle,end.clone().lerp(middle,.43).add(V(-.17,-.17,.31)),end],.46-i*.013,.039)
  cluster(end,r(1.05,1.75))
  const fork=start.clone().lerp(middle,.58).add(V(.23,.35,-.12))
  spray(fork,D.clone().add(V(r(-.5,.5),r(.1,.86),.17)).normalize(),r(1.17,2.38),.145,3)
  spray(middle,D.clone().add(V(r(-.36,.36),r(-.1,.5),.25)).normalize(),r(1.1,1.7),.106,2)
  for(let j=0;j<3;j++){
   const root=middle.clone().lerp(end,r(.09,.75))
   const tip=root.clone().add(V(r(-1.2,1.2),r(.9,2.1),r(-1.5,1.5)))
   limb([root,root.clone().lerp(tip,.58).add(V(.28,.15,.12)),tip],.12,.024)
   cluster(tip,r(.89,1.58))
  }
 }
 add(geom({position:wood,normal:norms,st:tex}),shader(`
 attribute vec3 st;varying vec3 col;varying vec3 bark;
 void main(){
 float a=st.x+sin(st.y*8.)*.075;
 bark=vec3(cos(a)*st.z,sin(a)*st.z,position.y);
 float f=sin(14.*a+st.y*3.)*.047+cos(31.*a)*.022;
 float k=dot(normal,normalize(vec3(-.8,.28,-.4)));
 col=mix(vec3(.16,.095,.17),vec3(.58,.29,.22),.43+.45*k)+f;
 col+=vec3(.52,.32,.12)*pow(max(0.,k),4.);
 col*=1.-night*.65;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec3 col,bark;void main(){
 vec2 grain=bark.xy*18.+bark.z*vec2(.62,.83);
 float n=noise(grain+noise(grain*.4)*2.)+.48*noise(grain*3.4)+.2*noise(grain*11.);
 vec3 c=col*(.49+.64*n);
 float moss=smoothstep(.81,1.34,n+.38*cos(bark.z*3.))*(1.-smoothstep(.2,2.7,bark.z));
 gl_FragColor=vec4(mix(c,grass(.48),moss*.79),1.);
 }`),tree)
 petals(pos,sizes,1,tree)
}
grow()
// Bound to the local journey's camera, clock, terrain, and season uniforms.
const brook=(()=>{
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4()
 const target=new T.WebGLRenderTarget(480,256,{depthBuffer:true})
 const waterUniforms={...U,reflected:{value:target.texture},reflection:{value:matrix}}
 const water=shader(`
 varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`
 varying vec3 p;
 uniform mat4 reflection;
 uniform sampler2D reflected;
 void main(){
  vec2 q=p.xz;
  float ripple=noise(q*vec2(2.,11.)+vec2(-time*.79,time*.21));
  float fine=noise(q*vec2(6.,38.)+vec2(time*1.1,-time*.49));
  vec2 cell=q*vec2(.92,1.18);
  vec2 delta=fract(cell)-.5;
  float beat=fract(time*.28+hash(floor(cell)));
  float ring=(1.-smoothstep(.006,.025,abs(length(delta)-.47*beat)))*(1.-beat)*step(.69,hash(floor(cell)+2.));
  vec4 snap=reflection*vec4(p,1.);
  vec2 uv=snap.xy/snap.w*.5+.5+vec2(fine-.5,ripple-.5+ring)*vec2(.005,.024);
  vec3 reflectedLight=texture2D(reflected,clamp(uv,.003,.997)).rgb;
  vec3 deep=adapt(vec3(.084,.42,.45),vec3(.025,.17,.25),vec3(.37,.28,.245),vec3(.115,.24,.36));
  vec3 sheen=adapt(vec3(.75,.98,.91),vec3(.23,.65,.85),vec3(1.,.74,.46),vec3(.66,.84,1.));
  vec3 c=mix(deep,reflectedLight,.48+.11*ripple);
  c+=sheen*(.13*ripple+.067*fine+ring*.32);
  c+=sheen*.45*smoothstep(.78,.95,fine*.47+.53*ripple);
  float sun=exp(-pow(abs(p.x+3.45+(ripple-.5)*2.)*.64,2.));
  c+=adapt(vec3(1.,.8,.44),vec3(.39,.68,.93),vec3(1.,.51,.13),vec3(.67,.82,1.))*sun*(.14+.76*smoothstep(.47,.94,fine));
  vec2 drift=vec2(q.x-.21*time,q.y+.063*sin(q.x*1.6-time*.5))*vec2(1.34,1.2);
  float seed=hash(floor(drift));
  vec2 leaf=fract(drift)-.5+.19*vec2(cos(seed*26.),sin(seed*21.));
  float phase=seed*25.+time*.4;
  leaf=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*leaf;
  float petal=1.-smoothstep(.044,.083,length(vec2(leaf.x,leaf.y*1.78)));
  c=mix(c,adapt(vec3(1.,.68,.71),vec3(.77,.96,.39),vec3(1.,.38,.08),vec3(.88,.93,1.)),petal*step(.58,seed));
  c*=.68+.32*smoothstep(.4,1.7,abs(p.x-1.06+.19*(p.z-6.53)));
  c+=vec3(1.,.53,.12)*exp(-length((q-lamp.xz+vec2(.12*(ripple-.5),-.4))*vec2(3.,.77)))*(.55+fine);
  gl_FragColor=vec4(air(c,distance(cameraPosition,p)),1.);
 }`,{side:T.DoubleSide})
 water.uniforms=waterUniforms
 const strip=new T.PlaneGeometry(48,8.8).rotateX(-PI/2).translate(0,waterY,6.5)
 add(strip,water)
 // Reflect only the crown, the sky and ridgelines, skipping grass and the stream itself.
 dome.layers.enable(1);tree.traverse(o=>o.layers.enable(1))
 for(const o of scene.children)if(o.geometry?.attributes.shade)o.layers.enable(1)
 mirror.layers.set(1)
 let lastMap=-9999
 const rand=(()=>{let s=4062;return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)})()
 const pos=[],rgb=[],normal=[],tmp=V(),norm=V(),shape=new T.Object3D()
 const cube=new T.BoxGeometry(1,1,1),stone=new T.IcosahedronGeometry(1,0),pole=new T.CylinderGeometry(1,1.15,1,8)
 function stamp(g,p,scale,col,rotation=[0,0,0]){
  shape.position.copy(p);shape.rotation.set(...rotation);shape.scale.set(...scale);shape.updateMatrix()
  const nm=new T.Matrix3().getNormalMatrix(shape.matrix)
  const a=g.attributes
  for(let i=0;i<(g.index?.count??a.position.count);i++){
   const j=g.index?g.index.getX(i):i
   tmp.fromBufferAttribute(a.position,j).applyMatrix4(shape.matrix)
   norm.fromBufferAttribute(a.normal,j).applyNormalMatrix(nm)
   pos.push(tmp.x,tmp.y,tmp.z);normal.push(norm.x,norm.y,norm.z);rgb.push(...col)
  }
 }
 const oak=[.51,.26,.139],rail=[.32,.158,.105],gold=[.94,.62,.25]
 const z0=6.53
 for(let j=-12;j<=12;j++){
  const z=z0+j*.244,k=.88+rand()*.28
  stamp(cube,V(deckX(z),deckY(z)-.075,z),[2.12+rand()*.12,.14,.239],oak.map(c=>c*k),[.116*(z-z0),-.185,0])
 }
 const lamps=[]
 for(const dir of [-1,1]){
  const side=(z,lift)=>V(deckX(z)+dir*.956,deckY(z)+lift,z+.18*dir)
  for(let j=-3;j<=3;j++){
   const z=z0+j*.97
   stamp(pole,side(z,.16),[.071,1.26,.071],rail)
   stamp(pole,side(z,.752),[.092,.083,.092],gold)
   if(abs(j)===3){
    stamp(cube,side(z,.946),[.208,.31,.208],[1.98,1.34,.52])
    stamp(pole,side(z,1.116),[.19,.082,.19],rail)
    stamp(stone,side(z,1.193),[.128,.123,.128],oak)
    lamps.push(side(z,.98))
   }
   if(j===3)continue
   for(const y of [-.18,.28,.61]){
    const a=side(z,y),b=side(z+.97,y),diff=b.clone().sub(a)
    stamp(cube,a.lerp(b,.5),[y<0?.13:.083,y<0?.24:.086,diff.length()+.06],y<0?rail:oak,[-Math.atan2(diff.y,.99),-.188,0])
   }
  }
 }
 // Irregular river stones, moss at the roots, and tapering reeds.
 for(let i=0;i<670;i++){
  const side=rand()<.5?1:-1,a=rand()*PI*2,root=i<96,rad=1+rand()*1.15
  const x=root?rad*cos(a):(rand()-.5)*24,z=root?rad*sin(a):stream(x)+side*(banks(x)+rand()*.49-.15)
  if(abs(x-deckX(z))<1.18)continue
  const y=height(x,z),s=.033+.29*rand()**3
  const col=rand()<.45?[.34,.42,.23]:[.39,.38,.36]
  stamp(stone,V(x,y+.033,z),[s*1.42,s*.78,s],col.map(c=>c*(.7+rand()*.54)),[.2,a,.16])
  if(i%3===0)for(let j=0;j<5;j++){
   stamp(cube,V(x+rand()*.16,y+.18,z+rand()*.15),[.018,.31+rand()*.6,.02],[.51,.65,.22],[.34,a,rand()-.5])
  }
 }
 const material=shader(`
 attribute vec3 dye; varying vec3 pigment;varying vec3 pt;
 void main(){
  pt=position;
  float lit=.68+.47*max(0.,dot(normal,normalize(vec3(-.5,.75,-.42))));
  vec3 c=mix(dye,vec3(.79,.86,.97),season.w*smoothstep(.42,.98,normal.y)*.88);
  c*=lit*adapt(vec3(1.16,1.09,.94),vec3(.48,.62,.78),vec3(1.22,.87,.7),vec3(.39,.49,.72));
  c+=vec3(1.,.48,.075)*exp(-length(lamp-position)*1.85);
  if(dye.x>1.5)c=vec3(1.,.91,.55);
  pigment=air(c,distance(cameraPosition,position));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,`varying vec3 pigment;varying vec3 pt;
 void main(){float grain=noise(vec2(pt.x*2.,(pt.z-pt.x*.18)*67.)+pt.y*19.);
 gl_FragColor=vec4(pigment*(.87+.22*grain),1.);}`)
 add(geom({position:pos,normal,dye:rgb}),material)
 // Walk past the last angled rail before turning. The dry path around
 // each bridge end is outside the deck test, even with a short timestep.
 const railEnd=3.29,exit=3.48,halfLane=.58,routePoint=V()
 const mouth=side=>{const z=z0+side*exit;return V(deckX(z),0,z)}
 const ends=[mouth(-1),mouth(1)]
 const endFor=side=>ends[side>0?1:0]
 const inLane=p=>abs(p.z-z0)<railEnd&&abs(p.x-deckX(p.z))<.83
 const bankSide=p=>p.z>=stream(p.x)?1:-1
 // Signed z increases away from the water on either bank.
 function shore(x,side){
  const beyond=Math.max(0,abs(x-endFor(side).x)-1.38)
  return Math.max(side*stream(x)+banks(x)+.44,side*z0+exit-beyond*2.5)
 }
 function aim(dest,p,lateral=0,along=0){
  // A held sideways key on the bridge continues via the nearer end.
  if(lateral&&inLane(p)){
   const side=along||Math.sign(p.z-z0)||1
   dest.z=side*shore(dest.x,side)
  }else if(onDeck(dest.x,dest.z)){
   const center=deckX(dest.z)
   dest.x=clamp(dest.x,center-halfLane,center+halfLane)
  }else{
   const side=bankSide(dest)
   dest.z=side*Math.max(side*dest.z,shore(dest.x,side))
  }
  return dest
 }
 function alongBank(p,dest,side){
  // Aim at the most obstructing bend on the line to the goal. Re-test
  // from the new position so a route straightens as soon as it is clear.
  const dx=dest.x-p.x,steps=Math.ceil(abs(dx)/.25)
  let slope=side*(dest.z-p.z),target=dest
  for(let i=1;i<steps;i++){
   const u=i/steps,x=p.x+dx*u
   const rise=shore(x,side)-side*p.z
   if(rise>slope*u+.014){
    slope=rise/u;target=routePoint.set(x,0,p.z+side*rise)
   }
  }
  return target
 }
 function route(p,dest){
  const onto=inLane(dest)
  if(inLane(p))return onto?dest:endFor(bankSide(dest))
  const from=bankSide(p)
  if(!onto&&from===bankSide(dest))return alongBank(p,dest,from)
  const entry=endFor(from)
  if(abs(p.x-deckX(p.z))<halfLane&&abs(p.z-z0)<=exit+.1)
   return onto?dest:endFor(-from)
  return alongBank(p,entry,from)
 }
 function camera(eye,aim,ms){
  if(mode!=='garden')return
  const intro=window.gardenUI?.opening(ms)??0
  if(intro>0){
   eye.lerp(V(1.4,2.1,18.3),intro)
   aim.lerp(guide.flame,intro)
   cam.position.copy(eye);aimPoint.copy(aim)
  }
  const finish=window.gardenUI?.ending(ms)??0
  const approach=window.immersive?.approach(ms)||0
  if(approach>0){
   eye.lerp(guide.flame,.34*approach)
   aim.lerp(guide.flame,.55*approach)
  }
  if(finish>0){
   eye.lerp(V(0,10.2,38),finish);aim.lerp(V(0,5.15,0),finish)
  }
 }
 // A small visitor comes out of the ferns, pauses by the lantern, then
 // retreats. All coat, paw and tail segments share one instanced draw.
 const visitor=new T.Group(),coat=new T.InstancedMesh(new T.SphereGeometry(1,12,9),new T.MeshBasicMaterial(),36)
 const ears=new T.InstancedMesh(new T.ConeGeometry(1,1,7),new T.MeshBasicMaterial(),2)
 visitor.add(coat,ears);scene.add(visitor);visitor.visible=false
 coat.frustumCulled=ears.frustumCulled=false
 const tint=new T.Color()
 let index=0
 function part(color,x,y,z,rx,ry,rz,tilt=0){
  shape.position.set(x,y,z);shape.rotation.set(0,0,tilt);shape.scale.set(rx,ry,rz);shape.updateMatrix()
  coat.setMatrixAt(index,shape.matrix);coat.setColorAt(index++,tint.setHex(color).multiplyScalar(1-.51*U.night.value))
 }
 function visit(){
  const u=(t+31)%44,p=traveler.position
  visitor.visible=mode==='garden'&&!reduced&&u<14&&p.z>10.8&&p.z<17.9&&abs(p.x)<4.6
  if(!visitor.visible)return
  const near=T.MathUtils.smoothstep(u,0,4.8)-T.MathUtils.smoothstep(u,9.3,14)
  const turn=T.MathUtils.smoothstep(u,4,5.8)+T.MathUtils.smoothstep(u,8.4,10)
  const x=p.x+1.37+(1-near)*3.55,z=p.z+.24-.55*(1-near)
  const gait=sin(9.4*t),move=1-T.MathUtils.smoothstep(near,.81,1),bounce=.039*abs(gait)*move
  visitor.position.set(x,footing(x,z)+.04,z)
  visitor.rotation.y=-1.58+1.39*turn
  visitor.scale.setScalar(.91*T.MathUtils.smoothstep(near,0,.22))
  const ivory=0xffe5be,cocoa=0x603c3c,boot=0xc89372
  index=0
  part(0x342933,0,.006,0,.32,.022,.47)
  part(0xe7bf9a,0,.34+bounce,-.075,.235,.23,.383)
  part(ivory,0,.38+bounce,.108,.204,.224,.185)
  const head=.625+bounce+.016*sin(t*2.22)
  part(ivory,0,head,.245,.274,.247,.244)
  part(0xbb805c,-.107,head+.135,.221,.153,.129,.189)
  for(const side of [-1,1]){
   shape.position.set(side*.155,head+.202,.229);shape.scale.set(.127,.236,.093)
   shape.rotation.set(.025,0,-side*.25);shape.updateMatrix()
   ears.setMatrixAt((side+1)/2,shape.matrix);ears.setColorAt((side+1)/2,tint.setHex(boot))
   part(cocoa,side*.105,head+.027,.462,.028,.038*(abs(sin(t*1.6))>.994?.12:1),.02)
   part(ivory,side*.049,head-.041,.474,.074,.055,.044)
   for(const f of [-1,1]){
    const phase=f*side*gait*move
    part(boot,side*.114,.156+Math.max(0,phase)*.07,f*.2-.05+phase*.083,.075,.163,.08)
    part(ivory,side*.114,.064+Math.max(0,phase)*.1,f*.2-.022+phase*.095,.083,.067,.09)
   }
  }
  part(0x8f4f52,0,head-.014,.517,.028,.02,.021)
  for(let j=0;j<14;j++){
   const f=j/13
   part(j>10?ivory:j%5<2?0x966045:boot,.086*sin(f*5+t*1.6),.38+.535*f,-.31-.32*sin(f*2.73),.076,.084,.085)
  }
  coat.count=index
  for(const mesh of [coat,ears]){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 function draw(ms){
  visit()
  if(mode!=='garden')return
  if(ms-lastMap>(phone?420:235)&&(!paused||lastMap<0||Math.abs(cam.position.x-mirror.position.x)>.1)){
   lastMap=ms
   mirror.copy(cam);mirror.layers.set(1)
   mirror.position.y=2*waterY-cam.position.y
   const dir=cam.getWorldDirection(V());dir.y*=-1
   mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld()
   matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   const old=U.res.value
   U.res.value=target.height/(2*Math.tan(cam.fov*PI/360))
   renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
   U.res.value=old
  }
  if(!paused&&waiting>4.2&&waiting<10.2){
   const butterfly=butterflies[0],k=T.MathUtils.smoothstep(waiting,4.2,6.8)*(1-T.MathUtils.smoothstep(waiting,8,10.2))
   butterfly.group.position.lerp(guide.flame.clone().add(V(0,.26,.01)),k)
   butterfly.left.rotation.x*=1-.76*k;butterfly.right.rotation.x*=(1-.76*k)
  }
 }
 function air(ms){
  const state=window.gardenUI
  const season=U.season.value
  const night=U.night.value
  fx.save();fx.globalCompositeOperation='screen'
  const lamp=project(guide.flame)
  window.immersive?.place(lamp,project(V(.4,5.8,1.2).multiply(tree.scale).add(tree.position)))
  window.paperCranes?.place(project,tree,ms)
  const close=markers.some((p,i)=>!group[i].read&&p.distanceTo(traveler.position)<2.1)
  if(lamp.visible){
   glow(lamp.x,lamp.y,(close?69:39)*(1+night*.35),'#ffa02d8a')
   glow(lamp.x,lamp.y,10,'#ffdd9bc0')
  }
  for(const v of lamps){
   const q=project(v);if(!q.visible)continue
   glow(q.x,q.y,12+night*17,'#ff973e80');glow(q.x,q.y,4,'#ffe6adc9')
  }
  const sun=project(V(phone?-6.3:-8.8,11.28,-3))
  if(sun.visible){
   const x=sun.x,y=sun.y
   const cold=season.y+season.w
   fx.globalAlpha=.64+.24*sin(t*.32)
   glow(x,y,h*.48,cold>.55?'#8fbff84d':'#ffbb5dab')
   glow(x,y,h*.14,cold>.55?'#9dbdff82':'#ffe498d9')
   glow(x,y,h*.052,'#fff9dedf')
   fx.globalAlpha=1
   for(let i=0;i<11;i++){
    const slope=.12+i*.071+.025*sin(i*7+t*.24)
    const breadth=h*(.022+.021*sin(7*i))
    const gr=fx.createLinearGradient(x,y,x+slope*h*.61,y+h*.61)
    gr.addColorStop(0,'#ffe3a900');gr.addColorStop(.18,'#ffe3a931');gr.addColorStop(1,'#ffefc300')
    fx.fillStyle=gr;fx.globalAlpha=(1-cold)*.7
    fx.beginPath();fx.moveTo(x-5,y);fx.lineTo(x+5,y);fx.lineTo(x+slope*h*.64+breadth,y+h*.64);fx.lineTo(x+slope*h*.64-breadth,y+h*.64);fx.fill()
   }
   fx.globalAlpha=cold*(1-(state?.opening(ms)||0))
   glow(x,y,h*.09,'#cde5ff92')
   fx.fillStyle='#fff9e8';fx.beginPath();fx.arc(x,y,h*.023,0,2*PI);fx.fill()
  }
  fx.globalAlpha=1
  if(night>.05){
   for(let i=0;i<68;i++){
    const u=(sin(i*35.11)+1)*.5,v=(cos(i*8.17)+1)*.5
    fx.globalAlpha=night*(.54+.44*sin(t*1.33+i*6.8))
    glow(u*w,v*h*.31,1.36+(i%4)*.57,'#ffeddcf7')
    if(i%2===0){
     fx.globalAlpha*=season.y
     glow((u+.022*cos(t+i))*w,(.48+.39*v+.021*sin(t*.7+i))*h,11,'#c6ff677c')
     glow((u+.022*cos(t+i))*w,(.48+.39*v+.021*sin(t*.7+i))*h,3,'#fffa8fff')
    }
   }
  }
  fx.globalAlpha=1
  const count=Math.max(seen,window.walkAlbum?.count?.()||0)
  const ending=state?.ending(ms)||0
  for(let i=0;i<count;i++){
   const p=lights[(i*31)%lights.length].clone().multiply(tree.scale).add(tree.position)
   const spread=i>=lights.length?.98:.32
   p.y-=.46+.12*sin(t+i)+spread*.53*cos(i*2.4);p.x+=spread*sin(i*2.4)
   const q=project(p);if(!q.visible)continue
   const rise=T.MathUtils.smoothstep(ending,.25+i*.0025,.86+i*.001)
   const x=q.x+sin(i*33)*w*.29*rise,y=q.y*(1-rise)+h*(.02+.3*abs(sin(i*17)))*rise
   const radius=clamp(h*.74/cam.position.distanceTo(p),7,32)
   fx.globalAlpha=.73+.23*sin(i+t*1.4)
   glow(x,y,radius,'#ff8b295c');glow(x,y,radius*.46,'#ffc153ff');glow(x,y,radius*.15,'#fffff6ff')
  }
  fx.restore()
 }
 return {aim,route,camera,draw,air}
})()


const guide=createTraveler(scene,true),traveler=guide.root
traveler.scale.setScalar(.59)
surface.dataset.character='traveler'
let waiting=0,arrival=0
const dust=[],meta=[]
for(let i=0;i<1740;i++){
 dust.push(r(-17,17),r(0,15),r(-14,22));meta.push(r(.02,.11),R(),r(0,6.28))
}
const pollen=add(geom({position:dust,meta}),shader(`
 attribute vec3 meta;varying vec3 tone;varying float a;
 void main(){
 vec3 p=position;
 p.x+=sin(time*.65+meta.z)*1.4;
 p.y=mod(p.y-time*(.21+meta.x*3.),15.);
 vec4 eye=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(meta.x*res/max(-eye.z,.35),1.,48.);
 tone=adapt(vec3(1.,.69,.7),vec3(1.,1.,.38),vec3(1.,.43,.1),vec3(1.));
 a=.68+.32*sin(meta.z+time);
 if(meta.y<.43)tone=vec3(1.,.97,.65);
 }`,`varying vec3 tone;varying float a;
 void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tone,a*(1.-smoothstep(.14,.5,d)));}`,{transparent:true,depthWrite:false}),scene,true)
const pin=$('#fireflies'),travelerBtn=$('#traveler'),tip=$('#guide')
const colorCanvas=$('#air'),fx=colorCanvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let w,h,d,phone,paused=reduced,seasonPaused=false
let mode='intro',group=[],nowSeason=0,age=1,seen=0,t=0,last=0,chapter=-1
let landing=null,auto=null,pointer=0,turn=0,quietUntil=0,zoom=1
const footprints=[]
// The drifting petals live in world space so their eddies stay around each memory.
const eddies=new T.Group()
scene.add(eddies)
const petalSeeds=[],petalAttrs=[]
for(let i=0;i<210;i++){
 const a=r(0,PI*2),radius=.18+1.52*R()**1.6
 petalSeeds.push(cos(a)*radius,r(.02,.18),sin(a)*radius)
 petalAttrs.push(R(),r(.024,.087),R()*2*PI)
}
const spiralGeometry=geom({position:petalSeeds,drift:petalAttrs})
for(let i=0;i<3;i++){
 const paint=shader(`
 attribute vec3 drift;
 uniform float phase,burst;
 varying vec3 hue;varying float tilt;
 void main(){
  float beat=time*(.19+drift.x*.31)+phase;
  float a=beat+1.9*burst+drift.z;
  vec2 seed=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz;
  vec3 local=vec3(seed.x,position.y,seed.y);
  float lift=pow(max(0.,sin(beat*2.+drift.z)),5.);
  local.y+=lift*(.3+.5*drift.x)+burst*(.5+1.8*drift.x);
  local.xz*=.69+burst*.51;
  local.x+=lift*.23*sin(a*2.);
  vec4 eye=modelViewMatrix*vec4(local,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(res*drift.y/max(-eye.z,.1),1.,14.);
  tilt=drift.z+beat*3.;
  hue=adapt(vec3(1.,.53,.61),vec3(.74,.94,.32),vec3(1.,.42,.075),vec3(.64,.87,1.));
  hue=mix(hue,vec3(1.,.99,.78),smoothstep(.21,.9,drift.x));
 }`,`
 varying vec3 hue;varying float tilt;
 void main(){
  vec2 q=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*(gl_PointCoord-.5);
  q.x*=1.36+.67*sin(tilt*2.);
  if(length(q)>.49)discard;
  gl_FragColor=vec4(hue*(1.+.23*q.y),1.);
 }`)
 paint.uniforms={...U,phase:{value:i*1.7},burst:{value:0}}
 const petals=add(i?spiralGeometry.clone():spiralGeometry,paint,eddies,true)
 petals.frustumCulled=false
}
function driftLetters(dt){
 eddies.visible=mode==='garden'
 if(!eddies.visible)return
 eddies.children.forEach((cloud,i)=>{
  const mark=markers[i];cloud.visible=!!mark&&!group[i].read
  if(!mark)return
  const appear=paused?1:clamp((t-pin.children[i].born)*1.8)
  cloud.geometry.setDrawRange(0,Math.round(appear*(i===lead?38:7)))
  cloud.position.copy(mark);cloud.position.y+=.06
  const u=cloud.material.uniforms.burst
  const target=i===lead?clamp(1.25-mark.distanceTo(traveler.position)*.6)*.48:0
  u.value+=(target-u.value)*(1-exp(-dt*4))
 })
}
// Draw flowers in the depth-tested scene. The HTML buttons are hit targets only.
function bloomMap(season,read){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const c=canvas.getContext('2d')
 c.scale(2,2)
 const path=(d,fill,stroke,width=1)=>{
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
 }
 function disk(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill()
 }
 path('M64 115 Q59 80 24 84 Q38 111 64 115 Q77 81 104 86 Q94 110 64 115',read?'#477464':'#72944b','#d1d77c')
 path('M64 115 L64 58 M64 114 L38 92 M64 114 L91 93',null,'#d6de91',2)
 const glow=c.createRadialGradient(64,56,5,64,56,57)
 glow.addColorStop(0,read?'#9bffed22':'#ffed8b45');glow.addColorStop(1,'#ffe78300')
 disk(64,56,57,glow)
 c.translate(64,56)
 for(const [count,r,offset] of [[9,1,.23],[7,.71,0]]){
  c.save();c.rotate(offset);c.scale(r,r)
  const silk=c.createLinearGradient(0,-36,0,0)
  silk.addColorStop(0,read?'#d4f2dd':['#fff6e7','#fffde3','#ffeda6','#e5faff'][season])
  silk.addColorStop(.52,read?'#69a594':['#ff91a3','#ffce50','#f5772c','#89ccff'][season])
  silk.addColorStop(1,read?'#397463':'#ffc764')
  for(let j=0;j<count;j++){
   c.rotate(2*PI/count)
   path('M0 2 C-9 -6 -20 -22 -12 -31 Q-5 -39 0 -34 Q8 -39 14 -28 C19 -18 6 -3 0 2',silk,'#fff8cfb0',.95)
   path('M0 -4 Q-3 -17 0 -29 M-1 -9 L-8 -21 M2 -9 L8 -22',null,'#fff9df77',.9)
  }
  c.restore()
 }
 if(read){
  disk(0,0,20,'#ffedb4');disk(0,0,17.5,'#15483f')
  c.lineCap=c.lineJoin='round'
  path('M-9 0 L-3 6 L10 -7',null,'#fff6cf',4.5)
 }else{
  c.shadowColor='#ffd441';c.shadowBlur=7
  disk(0,0,12,'#fda635');disk(0,-1,8,'#fffdd1')
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return map
}
const bloomMaps=[0,1,2,3].map(s=>bloomMap(s,false)),readMap=bloomMap(0,true)
let scattering=[]
function scatterFlowers(){
 if(!scattering.length)return
 if(paused||t-scattering[0].start>.85){scattering=[];return}
 fx.save()
 for(const [i,flower] of scattering.entries()){
  const root=project(flower.p),u=clamp((t-flower.start)/.84)
  if(!root.visible)continue
  const s=flower.pixels*(1-.52*u),x=root.x,y=root.y-s*.44
  fx.globalAlpha=flower.opacity*(1-u)**4
  fx.drawImage(flower.map,x-s/2,y-s/2,s,s)
  for(let j=0;j<19;j++){
   const a=2.4*j+i,drift=s*(.13+.66*u)*(1+.35*sin(a*4))
   fx.globalAlpha=flower.opacity*(1-u)*Math.min(1,u*8)
   const px=x+drift*cos(a)+u*18,py=y+drift*.65*sin(a)-u*(40+j*2)
   if(j%5===0)glow(px,py,6,'#ffcc678c')
   fx.fillStyle=j%2?'#ffe297':'#fff6de'
   fx.beginPath();fx.arc(px,py,(1-u)*1.65,0,PI*2);fx.fill()
  }
 }
 fx.restore()
}
const blossoms=Array.from({length:5},()=>{
 const sprite=new T.Sprite(new T.SpriteMaterial({map:readMap,depthTest:true,depthWrite:false,alphaTest:.01}))
 sprite.center.set(.5,13/128);scene.add(sprite);return sprite
})
function positionFlowers(dt){
 const heightPx=clamp(h*.061,38,56)
 blossoms.forEach((flower,i)=>{
  const b=pin.children[i],mark=markers[i]
  flower.visible=mode==='garden'&&!!b&&!!mark
  if(!flower.visible)return
  const read=group[i].read
  flower.position.copy(mark);flower.position.y+=.035
  const z=-flower.position.clone().applyMatrix4(cam.matrixWorldInverse).z
  const appear=paused?1:clamp((t-b.born)/.7)
  const size=read?1:bloom===i?1.25:lead===i?1.06:.86
  flower.userData.size=paused?size:(flower.userData.size??size)+(size-(flower.userData.size??size))*(1-exp(-dt*7))
  const pixels=heightPx*clamp(Math.sqrt(16/z),.76,1)*flower.userData.size*(.65+.35*appear)
  flower.scale.setScalar(pixels*d*z/U.res.value)
  b.flowerOffset=pixels*59/128
  flower.material.opacity=appear*(1-cameraLift())*(read||lead===i||bloom===i?1:.84)
  flower.material.map=read?readMap:bloomMaps[group[i].tint]
 })
}
let preview=-1,lead=-1,leadSince=0,guideCopy=''
function chooseLetter(){
 const next=group.findIndex(m=>!m.read)
 const index=auto??(preview>=0&&group[preview]?preview:-1)
 if(lead!==index){
  lead=index;leadSince=t
  Array.from(pin.children).forEach((b,i)=>b.classList.toggle('lit',i===lead))
 }
 const text=''
 if(guideCopy!==text){tip.textContent=text;guideCopy=text}
}
function windLine(placed,body){
 const end=placed[lead],b=pin.children[lead]
 if(!end||!b||tip.hidden||drag?.active||keys.size||landing)return
 const start=project(guide.flame),length=Math.hypot(start.x-end.x,start.y-end.y)
 if(length<58||!start.visible)return
 const strength=paused?1:clamp((t-leadSince)*2)*clamp((t-b.born-.25)*2.5)
 if(!strength)return
 // Arc away from the hood, then settle into the seal.
 const side=start.x<body.x?-1:1
 const bend=clamp(length*.34,32,106)
 const cx=start.x+side*bend,cy=start.y+clamp(length*.12,8,28)
 const ex=end.x+side*bend*.35,ey=end.y+clamp(length*.42,38,128)
 const phase=((t-leadSince)*.49)%1
 fx.save();fx.globalCompositeOperation='screen'
 const n=clamp(Math.round(length/9),12,65)
 for(let i=1;i<n;i++){
  const u=i/n,v=1-u
  const x=v*v*v*start.x+3*v*v*u*cx+3*v*u*u*ex+u*u*u*end.x
  const y=v*v*v*start.y+3*v*v*u*cy+3*v*u*u*ey+u*u*u*end.y
  const trail=exp(-((u-phase)**2)*114)
  const clear=clamp((Math.hypot(x-body.x,y-body.y)-h*.052)/24)
  fx.globalAlpha=strength*clear*clamp(v*7)*clamp(u*10)*(.38+trail*.62)
  if(trail>.1)glow(x,y,6+trail*7,'#ffb832ac')
  fx.fillStyle='#fff3ac';fx.beginPath();fx.arc(x,y,.95+trail*1.36,0,2*PI);fx.fill()
 }
 fx.restore()
}
let drag=null,ignoreTap=0,speed=0
const field=$('#tree')
field.addEventListener('pointerdown',e=>{
 if(mode!=='garden'||seasonPaused||!e.isPrimary||e.button!==0)return
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,active:false}
 field.setPointerCapture(e.pointerId)
})
field.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>6)drag.active=true
 if(drag.active){drag.x=e.clientX;drag.y=e.clientY}
})
function stopDrag(){
 if(drag?.active){
  ignoreTap=performance.now()+360
  goal.copy(traveler.position);landing=null
 }
 drag=null
}
field.addEventListener('lostpointercapture',stopDrag)
field.addEventListener('pointercancel',stopDrag)
// Paired wings share a hinge. A nearby foot sends each butterfly up in its own arc.
const butterflies=[]
function makeButterflies(){
 const wing=new T.Shape()
 wing.moveTo(0,0)
 wing.bezierCurveTo(.54,-.04,1.1,.95,.78,1.02)
 wing.bezierCurveTo(.5,1.08,.13,.61,0,.22)
 wing.bezierCurveTo(-.13,.96,-.79,.69,-.61,.32)
 wing.quadraticCurveTo(-.47,.03,0,0)
 const shape=new T.ShapeGeometry(wing,9).rotateX(PI/2)
 const materials=[0xfff2be,0xff9b58,0x94e6fa].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}))
 for(let i=0;i<22;i++){
  const group=new T.Group(),z=3+i*.68,x=road(z)+(i%2?1:-1)*(.95+.85*(1+sin(12.73*i)))
  const left=add(shape,materials[i%3],group),right=add(shape,materials[i%3],group)
  left.scale.z=-1
  group.scale.setScalar(.064+.036*(1+cos(i*47)))
  scene.add(group)
  butterflies.push({group,left,right,x,z,lift:0})
 }
}
makeButterflies()
function flutter(dt){
 butterflies.forEach((b,i)=>{
  const {x,z,group,left,right}=b
  const daylight=1-U.season.value.w
  group.visible=daylight>.01&&mode!=='end'
  group.scale.setScalar((.064+.036*(1+cos(i*47)))*daylight)
  if(!group.visible||paused)return
  const dx=x-traveler.position.x,dz=z-traveler.position.z
  b.lift=mode==='garden'&&dx*dx+dz*dz<3.5?Math.min(1,b.lift+dt*2.6):Math.max(0,b.lift-dt*.38)
  const phase=t*1.8+4.1*i,lift=b.lift
  group.position.set(x+.5*sin(phase)+lift*(dx<0?-1:1),height(x,z)+.62+.25*sin(phase*1.61)+1.48*lift,z+.41*cos(phase)+lift*.6)
  group.rotation.set(.27*cos(phase),phase,.26*sin(phase))
  left.rotation.x=.42+.83*sin(t*(16+i%4)+i)
  right.rotation.x=-left.rotation.x
 })
}
let goal=V(0,0,15),keys=new Set(),stars=[],markers=[]
traveler.position.copy(goal);traveler.position.y=height(0,15)
let quality=1,sampleMs=0,samples=0,headroom=0,redraw=true
function setResolution(){
 d=Math.min(devicePixelRatio,1.6,2070/w,Math.sqrt(2100000/(w*h)))*quality
 renderer.setDrawingBufferSize(w,h,d)
 colorCanvas.width=w*d;colorCanvas.height=h*d
 redraw=true
}
function resize(){
 w=Math.max(1,innerWidth);h=Math.max(1,innerHeight);phone=w<=h
 sampleMs=samples=headroom=0
 setResolution()
 cam.aspect=w/h;cam.fov=phone?59:44;cam.updateProjectionMatrix()
 U.res.value=h*d/(2*Math.tan(cam.fov*PI/360))
}
// Change only the canvas buffer after sustained load. DOM text stays native resolution.
function adaptResolution(elapsed){
 if(elapsed>180)return
 sampleMs+=elapsed;samples++
 if(sampleMs<2200)return
 const average=sampleMs/samples
 sampleMs=samples=0
 headroom=average<18?headroom+1:0
 const next=average>26?Math.max(.7,quality-.15):headroom>=5?Math.min(1,quality+.15):quality
 if(next!==quality){quality=next;headroom=0;setResolution()}
}
function project(p){
 const v=p.clone().project(cam)
 return {x:(v.x+1)*w/2,y:(1-v.y)*h/2,visible:v.z>0&&v.z<1}
}
function place(b,p){
 const q=project(p);b.style.left=q.x+'px';b.style.top=q.y+'px'
 b.style.visibility=q.visible?'visible':'hidden'
}
function glow(x,y,r,color){
 const g=fx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 fx.fillStyle=g;fx.fillRect(x-r,y-r,2*r,2*r)
}
function tell(text){
 const el=$('#whisper');el.textContent=text;el.classList.add('visible')
 quietUntil=performance.now()+2600
}
function cancelMoment(){
 pin.children[bloom]?.classList.remove('opening')
 bloom=-1;recall=-10;document.body.classList.remove('returning')
}
function openFlower(i){
 if(!group[i]||group[i].read||bloom===i)return
 cancelMoment()
 landing=null
 if(mode==='garden'&&!paused&&lastFound!==i&&markers[i].distanceTo(traveler.position)>.68){
  auto=i;goal.copy(markers[i])
  // Stop beside the stem on the approach side, leaving room for the bloom.
  goal.x+=(traveler.position.x<goal.x?-1:1)*1.42
  goal.z+=.32
  brook.aim(goal,traveler.position)
 }else {auto=null;goal.copy(traveler.position);lastFound=i;window.walkAlbum.reveal(i)}
}
function markersForGroup(fresh){
 preview=-1;lead=-1;markers=[]
 if(fresh)pin.replaceChildren()
 while(pin.children.length>group.length)pin.lastChild.remove()
 group.forEach((m,i)=>{
  const z=[11.8,10.75,9.49,14.1,13.65][i],x=[-2.32,2.65,-1.62,3.2,-3.55][i]
  const point=V(x,height(x,z),z)
  markers.push(point)
  const old=pin.children[i]
  if(old&&old.item.key===m.key&&old.item.identity===m.identity&&old.item.date===m.date&&old.item.read===m.read){
   old.classList.remove('lit');return
  }
  const b=document.createElement('button');b.className='seed'
  b.item=m
  const delay=paused?0:(fresh ? .32+i*.22 : .05)
  b.born=t+delay
  b.style.setProperty('--delay',delay+'s')
  const found=m.read
  b.classList.toggle('found',found)
  b.disabled=found
  b.title=found?'已看过 · 可在树下相册重温':'走近这朵花'
  b.setAttribute('aria-label',m.date+'，'+b.title)
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!m.read)preview=i}
  b.onfocus=()=>{preview=i}
  b.onblur=b.onpointerleave=()=>{if(preview===i)preview=-1}
  b.onclick=()=>openFlower(i)
  if(old)old.replaceWith(b);else pin.append(b)
 })
}
function refreshUI(){
 document.body.dataset.place=mode
 guideCopy=''
 $('#tree').setAttribute('aria-label',mode==='garden'?'带旅人散步':'进入回忆')
}
function returnToPath(){
 cancelMoment()
 stopDrag();speed=0;auto=null;landing=null;lastFound=-1
 goal.set(0,0,15);traveler.position.copy(goal);traveler.rotation.y=.31;waiting=arrival=0;footprints.length=0
}
function step(dir){if(mode==='garden')window.walkAlbum.move(dir)}
const ray=new T.Raycaster(),ndc=new T.Vector2(),hit=V()
function walk(x,y,following=false){
 if(!following&&performance.now()<ignoreTap)return
 if(mode!=='garden'||seasonPaused)return
 cancelMoment()
 const canopy=project(V(0,6.2,0)),trunk=project(tree.position)
 if(!following&&canopy.visible&&trunk.visible&&Math.hypot((x-canopy.x)*.69,y-canopy.y)<abs(trunk.y-canopy.y)*1.05){
  if(atTree)window.walkAlbum.underTree()
  else window.journey.cross()
  return
 }
 ray.setFromCamera(ndc.set(2*x/w-1,1-2*y/h),cam)
 // Intersect the same height function used by the terrain, without scanning its triangles.
 const line=ray.ray
 if(line.direction.y>=-.03)return
 let lo=0,hi=(line.origin.y+2)/-line.direction.y
 for(let i=0;i<12;i++){
  const mid=(lo+hi)*.5
  line.at(mid,hit)
  if(hit.y>Math.max(waterY,footing(hit.x,hit.z)))lo=mid
  else hi=mid
 }
 goal.set(clamp(hit.x,-7,7),0,clamp(hit.z,2.8,18));auto=null
 brook.aim(goal,traveler.position)
 landing??=V();landing.copy(goal);landing.y=footing(goal.x,goal.z)+.18
}
function updateTraveler(dt){
 const p=traveler.position
 if(mode==='garden'&&drag?.active)walk(drag.x,drag.y,true)
 if(mode==='garden'&&keys.size){
  if(bloom>=0||t-recall<3.85)cancelMoment()
  auto=null;landing=null
  const lateral=Number(keys.has('d'))-Number(keys.has('a')),along=Number(keys.has('s'))-Number(keys.has('w'))
  goal.x=clamp(p.x+lateral*.7,-7,7)
  goal.z=clamp(p.z+along*.7,2.8,18)
  brook.aim(goal,p,lateral,along)
 }
 const delta=brook.route(p,goal).clone().sub(p);delta.y=0
 const distance=delta.length(),moving=distance>.045
 const limit=mode==='end'?2.15:1.94
 const pace=mode==='garden'?1.12:1
 const targetSpeed=moving?pace*Math.min(limit,Math.sqrt(distance*6)):0
 speed+=(targetSpeed-speed)*(1-exp(-dt*5))
 if(moving){
  const yaw=Math.atan2(delta.x,delta.z)-traveler.rotation.y
  const angle=Math.atan2(sin(yaw),cos(yaw))
  traveler.rotation.y+=angle*(paused?1:1-exp(-dt*11))
  p.addScaledVector(delta,paused?1:Math.min(1,dt*speed*clamp(1.25-abs(angle)*.45,.08,1)/distance))

 }else if(mode==='garden')landing=null
 if(bloom>=0||t-recall<3.85||mode==='end'&&!moving||atTree&&!moving){
  const target=bloom>=0?markers[bloom]:tree.position
  const yaw=Math.atan2(target.x-p.x,target.z-p.z)-traveler.rotation.y
  traveler.rotation.y+=Math.atan2(sin(yaw),cos(yaw))*(1-exp(-dt*7))
 }
 p.y=footing(p.x,p.z)+.012;U.foot.value.copy(p)
 if(mode==='intro')U.foot.value.set(0,0,100)
 if(mode==='garden'&&!$('dialog[open]')){
  const treeDistance=Math.hypot(p.x,p.z)
  if(treeDistance>4.8)atTree=false
  if(!atTree&&treeDistance<3.8&&auto===null&&bloom<0){
   atTree=true
   // The riverside route also passes under the crown. Only stop for
   // a deliberate approach to the tree, never partway to a bank.
   if(!landing&&Math.hypot(goal.x,goal.z)<3.8&&(!keys.size||keys.has('w'))){
    arrival=2.2;goal.copy(p);landing=null
    window.gardenUI?.arrive();return
   }
  }
  if(moving&&!paused&&(!footprints.length||p.distanceTo(footprints.at(-1).p)>.62)){
   footprints.push({p:p.clone(),t,side:-(footprints.at(-1)?.side||1)});if(footprints.length>41)footprints.shift()
  }
  const index=auto===null?markers.findIndex((v,i)=>!group[i].read&&v.distanceTo(p)<.68&&(!landing||Math.hypot(goal.x-v.x,goal.z-v.z)<.8)):(Math.hypot(goal.x-p.x,goal.z-p.z)<.1?auto:-1)
  if(index!==-1&&index!==lastFound){
   lastFound=index;arrival=1.6;auto=null;goal.copy(p);landing=null;stopDrag();keys.clear()
   if(paused)window.walkAlbum.reveal(index)
   else{bloom=index;pin.children[index].classList.add('opening')}
  }else if(index<0)lastFound=-1
 }
}
let lastFound=-1,bloom=-1,recall=-10,finish=-10,portraits=[],atTree=false
function cameraLift(){
 const elapsed=t-recall
 const u=clamp(Math.min(elapsed/1.38,(3.85-elapsed)/1.24))
 return u*u*(3-2*u)
}
function cameraPose(){
 const mobile=phone?6:0
 const start=V(0,3.8,25+mobile),aim=V(phone?0:-4.9,phone?5.9:4.45,0)
 let eye=start,center=aim
 if(mode==='end'){eye=V(0,4.4,25+mobile);center=V(phone?0:-4.7,4.4,0)}
 else if(mode!=='intro'){
  const p=traveler.position
  const garden=V(p.x*.9+1.07,8.6+p.y*.37,p.z+9.65)
  const dest=V(p.x*.87,.12,p.z-(phone?2.65:1.63))
  const lift=cameraLift()
  // Frame the traveler and crown together for every flower, including the nearest row.
  const distance=Math.max(26+mobile,p.z+(phone?14:18))
  // Ease from a moving follow shot into a stable view of the whole clearing.
  const wide=clamp((.78-zoom)/.43)
  const panorama=wide*wide*(3-2*wide)
  garden.sub(dest).multiplyScalar(1/Math.max(.72,zoom)).add(dest)
  const far=clamp(18+8.6/(cam.aspect*Math.tan(cam.fov*PI/360)),43,56)
  garden.lerp(V(0,13.5+(far-43)*.48,far),panorama)
  dest.lerp(V(0,2.5,8),panorama)
  const wideShot=(1-T.MathUtils.smoothstep(zoom,1,1.47))*(1-panorama)
  const across=T.MathUtils.smoothstep(p.z,3,15)
  const reach=phone?clamp(17.4/cam.aspect,34,46):35
  garden.lerp(V(p.x*.42,10.3+across*1.7,reach-3+across*5),wideShot)
  dest.lerp(V(p.x*.32,3.1+(1-across)*.87,5.2+across*1.7),wideShot)
  eye=garden.lerp(V(p.x*.45,5.4,distance),lift)
  center=dest.lerp(V(0,3.95,0),lift)
 }
 return [eye,center]
}
let aimPoint=V(-3.9,3.75,0)
cam.position.set(0,3.6,22)
function frame(ms){
 requestAnimationFrame(frame)
 if(window.moonActive)return
 const elapsedMs=ms-last
 if(elapsedMs<15)return
 const dt=Math.min(.1,elapsedMs/1000);last=ms
 const k=paused?1:1-exp(-4*dt),frozen=$('dialog[open]')
 if(frozen&&!redraw)return
 if(!frozen&&!document.hidden)adaptResolution(elapsedMs)
 redraw=false
 if(!paused&&!frozen)t+=dt
 if(bloom>=0&&!frozen&&(arrival<.95||paused)){
  const index=bloom;bloom=-1
  pin.children[index]?.classList.remove('opening')
  window.walkAlbum.reveal(index)
 }
 U.time.value=t
 window.seasonFrame(U.season.value,seasonPaused)
 U.night.value+=((mode==='end'?.89:U.season.value.w*.72+U.season.value.y*.65)-U.night.value)*k
 tree.scale.set(1.13+.14*(age-.82),.99+.16*(age-.82),1.02)
 if(!frozen&&mode!=='grove'&&(!seasonPaused||mode!=='garden')){updateTraveler(dt);flutter(dt)}
 traveler.visible=mode==='garden'||mode==='end'||mode==='grove'
 if(traveler.visible&&!frozen){
  const elapsed=frozen||paused?0:dt
  const walking=Math.hypot(goal.x-traveler.position.x,goal.z-traveler.position.z)>.045
  waiting=walking?0:waiting+elapsed
  arrival=Math.max(0,arrival-elapsed)
  const action=mode==='grove'?2:walking?1:mode==='end'||waiting>16?4:arrival>0||cameraLift()>.1?2:waiting%11>8.7?3:0
  if(mode==='grove'){
   const a=Math.atan2(-traveler.position.x,-traveler.position.z)-traveler.rotation.y
   traveler.rotation.y+=Math.atan2(sin(a),cos(a))*k
  }
  guide.pose(elapsed,action,clamp(speed*(mode==='end'?.62:.496),.32,1.08))
  U.lamp.value.copy(guide.flame)
 }else if(!traveler.visible)U.lamp.value.set(0,-100,0)
 if(mode==='garden')chooseLetter()
 driftLetters(frozen||paused?0:dt)
 const [eye,aim]=cameraPose()
 brook.camera(eye,aim,ms)

 turn+=(pointer-turn)*k
 const fov=(phone?59:44)-(mode==='garden'?(phone?8:5):0)
 cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix()
 const magnification=mode==='end'?window.canopy?.frame(cam,w,h,ms)||1:1
 if(mode!=='end'&&cam.view?.enabled)cam.clearViewOffset()
 U.res.value=magnification*h*d/(2*Math.tan(cam.fov*PI/360))
 cam.position.lerp(eye,k);aimPoint.lerp(aim,k)
 cam.lookAt(aimPoint.clone().add(V(paused||mode==='end'?0:turn*.47,0,0)));cam.updateMatrixWorld()
 dome.position.copy(cam.position)
 
 positionFlowers(dt)
 brook.draw(ms)
 renderer.render(scene,cam)
 fx.setTransform(d,0,0,d,0,0);fx.clearRect(0,0,w,h)
 if(ms>quietUntil)$('#whisper').classList.remove('visible')
 if(mode==='garden'){
  document.body.classList.toggle('returning',t-recall<3.85)
  document.body.classList.toggle('steering',!!drag?.active||speed>.98)
  place(travelerBtn,traveler.position.clone().add(V(0,.88,0)))
  const travelerScreen=project(traveler.position.clone().add(V(0,.96,0)))
  const placed=[]
  scatterFlowers()
  Array.from(pin.children).forEach((b,i)=>{
   // Anchor the stem to the same world point used for arrival and petals.
   const root=project(markers[i])
   const flowerY=root.y-b.flowerOffset
   const behind=markers[i].z<traveler.position.z&&Math.abs(root.x-travelerScreen.x)<42&&Math.abs(flowerY-travelerScreen.y)<64
   b.style.zIndex=behind||group[i].read?'1':'3'
   b.style.visibility=root.visible?'visible':'hidden'
   b.style.left=root.x+'px';b.style.top=flowerY+'px'
   placed.push({x:root.x,y:flowerY})
  })
  windLine(placed,travelerScreen)
  for(const f of footprints){
  const a=(t-f.t)/2.3
   if(a>1)continue
   const v=project(f.p.clone().add(V(f.side*(.16+.32*a)+.08*sin(f.t*27),a*a*.55+.08,0)))
   if(!v.visible)continue
   fx.globalAlpha=1-a;glow(v.x,v.y,14,'#ffbf55aa')
   fx.save();fx.translate(v.x,v.y);fx.rotate(f.t*9+a*2)
   const s=(1-a)*Math.min(h/145,6)
   fx.fillStyle=['#ffd1d6','#fff9bd','#ffb14a','#e4faff'][nowSeason]
   for(let j=0;j<5;j++){
    fx.rotate(PI*.4);fx.beginPath();fx.ellipse(s*.6,0,s*.55,s*.32,0,0,PI*2);fx.fill()
   }
   fx.restore()
  }
  fx.globalAlpha=1
  if(landing){const q=project(landing);fx.strokeStyle='#fff6b9';fx.beginPath();fx.ellipse(q.x,q.y,18,6,0,0,PI*2);fx.stroke()}
 }
 fx.globalCompositeOperation='screen'
 const elapsed=t-recall
 if(mode==='garden'&&elapsed<3.4){
  const lightIndex=Math.max(0,seen-1)
  const branch=lights[(lightIndex*31)%lights.length].clone().multiply(tree.scale).add(tree.position)
  branch.y-=.72+.19*sin(t+lightIndex)
  const spark=V()
  for(let j=0;j<40;j++){
   const u=clamp((elapsed-j*.013)/2.35)
   if(!u)continue
   spark.copy(guide.flame).lerp(branch,u)
   spark.x+=sin(u*PI*2)*sin(u*PI)*1.95
   spark.y+=sin(PI*u)*1.6
   const {x,y}=project(spark)
   fx.globalAlpha=(1-j/40)*clamp(3.4-elapsed)
   glow(x,y,j?9:42,'#ffbc5399');glow(x,y,j?3:14,'#ffffcdfa')
  }
  fx.globalAlpha=1
 }
 const sun=project(cam.position.clone().add(V(-.46,.2,-1)))
 if(sun.visible&&mode!=='end'){
  fx.globalAlpha=1-U.season.value.w
  glow(sun.x,sun.y,h*.57,'#ffb34a68')
  fx.globalAlpha=1
 }
 if(mode==='garden')brook.air(ms)
 for(let i=0;i<(mode==='garden'?0:Math.min(lights.length,mode==='end'?lights.length:seen+7));i++){
  if(mode==='garden'&&elapsed<2.28&&i===Math.min(seen+6,lights.length-1))continue
  if(mode==='end'&&!paused&&i>7+(t-finish)*14)continue
  const p=lights[(i*31)%lights.length].clone().multiplyScalar(tree.scale.x).add(tree.position)
  p.y-=.72+.19*sin(t+i);const q=project(p)
  if(!q.visible)continue
  if(mode==='end'&&!paused){
   const rise=clamp((t-finish-4-i*.045)/5)
   glow(q.x+sin(i*14)*w*.28*rise,q.y*(1-rise)+h*(.04+.32*abs(sin(i*12)))*rise,10,'#ffce72cf')
  }
  const radius=clamp(h*1.1/cam.position.distanceTo(p),8,70)
  glow(q.x,q.y,radius,'#ff8d285b');glow(q.x,q.y,radius*.33,'#ffb430ef')
  fx.fillStyle='#fff7c3';fx.beginPath();fx.arc(q.x,q.y,radius*.064,0,2*PI);fx.fill()
 }
 fx.globalCompositeOperation='source-over'
 if(mode==='end')portraits.forEach((img,i)=>{
  const age=t-finish-1.8-i*1.3
  if(age<0||age>3.2||!img.naturalWidth)return
  const p=project(tree.position.clone().add(V([-3,2,0,3,-2][i],5+i%3,0)))
  const size=Math.min(w*.23,h*.18),scale=size/Math.max(img.naturalWidth,img.naturalHeight)
  const a=img.naturalWidth*scale,b=img.naturalHeight*scale
  fx.save();fx.translate(p.x,p.y-age*h*.054);fx.rotate(.09*sin(3*i+age))
  fx.globalAlpha=.83*sin(PI*age/3.2)**2
  fx.shadowColor='#ffd38b';fx.shadowBlur=22;fx.fillStyle='#fff1d1'
  fx.fillRect(-a/2-4,-b/2-4,a+8,b+13);fx.shadowBlur=0
  fx.drawImage(img,-a/2,-b/2,a,b);fx.restore()
 })
}
function sync(){
 document.body.classList.toggle('still',paused)
 $('#pause').textContent=seasonPaused?'▷':'Ⅱ'
 $('#pause').setAttribute('aria-label',seasonPaused?'播放动画':'暂停动画')
}
$('#pause').onclick=()=>{
 seasonPaused=!seasonPaused;paused=reduced||seasonPaused
 if(seasonPaused&&mode==='garden'){
  cancelMoment()
  stopDrag();keys.clear();goal.copy(traveler.position);auto=landing=null;speed=0
 }
 sync()
}

window.setChapter=(inside,s=0,a=1,count=0)=>{
 nowSeason=s;age=inside?.82+.18*a:1;seen=count
 document.body.classList.toggle('near',inside)
 document.body.dataset.season=s
}
window.journey={
 get atTree(){return atTree},
 get paused(){return paused},
 get traveler(){return traveler.position.toArray()},
 get season(){return U.season.value.toArray()},
 get bridge(){return onDeck(traveler.position.x,traveler.position.z)},
 cross(){goal.set(.4,0,2.99);auto=null;landing=null},
 constellation(sources){portraits=sources.map(src=>{const img=new Image();window.albumImage(img,src);return img})},
 get moving(){return bloom>=0||t-recall<3.85||!!drag?.active||keys.size>0||auto!==null||speed>.08||landing!==null},
 get steering(){return drag?.active||performance.now()<ignoreTap},
 walk,step,find:openFlower,
 echo(){
  if(mode==='garden'&&!paused)recall=t
 },
 grove(){
  cancelMoment();stopDrag();keys.clear();goal.copy(traveler.position);landing=auto=null
  speed=0;document.body.classList.remove('steering')
  mode='garden';refreshUI()
 },
 start(){mode='garden';pin.replaceChildren();returnToPath();refreshUI()},
 home(){cancelMoment();mode='intro';stopDrag();traveler.position.set(0,0,15);goal.copy(traveler.position);refreshUI()},
 end(){cancelMoment();finish=t;mode='end';auto=null;waiting=0;goal.set(1,0,3);refreshUI()},
 update(n,list,count){
  if(bloom>=0&&(!list[bloom]||list[bloom].read||list[bloom].key!==group[bloom]?.key))cancelMoment()
  if(auto!==null&&(n!==chapter||!list[auto]||list[auto].read||group[auto]?.identity!==list[auto].identity)){
   auto=null;landing=null;speed=0;goal.copy(traveler.position)
  }
  const fresh=n!==chapter||!pin.children.length
  if(chapter>=0&&chapter!==n&&mode==='garden'&&!paused){
   scattering=Array.from(pin.children,(b,i)=>({
    start:t,p:markers[i],pixels:b.flowerOffset*128/59,
    opacity:blossoms[i].material.opacity,map:blossoms[i].material.map.image
   })).filter(f=>f.p&&f.pixels&&f.opacity>0)
  }
  chapter=n
  group=list;seen=count;markersForGroup(fresh);refreshUI()
  if(fresh)lastFound=markers.findIndex(m=>m.distanceTo(traveler.position)<.68)
 },
 scroll(delta){
  if(mode==='garden')zoom=clamp(zoom*exp(-delta*.0012),.35,1.65)
 }
}
document.addEventListener('keydown',e=>{
 if(mode==='garden'&&!seasonPaused&&!$('dialog[open]')&&!$('[aria-expanded=true]')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^[wasd]$/i.test(e.key))keys.add(e.key.toLowerCase())
})
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>{keys.clear();stopDrag()})
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')pointer=e.clientX/w-.5})
document.body.classList.add('journey')
surface.id='meadow';$('#stage').before(surface);resize();sync();refreshUI()
if(!$('main').hidden){window.journey.start();window.walkAlbum.refresh()}
window.addEventListener('resize',resize);requestAnimationFrame(frame)
})()



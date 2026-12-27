window.moonSky=(canvas,veil)=>{
 const c=canvas.getContext('2d',{alpha:false}),g=veil.getContext('2d')
 let w=0,h=0,d=1,seed=98,stars=[],moonY=0,moonR=0,shore=0
 const tau=Math.PI*2,s=Math.sin,cos=Math.cos
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const gauss=()=>rand()+rand()+rand()+rand()-2
 function spot(p,x,y,r,col,aspect=1){
  p.save();p.translate(x,y);p.scale(1,aspect)
  const a=p.createRadialGradient(0,0,0,0,0,r)
  a.addColorStop(0,col);a.addColorStop(1,'transparent');p.fillStyle=a;p.fillRect(-r,-r,2*r,2*r);p.restore()
 }
 function star(p,x,y,r,opacity=1){
  p.save();p.translate(x,y);p.globalAlpha=opacity
  p.fillStyle='#fff1c6';p.beginPath()
  p.moveTo(0,-r);p.quadraticCurveTo(0,0,r*.74,0);p.quadraticCurveTo(0,0,0,r)
  p.quadraticCurveTo(0,0,-r*.74,0);p.quadraticCurveTo(0,0,0,-r);p.fill();p.restore()
 }
 function resize(){
  seed=905
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return
  d=Math.min(2,devicePixelRatio,Math.sqrt(3300000/(w*h)))
  for(const layer of [canvas,veil]){
   layer.width=Math.floor(w*d);layer.height=Math.floor(h*d)
   layer.getContext('2d').setTransform(d,0,0,d,0,0)
  }
  const land=w>h*1.05
  moonY=h*(land?.125:.162);moonR=Math.min(w*.045,h*.023,23)
  shore=h*(land?.79:.775)
  const bg=c.createLinearGradient(0,0,0,h)
  for(const [p,col] of [[0,'#071021'],[.22,'#10223e'],[.42,'#28435a'],[.62,'#526477'],[.735,'#c09885'],[.775,'#fac99b'],[.78,'#625d68'],[.865,'#192e41'],[1,'#080f1d']])bg.addColorStop(p,col)
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.globalCompositeOperation='screen'
  spot(c,w*.66,h*.28,w*.62,'#37264eaa',.8*h/w)
  spot(c,w*.14,h*.44,w*.55,'#0e555f99',h/w)
  // Fine-grained, broken clouds and a receding band of stardust.
  const count=Math.floor(Math.min(60000,w*h*.052))
  for(let i=0;i<count;i++){
   const u=rand(),f=u*.9+.08,v=.61-.52*u-.07*s(u*6)+gauss()*.13+.014*s(u*26)
   const x=u*w,y=v*h
   if(i<700){
    spot(c,x,y,rand()*w*.1+4,i%3?'#959cdc07':'#ffc49008',.57)
   }else{
    const k=rand()**5
    c.fillStyle='rgba(255,221,187,'+(.07+k*.46)+')'
    c.fillRect(x,y,.3+k*.7,.3+k*.7)
   }
  }
  for(let i=0;i<w*h/285;i++){
   const x=rand()*w,y=rand()*shore,r=.15+rand()**7*1.23
   c.globalAlpha=.12+.86*rand()
   if(r>1.05)spot(c,x,y,r*5.6,i%2?'#ffc88740':'#98dfff45')
   c.fillStyle=i%3?'#fff4de':'#c7e7ff';c.beginPath();c.arc(x,y,r*.78,0,tau);c.fill()
  }
  c.globalAlpha=1
  // Two fine, intersecting trails of copper and gold.
  for(let j=0;j<2;j++){
   const pos=u=>h*(.63-.34*u+.17*s(u*4.3+j*.8)+.055*j)
   for(let i=0;i<5600;i++){
    const u=rand(),x=u*w,y=pos(u)+gauss()*h*(.012+.035*rand())
    const r=rand()**6
    c.fillStyle='rgba(255,196,116,'+(.13+.6*r)+')'
    c.fillRect(x,y,.32+r,.32+r)
    if(i%125===0)spot(c,x,y,4+rand()*11,'#efa5636b')
   }
   c.beginPath()
   for(let i=0;i<=w;i+=2)c.lineTo(i,pos(i/w))
   c.strokeStyle='#ffcc8155';c.lineWidth=.6;c.stroke()
  }
  spot(c,w*.5,shore,w*.52,'#ffa660aa',h/w*.19)
  c.globalCompositeOperation='source-over'
  // Distant ridges descend towards a small patch of light on the water.
  for(let j=0;j<6;j++){
   const path=new Path2D();path.moveTo(0,shore)
   const col=['#745e7380','#504e68aa','#39475ec9','#26364b','#16283b','#0b1828'][j]
   c.fillStyle=col
   for(let i=0;i<=w+1;i++){
    const u=i/w,v=Math.abs(u-.5)*2
    let y=shore-h*(.011*(5-j)+v**1.3*(.10+j*.009)+.019*s(13*u+j*1.6)+.011*s(32*u+j*4)+.004*s(88*u+7*j)+.0019*s(287*u)+.0017*gauss())
    y+=h*.043*(j/5)
    y=Math.min(shore,y)
    path.lineTo(i,y)
    if(j>=3&&y<shore-2&&rand()<.23){
     const t=h*(.003+rand()**3*(.006+(j-3)*.013))*v
     for(let k=1;k<=8;k++)c.fillRect(i-k*t*.017,y-t+k*t/9,k*t*.034,1+t/7)
    }
   }
   path.lineTo(w,shore);path.closePath();c.fill(path)
  }
  for(let i=0;i<3800;i++){
   const v=rand(),a=rand(),x=w*a,y=shore+v*(h-shore)
   const k=Math.exp(-Math.abs(a-.5)*19/(.28+v*3))
   c.fillStyle='rgba(255,206,146,'+(.016+rand()*(.07+k*.42)*(1-v))+')'
   c.fillRect(x,y,(.5+rand()*v*22),.25+rand()*.64)
  }
  spot(c,w*.5,shore,w*.14,'#ffd48258',.09*h/w)
  for(let j=0;j<2;j++){
   c.save();if(j){c.translate(w,0);c.scale(-1,1)}
   const length=w*.39
   const bank=u=>shore+h*(-.016+.123*u**.68+.006*s(u*23+j*3)+.003*s(u*42))
   c.fillStyle=j?'#091521':'#081524'
   c.beginPath();c.moveTo(0,h)
   for(let i=0;i<length;i++)c.lineTo(i,bank(i/length))
   c.lineTo(length,h);c.closePath();c.fill()
   for(let i=0;i<Math.max(160,length*.68);i++){
    const u=rand(),x=u*length,y=bank(u)+2
    const height=(1-u)**1.56*(.042+rand()**3*.175)*h
    c.fillRect(x,y-height,.9,height+2)
    for(let k=1;k<34;k++){
     const a=k/34,span=(.06+rand()*.115)*a*height
     c.beginPath();c.moveTo(x,y-height+a*height-height*.09)
     c.lineTo(x+span,y-height+a*height+rand()*height*.06)
     c.lineTo(x,y-height+a*height)
     c.lineTo(x-span,y-height+a*height+rand()*height*.06);c.fill()
    }
   }
   c.restore()
  }
  c.globalCompositeOperation='screen'
  spot(c,w/2,shore,w*.18,'#ff99594d',.18*h/w)
  spot(c,w/2,shore,36,'#ffd393ad',.32)
  for(let i=0;i<670;i++){
   const p=rand(),x=w/2+gauss()*w*(.017+.085*p),y=shore+h*.155*p
   c.fillStyle='rgba(255,201,137,'+(rand()*(1-p)**2*.68)+')'
   c.fillRect(x,y,.8+rand()*7,.36+rand()*.7)
  }
  c.globalCompositeOperation='source-over'
  const shade=c.createLinearGradient(0,h*.73,0,h)
  shade.addColorStop(0,'#050e1d00');shade.addColorStop(.54,'#071221b5');shade.addColorStop(1,'#060f1cf5')
  c.fillStyle=shade;c.fillRect(0,h*.73,w,h*.27)
  // Lunar ornament.
  const r=moonR
  c.save();c.translate(w/2,moonY)
  c.globalCompositeOperation='screen'
  spot(c,0,0,r*5.6,'#f4ac5949');spot(c,0,0,r*2.1,'#ffd28666')
  c.lineWidth=.65
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   c.beginPath();c.moveTo(r*1.72,0);c.lineTo(r*4.25,0);c.strokeStyle='#ffd69672';c.stroke()
   star(c,r*2.65,0,r*.255);star(c,r*4.38,0,r*.115)
   c.restore()
  }
  c.rotate(-.46)
  c.beginPath();c.arc(0,0,r*1.42,0,tau);c.strokeStyle='#fbd79460';c.stroke()
  c.fillStyle='#ffdda0'
  c.beginPath();c.arc(0,0,r,-1.06,1.06,true);c.bezierCurveTo(-r*.69,r*.6,-r*.69,-r*.6,r*cos(1.06),-r*s(1.06));c.fill()
  star(c,r*.47,-r*.09,r*.35)
  c.restore()
  stars=Array.from({length:Math.min(640,280+w*.22)},()=>[rand(),rand(),rand()**2,rand()*tau])
 }
 function frame(t,pan,py,depth,burst,still){
  g.clearRect(0,0,w,h)
  if(!w||!h)return
  const time=still?0:t*.001
  g.globalCompositeOperation='lighter'
  for(let i=0;i<stars.length;i++){
   const [x,y,z,p]=stars[i],k=1+burst*(1.6*z+.1)
   const a=(x-.5)*w,b=(y-.5)*h
   const px=w*.5+(a+pan*18*z+s(p+time*.21)*9)*k
   const raw=(b+py*12*z+(still?0:time)*(-1-7*z)-depth*z*16)
   const sy=((raw+h*.5)%h+h)%h-h*.5,cy=h*.5+sy*k
   if(cy<0||cy>h||px<0||px>w)continue
   const alpha=(.2+.8*(.5+.5*cos(p+time*(.5+z))))*(cy>h*.83?.3:1)
   g.globalAlpha=alpha
   if(z>.65)spot(g,px,cy,5+z*7,'#ffa34277')
   g.fillStyle=i%4?'#ffdfa0':'#fff9e1'
   g.beginPath();g.arc(px,cy,.4+z*1.16,0,tau);g.fill()
   if(i%21===0)star(g,px,cy,2.6+z*5,alpha)
   if(burst>.02){
    g.strokeStyle='#ffdfa892';g.lineWidth=.85
    g.beginPath();g.moveTo(px,cy);g.lineTo(px-a*burst*.16,cy-sy*burst*.16);g.stroke()
   }
  }
  g.globalAlpha=1
  window.immersive?.weather(g,w,h,t,pan,still)
 }
 return {resize,frame}
}

// The camera, dust and prints share one world. The projected size determines
// which prints need a decoded original instead of the overview thumbnail.
window.moonSpiral=(root,items,back,reduced)=>{
 const T=window.THREE
 if(!T)return null
 const view=document.createElement('div')
 view.setAttribute('role','region')
 view.id='spiral';view.hidden=true;view.setAttribute('aria-label','回忆星河')
 view.innerHTML='<canvas class="night"></canvas><canvas class="light"></canvas><div class="prints"></div>'+
 '<div class="signature"><svg viewBox="0 0 42 42" aria-hidden="true"><g transform="rotate(-32 21 21)"><ellipse cx="21" cy="21" rx="21" ry="7"/><circle cx="21" cy="21" r="14" stroke-dasharray="35 6 41 6"/></g><path d="M21 5Q22 20 32 21Q22 22 21 37Q20 22 10 21Q20 20 21 5" fill="#ffdfa6"/><circle cx="33" cy="8" r="1.6" fill="#ffdfa6"/></svg>回忆星河</div>'+
 '<div class="stamp"><time></time><small></small></div>'+
 '<div class="lens"><button aria-label="缩小"><svg viewBox="0 0 24 24"><path d="M3 12h18"/></svg></button><button>全景</button><button aria-label="放大"><svg viewBox="0 0 24 24"><path d="M3 12h18M12 3v18"/></svg></button></div>'
 const get=q=>view.querySelector(q),prints=get('.prints'),[minus,fit,plus]=view.querySelectorAll('.lens button')
 const night=get('.night'),light=get('.light'),ctx=night.getContext('2d',{alpha:false})
 let renderer
 try{renderer=new T.WebGLRenderer({canvas:light,alpha:true,antialias:false,powerPreference:'low-power'})}catch{}
 root.append(view);view.append(back)
 const N=items.length,TAU=Math.PI*2,{sin,cos,pow,exp,sqrt,abs}=Math
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),mix=(a,b,k)=>a+(b-a)*k
 function smooth(x){x=clamp(x);return x*x*(3-2*x)}
 const random=initial=>{let seed=initial;return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 const palette=[[255,164,185],[109,220,245],[255,177,93],[176,198,255]]
 const colors=items.map(item=>palette[Math.floor(((Number(item.date.slice(5,7))+9)%12)/3)])
 const cam=new T.PerspectiveCamera(2*Math.atan(10/24)*180/Math.PI,1,.2,160)
 const scene=new T.Scene(),center=new T.Vector3(),temp=new T.Vector3(),focusPoint=new T.Vector3()
 const lite=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4
 let w,h,aspect,unit,dpr,active=false,raf=0,last=0,elapsed=0,intro=0,origin,selected=0,focus=0,aim=0
 let yaw=0,pitch=0,az=0,alt=0,scale=1,zoom=1,hx=0,hy=0,hot=-1,dirty=true
 let loading=0,loaded=0,queue=[],gesture=null,prevSize='',flight=0
 const pointers=new Map(),rng=random(7822)
 const photos=items.map((item,i)=>{
  const node=document.createElement('button'),img=new Image()
  node.className='starlit-print';node.dataset.index=i;node.tabIndex=-1;node.hidden=true
  node.setAttribute('aria-label',item.date+' · '+(i+1))
  node.style.setProperty('--halo','rgba('+colors[i].join(',')+',.5)')
  img.alt='';img.draggable=false;img.decoding='async';node.append(img);prints.append(node)
  node.onclick=e=>{if(!e.detail)choose(i)}
  return {node,img,p:new T.Vector3(),base:new T.Vector3(),i,phase:rng()*TAU,turn:rng()-.5,
   drift:rng()*.34+.35,tilt:rng()-.5,jitter:rng()-.5,ready:false,tries:0,ratio:1}
 })
 function pump(){
  while(active&&queue.length&&loading< (lite?4:6)){
   const card=queue.shift(),{img,i,node}=card
   if(card.ready||card.busy)continue
   card.busy=true;loading++;card.tries++
   img.onload=img.onerror=()=>{
    img.onload=img.onerror=null;loading--;card.busy=false
    if(img.naturalWidth){
     if(node.firstChild===img)card.ratio=img.naturalWidth/img.naturalHeight
     card.ready=true
     view.dataset.ready=++loaded;node.hidden=false;dirty=true
     if(loaded===N)spacePrints()
    }else if(card.tries<3)queue.push(card)
    pump()
   }
   window.albumImage(img,items[i].thumb)
  }
 }
 // Keep the thumbnail on screen until a full image has decoded. Only a few
 // near prints may be resident, and the album can take the exact same node.
 const originals=new Map(),borrowed=new Map(),pending=new Map()
 const capacity=lite?5:8
 let nextDetail=0,detailTimer=0
 function display(c,img){
  c.node.replaceChildren(img);c.node.hidden=false
  c.ratio=img.naturalWidth/img.naturalHeight;dirty=true
 }
 function takeOriginal(i){
  const img=originals.get(i)
  if(!img)return
  const c=photos[i]
  originals.delete(i)
  c.node.replaceChildren(c.img);c.node.hidden=!c.ready
  if(c.ready)c.ratio=c.img.naturalWidth/c.img.naturalHeight
  return img
 }
 function ranks(){
  return photos.filter(c=>!borrowed.has(c.i)&&((aim&&c.i===selected)||c.need>1))
   .sort((a,b)=>(aim&&b.i===selected?10000:b.need)-(aim&&a.i===selected?10000:a.need))
   .slice(0,capacity)
 }
 function detail(){
  if(!active||intro||gesture||document.hidden)return
  const wanted=ranks()
  for(const c of wanted){
   if(originals.has(c.i)||pending.has(c.i)||performance.now()<c.retryAt)continue
   if(pending.size>=2)break
   const img=new Image()
   img.alt='';img.draggable=false;img.decoding='async'
   img.fetchPriority=c.i===selected?'high':'low'
   pending.set(c.i,img)
   window.albumImage(img,items[c.i].src).then(async assigned=>{
    if(!assigned||!active||pending.get(c.i)!==img)return
    await img.decode()
    if(!active||pending.get(c.i)!==img)return
    const keep=ranks()
    if(!keep.includes(c))return
    if(originals.size>=capacity){
     const victim=[...originals.keys()].find(i=>!keep.includes(photos[i]))
     if(victim===undefined)return
     takeOriginal(victim)
    }
    originals.set(c.i,img);display(c,img)
   }).catch(()=>{
    if(pending.get(c.i)===img)c.retryAt=performance.now()+3000
   }).finally(()=>{
    if(pending.get(c.i)===img){pending.delete(c.i);dirty=true;nextDetail=0}
   })
  }
 }
 function settle(){
  clearTimeout(detailTimer)
  nextDetail=Infinity
  detailTimer=setTimeout(()=>{dirty=true;nextDetail=0},115)
 }
 // Low-frequency interstellar clouds, rendered once per aspect ratio.
 function paintNight(){
  const rand=random(593),a=Math.round(600*Math.min(1.8,aspect)),b=Math.round(a/aspect)
  const fog=document.createElement('canvas');fog.width=a;fog.height=b
  const fc=fog.getContext('2d'),map=fc.createImageData(a,b),data=map.data
  const field=Float32Array.from({length:65536},rand)
  function noise(x,y){
   let i=Math.floor(x),j=Math.floor(y)
   x=smooth(x-i);y=smooth(y-j)
   const k=(i&255)+256*(j&255),next=((i+1)&255)+256*(j&255)
   return mix(mix(field[k],field[next],x),mix(field[(k+256)&65535],field[(next+256)&65535],x),y)
  }
  for(let j=0,k=0;j<b;j++)for(let i=0;i<a;i++){
   const x=i/a-.5,y=j/b-.49,u=x*3+y*.8,v=y*4-x*.6
   const warp=noise(u+22,v-6)-.5
   let f=0,s=1
   for(let pass=0;pass<6;pass++,s*=2.12)f+=(noise(u*s+3*warp,v*s+warp*3)-.46)/s**.79
   const r=x*x+y*y,fade=exp(-r*4.4),cloud=pow(clamp(.56+f,0,1.5),2)*fade
   const band=exp(-pow(y+x*.43+warp*.35+f*.08,2)*25)
   const blush=exp(-((x+.24)**2+(y-.08)**2)*10),cold=exp(-((x-.25)**2+(y+.12)**2)*13)
   const grain=rand()*1.6,lum=cloud*(.58+band)
   data[k++]=4+grain+fade*8+lum*(17+36*blush)
   data[k++]=7+grain+fade*10+lum*(19+23*cold)
   data[k++]=19+grain+fade*23+lum*(39+28*cold+7*blush)
   data[k++]=255
  }
  fc.putImageData(map,0,0)
  night.width=Math.round(w*dpr);night.height=Math.round(h*dpr)
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.drawImage(fog,0,0,w,h)
  for(let i=0;i<w*h/224;i++){
   const x=rand()*w,y=rand()*h,s=.25+rand()**7*.86
   ctx.fillStyle='rgba('+(rand()<.48?'255,220,178':'190,212,255')+','+(.14+rand()**3*.72)+')'
   ctx.beginPath();ctx.arc(x,y,s,0,TAU);ctx.fill()
  }
 }
 // Archimedean spiral with a rising ridge. At the home camera its projection
 // leaves the margins clear. Turning sideways reveals the height of each coil.
 function path(t,out,offset=0,depth=0){
  const r=.126+.874*t+offset,angle=t*TAU*2.72-1.72
  const x=r*cos(angle),y=r*sin(angle)
  const z=(sin(angle+.48)*4.4+cos(angle*2.13)*1.42)*(.35+t*.65)+depth
  const k=1-z/24
  return out.set((x*.895+y*.08)*aspect*10*k,(y*.747+x*.18+.032)*10*k,z)
 }
 function distribute(){
  const arc=[0],sample=new T.Vector3(),prev=new T.Vector3()
  path(0,prev)
  for(let i=1;i<=1200;i++){
   path(i/1200,sample)
   const dx=sample.x/(1-sample.z/24)-prev.x/(1-prev.z/24)
   const dy=sample.y/(1-sample.z/24)-prev.y/(1-prev.z/24)
   arc.push(arc.at(-1)+Math.hypot(dx,dy));prev.copy(sample)
  }
  let sum=0
  for(const c of photos){
   const hero=(c.i%19===0||c.i%19===8)&&c.i<N*.82
   c.weight=hero?2.22:.56+.55*(.5+c.turn)+.18*cos(c.i*1.3)
   c.arc=sum+c.weight*.5;sum+=c.weight
  }
  for(const c of photos){
   const length=arc.at(-1)*(1-c.arc/sum)
   let j=1
   while(j<1200&&arc[j]<length)j++
   c.t=(j-1+(length-arc[j-1])/(arc[j]-arc[j-1]))/1200
   path(c.t,c.base,c.jitter*.12,c.weight>2?4.2:5*c.tilt)
   c.size=clamp(arc.at(-1)/sum*.82,.40,1.68)*c.weight*(.76+.34*c.t)*(c.i%19===0?1.19:1)
   c.anchor=c.base.clone()
   c.p.copy(c.base)
  }
  if(loaded===N)spacePrints()
 }
 // Separate nearby edges in the home view once the true aspect ratios arrive.
 // The offset is baked back into world coordinates, never tied to a pointer.
 function spacePrints(){
  const boxes=photos.map(c=>{
   const k=1-c.anchor.z/24
   const width=c.size*tallFactor(c.ratio)/k,height=width*(150/c.ratio+17)/160
   return {c,k,x:c.anchor.x/k,y:c.anchor.y/k,rx:width*.56+height*.07+.11,ry:height*.54+width*.07+.11}
  })
  for(let pass=0;pass<16;pass++){
   for(let i=0;i<N;i++){
    const a=boxes[i]
    for(let j=0;j<i;j++){
     const b=boxes[j],dx=a.x-b.x,dy=a.y-b.y
     const ox=a.rx+b.rx-abs(dx),oy=a.ry+b.ry-abs(dy)
     if(ox<=0||oy<=0)continue
     const axis=ox<oy?'x':'y',delta=Math.sign((ox<oy?dx:dy)||1)*Math.min(ox,oy)*.44
     a[axis]+=delta;b[axis]-=delta
    }
    const side=9.48*aspect-.14
    a.x=clamp(a.x,-side+a.rx,side-a.rx)
    a.y=clamp(a.y,-8.28+a.ry,8.48-a.ry)
   }
  }
  for(const b of boxes)b.c.base.set(b.x*b.k,b.y*b.k,b.c.anchor.z)
 }
 let dust,threads
 // Thin filaments follow the same 3D curve, with highlights travelling inward.
 function weave(){
  const positions=[],uv=[],v=new T.Vector3(),geo=new T.BufferGeometry()
  const put=(t,j)=>{
   const offset=.063*sin(32*t+j*.41)+.016*(j-2)+.018*cos(t*54+j*.66)
   path(t,v,offset,.43*sin(t*23+j))
   positions.push(v.x,v.y,v.z);uv.push(t,j)
  }
  for(let j=0;j<5;j++)for(let i=0;i<440;i++){
   put(i/440,j);put((i+1)/440,j)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(threads){threads.geometry.dispose();threads.geometry=geo;return}
  const mat=new T.ShaderMaterial({
   uniforms:dust.material.uniforms,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 st;uniform float time,reveal;void main(){'+
   'float t=st.x,j=st.y;float pulse=pow(.5+.5*cos(39.*t+.76*time+.28*j),8.);'+
   'float lit=.052+.12*pow(.5+.5*cos(24.*t+.8*j),2.)+.42*pulse;'+
   'float fade=smoothstep(.0,.14,t)*(1.-smoothstep(.84,1.,t))*smoothstep(.45,.98,reveal);'+
   'gl_FragColor=vec4(mix(vec3(1.,.64,.31),vec3(.66,.79,1.),.44+.44*sin(t*25.)),lit*fade);}'
  })
  threads=new T.LineSegments(geo,mat);threads.frustumCulled=false;scene.add(threads)
 }
 function makeDust(){
  if(!renderer)return
  const rand=random(7502),g=new T.BufferGeometry(),v=new T.Vector3()
  const positions=[],styles=[],tones=[],seeds=[]
  function point(x,y,z,r,col,opacity,type=0){
   positions.push(x,y,z);styles.push(r,opacity,type)
   tones.push(col[0]/255,col[1]/255,col[2]/255);seeds.push(rand()*TAU)
  }
  const gold=[255,188,112],white=[255,232,191],pale=[151,198,255]
  const bell=()=>rand()+rand()+rand()-1.5
  const total=lite?8600:17200
  for(let i=0;i<total;i++){
   const t=rand(),strand=i%7,wide=i%3===0
   const offset=bell()*(wide?.177:.041)+.035*sin(t*34+strand*.6)+.012*cos(t*65+strand)
   path(t,v,offset,bell()*(wide?2.6:.67))
   const season=colors[Math.floor((1-t*t)*(N-1))]
   const tint=rand()<.42?gold:rand()<.42?white:season
   if(i%18===0)point(v.x,v.y,v.z,30+rand()*102,tint,(.041+rand()*.071)*(.28+.72*smooth(t*4)),1)
   else point(v.x,v.y,v.z,.72+rand()**5*2.4,tint,(.33+rand()*.69)*(wide?.68:1))
  }
  for(let j=0;j<5;j++)for(let i=0;i<780;i++){
   const r=(i/779)*.97+.055
   path(r,v,.025*sin(r*38+j*.68)+.013*j-.05,.12*j)
   point(v.x,v.y,v.z,1.54,j<3?gold:white,.52*(.55+.45*cos(25*r+j)))
  }
  for(let i=0;i<(lite?540:1300);i++){
   const z=rand()*31-17,k=1-z/24
   const x=(rand()-.5)*25*aspect*k,y=(rand()-.5)*25*k
   if(i%25===0)point(x,y,z,8+rand()*25,rand()<.5?white:pale,.62,2)
   else if(i%10===0)point(x,y,z,4+rand()*31,gold,.06+rand()*.13,1)
   else point(x,y,z,.6+rand()*2,rand()<.6?pale:white,.63)
  }
  for(let i=0;i<1200;i++){
   const a=rand()*TAU,r=rand()**2*2.15
   point(r*cos(a),r*sin(a)*.48+.32+r*cos(a)*.23,bell(),rand()*2.35,white,.63)
  }
  point(0,.32,0,350,gold,.34,1);point(0,.32,0,155,[255,133,54],.49,1)
  point(0,.32,0,58,white,.78,1);point(0,.32,0,116,white,1,2)
  for(const [name,values,size] of [['position',positions,3],['style',styles,3],['tone',tones,3],['seed',seeds,1]])
   g.setAttribute(name,new T.Float32BufferAttribute(values,size))
  if(dust){dust.geometry.dispose();dust.geometry=g;return}
  const mat=new T.ShaderMaterial({
   uniforms:{time:{value:0},density:{value:1},reveal:{value:1},source:{value:new T.Vector3()}},
   transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   vertexShader:'attribute vec3 style,tone; attribute float seed; uniform float time,density,reveal; uniform vec3 source; varying vec4 color; varying float kind;'+
   'void main(){ vec3 q=position; float s=sin(seed+time*.53); q.xy+=vec2(s,cos(seed*5.+time*.46))*.027;'+
   'float a=smoothstep(0.,.74,reveal-.24*fract(seed*9.)); q=mix(source,q,a);'+
   'vec4 p=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*p; float k=clamp(24./max(.1,-p.z),.35,3.);'+
   'float r=style.x*density*k; gl_PointSize=clamp(r,1.,580.);kind=style.z;'+
   'color=vec4(tone,style.y*min(1.,r)*(.83+.17*s)*smoothstep(.3,5.,-p.z)*smoothstep(.04,.87,a));}',
   fragmentShader:'varying vec4 color; varying float kind; void main(){ vec2 uv=abs(gl_PointCoord*2.-1.); float r=length(uv); if(r>1.)discard;'+
   'float a=1.-smoothstep(.12,1.,r); if(kind>.5)a=exp(-5.*r*r)*(1.-smoothstep(.74,1.,r));'+
   'if(kind>1.5)a=exp(-9.*r)+pow(max(0.,1.-min(uv.x,uv.y)*26.),3.)*pow(1.-r,2.)+exp(-72.*r*r);'+
   'gl_FragColor=vec4(color.rgb,color.a*a);}'
  })
  dust=new T.Points(g,mat);dust.frustumCulled=false;scene.add(dust)
 }
 function resize(){
  if(!active)return
  w=view.clientWidth;h=view.clientHeight
  if(!w||!h)return
  const key=w+'x'+h
  if(key===prevSize)return
  prevSize=key;aspect=w/h;unit=h/20;dpr=Math.min(devicePixelRatio,lite?1.45:1.8,1900/Math.max(w,h))
  cam.aspect=aspect;cam.updateProjectionMatrix()
  renderer?.setPixelRatio(dpr);renderer?.setSize(w,h,false)
  distribute();makeDust();if(dust)weave()
  paintNight();dirty=true
  if(intro)interrupt()
 }
 function mark(i){
  photos[selected].node.removeAttribute('aria-current');photos[selected].node.tabIndex=-1
  selected=i;view.dataset.index=i
  const c=photos[i];c.node.setAttribute('aria-current','true');c.node.tabIndex=0
  get('time').textContent=items[i].date.replaceAll('-',' . ')
  get('small').textContent=String(i+1).padStart(2,'0')+'  /  '+N
  if(!c.ready&&!c.busy){queue=queue.filter(p=>p!==c);queue.unshift(c);pump()}
  dirty=true
 }
 function frame(t){
  if(!active)return
  raf=requestAnimationFrame(frame)
  const calm=reduced(),dt=Math.min(80,t-last)
  if(!dirty&&(calm||dt<(gesture||intro||abs(flight-selected)>.02?12:lite?30:15)))return
  dirty=false;last=t;elapsed+=dt*.001
  const time=calm?0:elapsed
  const k=calm?1:1-exp(-dt/(gesture?58:158))
  if(intro){
   intro=calm?0:Math.max(0,1-(t-origin.start)/3920)
   if(!intro){view.dataset.mode='overview';origin=null}
  }
  const retreat=smooth(1-intro),entry=1-retreat
  for(const c of photos){
   c.anchor.lerp(c.base,calm?1:1-exp(-dt/270))
   c.p.copy(c.anchor)
   if(!calm){
    c.p.x+=.095*sin(c.phase+time*c.drift)
    c.p.y+=.145*cos(c.phase+time*c.drift*.89)
    c.p.z+=.26*sin(3*c.phase+time*.44)
   }
  }
  const c=photos[selected]
  flight=mix(flight,selected,k);if(abs(flight-selected)<.002)flight=selected
  focus=mix(focus,aim,k);scale=mix(scale,zoom,k)
  yaw=mix(yaw,az+(calm?0:hx*.066+sin(time*.18)*.026),k)
  pitch=mix(pitch,alt+(calm?0:hy*.046+sin(time*.21)*.016),k)
  const u=Math.floor(flight)
  focusPoint.copy(photos[u].p).lerp(photos[Math.min(N-1,u+1)].p,flight-u)
  const attract=Math.max(focus,entry)
  center.copy(focusPoint).multiplyScalar(attract)
  const distance=mix(24,8.5,attract)/scale
  const a=yaw+entry*.41,b=pitch-entry*.19
  cam.position.set(sin(a)*cos(b),sin(b),cos(a)*cos(b)).multiplyScalar(distance).add(center)
  cam.lookAt(center);cam.updateMatrixWorld()
  if(renderer&&dust){
   const uniforms=dust.material.uniforms
   uniforms.time.value=time;uniforms.density.value=dpr*clamp(Math.min(w,h)/775,.8,1.45)
   uniforms.reveal.value=intro?smooth((1-intro)*1.32):1;uniforms.source.value.copy(c.p)
   renderer.render(scene,cam)
  }
  for(const card of photos){
   card.need=0
   if(!card.ready&&!borrowed.has(card.i)&&!originals.has(card.i))continue
   const {node,i,ratio}=card,main=i===selected
   temp.copy(card.p).applyMatrix4(cam.matrixWorldInverse)
   const z=-temp.z
   if(z<.45){node.style.visibility='hidden';continue}
   const persp=24/z
   let x=w*.5+temp.x*unit*persp,y=h*.5-temp.y*unit*persp
   const strength=focus*smooth(1-abs(flight-i))
   const lift=main?Math.max(entry,strength):strength
   const near=clamp((32-z)/15)
   let size=unit*card.size*persp*(main?1.12:1)*tallFactor(ratio)
   size*=1+.12*(hot===i?1:0)
   size=Math.min(Math.min(w,h)*.33,size)
   const tall=(150/ratio+17)/160
   size=mix(size,Math.min(w*.77,h*.62/tall)*clamp(scale,.6,1.32),strength)
   if(main&&intro){
    size=mix(size,origin.width,entry)
    x=mix(x,origin.x,entry);y=mix(y,origin.y,entry)
   }
   if(x< -size||x>w+size||y< -size*tall||y>h+size*tall){
    node.style.visibility='hidden';continue
   }
   node.style.visibility='visible'
   // Start the read timer only when the selected print has reached the screen.
   if(main&&aim)window.gardenUI?.track(i,node)
   const alpha=main?1:(.35+.64*near)*(1-.55*focus)*smooth((z-1.3)/5)*(intro?smooth((1-intro)*2.12-.28*abs(card.t-c.t)):1)
   const angle=(card.turn*23+sin(time*.4+card.phase)*2.6-yaw*6)*(1-lift)
   const rot=(card.tilt*38-yaw*29)*(1-lift)
   node.style.opacity=alpha
   node.style.zIndex=String(1000-Math.round(z*10)+(lift>.25?1200:hot===i?600:0))
   node.style.pointerEvents=alpha>.15?'auto':'none'
   // Quantized raster sizes avoid enlarging a 160px compositor layer on focus.
   const raster=size<=160?160:Math.ceil(size/128)*128
   if(card.raster!==raster){node.style.fontSize=raster+'px';card.raster=raster}
   node.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) scale('+(size/raster).toFixed(5)+') rotate('+angle.toFixed(2)+'deg) perspective('+(raster*3.5625)+'px) rotateY('+rot.toFixed(2)+'deg) translate(-50%,-50%)'
   if(card.ready&&alpha>.32&&!aim){
    const demand=size*.9375*devicePixelRatio/card.img.naturalWidth
    card.need=demand*(originals.has(i)?1.2:1)
   }
  }
  if(t>=nextDetail&&!intro&&!gesture){
   nextDetail=t+240;detail()
  }
 }
 function interrupt(){
  if(intro){intro=0;origin=null;view.dataset.mode='overview'}
  dirty=true
 }
 function tallFactor(ratio){return Math.min(1,Math.sqrt(ratio))* (aspect<.75?.88:.96)}
 function choose(i){
  interrupt()
  if(selected===i&&aim&&focus>.8&&abs(flight-i)<.25){
   window.moonReturn(i,photos[i].node.getBoundingClientRect());return
  }
  if(!aim||abs(flight-i)>4)flight=i
  window.gardenUI?.reset()
  window.fourWinds?.cue('page',window.immersive?.seasonFor(items[i].date))
  mark(i);aim=1;zoom=1;view.dataset.mode='focus';photos[i].retryAt=0;settle()
 }
 function step(d){
  interrupt()
  const i=clamp(selected+d,0,N-1)
  if(i===selected&&aim)return
  choose(i)
 }
 function overview(){
  window.gardenUI?.reset()
  interrupt();aim=0;az=alt=hx=hy=0;zoom=1;flight=selected;view.dataset.mode='overview';view.dataset.zoom='1'
  settle()
 }
 function magnify(value){
  interrupt();zoom=clamp(value,.64,aim?1.35:3.6)
  view.dataset.zoom=zoom.toFixed(2);settle()
 }
 minus.onclick=()=>magnify(zoom/1.32);plus.onclick=()=>magnify(zoom*1.32);fit.onclick=overview
 const gap=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 prints.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();prints.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pointers.size===2){gesture={gap:gap(),zoom};return}
  if(pointers.size!==1)return
  const node=e.target.closest('.starlit-print')
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,az,alt,i:node?+node.dataset.index:-1}
 }
 prints.onpointermove=e=>{
  if(!gesture){
   if(e.pointerType==='mouse'){
    hx=e.clientX/w-.5;hy=e.clientY/h-.5
    hot=Number(e.target.closest('.starlit-print')?.dataset.index??-1);dirty=true
   }
   return
  }
  if(!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(gesture.gap){if(pointers.size===2)magnify(gesture.zoom*gap()/gesture.gap);return}
  if(gesture.id!==e.pointerId)return
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
  if(Math.hypot(dx,dy)<6&&!gesture.moved)return
  gesture.moved=true
  if(!gesture.axis)gesture.axis=e.pointerType==='touch'&&(abs(dy)>abs(dx)*1.15||gesture.i>=0)?'rail':'orbit'
  if(gesture.axis==='orbit'){
   interrupt()
   az=clamp(gesture.az-dx/w*2.4,-1.25,1.25);alt=clamp(gesture.alt+dy/h*2,-1,1)
   dirty=true
  }
 }
 function end(e){
  if(!pointers.delete(e.pointerId))return
  const p=gesture
  if(!pointers.size){gesture=null;settle()}
  if(!p||e.type!=='pointerup'||p.gap||p.id!==e.pointerId)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(p.axis==='rail'&&Math.hypot(dx,dy)>24)step((abs(dx)>abs(dy)?dx:dy)<0?1:-1)
  else if(!p.moved){
   if(p.i>=0)choose(p.i)
   else if(aim||intro)overview()
  }
 }
 prints.onpointercancel=prints.onpointerup=prints.onlostpointercapture=end
 prints.onpointerleave=()=>{hx=hy=0;hot=-1;dirty=true}
 let total=0,wheel=0,lastScroll=0
 view.addEventListener('wheel',e=>{
  e.preventDefault();e.stopPropagation()
  if(e.ctrlKey){magnify(zoom*Math.exp(-e.deltaY*.009));return}
  const t=performance.now()
  if(t-lastScroll>210)total=0
  lastScroll=t
  total+=(abs(e.deltaY)>abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode?32:1)
  if(abs(total)>=36&&t-wheel>115){step(Math.sign(total));total=0;wheel=t}
 },{passive:false})
 function clear(){gesture=null;pointers.clear();hot=-1;hx=hy=0;dirty=true}
 window.addEventListener('resize',resize)
 window.addEventListener('blur',clear)
 light.addEventListener('webglcontextrestored',()=>{dirty=true})
 function open(i,cards){
  window.fourWinds?.control(view.querySelector('.lens'))
  active=true;view.hidden=false;resize();overview()
  yaw=pitch=focus=elapsed=0;scale=1;flight=i;total=wheel=0
  queue=photos.filter(p=>!p.ready&&!p.busy).sort((a,b)=>b.size-a.size)
  for(const p of queue)p.tries=0
  mark(i);pump()
  const card=cards.get(i)
  if(card?.ready&&!reduced()){
   const box=card.el.getBoundingClientRect()
   origin={x:box.x+box.width/2,y:box.y+box.height/2,width:box.width,start:performance.now()}
   intro=1;view.dataset.mode='entry'
  }
  for(const [j,albumCard] of cards){
   if(!albumCard.ready)continue
   const img=albumCard.img
   takeOriginal(j)
   borrowed.set(j,{img,parent:img.parentNode})
   display(photos[j],img)
  }
  last=performance.now()-16;frame(performance.now())
  back.focus({preventScroll:true})
 }
 function close(target){
  active=false;cancelAnimationFrame(raf);clear();queue=[];view.hidden=true;intro=0;origin=null
  clearTimeout(detailTimer)
  // Detach the selected request from the spiral's cancellation and decode
  // callbacks. The album takes ownership even when the response is in flight.
  const original=takeOriginal(target)||pending.get(target)
  pending.delete(target)
  for(const img of pending.values())window.cancelAlbumImage(img)
  pending.clear()
  for(const [i,{img,parent}] of borrowed){
   const c=photos[i]
   parent.append(img);c.node.replaceChildren(c.img);c.node.hidden=!c.ready
  }
  borrowed.clear()
  return original
 }
 return {open,close,step,takeOriginal,thumbnail:i=>photos[i]?.img}
}

(()=>{
 const $=s=>document.querySelector(s)
 let tree,preview,caption,status,list=[],run=0,index=0,slots=[],last=0
 let stage,print,retry,request,loadTimer,wheelTimer,slide,zoom=1,dx=0,dy=0,gesture,ignoreClick=false
 const fingers=new Map(),originals=new Map(),thumbnails=new Map()
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const style=document.createElement('style')
 style.textContent=`
 html,body{overflow:clip}
 body{position:fixed;inset:0}
 #viewer:not(.reading){position:fixed;inset:0;margin:auto;max-height:87dvh;box-sizing:border-box}
 #paper #replyLetter{display:block;margin:8px auto 0;border:0;border-bottom:1px solid #bb9884;padding:8px 4px}
 #paper #stars{position:relative;display:block;margin:18px auto 5px;border-radius:32px;background:linear-gradient(125deg,#643747,#a35f48);color:#fff5d6;border:1px solid #b88354;padding:14px 32px;letter-spacing:.17em;box-shadow:0 6px 18px #753a292b}
 #paper #stars::before,#paper #stars::after{content:'✦';color:#ffe7a0;display:inline-block;margin:0 10px;font-size:11px}
 #lightTree{position:fixed;z-index:3;pointer-events:auto;transform:translate(-50%,-50%);isolation:isolate;touch-action:none;-webkit-tap-highlight-color:transparent}
 #lightTree button{position:absolute;display:grid;place-items:center;pointer-events:auto;padding:0;transform:translate(-50%,-50%);width:var(--size);height:var(--size);border-radius:50%;background:radial-gradient(circle,#fff8c9 3%,#ffb542a6 15%,transparent 65%)}
 #lightTree img{display:block;max-width:78%;max-height:78%;width:auto;height:auto;position:absolute;border:1px solid #ffe1a3;border-bottom-width:2px;box-shadow:0 0 6px #ffd683,0 3px 7px #311630aa;border-radius:2px;transform:rotate(var(--tilt));opacity:0}
 #lightTree img{pointer-events:none;transition:scale .18s,box-shadow .2s}
 #lightTree .lit img{opacity:1}
 #lightTree button:focus-visible,#lightTree button:hover{z-index:1;outline:none}
 #lightTree button:focus-visible img{outline:2px solid ivory;outline-offset:3px}
 #lightTree button[aria-current=true] img{box-shadow:0 0 0 1.5px #fffbed,0 0 12px 4px #ffb456}
 @media(hover:hover) and (pointer:fine){#lightTree button:hover img{scale:1.55;box-shadow:0 0 9px #fff4b8,0 3px 10px #391f29aa}}
 #lightTree button.failed{border:1px dashed #ffe0af;color:white;font:13px Georgia}
 #lightStatus{position:fixed;z-index:4;left:50%;transform:translateX(-50%);bottom:max(9%,52px);color:#fff2cb;letter-spacing:.12em;font-size:13px;padding:10px 14px;text-align:center;white-space:nowrap;text-shadow:0 2px 5px #110e22,0 1px 10px #110e22}
 #lightView{position:fixed;inset:0;max-width:100vw;max-height:100dvh;width:100vw;height:100dvh;margin:0;border:0;background:transparent;color:#fff1d3;box-shadow:none;padding:0;overflow:hidden;touch-action:none;user-select:none}
 #lightView::backdrop{background:radial-gradient(ellipse at 50% 41%,#141a33ad,#040918e8);backdrop-filter:blur(10px)}
 #lightView figure{position:absolute;inset:max(58px,calc(env(safe-area-inset-top) + 46px)) 3vw max(88px,calc(env(safe-area-inset-bottom) + 72px));display:grid;place-items:center;margin:0;touch-action:none}
 #lightView .printBox{position:absolute;display:grid;place-items:center;transform-origin:center;pointer-events:none}
 #lightView .printBox>*{position:absolute;display:block;inset:0;width:100%;height:100%;object-fit:contain;box-shadow:0 12px 32px #02031288,0 0 0 1px #fff3cf64;pointer-events:auto;cursor:zoom-in;-webkit-user-drag:none}
 #lightView.zoomed .printBox>*{cursor:grab}
 #lightView.zoomed .printBox>*:active{cursor:grabbing}
 #lightView button{display:grid;place-items:center;min-width:44px;min-height:44px;letter-spacing:0;padding:0;color:inherit;transform:none}
 #lightView svg{width:20px;height:20px;stroke:currentColor;stroke-width:1.6;fill:none;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 4px #050714)}
 #lightView .dismiss{position:absolute;top:max(7px,env(safe-area-inset-top));right:max(3%,env(safe-area-inset-right));z-index:3}
 #lightView .detailRetry{position:absolute;z-index:3;bottom:15%;left:50%;transform:translateX(-50%);font-size:14px;background:#10152bc9;border:1px solid #fed18e66;padding:0 18px;border-radius:24px}
 #lightView footer{position:absolute;inset:auto 0 max(14px,env(safe-area-inset-bottom));display:flex;justify-content:center;align-items:center;gap:clamp(6px,3vw,26px);font:14px Georgia;color:inherit;opacity:1;visibility:visible;pointer-events:none}
 #lightView footer button{pointer-events:auto}
 #lightView footer span{display:grid;gap:5px;place-items:center;letter-spacing:.12em;font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap;min-width:145px;text-shadow:0 2px 6px #070918}
 #lightView footer small{margin:0;letter-spacing:.13em;font:italic 13px Georgia;color:#edc888}
 #lightView.zoomed footer,#lightView.zoomed .dismiss{background:#060e20a8;border-radius:30px}
 #lightView.zoomed footer{width:fit-content;margin:auto}
 @media(max-height:510px){#lightView figure{inset:4vh max(57px,env(safe-area-inset-right)) 59px max(57px,env(safe-area-inset-left))}#lightView footer{bottom:max(4px,env(safe-area-inset-bottom))}#lightView footer span{display:flex;gap:16px;font-size:13px}}
 @media(max-height:490px){#lightStatus{left:20%;font-size:11px;letter-spacing:.02em}}
 @media(prefers-reduced-motion:no-preference){
  body:not(.still) #paper #stars{animation:lightInvite 2.7s ease-in-out infinite}
  body:not(.still) #lightTree .lit img{animation:lightUp 1s cubic-bezier(.15,.7,.28,1) var(--delay) backwards}
  @keyframes lightInvite{50%{box-shadow:0 0 0 7px #c6854518,0 4px 23px #ce783a66}}
  @keyframes lightUp{0%{opacity:0;translate:var(--from) 36px;scale:.1;filter:brightness(4)}60%{opacity:1;scale:1.12;filter:brightness(1.45)}100%{scale:1;filter:brightness(1)}}
 }
 `
 document.head.append(style)
 function layout(){
  if(!tree||tree.hidden)return
  const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight,portrait=w<=h
  const width=Math.min(w*(portrait?.96:.6),h*(portrait?.73:.84))
  const height=width*.54
  const cx=portrait?w*.5:Math.min(w*.5+h*.236,w-width*.53),cy=(portrait?.382:.316)*h
  Object.assign(tree.style,{width:width+'px',height:height+'px',left:cx+'px',top:cy+'px'})
  tree.style.setProperty('--size',Math.min(76,Math.sqrt(width*height*.78/list.length))+'px')
  window.canopy?.layout(tree,cx,cy,width,height)
  if(preview.open){clearTouches();sizePrint();transform(1)}
 }
 function sizePrint(){
  const img=print.firstChild
  if(!img)return
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
  const fit=Math.min(stage.clientWidth/w,stage.clientHeight/h)
  print.style.width=(w*fit)+'px'
  print.style.height=(h*fit)+'px'
 }
 function transform(next,left=0,top=0){
  zoom=clamp(next,1,4)
  if(zoom<1.02)zoom=1
  const maxX=Math.max(0,(print.offsetWidth*zoom-stage.clientWidth)/2)
  const maxY=Math.max(0,(print.offsetHeight*zoom-stage.clientHeight)/2)
  dx=clamp(left,-maxX,maxX);dy=clamp(top,-maxY,maxY)
  print.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')'
  preview.classList.toggle('zoomed',zoom>1)
 }
 function zoomAt(value,x,y){
  const b=stage.getBoundingClientRect(),px=x-b.x-b.width/2,py=y-b.y-b.height/2
  const f=clamp(value,1,4)/zoom
  transform(value,px-(px-dx)*f,py-(py-dy)*f)
 }
 function stopRequest(){
  ++last;clearTimeout(loadTimer)
  if(!request)return
  request.onload=request.onerror=null
  window.cancelAlbumImage(request)
  request=null
 }
 function renderPhoto(img){
  img.draggable=false;img.alt='第 '+(index+1)+' 张照片'
  print.replaceChildren(img);sizePrint();transform(zoom,dx,dy)
 }
 function loadFull(i,token){
  if(token!==last||!preview.open)return
  const img=new Image()
  request=img;img.fetchPriority='high'
  const fail=()=>{
   if(token!==last)return
   retry.hidden=false;request=null;stage.removeAttribute('aria-busy')
  }
  img.onerror=fail
  img.onload=async()=>{
   try{await img.decode()}catch{}
   if(last!==token||!preview.open)return
   if(!img.naturalWidth){fail();return}
   request=null;img.onload=img.onerror=null
   originals.set(i,img)
   if(originals.size>3)originals.delete(originals.keys().next().value)
   renderPhoto(img);stage.removeAttribute('aria-busy')
  }
  window.albumImage(img,list[i].src)
 }
 function view(i){
  if(!list.length)return
  const paging=preview.open
  stopRequest()
  index=(i+list.length)%list.length
  const entry=list[index],thumb=slots[index].firstChild
  const old=tree.querySelector('[aria-current=true]')
  old?.removeAttribute('aria-current')
  const previous=tree.querySelector('[tabindex="0"]')
  if(previous)previous.tabIndex=-1
  const chosen=slots[index];chosen.setAttribute('aria-current','true');chosen.tabIndex=0
  retry.hidden=true
  const count=document.createElement('small')
  count.textContent=(index+1)+' / '+list.length
  caption.replaceChildren(document.createTextNode(entry.date.replaceAll('-',' . ')+' '),count)
  if(!paging)preview.showModal()
  stage.removeAttribute('aria-busy')
  print.getAnimations().forEach(a=>a.cancel())
  print.replaceChildren();transform(1)
  if(originals.has(index))renderPhoto(originals.get(index))
  else{
   if(thumb?.naturalWidth){
    const copy=document.createElement('canvas')
    copy.width=thumb.naturalWidth;copy.height=thumb.naturalHeight
    copy.getContext('2d').drawImage(thumb,0,0)
    renderPhoto(copy)
   }
   stage.setAttribute('aria-busy','true')
   if(paging)loadTimer=setTimeout(loadFull,78,index,last)
   else loadFull(index,last)
  }
  if(!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
   const offset=paging?Math.sign(slide||1)*30:0
   print.animate([{opacity:.54,translate:offset+'px 0',scale:paging?'1':'.95'},{opacity:1,translate:'0 0',scale:'1'}],{duration:240,easing:'ease-out'})
  }
  if(paging)window.fourWinds?.cue('page',window.immersive?.seasonFor(entry.date))
 }
 function step(direction){
  slide=direction;view(index+direction)
 }
 function clearTouches(){
  fingers.clear();gesture=null
 }
 function pair(){
  const [a,b]=fingers.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function touchStart(e){
  if(e.button!==0||fingers.size>=2||e.target.closest('button'))return
  ignoreClick=false
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  e.target.setPointerCapture(e.pointerId)
  if(fingers.size===2){
   ignoreClick=true
   const p=pair(),b=stage.getBoundingClientRect()
   gesture={...p,z:zoom,left:dx,top:dy,cx:b.x+b.width/2,cy:b.y+b.height/2,pinch:true}
  }else gesture={x:e.clientX,y:e.clientY,left:dx,top:dy}
 }
 function touchMove(e){
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const a=gesture
  if(fingers.size===2){
   const p=pair(),s=clamp(a.z*p.d/a.d,1,4)
   transform(s,p.x-a.cx-(a.x-a.cx-a.left)*s/a.z,p.y-a.cy-(a.y-a.cy-a.top)*s/a.z)
  }else{
   const x=e.clientX-a.x,y=e.clientY-a.y
   if(Math.hypot(x,y)>6)ignoreClick=true
   if(!ignoreClick)return
   if(zoom>1)transform(zoom,a.left+x,a.top+y)
   else if(!a.pinch&&Math.abs(x)>Math.abs(y))print.style.transform='translateX('+clamp(x*.6,-120,120)+'px)'
  }
 }
 function touchEnd(e){
  if(!fingers.delete(e.pointerId))return
  if(fingers.size){
   gesture={...fingers.values().next().value,pinch:true,left:dx,top:dy}
   return
  }
  const a=gesture,x=e.clientX-a.x,y=e.clientY-a.y
  gesture=null
  transform(zoom,dx,dy)
  if(e.type!=='pointerup'||a.pinch||Math.hypot(x,y)>6)ignoreClick=true
  if(e.type==='pointerup'&&!a.pinch&&zoom===1&&Math.abs(x)>Math.max(32,Math.abs(y)*1.3))step(-Math.sign(x))
 }
 function init(){
  tree=document.createElement('div');tree.id='lightTree';tree.setAttribute('aria-label','满树星光')
  status=document.createElement('button');status.id='lightStatus'
  preview=document.createElement('dialog');preview.id='lightView'
  preview.setAttribute('aria-label','星光里的照片')
  const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
  preview.innerHTML='<button class="dismiss" aria-label="关闭照片">'+icon('M5 5l14 14M5 19 19 5')+'</button><figure><div class="printBox"></div></figure>'+
   '<footer><button aria-label="上一张">'+icon('M15 5l-7 7 7 7')+'</button><span aria-live="polite"></span><button aria-label="下一张">'+icon('M9 5l7 7-7 7')+'</button></footer>'+
   '<button class="detailRetry" hidden>重新载入</button>'
  document.body.append(tree,status,preview)
  caption=preview.querySelector('span');stage=preview.querySelector('figure');print=stage.firstChild
  const [close,prev,next,again]=preview.querySelectorAll('button')
  retry=again
  close.onclick=()=>preview.close()
  prev.onclick=()=>step(-1);next.onclick=()=>step(1)
  retry.onclick=()=>view(index)
  preview.onclose=()=>{
   if(preview.open)return
   stopRequest();clearTouches();clearTimeout(wheelTimer);wheelTimer=0
   print.replaceChildren();ignoreClick=false
   if(!tree.hidden)slots[index]?.focus({preventScroll:true})
  }
  preview.oncancel=e=>{if(zoom>1){e.preventDefault();transform(1)}}
  preview.onclick=e=>{
   if(e.target.closest('button')||ignoreClick)return
   if(e.target.closest('.printBox')){
    if(zoom>1)transform(1)
    else zoomAt(2.2,e.clientX,e.clientY)
   }else preview.close()
  }
  preview.onkeydown=e=>{
   e.stopPropagation()
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();step(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)
   }
  }
  preview.addEventListener('wheel',e=>{
   e.preventDefault();e.stopPropagation()
   const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
   if(e.ctrlKey||e.metaKey){zoomAt(zoom*Math.exp(-delta*.008),e.clientX,e.clientY);return}
   if(!delta||wheelTimer||fingers.size)return
   step(Math.sign(delta));wheelTimer=setTimeout(()=>wheelTimer=0,230)
  },{passive:false})
  preview.onpointerdown=touchStart;preview.onpointermove=touchMove
  preview.onpointerup=preview.onpointercancel=preview.onlostpointercapture=touchEnd
  window.addEventListener('blur',clearTouches)
  window.addEventListener('resize',layout)
  tree.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   const n=slots.indexOf(e.target),i=(n+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+slots.length)%slots.length
   slots[n].tabIndex=-1;slots[i].tabIndex=0;slots[i].focus({preventScroll:true})
  }
 }
 window.lightTree=items=>{
  if(!tree)init()
  const token=++run
  list=items
  index=0
  tree.hidden=false
  status.hidden=true
  tree.replaceChildren();layout()
  let loaded=0
  status.onclick=null
  const coords=list.map((item,i)=>{
   const a=i*2.39996323,r=Math.sqrt((i+.45)/list.length)
   const u=Math.cos(a)*r,v=Math.sin(a)*r
   return {x:.47*u*(1+.12*v),y:.54*(.465*v+.06*u*u),r,u}
  })
  // Separate nearby prints in screen proportions, keeping the canopy silhouette.
  const gap=Math.sqrt(.54*.78/list.length)*.88
  for(let pass=0;pass<14;pass++)for(let i=0;i<coords.length;i++){
   const a=coords[i]
   for(let j=0;j<i;j++){
    const b=coords[j],dx=a.x-b.x,dy=a.y-b.y
    if(Math.abs(dx)>=gap||Math.abs(dy)>=gap)continue
    const axis=Math.abs(dx)>Math.abs(dy)?'x':'y',d=a[axis]-b[axis]
    const n=(gap-Math.abs(d))*.48*Math.sign(d)
    a[axis]+=n;b[axis]-=n
   }
  }
  slots=list.map((item,i)=>{
   const b=document.createElement('button')
   const {x,y,r,u}=coords[i]
   b.style.left=(50+100*x)+'%'
   b.style.top=(49+100*y/.54)+'%'
   b.style.setProperty('--tilt',Math.sin(i*46)*9+'deg')
   b.style.setProperty('--delay',(r*1.85)+'s')
   b.style.setProperty('--from',(-u*24)+'px')
   b.setAttribute('aria-label',item.date+'，第 '+(i+1)+' 张')
   b.tabIndex=i===0?0:-1
   b.onclick=()=>view(i)
   tree.append(b)
   return b
  })
  async function light(i){
   const b=slots[i]
   const key=list[i].thumb
   if(thumbnails.has(key)){
    b.replaceChildren(thumbnails.get(key));b.className='lit';loaded++;return
   }
   for(let attempt=0;attempt<2&&run===token;attempt++){
    const img=new Image()
    img.alt='';img.draggable=false
    try{
     if(!await window.albumImage(img,key)||token!==run)return
     await img.decode()
     if(token!==run)return
     thumbnails.set(key,img)
     b.replaceChildren(img);b.className='lit'
     loaded++
     return
    }catch{}
   }
   b.className='failed';b.textContent='·'
  }
  async function fill(indices){
   let cursor=0
   async function worker(){
    while(token===run&&cursor<indices.length)await light(indices[cursor++])
   }
   await Promise.all(Array.from({length:5},worker))
   if(token!==run)return
   status.hidden=loaded===list.length
   if(!status.hidden){
    status.textContent='部分照片未载入 · 重试'
    status.onclick=()=>{
     status.hidden=true
     status.onclick=null
     fill(slots.flatMap((b,i)=>b.className==='failed'?[i]:[]))
    }
   }
  }
  fill(list.map((_,i)=>i))
 }
 window.hideLightTree=()=>{
  run++
  if(!tree)return
  window.canopy?.hide()
  stopRequest()
  if(preview.open)preview.close()
  tree.hidden=status.hidden=true
  tree.replaceChildren();slots=[];list=[]
 }
})()

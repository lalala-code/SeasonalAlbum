(()=>{
const $=q=>document.querySelector(q)
const root=$('#branches'),items=window.memories,n=items.length
const el=(tag,cls,parent)=>{const e=document.createElement(tag);e.className=cls;parent.append(e);return e}
const m=el('div','',root);m.id='moon'
const icon=(d,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const left=icon('M15 5l-7 7 7 7'),right=icon('M9 5l7 7-7 7')
const mail=icon('M3 5h18v14H3z M3 6l9 7 9-7')
const orbit=icon('M4 15l6-10 6 10 5-8M1 15h6m-3-3v6M7 5h6m-3-3v6m3 7h6m-3-3v6m3-11h4m-2-2v4')
const expand=icon('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6')
const cycle=icon('M6 5h10l-3-3m3 3-3 3M18 19H8l3 3m-3-3 3-3M19 6a9 9 0 0 1 1 11M5 18a9 9 0 0 1-1-11','cycle')
const fern='<svg class="fern" viewBox="0 0 48 27"><path d="M3 25Q21 19 44 3M16 20Q6 17 6 11Q16 13 16 20M23 16Q19 5 16 5Q12 12 23 16M30 12Q26 6 30 2Q34 8 30 12M32 11Q40 7 44 12Q39 17 32 11M23 16Q28 22 35 18Q31 14 23 16M14 21Q22 26 26 23Q23 20 14 21"/></svg>'
m.innerHTML=`<canvas class="vista"></canvas><div class="hue"></div><div class="shade"></div><div class="far"></div><canvas class="drift"></canvas><div class="bigYear"></div>
<div class="stage"></div><div class="elapsed"></div>
<div class="tools"><button class="exit">${left}回到花径</button><button class="mail">${mail}留言</button><i class="split"></i><button class="constellation">${orbit}回忆星河</button></div>
<div class="bottom"><div class="paging"><button aria-label="上一张" class="prev">${left}</button><div class="count" aria-live="polite"><b>01</b><i>/</i><small>${n}</small></div><button class="next" aria-label="下一张">${right}</button></div>
<div class="scale"><div class="track"></div><div class="beacon"></div><div class="pop" hidden><img alt=""><time></time></div></div><button class="full" aria-label="全屏">${expand}</button></div>
<button class="retry" hidden>重新载入</button>`
const find=q=>m.querySelector(q),stage=find('.stage'),scale=find('.scale'),pop=find('.pop'),far=find('.far')
window.fourWinds?.control(find('.bottom'))
const back=el('button','', $('#orbit'));back.id='moonReturn';back.textContent='返回相册'
let spiral
const sky=window.moonSky(find('.vista'),find('.drift'))
const reduced=()=>document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),norm=i=>clamp(i,0,n-1),date=i=>items[i].date.replaceAll('-',' . '),year=i=>items[i].date.slice(0,4)
const stops=items.map((_,i)=>i).filter(i=>!i||year(i)!==year(i-1))
// Year labels mark the first photo of each year. The rail must also have a
// real endpoint for the final photo when the last year has multiple entries.
const anchors=stops.at(-1)===n-1?stops:[...stops,n-1]
const segments=anchors.length-1
const pos=i=>{
 if(!segments)return 0
 const k=Math.min(segments-1,Math.max(0,anchors.findLastIndex(j=>j<=i)))
 return (k+(i-anchors[k])/(anchors[k+1]-anchors[k]))/segments
}
function railIndex(fraction){
 if(!segments)return 0
 const f=clamp(fraction,0,1)*segments,j=Math.min(segments-1,Math.floor(f))
 return norm(Math.round(anchors[j]+(f-j)*(anchors[j+1]-anchors[j])))
}
const track=find('.track')
const years=stops.map(i=>{
 const b=el('button','year',scale);b.textContent=year(i);b.style.left=pos(i)*100+'%';b.dataset.at=i
 b.onclick=e=>{if(!e.detail)go(i)}
 return b
})
for(let i=0;i<=96;i++){
 const q=el('i',i%4?'':'major',track);q.style.left=i/96*100+'%'
}
const texture=document.createElement('canvas');texture.width=texture.height=170
const ct=texture.getContext('2d')
for(let i=0;i<9800;i++){ct.fillStyle='rgba(112,71,31,'+Math.random()*.068+')';ct.fillRect(Math.random()*170,Math.random()*170,Math.random()*1.5,.8)}
m.style.setProperty('--fiber','url('+texture.toDataURL()+')')
let w,h,portrait,frame=0,last=0,start=0,depth=0,goal=0,current=-1,over=false,turned=false,closing=false,restTimer,wheelTimer,blockClick=0,pointer=null,slide=0,zoom=1,ox=0,oy=0,px=0,py=0,tx=0,ty=0,kick=0,skip=0
const cards=new Map(),touches=new Map()
const spirits=Array.from({length:8},(_,i)=>{const img=el('img','distant',far);img.alt='';return img})
function wake(){
 if(!window.moonActive)return
 m.classList.remove('rest');clearTimeout(restTimer)
 restTimer=setTimeout(()=>{if(!over&&!pointer&&!$('dialog[open]'))m.classList.add('rest')},6200)
}
function layout(){
 if(root.hidden||m.hidden)return
 w=m.clientWidth;h=m.clientHeight;portrait=w<=h
 sky.resize();for(const c of cards.values())measure(c)
}
function measure(c){
 const r=c.img.naturalWidth/c.img.naturalHeight||c.preview?.width/c.preview?.height||1.5
 const edge=clamp(w*.012,7,13),foot=clamp(h*.064,34,59)
 const room=portrait?.905:.54,high=h*(portrait?.482:h<530?.484:.51)
 const iw=Math.min(w*room-edge*2,(high-foot-edge)*r,910),ih=iw/r
 c.w=iw+2*edge;c.h=ih+foot+edge
 c.el.style.cssText='width:'+c.w+'px;height:'+c.h+'px;--edge:'+edge+'px;--foot:'+foot+'px'
 c.el.classList.toggle('narrow',c.w<260)
 c.el.style.setProperty('--back-width',Math.min(w*.9,Math.max(c.w,360))+'px')
 c.el.style.setProperty('--back-height',Math.min(h*.53,Math.max(c.h,255))+'px')
 if(c.i===current){
  m.style.setProperty('--half',c.h/2+'px')
  if(zoom>1)panPhoto()
 }
}
function tint(c){
 if(!c?.img.naturalWidth||current!==c.i)return
 if(window.immersive){
  const tint=window.immersive.tint(c.img,c.i)
  m.style.setProperty('--reflection',tint)
  find('.hue').style.backgroundColor=tint
  return
 }
 const a=document.createElement('canvas');a.width=a.height=1
 const p=a.getContext('2d');p.drawImage(c.img,0,0,1,1)
 const rgb=Array.from(p.getImageData(0,0,1,1).data.slice(0,3)).map(v=>v*.72)
 find('.hue').style.backgroundColor='rgb('+rgb.join(' ')+')'
}
function loadPhoto(c,source){
 const {i}=c
 clearTimeout(c.retryTimer)
 if(source&&source!==c.img){
  c.img.onerror=c.img.onload=null
  c.img.replaceWith(source);c.img=source
 }
 const img=c.img
 c.failed=false
 const live=()=>cards.get(i)===c&&c.img===img
 let settled=false
 const failed=()=>{
  if(!live()||settled)return
  settled=true
  if(i===current&&!c.retried){
   c.retried=true
   c.retryTimer=setTimeout(()=>{if(live())loadPhoto(c)},420)
   return
  }
  c.failed=true
  if(i===current)find('.retry').hidden=false
 }
 const loaded=async()=>{
  if(!img.naturalWidth)return failed()
  try{await img.decode()}catch{}
  if(!live()||settled)return
  if(!img.naturalWidth)return failed()
  settled=true;c.ready=true;c.failed=false
  c.preview?.remove();c.preview=null
  img.style.visibility=''
  measure(c);tint(c)
  if(i===current)find('.retry').hidden=true
 }
 img.onload=loaded;img.onerror=failed
 img.fetchPriority=i===current?'high':'low'
 if(!source)window.albumImage(img,items[i].src)
 else if(img.complete)loaded()
}
function keepPreview(c){
 if(c.ready||c.preview)return
 const thumb=spiral?.thumbnail(c.i)
 if(!thumb?.naturalWidth)return
 const canvas=document.createElement('canvas')
 canvas.width=thumb.naturalWidth;canvas.height=thumb.naturalHeight
 canvas.getContext('2d').drawImage(thumb,0,0)
 c.img.after(canvas);c.img.style.visibility='hidden'
 c.preview=canvas;measure(c)
}
function create(i,carry){
 const card=el('div','paper',stage)
 card.setAttribute('role','button');card.setAttribute('aria-label',date(i)+'，翻面')
 card.innerHTML=`<div class="hinge"><div class="face"><div class="frame"><img alt=""></div><div class="imprint">${fern}<time>${date(i)}</time>${cycle}</div></div><div class="face back"><time>${date(i)}</time><div class="verse"></div></div></div>`
 const img=card.querySelector('img'),c={el:card,img,i,ready:false}
 cards.set(i,c);card.style.opacity=0
 loadPhoto(c,carry||spiral?.takeOriginal(i))
 if(i===current)keepPreview(c)
 card.onclick=e=>{if(performance.now()<blockClick||pointer)return;if(current===i)flip();else go(i)}
 card.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();flip()}}
 return c
}
function flip(){
 if(zoom>1){resetZoom();return}
 const c=cards.get(current);if(!c?.ready)return
 turned=!turned;c.el.classList.toggle('turned',turned);c.el.setAttribute('aria-pressed',String(turned))
 window.fourWinds?.cue('paper')
 if(turned){
  const text=items[current].note?.trim()||window.albumTitle
  const v=c.el.querySelector('.verse');v.replaceChildren();v.classList.toggle('long',text.length>38)
  for(const [j,ch] of Array.from(text).entries()){
   const a=el('i','',v);a.textContent=ch;a.style.animationDelay=(reduced()?0:280+j*Math.min(44,1500/text.length))+'ms'
  }
  c.el.querySelector('.back').scrollTop=0
 }
 wake()
}
function sync(i,carry){
 const prev=current
 current=i
 window.immersive?.memory(m,items[i].date)
 if(prev>=0&&prev!==i)window.fourWinds?.cue('page',window.immersive?.season)
 for(const [j,c] of cards)if(Math.abs(j-i)>1){
  clearTimeout(c.retryTimer)
  c.img.onload=c.img.onerror=null
  if(!c.ready)window.cancelAlbumImage(c.img)
  c.el.remove();cards.delete(j)
 }
 for(const j of [i,i+1,i-1])if(j>=0&&j<n&&!cards.has(j))create(j,j===i?carry:null)
 const c=cards.get(i)
 if(c.ready)measure(c)
 else keepPreview(c)
 tint(c);find('.retry').hidden=!c.failed
 find('.elapsed').textContent=window.albumTitle
 find('.count b').textContent=String(i+1).padStart(2,'0')
 $('#volume').textContent=(i+1)+' / '+n
 find('.prev').disabled=!i;find('.next').disabled=i===n-1
 for(const b of years)b.setAttribute('aria-current',String(b.textContent===year(i)))
 if(prev>=0&&year(i)!==year(prev)&&!reduced()&&!pointer?.rail){
  const title=find('.bigYear');title.textContent=year(i);title.getAnimations().forEach(a=>a.cancel())
  title.animate([{opacity:0,scale:'.8'},{opacity:.29,offset:.3},{opacity:0,scale:'1.3'}],{duration:1350})
 }
 spirits.forEach((im,j)=>{
  const idx=((i+[2,-2,3,-3,4,-4,5,-5][j])%n+n)%n
  window.albumImage(im,items[idx].thumb)
 })
}
function panPhoto(x=ox,y=oy){
 // Only the extra area created by magnifying this print can be panned.
 const card=cards.get(current),extra=(zoom-1)/2
 const dx=(card?.w||w)*extra,dy=(card?.h||h)*extra
 ox=clamp(x,-dx,dx);oy=clamp(y,-dy,dy)
}
function setZoom(value,threshold=1){
 zoom=clamp(value,1,4)
 panPhoto()
 m.classList.toggle('expanded',zoom>threshold)
}
function resetZoom(){setZoom(1)}
function go(i,immediate=false,carry){
 if(!Number.isFinite(i)||pointer?.rail)return
 wake();resetZoom()
 if(turned)flip()
 goal=norm(Math.round(i))
 if(immediate||Math.abs(goal-depth)>2.5){depth=goal;skip=immediate?0:1;kick=1}
 if(reduced())depth=goal
 if(current!==Math.round(depth))sync(Math.round(depth),carry)
}
function tick(t){
 if(!window.moonActive||over)return
 frame=requestAnimationFrame(tick)
 const dt=Math.min(60,t-last||16);last=t
 const calm=reduced(),time=calm?0:t*.001
 const ease=1-Math.exp(-dt/(pointer?44:117))
 px+=(tx-px)*ease;py+=(ty-py)*ease
 if(!pointer){depth+=(goal-depth)*ease;if(Math.abs(goal-depth)<.001)depth=goal}
 if(current!==Math.round(depth))sync(Math.round(depth))
 const intro=calm?0:Math.max(0,1-(t-start)/1350)**3
 kick*=Math.exp(-dt/370);skip*=Math.exp(-dt/185)
 const burst=Math.max(intro,kick)
 if(!calm||m.dataset.redraw){sky.frame(t,px,py,depth,burst,calm);delete m.dataset.redraw}
 if(previewX!==null)refreshPreview()
 scale.style.setProperty('--progress',(pointer?.rail?pointer.fraction:pos(depth))*100+'%')
 const bgPos=portrait?[[.075,.273,.26,-12],[.94,.635,.26,12],[.895,.252,.175,10],[.145,.675,.175,-9],[.29,.215,.12,4],[.75,.705,.125,6],[.015,.52,.13,-14],[.98,.37,.119,8]]:
 [[.104,.34,.208,-11],[.897,.56,.214,10],[.805,.265,.118,9],[.18,.627,.127,-9],[.275,.215,.084,6],[.727,.684,.075,-6],[.013,.54,.09,-13],[.965,.213,.072,9]]
 spirits.forEach((img,j)=>{
  const [x,y,size,angle]=bgPos[j],k=1+(depth-current)*.15+intro*.8
  const l=(x-.5)*w*k+px*(26-j*2)+Math.sin(time*.36+j)*6
  const v=(y-.45)*h*k+py*(17-j)+Math.cos(time*.48+j)*6
  img.style.width=w*size+'px';img.style.height=w*size*.7+'px'
  img.style.filter='blur('+(j<2?2.3:3.5)+'px) saturate(.7) sepia(.14)'
  img.style.opacity=(j<2?.52:j<4?.33:.21)*(1-intro)
  img.style.transform='translate(-50%,-50%) translate3d('+l+'px,'+v+'px,0) rotate('+(angle+Math.sin(time*.33+j)*2)+'deg) scale('+k+')'
 })
 for(const [i,c] of cards){
  if(!c.ready&&!c.preview)continue
  const z=i-depth,q=Math.abs(z),k=1-z*.37-intro*.72-skip*.18
  const f=i===current,pan=f?zoom:1
  const dx=z*w*(portrait?.85:.52)+px*6+(f?ox:0),dy=z*-.12*h+py*6+intro*h*.14+(calm?0:Math.sin(time*.78)*2)+(f?oy:0)
  const a=calm?0:Math.sin(time*.54)*.45-.92
  c.el.style.transform='translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) rotateY('+(z*-23+px*4)+'deg) rotateX('+(-py*3)+'deg) rotateZ('+(a+z*10)+'deg) scale('+Math.max(.05,k*pan)+')'
  c.el.style.opacity=Math.max(0,1-q**1.8)*(1-intro)*(1-skip*.72)*(zoom>1&&!f?0:1)
  c.el.style.pointerEvents=f?'auto':'none';c.el.tabIndex=f?0:-1
  c.el.style.zIndex=f?'3':'1'
  if(f&&c.ready&&!pointer&&Math.abs(goal-depth)<.04)window.gardenUI?.track(i,c.el)
  c.el.style.setProperty('--glint',(46+px*45-z*100+Math.sin(time*.38)*14)+'%')
 }
}
function enter(byKey=false){
 if(window.moonActive||closing)return
 window.fourWinds?.cue('album')
 window.moonActive=true;closing=false;over=false
 root.classList.add('lunar');root.dataset.phase='browse';root.hidden=false
 $('main').hidden=true;$('#tree').hidden=true
 layout();start=performance.now();m.dataset.redraw='1'
 go(window.yearDial?.takeStart()??Math.max(current,0),true)
 tick(start);wake()
 if(byKey)find('.exit').focus({preventScroll:true})
 if(!reduced())root.animate([{opacity:0},{opacity:1}],{duration:660})
}
function leave(e){
 if(closing)return
 const byKey=e?.detail===0&&document.activeElement===find('.exit')||e===undefined
 cancelPreview()
 window.immersive?.home()
 window.fourWinds?.cue('garden')
 closing=true;clearTimeout(restTimer);clearTimeout(wheelTimer)
 pointer=null;touches.clear();wheelTimer=0;root.inert=true
 if(turned)flip()
 window.moonActive=false;cancelAnimationFrame(frame);$('#tree').hidden=false;$('main').hidden=false
 window.journey?.grove(false)
 window.gardenUI?.returned()
 const done=()=>{
  root.hidden=true;root.inert=false;root.classList.remove('lunar');root.dataset.phase='closed';closing=false;resetZoom()
  if(byKey)$('#grove').focus({preventScroll:true})
 }
 if(reduced())return done()
 stage.animate([{opacity:1},{transform:'translateY(-8%) scale(.13)',opacity:0}],{duration:740,easing:'ease-in',fill:'none'})
 root.animate([{opacity:1},{opacity:0}],{duration:780,easing:'ease-in'}).onfinish=done
}
function galaxy(){
 if(over||closing)return
 window.fourWinds?.cue('stars')
 cancelPreview()
 if(turned)flip()
 resetZoom();over=true;clearTimeout(restTimer);cancelAnimationFrame(frame)
 goal=depth=current;pointer=null;touches.clear()
 if(spiral===undefined)spiral=window.moonSpiral(root,items,back,reduced)
 window.gardenUI?.reset()
 spiral.open(current,cards)
 stage.getAnimations().forEach(a=>a.cancel())
 m.inert=true;m.hidden=true
}
window.moonReturn=(i=current,rect)=>{
 if(!over)return
 window.immersive?.returnFromStar(rect)
 window.fourWinds?.cue('album')
 const carry=spiral.close(i)
 over=false;m.inert=false;m.hidden=false
 if(m.clientWidth!==w||m.clientHeight!==h){layout();m.dataset.redraw='1'}
 window.gardenUI?.reset()
 const existing=cards.get(i)
 if(existing&&!existing.ready){
  if(carry||existing.failed)loadPhoto(existing,carry)
  keepPreview(existing)
 }
 go(i,true,carry);start=performance.now()-1400;last=start;tick(performance.now())
 find('.retry').hidden=!cards.get(i).failed
 find('.constellation').focus({preventScroll:true})
 if(rect&&!reduced()){
  const c=cards.get(i)
  if(!c.w)measure(c)
  const k=clamp(rect.width/c.w,.12,1)
  stage.animate([{opacity:.6,transform:'translate('+(rect.x+rect.width/2-w/2)+'px,'+(rect.y+rect.height/2-h*.45)+'px) scale('+k+')'},{opacity:1,transform:'none'}],{duration:530,easing:'cubic-bezier(.18,.72,.23,1)'})
 }
}
back.onclick=()=>window.moonReturn()
find('.exit').onclick=leave;find('.constellation').onclick=galaxy;find('.mail').onclick=()=>$('#replyPhoto').click()
find('.prev').onclick=()=>go(goal-1);find('.next').onclick=()=>go(goal+1)
find('.retry').onclick=()=>{const c=cards.get(current);c.retried=false;loadPhoto(c);find('.retry').hidden=true}
find('.full').onclick=()=>$('#albumFull').click()
// Coalesce pointer events in tick(). Only the newest unserved thumbnail
// matters; never queue full-size cards, background images or tint work here.
let previewX=null,wanted=-1,shown=-1,loading=0
const previews=new Map()
function showThumb(i,img){
 if(wanted!==i||pop.hidden)return
 pop.firstChild.replaceWith(img)
 pop.lastChild.textContent=date(i)
 shown=i
}
function fetchThumb(){
 const i=wanted
 if(i<0||shown===i)return
 if(previews.has(i)){
  const img=previews.get(i)
  if(img.complete&&img.naturalWidth)showThumb(i,img)
  return
 }
 if(loading>=2)return
 const img=new Image()
 img.alt='';img.draggable=false;img.decoding='async'
 previews.set(i,img);loading++
 img.onload=img.onerror=()=>{
  img.onload=img.onerror=null;loading--
  if(img.naturalWidth)showThumb(i,img)
  else{
   previews.delete(i)
   if(wanted===i){shown=-1;wanted=-1;pop.hidden=true}
  }
  if(previews.size>32){
   for(const [key,value] of previews)if(value.complete&&key!==shown&&key!==wanted){previews.delete(key);break}
  }
  fetchThumb()
 }
 window.albumImage(img,items[i].thumb)
}
function refreshPreview(){
 const x=previewX;previewX=null
 const b=pointer?.rail?pointer.bounds:scale.getBoundingClientRect()
 const f=clamp((x-b.left)/Math.max(1,b.width),0,1)
 const i=pointer?.rail&&!pointer.move&&pointer.mark!=null?pointer.mark:railIndex(f)
 if(pointer?.rail){
  pointer.index=i;pointer.fraction=pointer.mark!=null&&!pointer.move?pos(i):f
  find('.count b').textContent=String(i+1).padStart(2,'0')
  for(const button of years)button.setAttribute('aria-current',String(button.textContent===year(i)))
 }
 pop.hidden=false;pop.style.left=(clamp(x,77,w-77)-b.left)+'px'
 wanted=i;fetchThumb()
}
function hidePreview(){
 previewX=null;wanted=-1;pop.hidden=true
}
function finishRail(commit){
 const p=pointer
 if(!p?.rail)return
 pointer=null;touches.delete(p.id);hidePreview()
 if(scale.hasPointerCapture(p.id))scale.releasePointerCapture(p.id)
 const i=commit?p.index:current
 find('.count b').textContent=String(i+1).padStart(2,'0')
 for(const b of years)b.setAttribute('aria-current',String(b.textContent===year(i)))
 goal=depth=current
 if(i!==current)go(i)
 wake()
}
function cancelPreview(){
 finishRail(false);hidePreview()
}
m.onpointerdown=e=>{
 if(e.button!==0||closing||pointer?.rail)return
 const rail=e.target.closest('.scale')
 if(rail&&pointer)return
 if(!rail&&e.target.closest('button'))return
 const was=m.classList.contains('rest');wake()
 touches.set(e.pointerId,[e.clientX,e.clientY])
 if(touches.size===2){
  const [a,b]=touches.values();pointer={gap:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),base:zoom}
  blockClick=performance.now()+600;return
 }
 if(touches.size>1)return
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:depth,t:performance.now(),rail,ox,oy,was,bg:!e.target.closest('.paper')}
 if(rail){
  e.preventDefault()
  pointer.bounds=scale.getBoundingClientRect()
  pointer.mark=e.target.dataset.at==null?null:Number(e.target.dataset.at)
  pointer.index=current;pointer.fraction=pos(current)
  scale.setPointerCapture(e.pointerId)
  previewX=e.clientX
 }
}
m.onpointermove=e=>{
 if(pointer?.rail){
  if(e.pointerId!==pointer.id)return
  if(Math.abs(e.clientX-pointer.x)>3)pointer.move=true
  previewX=e.clientX;return
 }
 if(e.pointerType==='mouse'){wake();tx=e.clientX/w-.5;ty=e.clientY/h-.5}
 if(!pointer){if(e.target.closest('.scale')&&e.pointerType==='mouse')previewX=e.clientX;return}
 if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY])
 if(pointer.gap){
  if(touches.size!==2||turned)return
  const [a,b]=touches.values()
  setZoom(pointer.base*Math.hypot(a[0]-b[0],a[1]-b[1])/pointer.gap,1.02);return
 }
 if(pointer.id!==e.pointerId)return
 const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
 if(Math.hypot(dx,dy)<6&&!pointer.move)return
 pointer.move=true
 if(turned){const b=cards.get(current).el.querySelector('.back');b.scrollTop-=dy;pointer.y=e.clientY;return}
 m.setPointerCapture(e.pointerId)
 if(zoom>1){
  panPhoto(pointer.ox+dx,pointer.oy+dy);return
 }
 slide=Math.abs(dx)>Math.abs(dy)?-dx/Math.min(w*.63,480):-dy/Math.min(h*.5,380)
 depth=norm(pointer.start+slide);kick=Math.min(.24,Math.abs(slide)*.13)
}
function end(e){
 touches.delete(e.pointerId)
 if(!pointer)return
 if(pointer.gap){blockClick=performance.now()+420;if(!touches.size)pointer=null;if(zoom<1.05)resetZoom();return}
 if(e.pointerId!==pointer.id)return
 if(pointer.rail){
  if(e.type==='pointerup'){
   if(Math.abs(e.clientX-pointer.x)>3)pointer.move=true
   const b=pointer.bounds
   pointer.index=!pointer.move&&pointer.mark!=null?pointer.mark:railIndex((e.clientX-b.left)/Math.max(1,b.width))
  }
  finishRail(e.type==='pointerup');return
 }
 const p=pointer;pointer=null
 if(p.move){
  blockClick=performance.now()+280
  if(zoom===1&&!turned){
   const fast=performance.now()-p.t<340
   go(Math.round(p.start)+(Math.abs(slide)>(fast?.08:.2)?Math.sign(slide)*Math.max(1,Math.round(Math.abs(slide))):0))
  }
 }else if(p.bg){if(zoom>1)resetZoom();else m.classList.toggle('rest',!p.was)}
 slide=0
}
m.onpointerup=m.onpointercancel=end
scale.onpointerleave=()=>{if(!pointer?.rail)hidePreview()}
scale.onlostpointercapture=e=>{if(pointer?.rail&&pointer.id===e.pointerId)finishRail(false)}
window.addEventListener('blur',cancelPreview)
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPreview()})
window.addEventListener('resize',cancelPreview)
m.addEventListener('wheel',e=>{
 e.preventDefault();e.stopPropagation()
 if(pointer?.rail)return
 if(turned){cards.get(current).el.querySelector('.back').scrollTop+=e.deltaY;return}
 if(e.ctrlKey){setZoom(zoom*Math.exp(-e.deltaY*.01));return}
 const delta=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX
 if(!delta||wheelTimer)return
 go(goal+Math.sign(delta));wheelTimer=setTimeout(()=>wheelTimer=0,220)
},{passive:false})
document.addEventListener('keydown',e=>{
 if(!window.moonActive||$('dialog[open]'))return
 if(!['Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
 e.stopImmediatePropagation();e.preventDefault();wake()
 if(over){if(e.key==='Escape')window.moonReturn();else spiral?.step(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);return}
 if(e.key==='Escape'){if(zoom>1)resetZoom();else if(turned)flip();else leave();return}
 go(goal+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))
},true)
window.addEventListener('resize',()=>{layout();m.dataset.redraw='1'})
$('#grove').onclick=e=>{
 if(closing)return
 const byKey=e.detail===0&&document.activeElement===e.currentTarget
 if(window.immersive)window.immersive.depart(()=>enter(byKey))
 else enter(byKey)
}
window.addEventListener('DOMContentLoaded',()=>{
 $('#enter').click()
 if(window.gardenUI)window.gardenUI.start(enter,galaxy)
 else enter()
},{once:true})
})()

// Keep the camera and the interactive prints in the same coordinate system.
(()=>{
 const $=q=>document.querySelector(q),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const fingers=new Map(),body=document.body
 const tools=document.createElement('div')
 tools.id='crownLens';tools.hidden=true
 const glass='<circle cx="10" cy="10" r="6.8"/><path d="m15.3 15.3 5 5M7 10h6"/>'
 const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>'
 tools.innerHTML='<button aria-label="缩小树冠">'+icon(glass)+'</button><button aria-label="恢复全景">'+icon('<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>')+'</button><button aria-label="放大树冠">'+icon(glass+'<path d="M10 7v6"/>')+'</button>'
 body.append(tools)
 const [minus,reset,plus]=tools.children
 let tree,cx,cy,width,height,gesture,block=false,stamp=0
 let goal=1,gx=0,gy=0,z=1,x=0,y=0
 const active=()=>tree&&!tree.hidden&&!$('dialog[open]')&&body.dataset.place==='end'
 function update(){
  const inside=goal>1.005
  body.classList.toggle('inCrown',inside)
  minus.hidden=reset.hidden=!inside
  plus.disabled=goal>=4
  if(inside&&$('#finale').contains(document.activeElement))reset.focus({preventScroll:true})
 }
 function target(scale,left,top){
  goal=clamp(scale,1,4)
  if(goal<1.005)goal=1
  const w=innerWidth,h=innerHeight
  gx=clamp(left,Math.max(w*(1-goal),Math.min(0,.46*w-(cx+width*.5)*goal)),Math.min(0,.65*w-(cx-width*.5)*goal))
  gy=clamp(top,Math.max(h*(1-goal),Math.min(0,.32*h-(cy+height*.5)*goal)),Math.min(0,.58*h-(cy-height*.5)*goal))
  update()
 }
 function zoom(factor,px,py){
  const next=clamp(goal*factor,1,4)
  target(next,px-(px-gx)*next/goal,py-(py-gy)*next/goal)
 }
 function fit(){target(1,0,0)}
 minus.onclick=()=>zoom(.69,innerWidth/2,innerHeight/2)
 reset.onclick=fit
 plus.onclick=()=>{
  if(goal===1){
   const s=clamp(1.22*innerWidth/width,1.85,2.6)
   target(s,innerWidth*.5-cx*s,innerHeight*.48-cy*s)
  }else zoom(1.42,innerWidth/2,innerHeight/2)
 }
 function frame(cam,w,h,ms){
  if(!tree||tree.hidden)return 1
  const ease=fingers.size||window.journey.paused?1:1-Math.exp(-Math.min(90,ms-stamp)/92)
  stamp=ms
  z+=(goal-z)*ease;x+=(gx-x)*ease;y+=(gy-y)*ease
  if(Math.abs(z-goal)*w+Math.abs(x-gx)+Math.abs(y-gy)<.3){z=goal;x=gx;y=gy}
  if(z===1){
   if(cam.view?.enabled)cam.clearViewOffset()
   if(tree.style.transform)tree.style.removeProperty('transform')
   return 1
  }
  cam.setViewOffset(w,h,-x/z,-y/z,w/z,h/z)
  tree.style.transform='translate3d('+(x+cx*(z-1))+'px,'+(y+cy*(z-1))+'px,0) translate(-50%,-50%) scale('+z+')'
  return z
 }
 function clear(){
  fingers.clear();gesture=null;body.classList.remove('panningCrown')
 }
 function layout(el,middleX,middleY,w,h){
  clear();tree=el;cx=middleX;cy=middleY;width=w;height=h
  tools.hidden=false;block=false
  tree.style.removeProperty('transform')
  x=y=0;z=1;fit()
 }
 function hide(){
  clear();tools.hidden=true;tree=null;block=false;goal=z=1
  body.classList.remove('inCrown')
 }
 function surface(e){
  return active()&&!e.target.closest('#crownLens,body>footer,#lightStatus,dialog,#again')
 }
 document.addEventListener('wheel',e=>{
  if(!surface(e)||!e.deltaY)return
  e.preventDefault()
  const step=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1)
  zoom(Math.exp(-clamp(step,-320,320)*.0023),e.clientX,e.clientY)
 },{passive:false})
 function pair(){
  const [a,b]=fingers.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 document.addEventListener('pointerdown',e=>{
  if(!surface(e)||e.button!==0||fingers.size>=2)return
  if(!fingers.size)block=false
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  e.target.setPointerCapture(e.pointerId)
  if(fingers.size===2){
   block=true;gesture={...pair(),z:goal,gx,gy}
  }else gesture={x:e.clientX,y:e.clientY,gx,gy}
 })
 document.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId)||!active())return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const a=gesture
  if(fingers.size===2){
   const p=pair(),s=clamp(a.z*p.d/a.d,1,4)
   target(s,p.x-(a.x-a.gx)*s/a.z,p.y-(a.y-a.gy)*s/a.z)
  }else{
   const dx=e.clientX-a.x,dy=e.clientY-a.y
   if(Math.hypot(dx,dy)<6&&!block)return
   block=true
   if(goal>1){body.classList.add('panningCrown');target(goal,a.gx+dx,a.gy+dy)}
  }
 })
 function end(e){
  if(!fingers.delete(e.pointerId))return
  if(e.type==='pointercancel')block=true
  if(fingers.size)gesture={...[...fingers.values()][0],gx,gy}
  else clear()
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,end)
 window.addEventListener('blur',clear)
 // Some mobile browsers discard the first synthesized click just after a
 // flick. Complete genuine single-finger taps here and consume their click.
 let tap=null
 const tappable=b=>b&&b.isConnected&&(active()||b.closest('#lightView[open]'))
 document.addEventListener('touchstart',e=>{
  const b=e.target.closest('#crownLens button,#lightTree button,#lightView button,#again')
  tap=tappable(b)&&e.touches.length===1?{b,x:e.touches[0].clientX,y:e.touches[0].clientY}:null
 },{passive:true})
 document.addEventListener('touchmove',e=>{
  if(tap&&Math.hypot(e.touches[0].clientX-tap.x,e.touches[0].clientY-tap.y)>6)tap=null
 },{passive:true})
 document.addEventListener('touchcancel',()=>{tap=null},{passive:true})
 document.addEventListener('touchend',e=>{
  const a=tap;tap=null
  if(!a||e.touches.length||!e.cancelable||!tappable(a.b))return
  if(Math.hypot(e.changedTouches[0].clientX-a.x,e.changedTouches[0].clientY-a.y)>6)return
  e.preventDefault()
  a.b.click()
 },{passive:false})
 document.addEventListener('click',e=>{
  if(!surface(e)||!e.detail)return
  if(block){e.preventDefault();e.stopImmediatePropagation();block=false;return}
  if(e.target!==tree)return
  // Touching a tiny gap between two paper edges should pick the closer print.
  let nearest=null,dist=Math.min(30,parseFloat(tree.style.getPropertyValue('--size'))*z*.7)
  for(const b of tree.children){
   const box=b.getBoundingClientRect(),d=Math.hypot(e.clientX-box.x-box.width*.5,e.clientY-box.y-box.height*.5)
   if(d<dist){nearest=b;dist=d}
  }
  nearest?.click()
 },true)
 document.addEventListener('keydown',e=>{
  if(!active()||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape'&&goal>1||e.key==='0')fit()
  else if(e.key==='+'||e.key==='=')plus.click()
  else if(e.key==='-')minus.click()
  else return
  e.stopImmediatePropagation();e.preventDefault()
 },true)
 window.canopy={layout,hide,frame}
})()

// The dial previews a year without changing the garden until the motion settles.
(()=>{
 const trigger=document.getElementById('year'),list=document.getElementById('years')
 const picker=trigger.parentElement,body=document.body
 const quiet=()=>body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches
 const counts=new Map()
 for(const item of window.memories){
  const y=item.date.slice(0,4)
  counts.set(y,(counts.get(y)||0)+1)
 }
 const shell=document.createElement('div')
 shell.id='yearOrbit'
 shell.innerHTML='<div class="yearShade"></div><svg class="yearWood" aria-hidden="true"></svg><output aria-live="polite" class="yearSpeech"></output>'
 picker.append(shell);shell.append(list)
 const art=shell.querySelector('svg'),speech=shell.querySelector('output')
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 let buttons=[],n=0,selected=0,angle=0,goal=0,drag=null,raf=0,timer=0,last=0,sum=0,stopWheel=0
 let nextYear=null,flare
 let cx,cy,radius,step,spread,lit=-1
 const mod=i=>((i%n)+n)%n
 const distance=(i,now)=>mod(i-now+n/2)-n/2
 const at=d=>({x:cx-spread*(1-Math.cos(d*.36)),y:cy+radius*Math.sin(d*.36)})
 const star='<svg class="yrStar" viewBox="-24 -24 48 48" aria-hidden="true">'+
  '<circle class="halo" r="16"/><circle class="orbit" r="11"/>'+
  '<path class="rays" d="M-8-8 8 8M8-8-8 8"/>'+
  '<path class="spark" d="M0-15C1-3 3-1 12 0 3 1 1 3 0 15-1 3-3 1-12 0-3-1-1-3 0-15Z"/>'+
  '<circle class="core" r="2.4"/></svg>'
 function bind(){
  if(buttons[0]===list.firstElementChild)return
  buttons=Array.from(list.children);n=buttons.length
  for(const [i,b] of buttons.entries()){
   const year=b.textContent
   b.dataset.year=year
   b.dataset.total=counts.get(year)+' 张'
   b.setAttribute('aria-label',year+' 年，'+b.dataset.total)
   b.innerHTML=star+'<strong>'+year+'</strong>'
   b.tabIndex=-1
   const select=b.onclick
   b.applyYear=select
   b.onclick=e=>{
    if(list.hidden||drag||e.detail)return
    e.preventDefault()
    snap(angle+distance(i,angle),220)
   }
  }
 }
 // Several nested rings share an ellipse with the star positions.
 function engrave(){
  const w=innerWidth,h=innerHeight
  cx=Math.min(123,w*.185,h*.21)
  cy=h<530?h*.51:h*.48
  radius=Math.min(296,h*.385)
  step=radius*.36
  spread=cx*1.52
  const width=Math.ceil(cx+210)
  art.setAttribute('viewBox','0 0 '+width+' '+h)
  art.setAttribute('width',width);art.setAttribute('height',h)
  list.style.width=width+'px'
  const path=(offset,start,end)=>{
   const a=at(start),b=at(end)
   return 'M'+(a.x+offset)+' '+a.y+' A'+spread+' '+radius+' 0 0 1 '+(b.x+offset)+' '+b.y
  }
  const leaf='<path d="M0 0 Q2 -10 14 -10 Q10 -1 0 0Z" fill="currentColor" stroke="none"/><path d="M0 0 L10 -7" stroke="#725b3e" stroke-width=".6"/>'
  let svg='<defs><linearGradient id="yearInk" x1="0" y1="0" x2="0" y2="1">'+
   '<stop stop-color="#ffdda4" stop-opacity="0"/><stop offset=".2" stop-color="#ffdc92"/><stop offset=".5" stop-color="#fff8dd"/><stop offset=".8" stop-color="#ffdc92"/><stop offset="1" stop-color="#ffdda4" stop-opacity="0"/></linearGradient></defs>'
  svg+='<g fill="none" stroke="url(#yearInk)">'
  for(const [offset,alpha,weight] of [[-33,.19,.7],[-16,.43,.7],[-10,.36,.65],[0,.9,1.12],[6,.24,.8]]){
   svg+='<path d="'+path(offset,-3.5,3.5)+'" opacity="'+alpha+'" stroke-width="'+weight+'"/>'
  }
  svg+='</g><g stroke="#ffdda4" stroke-width=".8">'
  for(let i=-30;i<=30;i++){
   const a=at(i/10),f=i%5===0?11:4
   svg+='<path d="M'+(a.x-15)+' '+a.y+'h-'+f+'" opacity="'+(.78-Math.abs(i)*.022)+'"/>'
  }
  svg+='</g>'
  for(const dir of [-1,1]){
   if(h<530&&dir<0)continue
   const a=at(dir*2.35)
   svg+='<g transform="translate('+a.x+' '+a.y+') scale('+Math.min(1,radius/235)+' '+(-dir*Math.min(1,radius/235))+')" fill="none" color="#ffe5ac" stroke="currentColor" stroke-width=".9">'+
    '<path d="M0 0 Q3 -17 25 -36 Q33 -43 36 -56M14 -25 Q26 -26 39 -33"/>'+
    '<g transform="translate(5 -14) rotate(-45)">'+leaf+'</g><g transform="translate(14 -25) rotate(12)">'+leaf+'</g>'+
    '<g transform="translate(24 -35) rotate(-49) scale(.76)">'+leaf+'</g><g transform="translate(30 -42) scale(.77)">'+leaf+'</g>'+
    '<circle cx="36" cy="-56" r="1.5" fill="#ffe7a6"/><circle cx="40" cy="-34" r="1"/>'+
    '<path d="M54 -52l1.3 5 4.2 1-4.2 1-1.3 5-1.3-5-4.2-1 4.2-1Z" fill="#ffebbc" stroke="none"/></g>'
  }
  art.innerHTML=svg
 }
 function draw(){
  const center=mod(Math.round(angle)),range=Math.min(2.86,n/2)
  for(const [i,b] of buttons.entries()){
   const d=distance(i,angle),q=Math.abs(d),visible=q<range
   b.hidden=!visible
   if(!visible)continue
   const pos=at(d),power=Math.max(0,1-q)**1.6
   const alpha=clamp((range-q)*1.32,0,1)*(1-.155*q)
   b.style.transform='translate3d('+pos.x+'px,'+pos.y+'px,0) translate(-22px,-50%)'
   b.style.opacity=alpha
   b.style.setProperty('--yearScale',1-.086*q+.51*power)
   b.classList.toggle('central',i===center)
   b.style.pointerEvents=alpha<.25?'none':'auto'
  }
  if(lit!==center){
   lit=center
   const b=buttons[lit]
   speech.textContent=b.getAttribute('aria-label')
  }
 }
 function tick(now){
  raf=0
  const diff=goal-angle
  if(quiet()||Math.abs(diff)<.002)angle=goal
  else angle+=diff*(1-Math.exp(-Math.min(84,now-last)/80))
  last=now;draw()
  if(angle!==goal&&!list.hidden)raf=requestAnimationFrame(tick)
 }
 function glide(){
  if(quiet()){angle=goal;draw();return}
  if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}
 }
 function scatter(){
  if(quiet())return
  flare?.remove()
  const box=document.createElement('div')
  box.className='yearFlare';box.ariaHidden='true';body.append(box);flare=box
  const samples=innerWidth<600?24:42
  for(let j=0;j<samples;j++){
   const p=at((j/(samples-1)-.5)*5.5),k=j*2.4
   const light=document.createElement('i')
   const x=p.x+Math.cos(k)*8,y=p.y+Math.sin(k)*5
   light.style.width=light.style.height=(1.5+j%3*.7)+'px'
   box.append(light)
   light.animate([{opacity:0,transform:'translate('+x+'px,'+y+'px)'},{opacity:.94,offset:.16},
    {opacity:0,transform:'translate('+(x+33+Math.cos(k)*27)+'px,'+(y-32+Math.sin(k)*29)+'px) scale(.3)'}],
    {duration:560+j%6*68,fill:'both',easing:'ease-out'})
  }
  setTimeout(()=>box.remove(),950)
 }
 function commit(){
  if(list.hidden||drag)return
  const i=mod(Math.round(goal)),source=at(0)
  const change=selected!==i
  buttons[i].applyYear()
  if(change){
   nextYear=buttons[i].dataset.year
   scatter()
   window.immersive?.yearGlow(source)
   window.fourWinds?.cue('page',i%4)
  }
 }
 function snap(target,delay){
  clearTimeout(timer)
  goal=Math.round(target)
  glide()
  if(delay!==undefined)timer=setTimeout(commit,quiet()?Math.min(140,delay):delay)
 }
 function toggle(open){
  if(open===!list.hidden)return
  clearTimeout(timer);cancelAnimationFrame(raf);raf=0;drag=null;sum=0
  trigger.setAttribute('aria-expanded',String(open))
  body.classList.toggle('dialOpen',open)
  shell.classList.toggle('shown',open)
  list.hidden=!open
  if(!open)return
  bind();engrave()
  selected=Math.max(0,buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true'))
  lit=-1;angle=goal=selected;draw()
  trigger.focus({preventScroll:true})
 }
 function cancel(){toggle(false);trigger.focus({preventScroll:true})}
 shell.addEventListener('pointerdown',e=>{
  if(list.hidden||e.button!==0||drag)return
  clearTimeout(timer);sum=0
  const button=e.target.closest('#years button')
  drag={id:e.pointerId,y:e.clientY,x:e.clientX,angle,button,move:false,time:performance.now(),v:0,last:e.clientY}
  shell.setPointerCapture(e.pointerId)
  cancelAnimationFrame(raf);raf=0
  e.preventDefault()
 })
 shell.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const dy=drag.y-e.clientY,now=performance.now()
  if(!drag.move&&Math.abs(dy)<6)return
  drag.move=true
  const instant=(drag.last-e.clientY)/Math.max(12,now-drag.time)
  drag.v=drag.v*.38+instant*.62;drag.last=e.clientY;drag.time=now
  angle=drag.angle+dy/step;draw()
 })
 function end(e){
  if(!drag||e.pointerId!==drag.id)return
  const p=drag;drag=null
  if(e.type!=='pointerup'){snap(selected);return}
  if(p.move){
   const momentum=performance.now()-p.time<100?clamp(p.v*85/step,-1.25,1.25):0
   snap(angle+momentum,380)
  }else if(p.button&&Math.abs(e.clientX-p.x)<14){
   snap(angle+distance(buttons.indexOf(p.button),angle),220)
  }else cancel()
 }
 shell.onpointerup=shell.onpointercancel=shell.onlostpointercapture=end
 // The pointer handler already processed the tap. A compatibility click
 // after dismissal would hit the garden below and send the traveler walking.
 shell.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
 document.addEventListener('wheel',e=>{
  if(list.hidden){
   if(performance.now()<stopWheel&&!e.ctrlKey){e.stopImmediatePropagation();e.preventDefault()}
   return
  }
  if(e.ctrlKey)return
  e.preventDefault();e.stopImmediatePropagation()
  if(drag||!e.deltaY)return
  const raw=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?88:1)
  if(Math.sign(raw)!==Math.sign(sum))sum=0
  sum+=raw
  if(Math.abs(sum)>=42){
   snap(goal+Math.sign(sum));sum=0
  }
  stopWheel=performance.now()+520
  clearTimeout(timer);timer=setTimeout(commit,445)
 },{capture:true,passive:false})
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const key=e.key
  if(list.hidden){
   if(e.target!==trigger||!['ArrowUp','ArrowDown','Home','End'].includes(key))return
   trigger.click()
  }
  if(key==='Tab'){toggle(false);return}
  if(!['Escape','Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(key))return
  e.preventDefault();e.stopImmediatePropagation()
  if(key==='Escape')return cancel()
  if(key===' '||key==='Enter')return commit()
  if(drag)return
  if(key==='Home'||key==='End')snap(goal+distance(key==='Home'?0:n-1,goal))
  else snap(goal+(['ArrowUp','ArrowLeft'].includes(key)?-1:1))
 },true)
 window.addEventListener('resize',()=>{if(!list.hidden){drag=null;engrave();snap(goal);draw()}})
 window.addEventListener('blur',()=>toggle(false))
 window.yearDial={toggle,takeStart(){
  const y=nextYear;nextYear=null
  if(!y||trigger.textContent!==y)return
  const i=window.memories.findIndex(m=>m.date.slice(0,4)===y)
  return i<0?undefined:i
 }}
})()

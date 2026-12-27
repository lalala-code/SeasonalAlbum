// Origami keepsakes for the local message thread.
(()=>{
 const $=q=>document.querySelector(q),dialog=$('#letters'),body=document.body
 if(!dialog||!window.albumLetters)return
 const icon=`<svg class="origami" viewBox="0 0 100 75" aria-hidden="true">
  <g class="farWing"><path fill="#d58461" d="M43 49 74 4 67 40 58 53Z"/><path fill="#ffe5c1" d="M74 4 53 49 39 47Z"/></g>
  <path fill="#f7ba8b" d="M49 42 99 22 65 51 53 53Z"/>
  <path fill="#fff5d9" d="M99 22 58 45 48 42Z"/>
  <path fill="#ffedcf" d="M0 34 19 17 44 45 33 50 18 25Z"/>
  <path fill="#d97e5c" d="M0 34 18 25 19 17Z"/>
  <path fill="#f2bc85" d="M19 17 34 45 48 50 43 43Z"/>
  <path fill="#c47353" d="M31 44 51 37 70 44 55 59 42 59Z"/>
  <path fill="#fff4dd" d="M31 44 51 37 42 59Z"/>
  <path fill="#edac7b" d="M42 59 51 37 58 47 55 59Z"/>
  <path fill="#ffdfab" d="M55 59 58 47 70 44Z"/>
  <g class="nearWing"><path fill="#fffbee" d="M59 45 16 2 31 38 47 54Z"/>
  <path fill="#ffd8a0" d="M16 2 47 54 53 49Z"/><path fill="#ea9965" d="M31 38 47 54 16 2Z"/>
  <path fill="none" stroke="#fff5df" stroke-width="1.4" d="M47 54 16 2 59 45"/></g>
 </svg>`
 const flock=document.createElement('div');flock.id='paperFlock';body.append(flock)
 const emblem=document.createElement('span');emblem.className='paperSeal';emblem.innerHTML=icon
 $('#letters h2').before(emblem)
 const anchors=[[-2.75,4.52,2.2],[2.85,5.37,1.4],[.38,6.93,2.7],[-5.66,6.5,.23],[5.31,4.15,1.1],[-.58,3.6,2.7],[4.5,7.58,.6]]
 const calm=()=>body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches
 const queue=new Set()
 let cache=[],pendingAt=0,flight=null,stamp=0
 function paint(){
  const rows=window.albumLetters.list().slice(-anchors.length).reverse()
  const old=new Map(cache.map(b=>[b.id,b]))
  cache=rows.map(({id,photo})=>{
   const current=old.get(id)
   if(current){old.delete(id);return current}
   const b=document.createElement('button')
   b.className='hangingCrane';b.type='button';b.hidden=true
   b.dataset.message=id
   const subject=photo>0?'第 '+photo+' 张照片的留言':photo===0?'相册留言':'留言'
   b.setAttribute('aria-label','打开纸鹤 · '+subject+' · '+id)
   b.innerHTML='<span class="pendant">'+icon+'</span>'
   b.style.setProperty('--phase',(-.42*id)+'s')
   b.style.setProperty('--direction',id%2?1:-1)
   b.onclick=e=>{e.stopPropagation();window.albumLetters.open(id)}
   flock.append(b)
   return {b,id}
  })
  for(const {b,id} of old.values()){b.remove();queue.delete(id)}
  if(!rows.length)queue.clear()
 }
 function folded(e){
  window.fourWinds?.cue('fold')
  if(calm())return
  queue.add(e.detail.id)
  if(!dialog.open)return
  const sheet=document.createElement('span')
  sheet.className='foldingSheet';emblem.append(sheet)
  sheet.animate([{transform:'translate(34px,26px) rotate(-12deg) scale(1.2)',opacity:0},
   {opacity:1,offset:.16},{transform:'rotate(-20deg) scale(1)',clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',offset:.4},
   {transform:'rotate(22deg) scale(.6)',clipPath:'polygon(0 0,100% 0,60% 60%,0 100%)',offset:.73},
   {transform:'scale(.12)',opacity:0}],{duration:720,easing:'ease-in-out'}).onfinish=()=>sheet.remove()
  emblem.firstElementChild.animate([{transform:'scale(.92)'},{transform:'scale(0)',offset:.22},
   {transform:'scale(0) rotate(-35deg)',offset:.42},{transform:'translateY(-8px) scale(1.46) rotate(6deg)',offset:.78},
   {transform:'scale(1)'}],{duration:1200,easing:'ease-out'})
 }
 function send(item,start,ms){
  queue.delete(item.id)
  const flyer=document.createElement('span')
  flyer.className='carriedCrane';flyer.innerHTML=icon
  flock.append(flyer);item.b.classList.add('aloft')
  flight={item,flyer,ms,start}
 }
 function landed(){
  if(!flight)return
  const {flyer,item}=flight
  flyer.remove();item.b.classList.remove('aloft')
  if(!calm())item.b.firstChild.animate([{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:740})
  flight=null
 }
 function place(project,tree,ms){
  if(!cache.length||$('main').hidden)return
  const small=innerWidth<=620,limit=small?3:anchors.length
  const points=[],origin=tree.position.clone()
  for(let i=0;i<cache.length;i++){
   const item=cache[i],b=item.b
   if(i>=limit){b.hidden=true;continue}
   const p=project(origin.set(...anchors[i]).multiply(tree.scale).add(tree.position))
   const visible=p.visible&&p.x>24&&p.x<innerWidth-24&&p.y>80&&p.y<innerHeight*.79&&!points.some(v=>Math.hypot(v.x-p.x,v.y-p.y)<(small?43:51))
   b.hidden=!visible
   if(!visible)continue
   points.push(p);item.p=p
   b.style.transform='translate3d('+Math.round(p.x-24)+'px,'+Math.round(p.y-24)+'px,0)'
   if(queue.has(item.id)){
    if(calm())queue.delete(item.id)
    else if(!flight&&ms>=pendingAt&&!$('dialog[open]')&&$('#branches').hidden){
     send(item,{x:innerWidth*.51,y:innerHeight*.68},ms)
    }
   }
   b.classList.toggle('waiting',queue.has(item.id))
  }
  if(!flight)return
  const {item,flyer,start}=flight,p=item.p
  const u=Math.min(1,Math.max(0,(ms-flight.ms)/1580))
  if(calm()||u>=1||item.b.hidden||!item.b.isConnected){landed();return}
  const a=1-(1-u)**2,f=Math.sin(Math.PI*a),s=p.x>start.x?1:-1
  const x=start.x+(p.x-start.x)*a-s*Math.min(112,innerWidth*.19)*f
  const y=start.y+(p.y-start.y)*a-Math.min(125,innerHeight*.13)*f+Math.sin(a*9)*f*9
  flyer.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+(-s*f*16)+'deg) scale('+(1.4-.86*a)+')'
  flyer.style.opacity=Math.min(1,u*9)
  if(ms-stamp>66&&a<.98){
   stamp=ms
   const spark=document.createElement('i')
   spark.className='craneDust';flock.append(spark)
   spark.style.left=x+'px';spark.style.top=y+'px'
   spark.animate([{opacity:1},{opacity:0,transform:'translate(5px,20px) scale(.1)'}],{duration:610}).onfinish=()=>spark.remove()
  }
 }
 dialog.addEventListener('close',()=>{pendingAt=performance.now()+90})
 window.addEventListener('lettersupdated',paint)
 window.addEventListener('paperfold',folded)
 window.paperCranes={place}
 paint()
})()

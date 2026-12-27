(()=>{
 const $=q=>document.querySelector(q),body=document.body
 const calm=()=>body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches
 const curtain=document.createElement('div')
 curtain.id='firstLight';curtain.setAttribute('aria-hidden','true');body.append(curtain)
 const poem=document.createElement('div')
 poem.id='springVerse';poem.textContent=window.albumTitle
 body.append(poem)
 let begun=null,opening=false,finish=null,enterAlbum,galaxy,rest,arrival,albumTimer,lit=0,last=-1
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 function wake(){
  body.classList.remove('hushed')
  clearTimeout(rest)
  rest=setTimeout(()=>{
   if(!window.moonActive&&!$('dialog[open]')&&!$('[aria-expanded=true]')&&!body.matches(':has(button:not(#tree):focus-visible)'))body.classList.add('hushed')
  },8400)
 }
 function skip(){
  opening=false;body.classList.remove('unfolding');curtain.hidden=true;wake()
 }
 function done(){
  finish=null;poem.classList.remove('lit')
  body.classList.remove('lastLight')
  if(!window.moonActive){enterAlbum();galaxy()}
  wake()
 }
 function interact(e){
  if(e.type!=='pointermove'){
   clearTimeout(arrival)
   if(opening)skip()
   if(finish!=null&&e.key==='Escape'){finish=null;poem.classList.remove('lit');body.classList.remove('lastLight')}
  }
  if(!window.moonActive)wake()
 }
 for(const event of ['pointerdown','wheel','keydown','pointermove','focusin'])document.addEventListener(event,interact,{capture:true,passive:true})
 function burst(node){
  if(calm()||!node)return
  const rect=node.getBoundingClientRect(),star=document.createElement('i')
  star.className='wish';body.append(star)
  const x=rect.x+rect.width*.76,y=rect.y+rect.height*.37
  star.animate([{transform:'translate('+x+'px,'+y+'px) scale(.2)',opacity:0},
    {transform:'translate('+(x+22)+'px,'+(y-29)+'px)',opacity:1,offset:.27},
    {transform:'translate(50vw,8vh) scale(.3)',opacity:0}],{duration:1350,easing:'ease-in-out'}).onfinish=()=>star.remove()
 }
 function notice(){
  lit++
  if(window.walkAlbum.count()>=window.memories.length&&!localStorageDone()){
   try{localStorage.setItem(window.albumId+'-bloom','1')}catch{}
   setTimeout(()=>{
    if($('dialog[open]')){$('dialog[open]').addEventListener('close',finale,{once:true});return}
    finale()
   },1250)
  }
 }
 function localStorageDone(){
  try{return !!localStorage.getItem(window.albumId+'-bloom')}catch{return false}
 }
 function finale(){
  if($('#spiral:not([hidden])'))window.moonReturn()
  if(window.moonActive)$('#moon .exit').click()
  finish=performance.now();body.classList.add('lastLight')
 }
 window.addEventListener('gardenlit',()=>queueMicrotask(notice))
 function track(i,node){
  if(i===last)return
  last=i;clearTimeout(albumTimer)
  albumTimer=setTimeout(()=>{
   if(!window.moonActive||document.hidden||!node.isConnected||!node.querySelector('img')?.naturalWidth||!node.getClientRects().length||node.closest('[hidden]')||node.closest('#moon')&&node.tabIndex!==0){last=-1;return}
   if(window.walkAlbum.remember(i)){burst(node);notice()}
  },720)
 }
 function reset(){clearTimeout(albumTimer);last=-1}
 window.gardenUI={
  start(enter,openGalaxy){
   enterAlbum=enter;galaxy=openGalaxy
   const group=$('main header'),reply=$('#replyAll')
   const place=()=>{if(reply&&group&&reply.parentNode!==group)group.prepend(reply)}
   place();matchMedia('(any-pointer:coarse), (max-width:760px)').addEventListener('change',place)
   if(!window.journey||calm()){skip();return}
   opening=true;body.classList.add('unfolding')
   setTimeout(()=>{if(opening)skip()},8400)
  },
  opening(ms){
   if(!opening)return 0
   if(begun==null)begun=ms
   const u=(ms-begun)/6000
   curtain.style.opacity=1-smooth(u*3.8)
   if(u>=1){skip();return 0}
   return 1-smooth((u-.038)/.962)
  },
  ending(ms){
   if(finish===null)return 0
   const u=(ms-finish)/(calm()?3400:8500)
   if(u>.55)poem.classList.add('lit')
   if(u>=1){setTimeout(done,0);return 1}
   return smooth(u*1.4)
  },
  arrive(){
   clearTimeout(arrival)
   arrival=setTimeout(()=>{if(!window.moonActive&&window.journey.atTree&&!$('dialog[open]'))window.walkAlbum.underTree()},calm()?10:1430)
  },
  track,reset,
  returned(){
   reset();window.walkAlbum.refresh()
   if(lit){if(!calm())window.journey.echo();lit=0}
   wake()
  }
 }
})()

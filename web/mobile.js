;(()=>{
 const init=()=>{
  const $=s=>document.querySelector(s),body=document.body,root=document.documentElement
  const garden=$('main'),album=$('#branches'),tree=$('#tree'),grove=$('#grove')
  if(!album||!tree||$('#pocketTools'))return
  const touch=matchMedia('(any-pointer:coarse), (max-width:760px)')
  const style=document.createElement('style')
  style.textContent=`
  #pocketTools,#albumFull,#grove svg{display:none}
  #pocketSheet{color:#513a33;width:min(365px,91vw);max-height:86dvh;padding:26px 24px;background:linear-gradient(145deg,#fffaf0,#faedd9);border:1px solid #fff6d8;border-radius:22px;box-shadow:0 18px 80px #22152260;scrollbar-width:none}
  #pocketSheet::backdrop{background:#17162291;backdrop-filter:blur(6px)}
  #pocketSheet h2{margin:0 0 18px;font:26px ink,KaiTi,serif;letter-spacing:.12em}
  #pocketSheet p{font-size:15px;line-height:1.8;letter-spacing:.04em;margin:9px 0}
  #pocketSheet b{color:#915333;font-weight:normal}
  #pocketSheet button{display:block;background:#654337;color:#fff8df;border-radius:26px;padding:12px 24px;margin:20px auto 0;min-height:44px}
  @media (any-pointer:coarse),(max-width:760px){
   body{--ft:max(12px,env(safe-area-inset-top));--fb:max(12px,env(safe-area-inset-bottom));--fl:max(12px,env(safe-area-inset-left));--fr:max(12px,env(safe-area-inset-right))}
   body:not(.near) footer{bottom:max(3%,var(--fb));left:var(--fl);right:var(--fr)}
   body.cleanView #pocketTools{background:#241d2738;border-color:#ffebba33}
   body.cleanView :is(footer,section,main header,#chapter,#wideView,#seasonPicker,#memoryYears,#folio,#leaveGrove,#elapsedDays,#replyPhoto,#openOrbit,#hanging button span){visibility:hidden}
   body.cleanView #wideView{display:none}
   body.cleanView #pocketFull{border:none}
   @media(orientation:portrait){body.journey:not(.near) section{top:max(7%,calc(var(--ft) + 48px))}}
   #tree,body.journey.near #tree,main .seed,#traveler{touch-action:none}
   body.near main #chapter{top:calc(var(--ft) + 10px);left:calc(var(--fl) + 4px)}
   body #chapter #year{font-size:14px;min-height:44px}
   body main header{top:var(--ft);right:var(--fr);gap:4px}
   body main header button{font-size:13px;letter-spacing:.06em;min-height:44px;padding:8px 6px}
   body main #grove{border-radius:24px;border:1px solid #ffedc699;background:#33222d8c;color:#fff6db;gap:6px;padding:8px 12px;box-shadow:0 3px 14px #2a16151a}
   #grove svg{display:block;width:17px;height:17px}
   body main #replyAll{position:static;transform:none;max-width:78px;overflow:hidden;text-overflow:ellipsis;font-size:13px;white-space:nowrap;letter-spacing:0;padding:8px 4px}
   body:has(#seasons:not([hidden])) #pocketTools{visibility:hidden}
   #pocketTools{display:flex;position:fixed;right:var(--fr);top:var(--ft);z-index:9;color:#fff6dd;background:#30293183;backdrop-filter:blur(10px);border:1px solid #ffebba66;border-radius:25px;align-items:center}
   body.near #pocketTools{top:auto;bottom:var(--fb);left:var(--fl);right:auto}
   #pocketTools:has(button:not([hidden])){min-height:44px}
   #pocketTools button,#albumFull{letter-spacing:.04em;display:flex;align-items:center;justify-content:center;gap:5px;min-width:44px;min-height:44px;font:13px/1.1 SimSun,serif;padding:0 10px;transform:none}
   #pocketTools svg,#albumFull svg{width:18px;height:18px;display:block}
   #pocketTools button+button{border-left:1px solid #fff6de44}
   body.near #pocketFull{font-size:0;gap:0}
   body:not(.near) #pocketTools #pocketFull{padding:0 12px;border:none}
   body.near footer{bottom:var(--fb);right:var(--fr)}
   body.near footer button:not(#enter){width:36px;height:46px;padding:0;display:grid;place-items:center}
   body #seasonPicker{bottom:var(--fb)}
   body #seasonPicker #currentSeason{width:46px;height:46px}
   body #branches #leaveGrove,body #branches #openOrbit,body #branches #replyPhoto{top:var(--ft);min-height:44px;font-size:13px;padding:6px 4px;letter-spacing:.04em}
   body #branches #leaveGrove{left:var(--fl)}
   body #branches #openOrbit{right:var(--fr)}
   #branches #groveHint{display:none}
   #branches.flipped #albumFull{color:#fff6db}
   #branches #albumFull{position:absolute;z-index:6;right:var(--fr);bottom:var(--fb)}
   body #branches #folio{bottom:var(--fb)}
   #branches #folio button{width:44px;height:44px;padding:0}
   #branches #memoryYears{bottom:calc(var(--fb) + 43px)}
   #branches #elapsedDays,#branches #gatherTree{bottom:calc(var(--fb) + 94px)}
   #branches #memoryYears button{letter-spacing:.02em;font-size:11px}
   #branches #gatherTree{padding:6px 0;font-size:12px}
   #branches #railPeek{bottom:calc(var(--fb) + 85px)}
   body #hanging{touch-action:none}
   #branches.overview #albumFull{display:none}
   body #orbitTools{bottom:var(--fb);right:var(--fr)}
   body #orbitTitle{top:var(--ft);left:var(--fl)}
   body #orbitCaption{bottom:calc(var(--fb) + 11px);left:var(--fl)}
   @media(max-width:360px){
    body.near footer button:not(#enter){width:31px}
    body main header button{padding:6px 3px}
    body main #grove{padding:7px}
    body main #grove svg,body main #letter svg{display:none}
   }
   @media(orientation:portrait) and (max-height:840px){
    #branches #elapsedDays{left:var(--fl);bottom:var(--fb);display:flex;align-items:center;height:44px;max-width:calc(50vw - 91px);letter-spacing:0;line-height:1.4;text-wrap:balance;font-size:clamp(10px,2.85vw,12px)}
    #branches:has(#gatherTree:not([hidden])) #elapsedDays{display:none}
    #branches #gatherTree{left:var(--fl);right:auto;bottom:var(--fb);width:82px;min-height:44px}
    #branches #hanging button span{top:99%;font-size:11px}
   }
   @media(orientation:landscape){
    #branches #memoryYears{bottom:var(--fb);left:var(--fl);right:calc(var(--fr) + 222px)}
    body #branches #folio{bottom:var(--fb);left:auto;right:calc(var(--fr) + 46px);transform:none}
    #branches #elapsedDays{display:none}
    #branches #gatherTree{bottom:calc(var(--fb) + 54px)}
    #branches #hanging button span{top:calc(100% + 9px)}
    #branches #hanging button span:before{display:none}
    #branches #hanging button span{font-size:11px;gap:8px}
    #branches #memoryYears{height:34px}
    #branches #memoryYears:before{top:22px}
    #branches #memoryYears:after{top:19px}
   }
   @media(orientation:landscape) and (max-height:430px){
    #branches #hanging button span{top:calc(100% + 6px);background:#fff9e8e6;padding:4px 10px;border-radius:15px}
    #branches #memoryYears{bottom:3px}
    #branches #memoryYears button{font-size:10px}
    #branches #memoryYears:before{top:21px}
    #branches #memoryYears:after{top:18px}
   }
  }`
  const tools=document.createElement('div')
  tools.id='pocketTools'
  tools.append(style)
  const sheet=document.createElement('dialog');sheet.id='pocketSheet'
  sheet.setAttribute('aria-labelledby','pocketTitle')
  body.append(tools,sheet)
  function button(parent,id,text,action){
   const el=document.createElement('button')
   el.id=id;el.type='button';el.textContent=text;el.onclick=action;parent.append(el)
   return el
  }
  function showHelp(title,lines){
   sheet.innerHTML='<h2 id="pocketTitle">'+title+'</h2>'+lines.map(l=>'<p>'+l+'</p>').join('')
   button(sheet,'pocketDone','知道了',()=>sheet.close())
   sheet.showModal()
  }
  for(const type of ['keydown','wheel'])sheet.addEventListener(type,e=>e.stopPropagation())
  sheet.onclick=e=>{
   const rect=sheet.getBoundingClientRect()
   if(e.target===sheet&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))sheet.close()
  }
  const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
  grove.insertAdjacentHTML('afterbegin',icon('M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20'))
  const header=grove.parentElement
  function placeReply(){
   const reply=$('#replyAll')
   if(!reply)return
   if(touch.matches)header.prepend(reply)
   else garden.append(reply)
  }
  const isGarden=()=>!garden.hidden&&album.hidden
  let scale=1
  const wide=button(tools,'wideView','全景',()=>zoom(scale<.55?1:.35))
  function zoom(next){
   const value=Math.min(1.65,Math.max(.35,next))
   if(window.journey)window.journey.scroll(-Math.log(value/scale)/.0012)
   else for(const el of document.querySelectorAll('#sky,#stage,#air,#prints'))el.style.scale=String(Math.max(.8,value))
   scale=value
   wide.textContent=scale<.55?'跟随':'全景'
   wide.setAttribute('aria-pressed',String(scale<.55))
  }
  const standalone=()=>navigator.standalone||matchMedia('(display-mode:standalone)').matches
  const full=()=>document.fullscreenElement||document.webkitFullscreenElement
  const clean=()=>body.classList.contains('cleanView')
  const expandIcon='M9 4H4V9M15 4H20V9M4 15V20H9M15 20H20V15'
  const exitIcon='M4 9H9V4M15 4V9H20M4 15H9V20M15 20V15H20'
  async function fullscreen(){
   if(clean()){body.classList.remove('cleanView');updateFull();return}
   try{
    if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
   }catch{
    const apple=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
    showHelp('沉浸浏览',['当前浏览器没能进入全屏。可以先收起画面上的按钮，再点角落的图标恢复。',apple?'想隐藏浏览器工具栏，请用 Safari 打开登录页，点<b>分享 → 添加到主屏幕</b>，再从主屏幕打开。':'也可以在系统浏览器里打开，或从浏览器菜单选择<b>添加到主屏幕</b>。'])
    $('#pocketDone').textContent='收起界面'
    $('#pocketDone').onclick=()=>{sheet.close();body.classList.add('cleanView');updateFull()}
    button(sheet,'pocketCancel','暂不收起',()=>sheet.close())
   }
   updateFull()
  }
  const homeFull=button(tools,'pocketFull','',fullscreen)
  const albumFull=button(album,'albumFull','',fullscreen)
  function updateFull(){
   for(const b of [homeFull,albumFull]){
    b.hidden=Boolean(standalone()&&!full())
    const label=clean()?'恢复界面':full()?'退出全屏':'全屏'
    b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(!!full()||clean()))
    b.innerHTML=icon(full()||clean()?exitIcon:expandIcon)+(b===homeFull?label:'')
   }
   tools.hidden=!album.hidden||!$('#finale').hidden||wide.hidden&&homeFull.hidden
  }
  for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,updateFull)
  function sync(){
   if(album.classList.contains('overview')||!touch.matches)body.classList.remove('cleanView')
   wide.hidden=!isGarden()
   updateFull()
  }
  const watcher=new MutationObserver(sync)
  for(const el of [garden,album,$('#finale')])watcher.observe(el,{attributes:true,attributeFilter:['hidden','class']})
  touch.addEventListener('change',()=>{placeReply();sync()})
  window.addEventListener('resize',sync)
  placeReply();sync()

  // Capture the second touch before the garden turns it into a walk or flower tap.
  const fingers=new Map()
  let pinching=false,base=1,gap=0,guard=0
  function distance(){
   const [a,b]=fingers.values()
   return Math.hypot(a.x-b.x,a.y-b.y)
  }
  function startPinch(){
   pinching=true;base=scale;gap=Math.max(12,distance())
   for(const id of fingers.keys())if(tree.hasPointerCapture(id))tree.releasePointerCapture(id)
  }
  document.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||!isGarden()||$('dialog[open]')||!e.target.closest('#tree,#traveler,.seed,.print,#fireflies'))return
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(fingers.size===2)startPinch()
   if(pinching)e.stopImmediatePropagation()
  },true)
  document.addEventListener('pointermove',e=>{
   if(!fingers.has(e.pointerId))return
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(!pinching)return
   e.stopImmediatePropagation()
   if(fingers.size===2&&isGarden())zoom(base*Math.pow(Math.max(12,distance())/gap,1.25))
  },true)
  function release(e){
   if(!fingers.delete(e.pointerId)||!pinching)return
   if(fingers.size===2)startPinch()
   if(!fingers.size){pinching=false;guard=performance.now()+350}
  }
  document.addEventListener('pointerup',release,true)
  document.addEventListener('pointercancel',release,true)
  window.addEventListener('blur',()=>{fingers.clear();pinching=false})
  document.addEventListener('click',e=>{
   if((pinching||performance.now()<guard)&&e.target.closest('#tree,#traveler,.seed,.print'))e.stopImmediatePropagation()
  },true)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true})
 else init()
})()

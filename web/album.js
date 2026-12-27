(()=>{
const $=s=>document.querySelector(s)
const seasons=['春','夏','秋','冬']
const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
const slot=date=>Math.floor((+date.slice(0,4)*12+Number(date.slice(5,7))-3)/3)
let items,volume=0,season=0,group=[],current=0,volumes,open=false
const volumeOf=m=>Number(m.date.slice(0,4))
const seen=new Set(),viewer=$('#viewer')
const picture=m=>m.src
const id=m=>window.albumId+'-'+(m.id??m.key)
function photoOrder(a,b){
 return a.date.localeCompare(b.date)||(a.sequence||0)-(b.sequence||0)
}
function load(list){
 items=[...list].sort(photoOrder)
 items.forEach((m,i)=>m.key=i)
 volumes=[...new Set(items.map(volumeOf))]
 years.replaceChildren()
 for(const y of volumes)years.append(button(String(y),()=>{
  toggleYears(false);year.focus({preventScroll:true})
  if(volume!==y){volume=y;paint()}
 }))
 volume=volumeOf(items[0]);group=[]
 const retained=new Set(items.map(id))
 for(const key of seen)if(!retained.has(key))seen.delete(key)
 for(const m of items)try{if(localStorage.getItem(id(m)))seen.add(id(m))}catch{}
}
const active=()=>items.filter(m=>volumeOf(m)===volume)
function button(text,fn,label=text){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;b.setAttribute('aria-label',label);return b
}
const mobile=matchMedia('(max-aspect-ratio:1/1)')
// Navigation is usable even while the renderer is still loading.
window.setChapter=(inside,which=0)=>{
 document.body.classList.toggle('near',inside)
 document.body.dataset.season=which
}
function paintSeason(){
 currentSeason.textContent=seasons[season]
 currentSeason.setAttribute('aria-label','当前季节：'+seasons[season]+'，切换季节')
 Array.from(picker.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===season))
 window.setChapter(true,season,volumes.indexOf(volume)/Math.max(1,volumes.length-1),seen.size)
}
function paint(){
 const list=active()
 const dates=[...new Set(list.map(m=>m.date))]
 // A few permanent bookmarks in the year's continuous album, even for large imports.
 const total=Math.min(3,dates.length)
 group=dates.slice(0,total).map((_,i)=>{
  const date=dates[Math.floor(i*dates.length/total)]
  const anchor=list.find(item=>item.date===date)
  return {...anchor,tint:slot(date)%4,read:seen.has(id(anchor))}
 })
 year.textContent=String(volume)
 year.setAttribute('aria-label','年份 '+year.textContent)
 Array.from(years.children).forEach((b,i)=>b.setAttribute('aria-pressed',volumes[i]===volume))
 $('#prints').replaceChildren()
 if(!window.journey)group.forEach((m,i)=>{
  const b=button(m.read?'✓':'✿',()=>{if(!m.read)show(m.key,i)},m.date+(m.read?' 已看过':' 的回忆'))
  b.disabled=m.read
  b.className='print'+(m.read?' read':'')
  b.style.left=[30,55,73,22,79][i]+'%';b.style.top=[52,35,57,72,74][i]+'%'
  $('#prints').append(b)
 })
 $('#traveler').disabled=!group.some(m=>!m.read)
 $('#traveler').setAttribute('aria-label',!list.length?'这一年没有照片':$('#traveler').disabled?'这一年的花都开了':'让旅人带路')
 paintSeason()
 window.journey?.update(volume,group,seen.size)
}
// The opening and the walk share a clock. Only the scenery advances on the cover.
let dwell=0, destination=0, progress=1, duration=20
const settings=$('#settings'),currentSeason=$('#currentSeason'),picker=$('#seasons')
const cycle=$('#cycle'),fade=$('#fadeTime'),hold=$('#holdTime'),hints=$('#hints')
const prefKey='seasonal.settings.v1'
function preferences(values){
 if(values){
  cycle.checked=values.cycle!==false;hints.checked=values.hints!==false
  fade.value=values.fade||20;hold.value=values.hold||7
 }
 $('#fadeLabel').textContent=fade.value+' 秒'
 $('#holdLabel').textContent=hold.value+' 秒'
 $('#guide').hidden=!hints.checked
 if($('#finale').hidden)duration=+fade.value
}
let saved
try{saved=JSON.parse(localStorage.getItem(prefKey))}catch{}
preferences(saved||{})
function savePreferences(){
 preferences();dwell=0
 try{localStorage.setItem(prefKey,JSON.stringify({cycle:cycle.checked,hints:hints.checked,fade:fade.value,hold:hold.value}))}catch{}
}
settings.oninput=savePreferences
$('#defaults').onclick=()=>{preferences({});savePreferences()}
$('#done').onclick=()=>settings.close()
$('#preferences').onclick=()=>{
 $('#back').hidden=!open||!$('#finale').hidden
 settings.showModal()
}
function expand(show){
 picker.hidden=!show
 currentSeason.setAttribute('aria-expanded',String(show))
}
const year=$('#year'),years=$('#years'),yearPicker=$('#yearPicker')
function toggleYears(show){
 if(show)expand(false)
 window.yearDial?.toggle(show)
}
year.onclick=()=>toggleYears(years.hidden)
currentSeason.onclick=()=>expand(picker.hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#seasonPicker'))expand(false)})
$('#seasonPicker').onfocusout=e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))expand(false)}
const origin=[1,0,0,0]
const dial=document.querySelectorAll('#seasonDial span')
let lastTick=0,wasFinale=false
document.addEventListener('close',e=>{if(e.target.matches('dialog'))lastTick=0},true)
document.addEventListener('visibilitychange',()=>{lastTick=0})
$('#pause').addEventListener('click',()=>{lastTick=0})
window.seasonFrame=(weights,paused)=>{
 // Physics limits its step on slow devices. Seasons follow visible wall time.
 const now=performance.now()
 const dt=lastTick?(now-lastTick)/1000:0
 lastTick=now
 const ending=!$('#finale').hidden;const replay=wasFinale&&!ending;wasFinale=ending
 const blocked=document.hidden||viewer.open||settings.open||!branches.hidden
 const target=Number(document.body.dataset.season)||0
 const automatic=cycle.checked&&picker.hidden&&years.hidden&&!ending&&!blocked&&!paused&&progress===1&&!(open&&window.journey?.moving)
 if(automatic)dwell+=dt
 const advance=automatic&&dwell>=+hold.value
 if(advance){
  season=(season+1)%4
  if(open)paintSeason()
  else window.setChapter(false,season)
 }
 const next=advance?season:target
 if(next!==destination||(ending&&duration!==1.8)){
  weights.toArray(origin)
  destination=next;progress=paused||((ending||replay)&&window.journey?.paused)?1:0;duration=ending?1.8:replay?1.35:+fade.value
  document.body.style.setProperty('--season-time',duration+'s')
  dwell=0
 }
 if(!blocked&&!paused)progress=Math.min(1,progress+dt/duration)
 const blend=progress*progress*(3-2*progress)
 for(let i=0;i<4;i++)weights.setComponent(i,origin[i]*(1-blend)+Number(i===destination)*blend)
 if(!open)dial.forEach((el,i)=>{
  const weight=weights.getComponent(i)
  el.style.opacity=.38+.62*weight
  el.style.setProperty('--strength',weight)
 })
}
function go(n){
 dwell=0
 season=(n+4)%4;paintSeason()
}
function enter(){
 dwell=0
 window.journey?.start()
 $('#tree').setAttribute('aria-label','带旅人去找花')
 open=true;$('main').hidden=false;paint();$('#tree').focus({preventScroll:true})
}
function home(){
 toggleYears(false)
 expand(false)
 window.journey?.home()
 $('#tree').setAttribute('aria-label','点树走进四季')
 open=false;dwell=0;$('main').hidden=true;window.setChapter(false,season);$('#enter').focus()
}
function show(n,source){
 dwell=0
 current=(n+items.length)%items.length
 const m=items[current],inGrove=!branches.hidden
 const list=inGrove?items:active(),at=list.indexOf(m)
 $('#returnPath').textContent=inGrove?'回到树下':'回到花径'
 $('#albumPaging').hidden=list.length<2
 $('#photoNumber').textContent=(at+1)+' / '+list.length
 $('#older').onclick=()=>show(list[(at+list.length-1)%list.length].key)
 $('#newer').onclick=()=>show(list[(at+1)%list.length].key)
 viewer.classList.add('reading')
 const markSeen=()=>{
  if(!viewer.open||current!==n||!viewer.classList.contains('reading')||!photo.naturalWidth)return
  if(!seen.has(id(m)))window.dispatchEvent(new CustomEvent("gardenlit",{detail:m.key}))
  seen.add(id(m))
  try{localStorage.setItem(id(m),'1')}catch{}
 }
 photo.onload=markSeen
 photo.onerror=()=>{$('#caption').textContent='照片未能加载，请检查图片文件'}
 $('#memory').hidden=false;$('#paper').hidden=true
 const assigned=window.albumImage(photo,picture(m))
 $('#caption').textContent=m.date.replaceAll('-','  .  ')+(m.sample?'　·　示例插画':'')
 $('#note').textContent=m.note?.trim()||window.albumTitle
 $('#memory img').alt=m.sample?'四季示例插画':m.date+' 的照片'
 const first=!viewer.open
 if(first)viewer.showModal()
 if(photo.complete)markSeen()
 // A page turn must not reveal the next message on the outgoing back.
 card.style.transition='none'
 flip(false)
 void card.offsetWidth
 card.style.transition=''
 illuminate(first&&!inGrove,source,assigned)
 viewer.scrollTop=0
}
const card=$('#printCard'),gather=$('#gather'),photo=$('#front img')
let animation=0,revision=0
const still=()=>document.body.classList.contains('still')
function flip(back){
 card.setAttribute('aria-pressed',String(back))
 $('#front').setAttribute('aria-hidden',String(back))
 $('#reverse').setAttribute('aria-hidden',String(!back))
 $('#reverse').scrollTop=0
 card.setAttribute('aria-label',back?$('#note').textContent+'，轻点查看照片':$('#caption').textContent+'，轻点翻看背面')
 $('#turnCard').textContent=back?'看看照片':'翻看背面'
}
card.onclick=$('#turnCard').onclick=()=>flip(card.getAttribute('aria-pressed')!=='true')
async function illuminate(first,source,assigned){
 const token=++revision
 cancelAnimationFrame(animation)
 gather.hidden=true
 card.style.opacity=first&&!still()?'0':'1'
 if(!first||still()){
  if(!still())card.animate([{translate:'18px 0',opacity:.45},{translate:'0 0',opacity:1}],{duration:420})
  return
 }
 if(!await assigned||token!==revision)return
 try{await photo.decode()}catch{if(token===revision)card.style.opacity='1';return}
 if(token!==revision||!viewer.open||$('#memory').hidden)return
 const box=photo.getBoundingClientRect(),start=document.querySelectorAll('.seed,.print')[source??0]?.getBoundingClientRect()
 const ox=start?start.x+start.width/2:innerWidth/2,oy=start?start.y+start.height/2:innerHeight*.7
 const sample=document.createElement('canvas')
 sample.width=52;sample.height=52
 const ctx=sample.getContext('2d')
 ctx.drawImage(photo,0,0,52,52)
 let pixels
 try{pixels=ctx.getImageData(0,0,52,52).data}catch{card.style.opacity='1';return}
 gather.width=innerWidth;gather.height=innerHeight;gather.hidden=false
 const g=gather.getContext('2d'),startTime=performance.now()
 const flecks=[]
 for(let i=0;i<2704;i++){
  const a=Math.random()*Math.PI*2,r=24+Math.random()*Math.min(innerWidth*.55,410)
  const localX=((i%52+Math.random())/52-.5)*photo.clientWidth,localY=((Math.floor(i/52)+Math.random())/52-.5)*photo.clientHeight
  flecks.push({x:box.x+box.width/2+localX+.044*localY,y:box.y+box.height/2+localY-.044*localX,
   dx:Math.cos(a)*r,dy:Math.sin(a)*r-100,lag:Math.random()*.34,
   color:'rgb('+pixels[i*4]+','+pixels[i*4+1]+','+pixels[i*4+2]+')'})
 }
 function draw(now){
  const time=(now-startTime)/1000
  const reveal=Math.max(0,Math.min(1,(time-.84)/.67))
  card.style.opacity=reveal
  if(reveal===1||still()){gather.hidden=true;card.style.opacity='1';return}
  g.clearRect(0,0,gather.width,gather.height)
  g.globalAlpha=1-reveal
  for(const f of flecks){
   const u=Math.min(1,(time-f.lag)/.92)
   if(u<=0)continue
   const p=u*u*(3-2*u),curl=Math.sin(u*Math.PI)
   const x=ox+(f.x-ox)*p+f.dx*curl,y=oy+(f.y-oy)*p+f.dy*curl
   g.fillStyle=u<.48?'#ffdc94':f.color
   const size=.9+1.3*f.lag+u**4*Math.min(1.9,box.width/180)
   g.beginPath();g.arc(x,y,size,0,Math.PI*2);g.fill()
   if(f.lag<.028){
    g.fillStyle='#fff5b0';g.fillRect(x-4,y-.5,8,1);g.fillRect(x-.5,y-4,1,8)
   }
  }
  animation=requestAnimationFrame(draw)
 }
 animation=requestAnimationFrame(draw)
}
const branches=$('#branches')
function swipePages(surface,previous,next){
 let origin=null
 surface.addEventListener('touchstart',e=>{
  origin=e.touches.length===1?e.touches[0]:null
 },{passive:true})
 surface.addEventListener('touchcancel',()=>{origin=null})
 surface.addEventListener('touchend',e=>{
  if(!origin)return
  const dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY
  origin=null
  if((surface===card&&$('#albumPaging').hidden)||Math.abs(dx)<40||Math.abs(dx)<1.6*Math.abs(dy))return
  if(e.cancelable)e.preventDefault()
  skipClickUntil=performance.now()+350
  $(dx<0?next:previous).click()
 },{passive:false})
}
swipePages(card,'#older','#newer')

function letter(){
 viewer.classList.remove('reading')
 $('#words').textContent=window.letter
 $('#memory').hidden=true;$('#paper').hidden=false
 if(!viewer.open)viewer.showModal()
 viewer.scrollTop=0
}
$('#stars').onclick=()=>{
 open=false
 window.lightTree(items)
 window.journey?.end()
 $('#tree').hidden=true
 $('#finale').hidden=false;viewer.close();$('main').hidden=true
 window.setChapter(true,3,1,Math.max(48,Math.min(140,items.length)))
 $('#again').focus()
}
$('#again').onclick=()=>{
 open=true
 window.hideLightTree()
 window.journey?.start()
 $('#tree').hidden=false
 $('#finale').hidden=true;$('main').hidden=false;volume=volumes[0];season=dwell=0;paint();$('#tree').focus()
}
$('#returnPath').onclick=()=>viewer.close()
$('#letter').onclick=letter
viewer.onclose=()=>{
 cancelAnimationFrame(animation)
 $('#gather').hidden=true
 if(!$('#finale').hidden)return
 paint()
 if(!$('#memory').hidden)window.journey?.echo()
 $('#tree').focus({preventScroll:true})
}
for(const dialog of [viewer,settings]){
 dialog.addEventListener('close',()=>{lastTick=0})
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
}
$('#traveler').onclick=()=>{
 if(!group.length)return
 const index=group.findIndex(m=>!m.read)
 if(index<0)return
 if(window.journey)return window.journey.find(index)
 show(group[index].key,index)
}
$('#tree').onclick=e=>{
 if(!open)return enter()
 if(window.journey&&e.detail)return window.journey.walk(e.clientX,e.clientY)
 $('#traveler').click()
}
seasons.forEach((name,i)=>picker.append(button(name,()=>{
 expand(false);go(i);currentSeason.focus({preventScroll:true})
})))
$('#enter').onclick=enter;$('#back').onclick=()=>{settings.close();home()}
function move(dir){
 go(season+dir)
}
mobile.onchange=()=>{if(open&&!viewer.open)paint()}
function step(dir){
 if(settings.open||!branches.hidden||!$('#finale').hidden)return
 if(!open){if(dir>0)enter();return}
 if(viewer.open)return
 if(window.journey)window.journey.step(dir)
 else move(dir)
}
let start,skipClickUntil=0,flatZoom=1
document.addEventListener('touchstart',e=>{
 skipClickUntil=0
 start=$('#finale').hidden&&e.touches.length===1&&!e.target.closest('select,input,dialog,#branches,#seasonPicker,#yearPicker')?e.touches[0]:null
},{passive:true})
document.addEventListener('touchcancel',()=>start=null)
document.addEventListener('touchend',e=>{
 if(!start)return
 const dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY
 start=null
 if(window.journey?.steering&&e.target.id==='tree'){if(e.cancelable)e.preventDefault();return}
 if(window.journey&&open&&!viewer.open&&Math.abs(dy)>40&&Math.abs(dy)>Math.abs(dx)){
  if(e.cancelable)e.preventDefault()
  skipClickUntil=performance.now()+350;step(Math.sign(dy))
 }else if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.45){
  if(e.cancelable)e.preventDefault()
  skipClickUntil=performance.now()+350;step(Math.sign(dx))
 }else if(Math.hypot(dx,dy)<12&&e.cancelable){
  const control=e.target.closest('.print,#tree,#traveler')
  if(control){
   e.preventDefault()
   skipClickUntil=performance.now()+350
   if(control.id==='tree'&&open&&window.journey)window.journey.walk(e.changedTouches[0].clientX,e.changedTouches[0].clientY)
   else control.click()
  }
 }
},{passive:false})
document.addEventListener('click',e=>{
 if(e.isTrusted&&e.detail&&performance.now()<skipClickUntil)e.stopImmediatePropagation()
},true)
document.addEventListener('wheel',e=>{
 if(e.ctrlKey||viewer.open||settings.open||!branches.hidden||!picker.hidden||!years.hidden||!$('#finale').hidden)return
 if(!open||!e.deltaY)return
 e.preventDefault()
 const delta=e.deltaY*(e.deltaMode===1?22:e.deltaMode===2?innerHeight:1)
 if(window.journey)return window.journey.scroll(delta)
 flatZoom=Math.max(1,Math.min(1.35,flatZoom*Math.exp(-delta*.0012)))
 for(const el of document.querySelectorAll('#sky,#stage,#air,#prints'))el.style.scale=flatZoom
},{passive:false})
document.addEventListener('keydown',e=>{
 if(settings.open||!years.hidden)return
 if(!branches.hidden)return
 if(!picker.hidden){
  if(e.key==='Escape'){expand(false);currentSeason.focus()}
  return
 }
 if(!$('#finale').hidden){if(e.key==='Escape')$('#again').click();return}
 if(!open){
  if(e.key==='ArrowRight'||e.key==='ArrowDown'||(e.target===document.body&&['Enter',' '].includes(e.key))){e.preventDefault();enter()}
  return
 }
 if(viewer.open){
  if(!$('#memory').hidden&&!$('#albumPaging').hidden&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();$(e.key==='ArrowLeft'?'#older':'#newer').click()
  }
  return
 }
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();step(e.key==='ArrowUp'?1:-1)}
 else if(e.key==='ArrowLeft')move(-1)
 else if(e.key==='ArrowRight')move(1)
 else if(e.key==='Escape')home()
})
load(window.memories.filter(m=>valid(m.date)&&m.src))
window.walkAlbum={
 count(){return seen.size},
 remember(i){
  const m=items[i];if(!m||seen.has(id(m)))return false
  seen.add(id(m))
  try{localStorage.setItem(id(m),'1')}catch{}
  return true
 },
 underTree(){if(open&&branches.hidden&&!viewer.open)$('#grove').click()},
 move,
 reveal(i){const m=group[i];if(m&&!m.read&&!seen.has(id(m)))show(m.key,i)},
 refresh(){lastTick=0;if(open)paint()}
}
})()

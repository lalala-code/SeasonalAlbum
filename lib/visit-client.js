// Runs only inside the authenticated album, never on the password page.
function observeVisit(nonce){
 document.addEventListener('DOMContentLoaded',()=>{
  const el=id=>document.getElementById(id)
  const items=window.memories
  if(!Array.isArray(items))return
  const byYear=new Map()
  items.forEach(({date},i)=>{
   const y=date.slice(0,4)
   if(!byYear.has(y))byYear.set(y,[])
   byYear.get(y).push(i)
  })
  let stopped=false,held=false
  function emit(event){
   if(stopped)return
   fetch('/visit-event',{method:'POST',headers:{'Content-Type':'application/json','X-Visit':nonce},
    referrerPolicy:'origin',body:JSON.stringify(event),cache:'no-store',keepalive:true})
    .then(r=>{if(r.status===403||r.status===404)stopped=true}).catch(()=>{})
  }
  // Only inspect the foreground viewer. Neither resource loads nor local "seen"
  // flags indicate whether this visitor actually kept a particular photo open.
  function print(kind,i,img){
   if(!items[i]||!img?.complete||!img.naturalWidth||img.style.visibility==='hidden'||img.closest('[hidden]'))return null
   return {kind,photo:i+1,date:items[i].date}
  }
  // The flower dialog reuses one <img>. Its counter can change while OSS is
  // still fetching the next file and the previous photo is still on screen.
  const flowerIndex=()=>byYear.get(el('year').textContent.trim())?.[parseInt(el('photoNumber').textContent,10)-1]
  let loadedFlower=-1
  el('front')?.querySelector('img')?.addEventListener('load',()=>{loadedFlower=flowerIndex()})
  function current(){
   if(el('letters')?.open)return ['messages']
   if(el('lightView')?.open){
    const viewer=el('lightView')
    return ['tree',print('treePhoto',parseInt(viewer.querySelector('small')?.textContent,10)-1,viewer.querySelector('.printBox img'))]
   }
   if(el('viewer')?.open){
    if(!el('paper').hidden)return ['letter']
    if(!el('memory').hidden){
     const card=el('printCard'),img=el('front').querySelector('img')
     const i=flowerIndex()
     const ready=loadedFlower===i&&Number(card.style.opacity||1)>.9
     const kind=card.getAttribute('aria-pressed')==='true'?'flowerBack':'flower'
     return ['garden',ready?print(kind,i,img):null]
    }
   }
   if(document.querySelector('dialog[open]'))return []
   if(el('finale')&&!el('finale').hidden)return ['tree']
   const root=el('branches')
   if(root&&!root.hidden&&!root.inert){
    const sky=el('spiral'),moon=el('moon')
    if(sky&&!sky.hidden){
     const card=sky.querySelector('[aria-current="true"].starlit-print')
     if(!held&&sky.dataset.mode==='focus'&&card&&card.style.visibility==='visible'){
      return ['sky',print('skyPhoto',Number(card.dataset.index),card.querySelector('img'))]
     }
     return ['sky']
    }
    if(moon?.hidden||root.dataset.phase==='overview')return ['sky']
    if(held||root.dataset.phase!=='browse')return ['album']
    const i=parseInt(el('volume').textContent,10)-1
    if(moon){
     const card=moon.querySelector('.paper[tabindex="0"]')
     if(!card||Number(card.style.opacity)<.9)return ['album']
     const kind=card.classList.contains('turned')?'albumBack':'albumPhoto'
     return ['album',print(kind,i,card.querySelector('img'))]
    }
    const card=el('hanging')?.querySelector('button[tabindex="0"]')
    return ['album',print(root.classList.contains('flipped')?'albumBack':'albumPhoto',i,card?.querySelector('img'))]
   }
   return el('meadow')&&!document.querySelector('main')?.hidden?['garden']:[]
  }
  let scene='',sceneAt=0,lastScene='',focus='',focusAt=0,lastFocus=''
  function reset(){scene=focus='';held=false}
  function sample(){
   if(stopped||document.hidden)return
   const [place,photo]=current()
   const now=performance.now()
   if(place!==scene){scene=place;sceneAt=now}
   if(place&&place!==lastScene&&now-sceneAt>=400){
    emit({kind:place});lastScene=place;lastFocus=''
   }
   const id=photo?photo.kind+photo.photo:''
   if(id!==focus){focus=id;focusAt=now}
   if(!id){
    if(!held)lastFocus=''
    return
   }
   if(id!==lastFocus&&now-focusAt>=1000){
    emit(photo);lastFocus=id
   }
  }
  document.addEventListener('visibilitychange',reset)
  window.addEventListener('pagehide',reset)
  document.addEventListener('pointerdown',e=>{
   if(e.target.closest('#moon,#spiral')){held=true;focus=''}
  },true)
  for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,()=>{held=false},true)
  setInterval(sample,220)
  sample()
 },{once:true})
}
